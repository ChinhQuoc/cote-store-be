import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { EntityManager, QueryFailedError } from 'typeorm';
import { ImageStore, digest } from '../image/image.store';
import { prepareImage } from '../image/image.import';
import {
  CATEGORY_TABLE,
  PRODUCT_CATEGORY_TABLE,
} from '../category/category.model';
import {
  PRODUCT_TABLE,
  BRAND_TABLE,
  VARIANT_TABLE,
  IMAGE_TABLE,
  ATTRIBUTE_TABLE,
  VALUE_TABLE,
  VARIANT_VALUE_TABLE,
  INVENTORY_TABLE,
} from './product.model';
import type { CreateProductDto } from './create-product.dto';

function code(label: string) {
  return (
    label
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || digest(label).slice(0, 16)
  );
}

@Injectable()
export class CreateProductService {
  constructor(
    private readonly manager: EntityManager,
    private readonly images: ImageStore,
  ) {}

  async create(dto: CreateProductDto, files: Buffer[]) {
    if (dto.status === 'live' && !files.length)
      throw new BadRequestException('Add at least one image to publish');
    const id = randomUUID();
    const keys: string[] = [];
    try {
      for (const file of files) {
        const output = await prepareImage(file).catch(() => {
          throw new BadRequestException(
            'Use a valid single-frame JPEG, PNG or WebP up to 40 megapixels',
          );
        });
        const key = 'products/' + id + '/' + keys.length;
        await this.images.publish(key, output.hash, output.variants);
        keys.push(key);
      }
      return await this.manager.transaction(async (manager) => {
        // Only this guarded operation opts out of the connection default.
        await manager.query('SET TRANSACTION READ WRITE');
        const brand = await this.reference(manager, BRAND_TABLE, dto.brand);
        const category = await this.reference(
          manager,
          CATEGORY_TABLE,
          dto.category,
        );
        await manager.insert(PRODUCT_TABLE, {
          id,
          brand_id: brand,
          name: dto.name,
          slug: dto.slug,
          description: dto.description || null,
          care: dto.care || null,
          status: dto.status,
          published_at:
            dto.status === 'live' ? () => 'CURRENT_TIMESTAMP' : null,
        });
        await manager.insert(PRODUCT_CATEGORY_TABLE, {
          product_id: id,
          category_id: category,
          is_primary: true,
        });
        if (keys.length)
          await this.insertRows(
            manager,
            IMAGE_TABLE,
            keys.map((key, position) => ({
              product_id: id,
              object_key: key,
              position,
              alt_text: dto.name + ' view ' + (position + 1),
            })),
          );
        await this.variants(manager, id, dto.variants);
        return {
          id,
          slug: dto.slug,
          status: dto.status,
          variantCount: dto.variants.length,
        };
      });
    } catch (error) {
      await Promise.allSettled(keys.map((key) => this.images.unlinkKey(key)));
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === '23505'
      )
        throw new ConflictException(
          'Product slug, SKU or option combination already exists',
        );
      throw error;
    }
  }

  // TypeORM needs an explicit column list for multi-row inserts without entity metadata.
  private async insertRows(
    manager: EntityManager,
    table: string,
    rows: Record<string, string | number | null>[],
  ) {
    await manager
      .createQueryBuilder()
      .insert()
      .into(table, Object.keys(rows[0]))
      .values(rows)
      .execute();
  }

  private async reference(manager: EntityManager, table: string, name: string) {
    const existing = await manager
      .createQueryBuilder()
      .select('r.id', 'id')
      .from(table, 'r')
      .where('lower(r.name)=lower(:name)', { name })
      .limit(2)
      .getRawMany<{ id: string }>();
    if (existing.length > 1)
      throw new ConflictException('Category name is ambiguous');
    if (existing.length) return existing[0].id;
    const id = randomUUID();
    await manager.insert(table, { id, name, slug: code(name) });
    return id;
  }

  private async variants(
    manager: EntityManager,
    productId: string,
    rows: CreateProductDto['variants'],
  ) {
    const options = new Map<
      string,
      { attribute_id: string; value_id: string }
    >();
    for (const kind of ['color', 'size'] as const) {
      const labels = new Set(
        rows
          .map((row) => row[kind])
          .filter((value): value is string => !!value),
      );
      if (!labels.size) continue;
      await manager
        .createQueryBuilder()
        .insert()
        .into(ATTRIBUTE_TABLE)
        .values({ code: kind, name: kind === 'size' ? 'Size' : 'Color' })
        .orIgnore()
        .execute();
      const attr = await manager
        .createQueryBuilder()
        .select('a.id', 'id')
        .from(ATTRIBUTE_TABLE, 'a')
        .where('a.code=:kind', { kind })
        .getRawOne<{ id: string }>();
      if (!attr) throw new ConflictException('Missing attribute');
      for (const label of labels) {
        const valueCode = code(label);
        await manager
          .createQueryBuilder()
          .insert()
          .into(VALUE_TABLE)
          .values({ attribute_id: attr.id, code: valueCode, label })
          .orIgnore()
          .execute();
        const value = await manager
          .createQueryBuilder()
          .select('v.id', 'id')
          .addSelect('v.label', 'label')
          .from(VALUE_TABLE, 'v')
          .where('v.attribute_id=:id AND v.code=:valueCode', {
            id: attr.id,
            valueCode,
          })
          .getRawOne<{ id: string; label: string }>();
        if (!value || value.label.toLowerCase() !== label.toLowerCase())
          throw new ConflictException('Option code already used: ' + valueCode);
        options.set(kind + ':' + label, {
          attribute_id: attr.id,
          value_id: value.id,
        });
      }
    }
    const variants = rows.map((row) => {
      const id = randomUUID();
      const values = (['color', 'size'] as const)
        .flatMap((kind) =>
          row[kind]
            ? [{ variant_id: id, ...options.get(kind + ':' + row[kind])! }]
            : [],
        )
        .sort((a, b) => (a.attribute_id < b.attribute_id ? -1 : 1));
      return {
        values,
        record: {
          id,
          product_id: productId,
          sku: row.sku,
          price: row.price,
          stock: row.stock,
          compare_at: row.compareAt ?? null,
          option_key: values
            .map((v) => v.attribute_id + '=' + v.value_id)
            .join(','),
        },
      };
    });
    await this.insertRows(
      manager,
      VARIANT_TABLE,
      variants.map((v) => v.record),
    );
    const links = variants.flatMap((v) => v.values);
    if (links.length)
      await this.insertRows(manager, VARIANT_VALUE_TABLE, links);
    const receipts = variants
      .filter((v) => v.record.stock > 0)
      .map(({ record }) => ({
        variant_id: record.id,
        kind: 'receipt',
        delta: record.stock,
      }));
    if (receipts.length)
      await this.insertRows(manager, INVENTORY_TABLE, receipts);
  }
}
