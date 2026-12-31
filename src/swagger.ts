import { ImageModule } from './modules/image/image.module';
import { CategoryModule } from './modules/category/category.module';
import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ProductModule } from './modules/product/product.module';

export function setupSwagger(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('CÔTE Store API')
    .setVersion('1.0')
    .build();
  const document = SwaggerModule.createDocument(app, config, {
    include: [ProductModule, CategoryModule, ImageModule],
  });
  SwaggerModule.setup('api/docs', app, document);
}
