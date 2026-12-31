import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';

const label = z.string().trim().min(1).max(80);
const money = z.string().regex(/^(0|[1-9]\d{0,15})(\.\d{1,2})?$/);
const cents = (amount: string) => {
  const [whole, fraction = ''] = amount.split('.');
  return BigInt(whole + fraction.padEnd(2, '0'));
};
const variant = z
  .strictObject({
    sku: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9][A-Z0-9._-]{0,79}$/),
    color: label.optional(),
    size: label.optional(),
    price: money,
    compareAt: money.optional(),
    stock: z.number().int().min(0).max(2147483647),
  })
  .refine(
    (v) => !v.compareAt || cents(v.compareAt) > cents(v.price),
    'Original price must exceed selling price',
  );

const product = z.strictObject({
  name: z.string().trim().min(1).max(180),
  slug: z
    .string()
    .max(160)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  brand: label,
  category: label,
  description: z.string().trim().max(5000).optional(),
  care: z.string().trim().max(2000).optional(),
  status: z.enum(['live', 'draft']).default('draft'),
  variants: z.array(variant).min(1).max(100),
});
export type CreateProductDto = z.infer<typeof product>;

export function parseProduct(input: unknown) {
  let data: unknown;
  try {
    data = typeof input === 'string' ? JSON.parse(input) : input;
  } catch {
    throw new BadRequestException('Invalid product JSON');
  }
  const result = product.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new BadRequestException(issue.path.join('.') + ': ' + issue.message);
  }
  const rows = result.data.variants;
  const first = rows[0];
  if (
    rows.some((v) => !!v.color !== !!first.color || !!v.size !== !!first.size)
  )
    throw new BadRequestException('Use the same attributes for all variants');
  if (
    new Set(rows.map((v) => v.sku)).size !== rows.length ||
    new Set(
      rows.map((v) =>
        JSON.stringify([v.color?.toLowerCase(), v.size?.toLowerCase()]),
      ),
    ).size !== rows.length
  )
    throw new BadRequestException(
      'Each SKU and color/size combination must be unique',
    );
  return result.data;
}
