import { ImageStore } from '../image/image.store';
import {
  CATEGORY_TABLE,
  PRODUCT_CATEGORY_TABLE,
} from '../category/category.model';
import { type ProductQuery, parseProductQuery } from './product-query';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager, type SelectQueryBuilder } from 'typeorm';
import {
  ProductSummaryDto,
  ProductDetailDto,
  ProductImageDto,
} from './product.dto';
import {
  IMAGE_TABLE,
  VARIANT_IMAGE_TABLE,
  PRODUCT_TABLE,
  BRAND_TABLE,
  VARIANT_TABLE,
  ATTRIBUTE_TABLE,
  VALUE_TABLE,
  VARIANT_VALUE_TABLE,
  type ProductRow,
  type VariantRow,
} from './product.model';

@Injectable()
export class ProductService {
  constructor(
    private readonly manager: EntityManager,
    private readonly store: ImageStore,
  ) {}

  async listProducts(
    filters: ProductQuery = parseProductQuery({}),
  ): Promise<ProductSummaryDto[]> {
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

    this.selectProducts(query, 'v.id = ' + displayVariant.getQuery());
    if (filters.category) {
      const membership = query
        .subQuery()
        .select('1')
        .from(PRODUCT_CATEGORY_TABLE, 'pc')
        .addFrom(CATEGORY_TABLE, 'c')
        .where('pc.product_id = p.id AND pc.category_id = c.id')
        .andWhere('c.slug = :category')
        .getQuery();
      query.andWhere('EXISTS ' + membership, { category: filters.category });
    }
    if (filters.q) {
      query.andWhere(
        "strpos(lower(p.name || ' ' || b.name), lower(:term)) > 0",
        { term: filters.q },
      );
    }
    if (filters.minPrice)
      query.andWhere('v.price >= :minPrice', { minPrice: filters.minPrice });
    if (filters.maxPrice)
      query.andWhere('v.price <= :maxPrice', { maxPrice: filters.maxPrice });
    if (filters.inStock) query.andWhere('v.stock > 0');
    if (filters.sort === 'featured')
      query.orderBy('p.featured_rank', 'ASC', 'NULLS LAST');
    if (filters.sort === 'price-asc' || filters.sort === 'price-desc')
      query.orderBy('v.price', filters.sort === 'price-asc' ? 'ASC' : 'DESC');
    const rows = await query
      .addOrderBy('p.published_at', 'DESC')
      .addOrderBy('p.slug', 'ASC')
      .offset(filters.offset)
      .limit(filters.limit)
      .getRawMany<ProductRow>();

    return Promise.all(
      rows.map(
        async ({
          images,
          slug,
          name,
          brand,
          price,
          compareAt,
          stock,
          color,
          swatch,
        }) => ({
          image: await this.cover(images),
          slug,
          name,
          brand,
          price,
          compareAt,
          available: stock > 0,
          color,
          swatch,
        }),
      ),
    );
  }

  private selectProducts(
    query: SelectQueryBuilder<object>,
    variantCondition: string,
  ) {
    // Use FROM for qualified tables because TypeORM interprets dotted JOIN names as relations.
    return query
      .select('p.slug', 'slug')
      .addSelect(
        (qb) =>
          qb
            .select(
              "json_agg(json_build_object('key',i.object_key,'alt',i.alt_text) ORDER BY vi.position NULLS LAST, i.position)",
            )
            .from(IMAGE_TABLE, 'i')
            .leftJoin(
              (sub) => sub.select('*').from(VARIANT_IMAGE_TABLE, 'source'),
              'vi',
              'vi.image_id=i.id AND vi.variant_id=v.id',
            )
            .where('i.product_id=p.id'),
        'images',
      )
      .addSelect('p.name', 'name')
      .addSelect('b.name', 'brand')
      .addSelect('CAST(v.price AS text)', 'price')
      .addSelect('CAST(v.compare_at AS text)', 'compareAt')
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
        variantCondition,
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
      .andWhere('p.published_at <= NOW()');
  }

  async detail(slug: string): Promise<ProductDetailDto> {
    const rows = await this.selectProducts(
      this.manager.createQueryBuilder(),
      'v.product_id=p.id AND v.active',
    )
      .addSelect('v.id', 'id')
      .addSelect('v.sku', 'sku')
      .addSelect('p.description', 'description')
      .addSelect('p.care', 'care')
      .addSelect(
        (qb) =>
          qb
            .select('sv.label')
            .from(VARIANT_VALUE_TABLE, 'link')
            .addFrom(ATTRIBUTE_TABLE, 'attr')
            .addFrom(VALUE_TABLE, 'sv')
            .where(
              'link.variant_id=v.id AND attr.id=link.attribute_id AND sv.id=link.value_id',
            )
            .andWhere("attr.code='size'"),
        'size',
      )
      .andWhere('p.slug=:slug', { slug })
      .orderBy('(v.stock > 0)', 'DESC')
      .addOrderBy('v.price', 'ASC')
      .addOrderBy('v.sku', 'ASC')
      .getRawMany<VariantRow>();
    if (!rows.length) throw new NotFoundException('Product unavailable');
    const { name, brand, description, care } = rows[0];
    const keys = new Set(
      rows.flatMap((row) => row.images?.map((i) => i.key) ?? []),
    );
    const hashes = new Map(
      await Promise.all(
        [...keys].map(
          async (key) => [key, await this.store.lookup(key)] as const,
        ),
      ),
    );
    const variants = rows.map(
      ({ id, sku, price, compareAt, stock, color, swatch, size, images }) => ({
        id,
        sku,
        price,
        compareAt,
        available: stock > 0,
        color,
        swatch,
        size,
        images: (images ?? []).flatMap(({ key, alt }) => {
          const hash = hashes.get(key);
          return hash ? [this.image(hash, alt)] : [];
        }),
      }),
    );
    return { slug, name, brand, description, care, variants };
  }

  private image(hash: string, alt: string): ProductImageDto {
    const base = '/api/v1/images/' + hash + '/';
    return {
      alt,
      thumbnail: base + '160.webp',
      card: base + '480.webp',
      large: base + '1200.webp',
    };
  }

  private async cover(images: ProductRow['images']) {
    for (const candidate of images ?? []) {
      const hash = await this.store.lookup(candidate.key);
      if (hash) return this.image(hash, candidate.alt);
    }
    return null;
  }
}
