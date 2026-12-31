import { Module } from '@nestjs/common';
import { ImageController } from './image.controller';
import { ImageStore } from './image.store';
@Module({
  controllers: [ImageController],
  providers: [ImageStore],
  exports: [ImageStore],
})
export class ImageModule {}
