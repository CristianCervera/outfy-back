import { t } from '@nestjs/i18n';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import sharp from 'sharp';
import { DataSource, Repository } from 'typeorm';
import { analyzePixels, ColorAnalysis } from './image-analysis.js';
import { Photo } from './photo.entity.js';
import { segmentGarment } from './segmentation.js';

export interface PhotoUrls {
  imageUrl: string;
  thumbUrl: string;
  cutoutUrl: string | null;
  cutoutThumbUrl: string | null;
}

export interface StoredPhoto extends PhotoUrls {
  analysis: ColorAnalysis;
}

export type PhotoVariant = 'data' | 'thumb' | 'cutout' | 'cutoutThumb';

const URL_PATTERN = /^\/api\/photos\/([0-9a-f-]{36})$/;
const CLEANUP_EVERY_MS = 6 * 3600 * 1000;
const FULL_SIZE = 1200;
const CUTOUT_SIZE = 1000;
const THUMB_SIZE = 400;
/** Working size for background removal: plenty for a clean mask, fast enough on a small server. */
const SEGMENT_SIZE = 360;

export const photoUrls = (id: string, hasCutout: boolean): PhotoUrls => ({
  imageUrl: `/api/photos/${id}`,
  thumbUrl: `/api/photos/${id}/thumb`,
  cutoutUrl: hasCutout ? `/api/photos/${id}/cutout` : null,
  cutoutThumbUrl: hasCutout ? `/api/photos/${id}/cutout/thumb` : null,
});

interface Processed {
  data: Buffer;
  thumb: Buffer;
  cutout: Buffer | null;
  cutoutThumb: Buffer | null;
  analysis: ColorAnalysis;
}

/**
 * Turns an uploaded photo into the stored variants: the photo itself, its
 * thumbnail and, when the garment can be told apart from the background, a
 * "product shot" with the background removed (transparent WebP, cropped to
 * the garment). Colours are measured on the garment's pixels only.
 */
export async function processPhoto(buffer: Buffer): Promise<Processed> {
  const base = sharp(buffer, { failOn: 'error' }).rotate(); // honour EXIF orientation
  const full = await base
    .clone()
    .resize(FULL_SIZE, FULL_SIZE, { fit: 'inside', withoutEnlargement: true })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = full.info;
  const rawFull = () =>
    sharp(full.data, { raw: { width, height, channels: 3 } });

  const [data, thumb, small] = await Promise.all([
    rawFull().webp({ quality: 80 }).toBuffer(),
    rawFull()
      .resize(THUMB_SIZE, THUMB_SIZE, { fit: 'inside' })
      .webp({ quality: 75 })
      .toBuffer(),
    rawFull()
      .resize(SEGMENT_SIZE, SEGMENT_SIZE, { fit: 'inside' })
      .raw()
      .toBuffer({ resolveWithObject: true }),
  ]);

  const seg = segmentGarment(
    small.data,
    small.info.width,
    small.info.height,
    small.info.channels,
  );
  if (!seg) {
    const tiny = await rawFull()
      .resize(128, 128, { fit: 'inside' })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    return {
      data,
      thumb,
      cutout: null,
      cutoutThumb: null,
      analysis: analyzePixels(tiny.data, tiny.info.width, tiny.info.height, 4),
    };
  }

  // Mask at full size with a soft, anti-aliased edge. sharp may hand back more
  // than one channel for a single-channel input, so read it by its real stride.
  const alpha = await sharp(Buffer.from(seg.mask), {
    raw: { width: seg.width, height: seg.height, channels: 1 },
  })
    // Smooth the low-resolution mask first so enlarging it gives clean curves, not steps.
    .blur(1)
    .resize(width, height, { fit: 'fill', kernel: 'cubic' })
    // Re-sharpen the soft edge, slightly inwards so no halo of the background is left.
    .linear(2.2, -150)
    .blur(0.6)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const alphaStride = alpha.info.channels;

  // Crop around the garment with a little breathing room.
  const sx = width / seg.width;
  const sy = height / seg.height;
  const pad = Math.round(
    Math.max(seg.box.width * sx, seg.box.height * sy) * 0.04,
  );
  const left = Math.max(0, Math.floor(seg.box.left * sx) - pad);
  const top = Math.max(0, Math.floor(seg.box.top * sy) - pad);
  const cropW = Math.min(width - left, Math.ceil(seg.box.width * sx) + pad * 2);
  const cropH = Math.min(
    height - top,
    Math.ceil(seg.box.height * sy) + pad * 2,
  );

  // Cropped RGBA pixels: colour from the photo, transparency from the mask.
  const rgba = Buffer.alloc(cropW * cropH * 4);
  for (let y = 0; y < cropH; y++) {
    for (let x = 0; x < cropW; x++) {
      const src = (top + y) * width + (left + x);
      const dst = (y * cropW + x) * 4;
      rgba[dst] = full.data[src * 3];
      rgba[dst + 1] = full.data[src * 3 + 1];
      rgba[dst + 2] = full.data[src * 3 + 2];
      rgba[dst + 3] = alpha.data[src * alphaStride];
    }
  }
  const cut = () =>
    sharp(rgba, { raw: { width: cropW, height: cropH, channels: 4 } });

  const [cutout, cutoutThumb, tiny] = await Promise.all([
    cut()
      .resize(CUTOUT_SIZE, CUTOUT_SIZE, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: 85, alphaQuality: 90 })
      .toBuffer(),
    cut()
      .resize(THUMB_SIZE, THUMB_SIZE, { fit: 'inside' })
      .webp({ quality: 80, alphaQuality: 85 })
      .toBuffer(),
    cut()
      .resize(128, 128, { fit: 'inside' })
      .raw()
      .toBuffer({ resolveWithObject: true }),
  ]);
  // Transparent pixels are skipped, so the colours come from the garment alone.
  const analysis = analyzePixels(
    tiny.data,
    tiny.info.width,
    tiny.info.height,
    4,
  );
  return { data, thumb, cutout, cutoutThumb, analysis };
}

