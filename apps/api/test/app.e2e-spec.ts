import { HttpStatus, INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import { setupE2eApp } from './test-utils';

describe('App (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await setupE2eApp(app);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /health', () => {
    it('returns health status (200 OK or 503 when memory threshold exceeded)', async () => {
      const res = await request(app.getHttpServer()).get('/health');

      expect([HttpStatus.OK, HttpStatus.SERVICE_UNAVAILABLE]).toContain(
        res.status,
      );
      expect(res.body).toHaveProperty('status');
      expect(['ok', 'error']).toContain(res.body.status);
    });
  });
});
