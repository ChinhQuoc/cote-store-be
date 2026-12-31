import { setupSwagger } from './swagger';
import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  app.enableCors({
    origin: [
      'http://localhost:4200',
      'http://localhost:4000',
      'http://127.0.0.1:4200',
      'http://127.0.0.1:4000',
    ],
  });
  if (process.env.NODE_ENV !== 'production') setupSwagger(app);
  await app.listen(Number(process.env.PORT ?? 3000), 'localhost');
}
void bootstrap();
