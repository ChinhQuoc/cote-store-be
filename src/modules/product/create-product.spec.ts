import {
  BadRequestException,
  ForbiddenException,
  type ExecutionContext,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CreateProductGuard } from './create-product.guard';
import { parseProduct } from './create-product.dto';

const variant = { sku: 'coat-s', size: 'S', stock: 3, price: '100.00' };
const product = {
  name: 'Coat',
  slug: 'coat',
  brand: 'Vale',
  category: 'Outerwear',
  variants: [variant],
};
it('normalizes SKUs and defaults to draft', () => {
  expect(parseProduct(JSON.stringify(product))).toMatchObject({
    status: 'draft',
    variants: [{ sku: 'COAT-S' }],
  });
});
it.each([
  [{ ...variant, compareAt: '99.99' }],
  [{ ...variant, stock: -1 }],
  [{ ...variant, price: '1.123' }],
  [variant, { ...variant, sku: 'COAT-S', size: 'M' }],
  [variant, { ...variant, sku: 'coat-m' }],
  [variant, { ...variant, sku: 'coat-m', color: 'Ink' }],
])('rejects invalid variant inputs %j', (...variants) => {
  expect(() => parseProduct({ ...product, variants })).toThrow(
    BadRequestException,
  );
});

it.each([
  [
    'development',
    'ecommerce_dev',
    'localhost',
    '127.0.0.1',
    'http://localhost:4200',
    true,
  ],
  [
    'development',
    'ecommerce_dev',
    'localhost',
    '::1',
    'http://localhost:3000',
    true,
  ],
  [
    'production',
    'ecommerce_dev',
    'localhost',
    '::1',
    'http://localhost:4200',
    false,
  ],
  [
    'development',
    'ecommerce_qa',
    'localhost',
    '::1',
    'http://localhost:4200',
    false,
  ],
  [
    'development',
    'ecommerce_dev',
    'remote',
    '::1',
    'http://localhost:4200',
    false,
  ],
  [
    'development',
    'ecommerce_dev',
    'localhost',
    '192.0.2.1',
    'http://localhost:4200',
    false,
  ],
  [
    'development',
    'ecommerce_dev',
    'localhost',
    '::1',
    'https://other.example',
    false,
  ],
  ['development', 'ecommerce_dev', 'localhost', '::1', '', false],
] as const)(
  'checks local creation %s %s %s %s %s',
  (env, db, host, address, origin, allowed) => {
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({
          socket: { remoteAddress: address },
          get: () => origin,
        }),
      }),
    } as unknown as ExecutionContext;
    const config = new ConfigService({
      NODE_ENV: env,
      DB_NAME: db,
      DB_HOST: host,
      PORT: 3000,
    });
    const guard = new CreateProductGuard(config);
    if (allowed) expect(guard.canActivate(ctx)).toBe(true);
    else expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  },
);
