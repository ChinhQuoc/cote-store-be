import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { ProductSummaryDto } from './product.dto';
import {
  PRODUCT_TABLE,
  BRAND_TABLE,
  VARIANT_TABLE,
  ATTRIBUTE_TABLE,
  VALUE_TABLE,
  VARIANT_VALUE_TABLE,
  type ProductRow,
} from './product.model';

@Injectable()
export class ProductService {
  constructor(private readonly manager: EntityManager) {}

  async listProducts(): Promise<ProductSummaryDto[]> {
    const query = this.manager.createQueryBuilder();
    const displayVariant = query
      .subQuery()
      .select('sku.id')
      .from(VARIANT_TABLE, 'sku')
      .where('sku.product_id = p.id')
      .andWhere('sku.active')
      .orderBy('(sku.stock > 0)', 'DESC')
      .addOrderBy('sku.price', 'ASC')
      .addOrderBy('sku.sku', 'ASC')
      .limit(1);

    // Use FROM for qualified tables because TypeORM interprets dotted JOIN names as relations.
    const rows = await query
      .select('p.slug', 'slug')
      .addSelect('p.name', 'name')
      .addSelect('b.name', 'brand')
      .addSelect('CAST(v.price AS text)', 'price')
      .addSelect('v.stock', 'stock')
      .addSelect('av.label', 'color')
      .addSelect('av.swatch_hex', 'swatch')
      .from(PRODUCT_TABLE, 'p')
      .innerJoin(
        (qb) => qb.select('*').from(BRAND_TABLE, 'source'),
        'b',
        'b.id = p.brand_id',
      )
      .innerJoin(
        (qb) => qb.select('*').from(VARIANT_TABLE, 'source'),
        'v',
        'v.id = ' + displayVariant.getQuery(),
      )
      .leftJoin(
        (qb) => qb.select('*').from(ATTRIBUTE_TABLE, 'source'),
        'a',
        'a.code = :color',
        { color: 'color' },
      )
      .leftJoin(
        (qb) => qb.select('*').from(VARIANT_VALUE_TABLE, 'source'),
        'va',
        'va.variant_id = v.id AND va.attribute_id = a.id',
      )
      .leftJoin(
        (qb) => qb.select('*').from(VALUE_TABLE, 'source'),
        'av',
        'av.id = va.value_id',
      )
      .where('p.status = :status', { status: 'live' })
      .andWhere('p.published_at <= NOW()')
      .orderBy('p.featured_rank', 'ASC', 'NULLS LAST')
      .addOrderBy('p.published_at', 'DESC')
      .addOrderBy('p.slug', 'ASC')
      .getRawMany<ProductRow>();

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
