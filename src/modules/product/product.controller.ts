import { ApiTags, ApiOperation, ApiOkResponse } from '@nestjs/swagger';
import { ProductSummaryDto } from './product.dto';
import { Controller, Get } from '@nestjs/common';
import { ProductService } from './product.service';

@ApiTags('Products')
@Controller('api/v1/products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Get()
  @ApiOperation({
    summary: 'List published products',
    description:
      'Shows the lowest-priced active SKU in stock, or the cheapest active SKU when sold out.',
  })
  @ApiOkResponse({ type: ProductSummaryDto, isArray: true })
  list(): Promise<ProductSummaryDto[]> {
    return this.productService.listProducts();
  }
}
