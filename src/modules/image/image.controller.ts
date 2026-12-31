import type { Response } from 'express';
import {
  Controller,
  Res,
  Get,
  NotFoundException,
  Param,
  StreamableFile,
} from '@nestjs/common';
import { ApiProduces, ApiTags, ApiOkResponse } from '@nestjs/swagger';
import { readFile } from 'node:fs/promises';
import { ImageStore, validDigest, widths } from './image.store';

@ApiTags('Images')
@Controller('api/v1/images')
export class ImageController {
  constructor(private readonly store: ImageStore) {}
  @Get(':hash/:file')
  @ApiProduces('image/webp')
  @ApiOkResponse({ schema: { type: 'string', format: 'binary' } })
  async read(
    @Param('hash') hash: string,
    @Param('file') file: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const width = widths.find((w) => file === w + '.webp');
    if (!validDigest(hash) || !width) throw new NotFoundException();
    try {
      const data = await readFile(this.store.file(hash, width));
      response.setHeader(
        'Cache-Control',
        'public, max-age=31536000, immutable',
      );
      return new StreamableFile(data, {
        type: 'image/webp',
        length: data.length,
      });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT')
        throw new NotFoundException();
      throw error;
    }
  }
}
