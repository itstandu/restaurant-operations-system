import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { config } from 'dotenv';
import { resolve } from 'path';

import { AppModule } from './app.module';

// Load .env from root directory
config({ path: resolve(__dirname, '../../../.env') });

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable CORS with credentials for cookie support
  app.enableCors({
    origin: process.env.ADMIN_URL || 'http://localhost:3333',
    credentials: true,
  });

  // Enable cookie parser
  app.use(cookieParser());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  const port = process.env.API_PORT || 8080;
  await app.listen(port);
}

void bootstrap();
