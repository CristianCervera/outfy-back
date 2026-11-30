import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import sharp, { type Sharp } from 'sharp';
import { Repository } from 'typeorm';
import { analyzePixels, ColorAnalysis } from './image-analysis.js';
import { Photo } from './photo.entity.js';

export interface StoredPhoto {
  imageUrl: string;
  thumbUrl: string;
  analysis: ColorAnalysis;
}

const URL_PATTERN = /^\/api\/photos\/([0-9a-f-]{36})$/;
const CLEANUP_EVERY_MS = 6 * 3600 * 1000;

export const photoUrls = (id: string) => ({
  imageUrl: `/api/photos/${id}`,
  thumbUrl: `/api/photos/${id}/thumb`,
});

@Injectable()
export class StorageService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(StorageService.name);
  private timer?: NodeJS.Timeout;

  constructor(
    @InjectRepository(Photo) private readonly photos: Repository<Photo>,
  ) {}

  onApplicationBootstrap() {
    void this.cleanupOrphans();
    this.timer = setInterval(
      () => void this.cleanupOrphans(),
      CLEANUP_EVERY_MS,
    );
    this.timer.unref();
  }

  onApplicationShutdown() {
    clearInterval(this.timer);
  }

  async storePhoto(ownerId: string, buffer: Buffer): Promise<StoredPhoto> {
    let image: Sharp;
    try {
      image = sharp(buffer, { failOn: 'error' }).rotate(); // honour EXIF orientation
      await image.metadata();
    } catch {
      throw new BadRequestException(
        'El archivo no es una imagen válida (usa JPG, PNG o WebP)',
      );
    }

    const [data, thumb, small] = await Promise.all([
      image
        .clone()
        .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer(),
      image
        .clone()
        .resize(400, 400, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 75 })
        .toBuffer(),
      image
        .clone()
        .resize(64, 64, { fit: 'inside' })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true }),
    ]);
    const { identifiers } = await this.photos.insert({ ownerId, data, thumb });
    const id = identifiers[0].id as string;

    const analysis = analyzePixels(
      small.data,
      small.info.width,
      small.info.height,
      small.info.channels,
    );
    return { ...photoUrls(id), analysis };
  }

  async read(id: string, variant: 'data' | 'thumb') {
    const photo = await this.photos
      .createQueryBuilder('p')
      .select(['p.id', 'p.mimeType'])
      .addSelect(`p.${variant}`)
      .where('p.id = :id', { id })
      .getOne();
    if (!photo) throw new NotFoundException('Foto no encontrada');
    return { body: photo[variant], mimeType: photo.mimeType };
  }

  /** Accepts only a photo URL produced by storePhoto for this owner. */
  async assertOwnedUrl(
    ownerId: string,
    url: string,
  ): Promise<{ imageUrl: string; thumbUrl: string }> {
    const id = URL_PATTERN.exec(url)?.[1];
    if (!id || !(await this.photos.existsBy({ id, ownerId }))) {
      throw new BadRequestException('La foto indicada no es válida');
    }
    return photoUrls(id);
  }

  async remove(url: string | null | undefined) {
    const id = url ? URL_PATTERN.exec(url)?.[1] : null;
    if (id) await this.photos.delete({ id });
  }

  /** Deletes photos uploaded more than a day ago that never got attached to a garment. */
  async cleanupOrphans() {
    try {
      const result = await this.photos
        .createQueryBuilder()
        .delete()
        .where(`"createdAt" < now() - interval '1 day'`)
        .andWhere(
          `NOT EXISTS (SELECT 1 FROM garments g WHERE g."imageUrl" = '/api/photos/' || photos.id)`,
        )
        .execute();
      if (result.affected)
        this.logger.log(`Fotos huérfanas eliminadas: ${result.affected}`);
    } catch (error) {
      this.logger.warn(
        `No se pudieron limpiar fotos huérfanas: ${String(error)}`,
      );
    }
  }
}
