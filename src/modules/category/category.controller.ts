import { Controller, Get } from '@nestjs/common';
import { CategoryService } from './category.service';

@Controller('api/v1/products')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Get()
  list() {
    return this.categoryService.listProducts();
  }
}
