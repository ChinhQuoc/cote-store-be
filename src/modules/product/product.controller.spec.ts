import { Test } from '@nestjs/testing';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';

describe('ProductController', () => {
  it('returns the products supplied by the service', async () => {
    const items = [
      {
        slug: 'coat',
        name: 'Coat',
        brand: 'Vale',
        price: '120.00',
        color: null,
        swatch: null,
        available: true,
      },
    ];
    const module = await Test.createTestingModule({
      controllers: [ProductController],
      providers: [
        {
          provide: ProductService,
          useValue: { listProducts: async () => items },
        },
      ],
    }).compile();
    await expect(module.get(ProductController).list()).resolves.toEqual(items);
    await module.close();
  });
});
