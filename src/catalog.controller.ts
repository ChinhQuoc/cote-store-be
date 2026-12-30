import { Controller, Get } from '@nestjs/common';
import { DataSource } from 'typeorm';

interface CatalogItem {
  slug: string;
  name: string;
  brand: string;
  price: string;
  available: boolean;
  color: string | null;
  swatch: string | null;
}

@Controller('api/v1/products')
export class CatalogController {
  constructor(private readonly db: DataSource) {}

  @Get()
  list(): Promise<CatalogItem[]> {
    return this.db.query<CatalogItem[]>(`
      SELECT p.slug, p.name, b.name AS brand, v.price::text AS price,
             v.stock > 0 AS available, color.label AS color, color.swatch_hex AS swatch
      FROM app.products p
      JOIN app.brands b ON b.id = p.brand_id
      JOIN LATERAL (
        SELECT id, price, stock FROM app.product_variants
        WHERE product_id = p.id AND active
        ORDER BY (stock > 0) DESC, price, sku
        LIMIT 1
      ) v ON true
      LEFT JOIN LATERAL (
        SELECT av.label, av.swatch_hex FROM app.variant_attribute_values va
        JOIN app.attributes a ON a.id = va.attribute_id
        JOIN app.attribute_values av ON av.id = va.value_id
        WHERE va.variant_id = v.id AND a.code = 'color'
      ) color ON true
      WHERE p.status = 'live' AND p.published_at <= now()
      ORDER BY p.featured_rank NULLS LAST, p.published_at DESC, p.slug
    `);
  }
}
