import sharp from 'sharp';
import { readFile, stat } from 'node:fs/promises';
import { digest, ImageStore, widths, type ImageWidth } from './image.store';

const maxBytes = 15 * 1024 * 1024;

export async function importImage(
  store: ImageStore,
  key: string,
  input: Buffer,
) {
  if (!key.trim() || input.length > maxBytes)
    throw new Error('Expected a non-empty key and an image up to 15 MiB');
  const { hash, variants } = await prepareImage(input);
  await store.publish(key, hash, variants);
  return hash;
}

export async function prepareImage(input: Buffer) {
  if (input.length > maxBytes) throw new Error('File too large');
  const image = sharp(input, {
    limitInputPixels: 40_000_000,
    failOn: 'warning',
  });
  const info = await image.metadata();
  if (!['jpeg', 'png', 'webp'].includes(info.format) || (info.pages ?? 1) !== 1)
    throw new Error('Expected a single JPEG, PNG or WebP');
  const variants = new Map<ImageWidth, Buffer>();
  for (const width of widths) {
    const webp = await image
      .clone()
      .rotate()
      .resize(width, (width * 5) / 4, {
        fit: 'contain',
        background: '#f4f3f0',
      })
      .webp({ quality: 82 })
      .toBuffer();
    variants.set(width, webp);
  }
  const hash = digest(Buffer.concat([...variants.values()]));
  return { hash, variants };
}

async function main() {
  const [, , key, path] = process.argv;
  if (!key || !path)
    throw new Error('Usage: npm run image:import -- <object-key> <file>');
  const info = await stat(path);
  if (!info.isFile() || info.size > maxBytes)
    throw new Error('Expected a file up to 15 MiB');
  const hash = await importImage(new ImageStore(), key, await readFile(path));
  console.log('Published /api/v1/images/' + hash + '/480.webp');
}

if (require.main === module)
  void main().catch((error: Error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
