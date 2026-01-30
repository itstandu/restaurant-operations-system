import { NestFactory } from '@nestjs/core';
import { config } from 'dotenv';
import { resolve } from 'path';

import { AppModule } from './app.module';

// Load .env from root directory
config({ path: resolve(__dirname, '../../../.env') });

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  const port = process.env.API_PORT || 8080;
  await app.listen(port);
}

void bootstrap();
