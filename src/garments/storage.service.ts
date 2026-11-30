import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import sharp, { type Sharp } from 'sharp';
import { analyzePixels, ColorAnalysis } from './image-analysis.js';

export interface StoredPhoto {
  imageUrl: string;
  thumbUrl: string;
  analysis: ColorAnalysis;
}

const URL_PATTERN = /^\/uploads\/([0-9a-f-]{36})\/([0-9a-f-]{36})\.webp$/;

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  readonly root: string;

  constructor(config: ConfigService) {
    this.root = resolve(config.get('UPLOAD_DIR', 'uploads'));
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

    const id = randomUUID();
    const dir = join(this.root, ownerId);
    await mkdir(dir, { recursive: true });

    const [full, thumb, small] = await Promise.all([
      image
        .clone()
        .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer(),
      image
        .clone()
        .resize(400, 400, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 78 })
        .toBuffer(),
      image
        .clone()
        .resize(64, 64, { fit: 'inside' })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true }),
    ]);
    await Promise.all([
      writeFile(join(dir, `${id}.webp`), full),
      writeFile(join(dir, `${id}_thumb.webp`), thumb),
    ]);

    const analysis = analyzePixels(
      small.data,
      small.info.width,
      small.info.height,
      small.info.channels,
    );
    return {
      imageUrl: `/uploads/${ownerId}/${id}.webp`,
      thumbUrl: `/uploads/${ownerId}/${id}_thumb.webp`,
      analysis,
    };
  }

  /** Accepts only a photo URL produced by storePhoto for this owner. */
  assertOwnedUrl(
    ownerId: string,
    url: string,
  ): { imageUrl: string; thumbUrl: string } {
    const match = URL_PATTERN.exec(url);
    if (!match || match[1] !== ownerId) {
      throw new BadRequestException('La foto indicada no es válida');
    }
    return { imageUrl: url, thumbUrl: url.replace(/\.webp$/, '_thumb.webp') };
  }

  async remove(url: string | null | undefined) {
    const match = url ? URL_PATTERN.exec(url) : null;
    if (!match) return;
    const base = join(this.root, match[1], match[2]);
    for (const file of [`${base}.webp`, `${base}_thumb.webp`]) {
      await unlink(file).catch((e: NodeJS.ErrnoException) => {
        if (e.code !== 'ENOENT')
          this.logger.warn(`No se pudo borrar ${file}: ${e.message}`);
      });
    }
  }
}
