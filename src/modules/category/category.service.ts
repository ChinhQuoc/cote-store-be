import { Injectable } from '@nestjs/common';
import { CategoryRepository } from './category.repository';

@Injectable()
export class CategoryService {
  constructor(private readonly repository: CategoryRepository) {}

  async listProducts() {
    const rows = await this.repository.list();
    return rows.map(({ slug, name, brand, price, stock, color, swatch }) => ({
      slug,
      name,
      brand,
      price,
      available: stock > 0,
      color,
      swatch,
    }));
  }
}
