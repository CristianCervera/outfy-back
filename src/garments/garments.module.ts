import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Garment } from './garment.entity.js';
import { GarmentsController } from './garments.controller.js';
import { GarmentsService } from './garments.service.js';
import { Photo } from './photo.entity.js';
import { PhotosController } from './photos.controller.js';
import { StorageService } from './storage.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Garment, Photo])],
  controllers: [GarmentsController, PhotosController],
  providers: [GarmentsService, StorageService],
  exports: [GarmentsService],
})
export class GarmentsModule {}
