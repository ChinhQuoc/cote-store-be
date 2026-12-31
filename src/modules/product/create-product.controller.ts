import {
  Body,
  Controller,
  Post,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiTags, ApiOperation } from '@nestjs/swagger';
import { CreateProductGuard } from './create-product.guard';
import { CreateProductService } from './create-product.service';
import { parseProduct } from './create-product.dto';

@ApiTags('Products')
@Controller('api/v1/admin/products')
export class CreateProductController {
  constructor(private readonly service: CreateProductService) {}
  @Post()
  @UseGuards(CreateProductGuard)
  @UseInterceptors(
    FilesInterceptor('images', 3, {
      limits: {
        files: 3,
        fileSize: 15 * 1024 * 1024,
        fields: 1,
        fieldSize: 128 * 1024,
      },
    }),
  )
  @ApiOperation({ summary: 'Create a local draft or published product' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['product'],
      properties: {
        product: {
          type: 'string',
          example: JSON.stringify({
            name: 'Linen shirt',
            slug: 'linen-shirt',
            brand: 'Vale',
            category: 'Shirts',
            status: 'draft',
            variants: [
              {
                sku: 'LINEN-M',
                color: 'Sand',
                size: 'M',
                price: '65.00',
                stock: 5,
              },
            ],
          }),
        },
        images: {
          type: 'array',
          maxItems: 3,
          items: { type: 'string', format: 'binary' },
        },
      },
    },
  })
  create(
    @Body('product') input: unknown,
    @UploadedFiles() files?: { buffer: Buffer }[],
  ) {
    return this.service.create(
      parseProduct(input),
      (files ?? []).map((file) => file.buffer),
    );
  }
}
