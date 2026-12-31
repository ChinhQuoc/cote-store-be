import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { CATEGORY_TABLE, PRODUCT_CATEGORY_TABLE } from './category.model';
import { PRODUCT_TABLE, VARIANT_TABLE } from '../product/product.model';
import { CategoryDto } from './category.dto';

@Injectable()
export class CategoryService {
  constructor(private readonly manager: EntityManager) {}
  listCategories(): Promise<CategoryDto[]> {
    const query = this.manager.createQueryBuilder();
    const published = query
      .subQuery()
      .select('1')
      .from(PRODUCT_CATEGORY_TABLE, 'pc')
      .addFrom(PRODUCT_TABLE, 'p')
      .addFrom(VARIANT_TABLE, 'v')
      .where('pc.category_id = c.id')
      .andWhere('p.id = pc.product_id AND v.product_id = p.id')
      .andWhere('p.status = :status AND p.published_at <= NOW() AND v.active')
      .getQuery();
    return query
      .select('c.slug', 'slug')
      .addSelect('c.name', 'name')
      .from(CATEGORY_TABLE, 'c')
      .where('EXISTS ' + published, { status: 'live' })
      .orderBy('c.position', 'ASC')
      .addOrderBy('c.name', 'ASC')
      .addOrderBy('c.slug', 'ASC')
      .getRawMany<CategoryDto>();
  }
}
