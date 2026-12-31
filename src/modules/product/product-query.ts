import { BadRequestException } from '@nestjs/common';

export const productSorts = [
  'featured',
  'newest',
  'price-asc',
  'price-desc',
] as const;
export type ProductSort = (typeof productSorts)[number];

export interface ProductQuery {
  minPrice?: string;
  maxPrice?: string;
  category: string;
  q: string;
  sort: ProductSort;
  inStock: boolean;
  limit: number;
  offset: number;
}

function price(value: unknown) {
  if (value === undefined || value === '') return undefined;
  if (typeof value !== 'string' || !/^\d{1,16}(?:\.\d{1,2})?$/.test(value))
    throw new BadRequestException('Invalid price');
  return value;
}

function cents(value: string) {
  const [whole, fraction = ''] = value.split('.');
  return BigInt(whole + fraction.padEnd(2, '0'));
}

function integer(value: unknown, fallback: number, min: number, max: number) {
  if (value === undefined) return fallback;
  if (
    typeof value !== 'string' ||
    !/^\d+$/.test(value) ||
    Number(value) < min ||
    Number(value) > max
  )
    throw new BadRequestException('Invalid pagination');
  return Number(value);
}

export function parseProductQuery(
  params: Record<string, unknown>,
): ProductQuery {
  const {
    category = '',
    q = '',
    sort = 'featured',
    inStock = 'false',
    limit,
    offset,
  } = params;
  if (typeof q !== 'string' || q.length > 100)
    throw new BadRequestException('Invalid search term');
  if (typeof category !== 'string' || category.length > 200)
    throw new BadRequestException('Invalid category');
  const minPrice = price(params.minPrice);
  const maxPrice = price(params.maxPrice);
  if (minPrice && maxPrice && cents(minPrice) > cents(maxPrice))
    throw new BadRequestException('Invalid price range');
  const order = productSorts.find((value) => value === sort);
  if (!order) throw new BadRequestException('Invalid sort');
  if (inStock !== 'true' && inStock !== 'false')
    throw new BadRequestException('Invalid stock filter');
  return {
    category,
    minPrice,
    maxPrice,
    q: q.trim(),
    sort: order,
    inStock: inStock === 'true',
    limit: integer(limit, 100, 1, 100),
    offset: integer(offset, 0, 0, 1000000),
  };
}
