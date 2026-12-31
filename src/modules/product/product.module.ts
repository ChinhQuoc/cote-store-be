import { ConfigModule } from '@nestjs/config';
import { CreateProductController } from './create-product.controller';
import { CreateProductService } from './create-product.service';
import { ImageModule } from '../image/image.module';
import { Module } from '@nestjs/common';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';

@Module({
  imports: [ConfigModule, ImageModule],
  controllers: [ProductController, CreateProductController],
  providers: [ProductService, CreateProductService],
})
export class ProductModule {}
