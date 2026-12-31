import type { Response } from 'express';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { ImageStore, widths } from './image.store';
import { importImage } from './image.import';
import { ImageController } from './image.controller';

it('stores shared WebP files and rejects invalid imports and paths', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'cote-image-'));
  try {
    const store = new ImageStore(dir);
    const setHeader = jest.fn();
    const response = { setHeader } as unknown as Response;
    const controller = new ImageController(store);
    const input = await sharp({
      create: { width: 200, height: 300, channels: 3, background: '#dfbead' },
    })
      .png()
      .toBuffer();
    const hash = await importImage(store, 'demo/a', input);
    expect(await importImage(store, 'demo/b', input)).toBe(hash);
    expect(await store.lookup('demo/b')).toBe(hash);
    expect(await store.lookup('unknown')).toBeNull();
    for (const w of widths) {
      expect(
        await sharp(await readFile(store.file(hash, w))).metadata(),
      ).toMatchObject({
        format: 'webp',
        width: w,
        height: (w * 5) / 4,
      });
    }
    await expect(
      controller.read('../secret', '480.webp', response),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      controller.read(hash, '999.webp', response),
    ).rejects.toMatchObject({
      status: 404,
    });
    await expect(
      importImage(store, 'demo/a', Buffer.from('bad')),
    ).rejects.toThrow();
    expect(setHeader).not.toHaveBeenCalled();
    expect(await store.lookup('demo/a')).toBe(hash);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