@Injectable()
export class StorageService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(StorageService.name);
  private timer?: NodeJS.Timeout;
  private stopped = false;

  constructor(
    @InjectRepository(Photo) private readonly photos: Repository<Photo>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  onApplicationBootstrap() {
    void this.cleanupOrphans();
    this.timer = setInterval(
      () => void this.cleanupOrphans(),
      CLEANUP_EVERY_MS,
    );
    this.timer.unref();
    // Photos uploaded before background removal existed get their cut-out now.
    setTimeout(() => void this.backfillCutouts(), 5000).unref();
  }

  onApplicationShutdown() {
    this.stopped = true;
    clearInterval(this.timer);
  }

  async storePhoto(ownerId: string, buffer: Buffer): Promise<StoredPhoto> {
    let processed: Processed;
    try {
      processed = await processPhoto(buffer);
    } catch {
      throw new BadRequestException(t('errors.invalidImage'));
    }
    const { analysis, ...variants } = processed;
    const { identifiers } = await this.photos.insert({
      ownerId,
      ...variants,
      hasCutout: !!variants.cutout,
      cutoutProcessed: true,
    });
    const id = identifiers[0].id as string;
    return { ...photoUrls(id, !!variants.cutout), analysis };
  }

  async read(id: string, variant: PhotoVariant) {
    const photo = await this.photos
      .createQueryBuilder('p')
      .select(['p.id', 'p.mimeType'])
      .addSelect(`p.${variant}`)
      .where('p.id = :id', { id })
      .getOne();
    const body = photo?.[variant];
    if (!body) throw new NotFoundException(t('errors.photoNotFound'));
    return { body, mimeType: photo.mimeType };
  }

  /** Accepts only a photo URL produced by storePhoto for this owner. */
  async assertOwnedUrl(ownerId: string, url: string): Promise<PhotoUrls> {
    const id = URL_PATTERN.exec(url)?.[1];
    const photo = id
      ? await this.photos.findOne({
          where: { id, ownerId },
          select: { id: true, hasCutout: true },
        })
      : null;
    if (!photo) throw new BadRequestException(t('errors.invalidPhoto'));
    return photoUrls(photo.id, photo.hasCutout);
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

  /**
   * Removes the background of photos stored before cut-outs existed, one at a
   * time, and points their garments at the result.
   */
  async backfillCutouts() {
    let done = 0;
    try {
      while (!this.stopped) {
        const photo = await this.photos.findOne({
          where: { cutoutProcessed: false },
          select: { id: true, data: true },
          order: { createdAt: 'ASC' },
        });
        if (!photo) break;
        let cutout: Buffer | null = null;
        let cutoutThumb: Buffer | null = null;
        try {
          ({ cutout, cutoutThumb } = await processPhoto(photo.data));
        } catch (error) {
          this.logger.warn(
            `No se pudo recortar la foto ${photo.id}: ${String(error)}`,
          );
        }
        await this.photos.update(
          { id: photo.id },
          { cutout, cutoutThumb, hasCutout: !!cutout, cutoutProcessed: true },
        );
        if (cutout) {
          const urls = photoUrls(photo.id, true);
          await this.dataSource
            .createQueryBuilder()
            .update('garments')
            .set({
              cutoutUrl: urls.cutoutUrl,
              cutoutThumbUrl: urls.cutoutThumbUrl,
            })
            .where('"imageUrl" = :url', { url: urls.imageUrl })
            .execute();
        }
        done++;
      }
      if (done)
        this.logger.log(`Fondos eliminados en ${done} fotos existentes`);
    } catch (error) {
      this.logger.warn(
        `Recorte de fotos existentes interrumpido: ${String(error)}`,
      );
    }
  }
}
