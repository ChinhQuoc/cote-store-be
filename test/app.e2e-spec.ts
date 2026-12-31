import { CategoryService } from '../src/modules/category/category.service';
import { ProductService } from '../src/modules/product/product.service';
import { setupSwagger } from '../src/swagger';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ConfigService)
      .useValue({ get: () => undefined, getOrThrow: () => 'unused' })
      .overrideProvider(DataSource)
      .useValue(new DataSource({ type: 'postgres' }))
      .overrideProvider(CategoryService)
      .useValue({
        listCategories: async () => [{ slug: 'shirts', name: 'Shirts' }],
      })
      .overrideProvider(ProductService)
      .useValue({
        listProducts: async () => [],
        detail: async (slug: string) => ({ slug }),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    setupSwagger(app);
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('returns an empty catalog', () =>
    request(app.getHttpServer()).get('/api/v1/products').expect(200, []));

  it('serves Swagger UI and the product array schema', async () => {
    await request(app.getHttpServer())
      .get('/api/docs')
      .expect(200, /Swagger UI/i);
    const response = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);
    expect(
      response.body.paths['/api/v1/products'].get.responses['200'].content[
        'application/json'
      ].schema,
    ).toMatchObject({
      type: 'array',
      items: { $ref: '#/components/schemas/ProductSummaryDto' },
    });
    expect(
      response.body.components.schemas.ProductSummaryDto.properties,
    ).not.toHaveProperty('stock');
  });

  it('lists categories', () =>
    request(app.getHttpServer())
      .get('/api/v1/categories')
      .expect(200, [{ slug: 'shirts', name: 'Shirts' }]));
  it('passes the product slug to the detail service', () =>
    request(app.getHttpServer())
      .get('/api/v1/products/arles-shirt')
      .expect(200, { slug: 'arles-shirt' }));
  it.each([
    'category=a&category=b',
    'minPrice=-1',
    'maxPrice=1.123',
    'minPrice=25.01&maxPrice=25',
    'minPrice=0&minPrice=1',
    'limit=0',
    'limit=101',
    'offset=-1',
    'sort=invalid',
    'inStock=yes',
    'q=a&q=b',
  ])('rejects invalid product query %s', (params) =>
    request(app.getHttpServer())
      .get('/api/v1/products?' + params)
      .expect(400),
  );

  afterEach(async () => {
    await app.close();
  });
});
