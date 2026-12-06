// Needs a PostgreSQL database configured through .env (see README).
import { INestApplication } from '@nestjs/common';
import { I18nValidationPipe } from '@nestjs/i18n';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import sharp from 'sharp';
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
      new I18nValidationPipe({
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

  it('stores a photo in the database and serves it', async () => {
    const auth = { Authorization: `Bearer ${token}` };
    const jpg = await sharp({
      create: { width: 200, height: 260, channels: 3, background: '#7b2234' },
    })
      .jpeg()
      .toBuffer();
    const up = await request(app.getHttpServer())
      .post('/api/garments/photo')
      .set(auth)
      .attach('image', jpg, 'photo.jpg')
      .expect(201);
    expect(up.body.imageUrl).toMatch(/^\/api\/photos\/[0-9a-f-]{36}$/);
    expect(up.body.analysis.primaryName).toBe('Burdeos');

    const img = await request(app.getHttpServer())
      .get(up.body.thumbUrl)
      .expect(200);
    expect(img.headers['content-type']).toBe('image/webp');

    await request(app.getHttpServer())
      .post('/api/garments')
      .set(auth)
      .send({
        name: 'Jersey',
        category: 'sweater',
        colorHex: '#7b2234',
        imageUrl: up.body.imageUrl,
      })
      .expect(201);
  });

  it('rejects photos that belong to someone else', () =>
    request(app.getHttpServer())
      .post('/api/garments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'X',
        category: 'tshirt',
        colorHex: '#ffffff',
        imageUrl: '/api/photos/00000000-0000-4000-8000-000000000000',
      })
      .expect(400));

  it('reports health', () =>
    request(app.getHttpServer())
      .get('/api/health')
      .expect(200, { status: 'ok' }));

  describe('languages', () => {
    it('labels categories in the requested language', async () => {
      const en = await request(app.getHttpServer())
        .get('/api/garments/catalog')
        .set('Accept-Language', 'en-GB,en;q=0.9')
        .expect(200);
      const es = await request(app.getHttpServer())
        .get('/api/garments/catalog')
        .set('Accept-Language', 'es-ES')
        .expect(200);
      expect(
        en.body.categories.find((c: { code: string }) => c.code === 'tshirt')
          .label,
      ).toBe('T-shirt');
      expect(
        es.body.categories.find((c: { code: string }) => c.code === 'tshirt')
          .label,
      ).toBe('Camiseta');
      expect(en.headers['content-language']).toBe('en');
    });

    it('translates errors and validation messages', async () => {
      const wrong = await request(app.getHttpServer())
        .post('/api/auth/login')
        .set('Accept-Language', 'en')
        .send({ email: 'nobody@test.local', password: 'whatever1' })
        .expect(401);
      expect(wrong.body.message).toBe('Wrong email or password');

      const short = await request(app.getHttpServer())
        .post('/api/auth/register')
        .set('Accept-Language', 'en')
        .send({ name: 'Ana', email: 'ana@test.local', password: '123' })
        .expect(400);
      expect(short.body.message).toContain(
        'The password must be at least 8 characters long',
      );

      const extra = await request(app.getHttpServer())
        .post('/api/auth/login')
        .set('Accept-Language', 'es')
        .send({ email: 'x@test.local', password: 'p', hack: true })
        .expect(400);
      expect(extra.body.message).toContain('El campo hack no está permitido');
    });

    it('writes outfit names and reasons in the requested language', async () => {
      const auth = { Authorization: `Bearer ${token}` };
      const en = await request(app.getHttpServer())
        .post('/api/outfits/generate')
        .set(auth)
        .set('Accept-Language', 'en')
        .send({ style: 'casual', temperature: 22, count: 1 })
        .expect(200);
      expect(en.body.suggestions[0].name).toBe('Casual look 1');
      expect(en.body.context.seasonLabel).toMatch(
        /^(Spring|Summer|Autumn|Winter)$/,
      );
      expect(en.body.suggestions[0].reasons.join(' ')).not.toMatch(
        /prendas|abrigo|tendencia/i,
      );

      const es = await request(app.getHttpServer())
        .post('/api/outfits/generate')
        .set(auth)
        .set('Accept-Language', 'es')
        .send({ style: 'casual', temperature: 22, count: 1 })
        .expect(200);
      expect(es.body.suggestions[0].name).toBe('Look casual 1');
    });

    it('localizes trends', async () => {
      const auth = { Authorization: `Bearer ${token}` };
      const en = await request(app.getHttpServer())
        .get('/api/trends')
        .set(auth)
        .set('Accept-Language', 'en')
        .expect(200);
      expect(en.body.map((t: { name: string }) => t.name)).toContain(
        'Double denim',
      );
    });
  });

  describe('suggested garments from shops', () => {
    let fresh: string;

    beforeAll(async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          name: 'Nuevo',
          email: `empty-${Date.now()}@test.local`,
          password: 'password123',
        })
        .expect(201);
      fresh = res.body.accessToken;
    });

    it('builds complete outfits from the catalogue when the wardrobe is empty', async () => {
      await request(app.getHttpServer())
        .patch('/api/auth/me')
        .set('Authorization', `Bearer ${fresh}`)
        .send({ fashionPreference: 'women' })
        .expect(200);
      const res = await request(app.getHttpServer())
        .post('/api/outfits/generate')
        .set('Authorization', `Bearer ${fresh}`)
        .set('Accept-Language', 'es')
        .send({ style: 'elegant', temperature: 12, count: 2 })
        .expect(200);
      expect(res.body.source).toBe('inspiration');
      expect(res.body.suggestions.length).toBeGreaterThan(0);
      for (const g of res.body.suggestions[0].garments) {
        expect(g.inspiration).toBe(true);
        expect(g.shopQuery).toMatch(/mujer$/);
      }
    });

    it('only fills the gaps of an incomplete wardrobe', async () => {
      const auth = { Authorization: `Bearer ${fresh}` };
      for (const g of [
        { name: 'Camiseta', category: 'tshirt', colorHex: '#ffffff' },
        { name: 'Vaqueros', category: 'jeans', colorHex: '#4a6b8f' },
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
        .send({ temperature: 22, count: 3 })
        .expect(200);
      expect(res.body.source).toBe('mixed');
      for (const s of res.body.suggestions) {
        const own = s.garments
          .filter((g: { inspiration?: boolean }) => !g.inspiration)
          .map((g: { category: string }) => g.category);
        const suggested = s.garments
          .filter((g: { inspiration?: boolean }) => g.inspiration)
          .map((g: { category: string }) => g.category);
        expect(own).toEqual(expect.arrayContaining(['tshirt', 'jeans']));
        expect(suggested).not.toContain('tshirt');
        expect(suggested).not.toContain('jeans');
      }
    });

    it('adds a suggested garment to the wardrobe', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/garments/from-inspiration')
        .set('Authorization', `Bearer ${fresh}`)
        .set('Accept-Language', 'en')
        .send({ id: 'inspo-white-sneakers' })
        .expect(201);
      expect(res.body.name).toBe('White leather sneakers');
      expect(res.body.category).toBe('sneakers');
    });
  });
});
