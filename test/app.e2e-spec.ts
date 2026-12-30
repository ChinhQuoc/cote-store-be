import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  const rows: unknown[] = [];
  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ConfigService)
      .useValue({ get: () => undefined, getOrThrow: () => 'unused' })
      .overrideProvider(DataSource)
      .useValue({ query: async () => rows })
      .compile();

    app = moduleFixture.createNestApplication();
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

  it('exposes availability without disclosing inventory', async () => {
    const product = {
      slug: 'coat',
      name: 'Coat',
      brand: 'Vale',
      price: '120.00',
      color: null,
      swatch: null,
    };
    rows.push(
      { ...product, stock: 3 },
      { ...product, slug: 'shirt', stock: 0 },
    );
    await request(app.getHttpServer())
      .get('/api/v1/products')
      .expect(200, [
        { ...product, available: true },
        { ...product, slug: 'shirt', available: false },
      ]);
  });

  afterEach(async () => {
    rows.length = 0;
    await app.close();
  });
});
