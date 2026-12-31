import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import { CategoryService } from './category.service';
import { CategoryDto } from './category.dto';

@ApiTags('Categories')
@Controller('api/v1/categories')
export class CategoryController {
  constructor(private readonly service: CategoryService) {}
  @Get()
  @ApiOperation({ summary: 'List categories with published products' })
  @ApiOkResponse({ type: CategoryDto, isArray: true })
  list(): Promise<CategoryDto[]> {
    return this.service.listCategories();
  }
}
