import { ImageStore } from '../image/image.store';
import { DataSource } from 'typeorm';
import { ProductService } from './product.service';

describe('ProductService', () => {
  it('maps stock to availability and preserves nullable colors and decimal prices', async () => {
    const db = new DataSource({ type: 'postgres' });
    const query = db.manager.createQueryBuilder();
    const product = {
      slug: 'coat',
      name: 'Coat',
      brand: 'Vale',
      price: '120.00',
      compareAt: '155.00',
      color: null,
      swatch: null,
    };
    jest.spyOn(db.manager, 'createQueryBuilder').mockReturnValueOnce(query);
    jest.spyOn(query, 'getRawMany').mockResolvedValue([
      { ...product, stock: 3 },
      { ...product, slug: 'shirt', stock: 0 },
    ]);

    await expect(
      new ProductService(db.manager, new ImageStore()).listProducts(),
    ).resolves.toEqual([
      { ...product, image: null, available: true },
      { ...product, slug: 'shirt', image: null, available: false },
    ]);
  });
});
