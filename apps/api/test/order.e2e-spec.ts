import { HttpStatus, INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import { setupE2eApp } from './test-utils';

describe('Order (e2e)', () => {
  let app: INestApplication;
  let accessToken: string;
  let tenantId: string;
  let menuItemId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await setupE2eApp(app);

    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@demo.com', password: 'admin123' });

    accessToken = loginRes.body.accessToken;
    tenantId = loginRes.body.user.tenantId;

    const menuRes = await request(app.getHttpServer())
      .get('/menu-items')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('x-tenant-id', tenantId);

    const items = menuRes.body?.data ?? [];
    menuItemId = Array.isArray(items) && items.length > 0 ? items[0].id : null;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /orders', () => {
    it('creates order with valid data', async () => {
      if (!menuItemId) {
        console.warn('Skipping: no menu items in seed');
        return;
      }

      const res = await request(app.getHttpServer())
        .post('/orders')
        .set('Authorization', `Bearer ${accessToken}`)
        .set('x-tenant-id', tenantId)
        .send({
          items: [{ menuItemId, quantity: 1 }],
          customerName: 'E2E Test Customer',
          locale: 'vi',
        })
        .expect(HttpStatus.CREATED);

      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('orderNumber');
      expect(res.body).toHaveProperty('status');
    });

    it('returns 401 without auth', async () => {
      await request(app.getHttpServer())
        .post('/orders')
        .set('x-tenant-id', tenantId)
        .send({
          items: [
            { menuItemId: '00000000-0000-0000-0000-000000000001', quantity: 1 },
          ],
        })
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });
});
