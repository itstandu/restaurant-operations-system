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
    const mib = 1024 * 1024;

    async function getHealth(heapUsed: number, rss: number) {
      // Keep the real Terminus checks without depending on Jest's memory footprint.
      const usage = process.memoryUsage();
      const memoryUsage = jest.spyOn(process, 'memoryUsage').mockReturnValue({
        ...usage,
        heapUsed: heapUsed * mib,
        rss: rss * mib,
      });

      try {
        return await request(app.getHttpServer()).get('/health');
      } finally {
        memoryUsage.mockRestore();
      }
    }

    it('returns 200 with healthy database and memory indicators', async () => {
      const res = await getHealth(128, 256);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body).toMatchObject({
        status: 'ok',
        details: {
          database: { status: 'up' },
          memory_heap: { status: 'up' },
          memory_rss: { status: 'up' },
        },
      });
    });

    it.each<[string, number, number]>([
      ['heap', 300, 400],
      ['RSS', 128, 600],
    ])(
      'returns the standard 503 error when %s exceeds its limit',
      async (_indicator, heapUsed, rss) => {
        const res = await getHealth(heapUsed, rss);

        expect(res.status).toBe(HttpStatus.SERVICE_UNAVAILABLE);
        expect(res.body).toMatchObject({
          success: false,
          messageKey: 'COMMON.INTERNAL_SERVER_ERROR',
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          path: '/health',
        });
      },
    );
  });
});
