import { HttpStatus, INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import { setupE2eApp } from './test-utils';

describe('Auth (e2e)', () => {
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

  describe('POST /auth/login', () => {
    it('returns 200 and tokens for valid credentials', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'admin@demo.com', password: 'admin123' })
        .expect(HttpStatus.OK);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('user');
      expect(res.body.user).toHaveProperty('id');
      expect(res.body.user).toHaveProperty('email', 'admin@demo.com');
      expect(res.body.user).toHaveProperty('tenantId');
      expect(res.headers['set-cookie']).toBeDefined();
    });

    it('returns 401 for invalid credentials', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'admin@demo.com', password: 'wrongpassword' })
        .expect(HttpStatus.UNAUTHORIZED);

      expect(res.body).toHaveProperty('messageKey');
    });

    it('returns 400 for invalid body', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'invalid', password: '' })
        .expect(HttpStatus.BAD_REQUEST);
    });
  });

  describe('POST /auth/session', () => {
    it('returns 401 without refresh token', async () => {
      await request(app.getHttpServer())
        .post('/auth/session')
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('POST /auth/logout', () => {
    it('returns 200', async () => {
      await request(app.getHttpServer())
        .post('/auth/logout')
        .expect(HttpStatus.OK);
    });
  });
});
