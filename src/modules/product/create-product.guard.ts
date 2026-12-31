import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

const localHosts = ['localhost', '127.0.0.1', '::1'];
const loopback = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];

@Injectable()
export class CreateProductGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>();
    const origin = request.get('origin');
    const port = Number(this.config.get('PORT', 3000));
    const allowedOrigins = [4200, 4300, 4000, port].flatMap((p) => [
      'http://localhost:' + p,
      'http://127.0.0.1:' + p,
    ]);
    if (
      !['development', 'local'].includes(
        this.config.get<string>('NODE_ENV', 'development'),
      ) ||
      this.config.get<string>('DB_NAME', 'ecommerce_dev') !== 'ecommerce_dev' ||
      !localHosts.includes(this.config.get<string>('DB_HOST', 'localhost')) ||
      !loopback.includes(request.socket.remoteAddress ?? '') ||
      !origin ||
      !allowedOrigins.includes(origin)
    ) {
      throw new ForbiddenException(
        'Product creation requires the local DEV storefront',
      );
    }
    return true;
  }
}
