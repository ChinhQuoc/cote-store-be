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
      .overrideProvider(ProductService)
      .useValue({ listProducts: async () => [] })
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

  afterEach(async () => {
    await app.close();
  });
});
