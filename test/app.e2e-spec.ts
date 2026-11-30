// Needs a PostgreSQL database configured through .env (see README).
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

process.loadEnvFile?.('.env');

describe('Outfy API (e2e)', () => {
  let app: INestApplication<App>;
  const email = `e2e-${Date.now()}@test.local`;
  let token: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects requests without a token', () =>
    request(app.getHttpServer()).get('/api/garments').expect(401));

  it('registers a user and returns a token', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ name: 'E2E', email, password: 'password123' })
      .expect(201);
    expect(res.body.user.role).toBe('USER');
    token = res.body.accessToken;
  });

  it('refuses a duplicate email with 409', () =>
    request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ name: 'E2E', email, password: 'password123' })
      .expect(409));

  it('keeps admin routes for admins only', () =>
    request(app.getHttpServer())
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${token}`)
      .expect(403));

  it('creates garments and generates an outfit', async () => {
    const auth = { Authorization: `Bearer ${token}` };
    for (const g of [
      { name: 'Camiseta', category: 'tshirt', colorHex: '#ffffff' },
      { name: 'Vaqueros', category: 'jeans', colorHex: '#4a6b8f' },
      { name: 'Zapatillas', category: 'sneakers', colorHex: '#f5f5f5' },
    ]) {
      await request(app.getHttpServer())
        .post('/api/garments')
        .set(auth)
        .send(g)
        .expect(201);
    }
    const res = await request(app.getHttpServer())
      .post('/api/outfits/generate')
      .set(auth)
      .send({ style: 'casual', temperature: 22, count: 1 })
      .expect(200);
    expect(res.body.suggestions[0].garments).toHaveLength(3);
  });
});
