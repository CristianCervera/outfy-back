import {
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  StreamableFile,
} from '@nestjs/common';
import { Public } from '../common/decorators.js';
import { StorageService } from './storage.service.js';

/**
 * Serves garment photos. Public so that <img> tags can load them: the ids are
 * random UUIDs only handed out to their owner.
 */
@Public()
@Controller('photos')
export class PhotosController {
  constructor(private readonly storage: StorageService) {}

  @Get(':id')
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  async full(@Param('id', ParseUUIDPipe) id: string) {
    const { body, mimeType } = await this.storage.read(id, 'data');
    return new StreamableFile(body, { type: mimeType });
  }

  @Get(':id/cutout')
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  async cutout(@Param('id', ParseUUIDPipe) id: string) {
    const { body, mimeType } = await this.storage.read(id, 'cutout');
    return new StreamableFile(body, { type: mimeType });
  }

  @Get(':id/cutout/thumb')
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  async cutoutThumb(@Param('id', ParseUUIDPipe) id: string) {
    const { body, mimeType } = await this.storage.read(id, 'cutoutThumb');
    return new StreamableFile(body, { type: mimeType });
  }

  @Get(':id/thumb')
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  async thumb(@Param('id', ParseUUIDPipe) id: string) {
    const { body, mimeType } = await this.storage.read(id, 'thumb');
    return new StreamableFile(body, { type: mimeType });
  }
}
