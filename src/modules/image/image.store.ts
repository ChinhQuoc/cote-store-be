import { createHash, randomUUID } from 'node:crypto';
import { mkdir, rm, readFile, rename, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

export const widths = [160, 480, 1200] as const;
export type ImageWidth = (typeof widths)[number];
export const digest = (value: string | Buffer) =>
  createHash('sha256').update(value).digest('hex');
export const validDigest = (value: string) => /^[a-f0-9]{64}$/.test(value);

export class ImageStore {
  constructor(
    private readonly root = resolve(
      process.env.COTE_IMAGE_DIR || 'storage/images',
    ),
  ) {}

  private pointer(key: string) {
    return join(this.root, digest(key) + '.ref');
  }

  file(hash: string, width: ImageWidth) {
    if (!validDigest(hash)) throw new Error('Invalid image hash');
    return join(this.root, hash + '-' + width + '.webp');
  }

  async lookup(key: string) {
    try {
      const hash = await readFile(this.pointer(key), 'utf8');
      return validDigest(hash) ? hash : null;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw error;
    }
  }

  async unlinkKey(key: string) {
    await rm(this.pointer(key), { force: true });
  }
  async publish(key: string, hash: string, variants: Map<ImageWidth, Buffer>) {
    await mkdir(this.root, { recursive: true });
    for (const width of widths) {
      const data = variants.get(width);
      if (!data) throw new Error('Missing image size');
      const file = this.file(hash, width);
      const tmp = file + '.' + randomUUID();
      await writeFile(tmp, data);
      await rename(tmp, file);
    }
    const ref = this.pointer(key);
    const pending = ref + '.' + randomUUID();
    await writeFile(pending, hash);
    await rename(pending, ref);
  }
}
