import { parseProductQuery, productSorts } from './product-query';
import {
  ApiNotFoundResponse,
  ApiQuery,
  ApiTags,
  ApiOperation,
  ApiOkResponse,
} from '@nestjs/swagger';
import { ProductSummaryDto, ProductDetailDto } from './product.dto';
import { Controller, Get, Query, Param } from '@nestjs/common';
import { ProductService } from './product.service';

@ApiTags('Products')
@Controller('api/v1/products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Get(':slug')
  @ApiOperation({
    summary: 'Get a published product and its active SKUs, preferred SKU first',
  })
  @ApiOkResponse({ type: ProductDetailDto })
  @ApiNotFoundResponse({ description: 'Product unavailable' })
  detail(@Param('slug') slug: string): Promise<ProductDetailDto> {
    return this.productService.detail(slug);
  }

  @Get()
  @ApiOperation({
    summary: 'List published products',
    description:
      'Shows the lowest-priced active SKU in stock, or the cheapest active SKU when sold out.',
  })
  @ApiQuery({
    name: 'minPrice',
    required: false,
    type: String,
    description: 'Minimum displayed SKU price, inclusive',
  })
  @ApiQuery({
    name: 'maxPrice',
    required: false,
    type: String,
    description: 'Maximum displayed SKU price, inclusive',
  })
  @ApiOkResponse({ type: ProductSummaryDto, isArray: true })
  @ApiQuery({
    name: 'category',
    required: false,
    type: String,
    description: 'Exact category slug',
  })
  @ApiQuery({ name: 'q', required: false, type: String, maxLength: 100 })
  @ApiQuery({ name: 'sort', required: false, enum: [...productSorts] })
  @ApiQuery({ name: 'inStock', required: false, type: Boolean })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    minimum: 1,
    maximum: 100,
    example: 12,
  })
  @ApiQuery({
    name: 'offset',
    required: false,
    type: Number,
    minimum: 0,
    maximum: 1000000,
  })
  list(
    @Query() params: Record<string, unknown> = {},
  ): Promise<ProductSummaryDto[]> {
    return this.productService.listProducts(parseProductQuery(params));
  }
}
