const request = require('supertest');
const app = require('../src/app');
const db = require('./dbHelper');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

const butter = { name: 'Butter', unit: 'g', packSize: 500, packPrice: 280 };

describe('POST /api/ingredients', () => {
  test('creates an ingredient and returns price per unit', async () => {
    const res = await request(app).post('/api/ingredients').send(butter);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: 'Butter', unit: 'g', packSize: 500, packPrice: 280 });
    expect(res.body.pricePerUnit).toBeCloseTo(0.56);
    expect(res.body._id).toBeDefined();
  });

  test('missing name -> 400 with field details', async () => {
    const res = await request(app).post('/api/ingredients').send({ ...butter, name: '' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.field)).toContain('name');
  });

  test('pack size 0 -> 400', async () => {
    const res = await request(app).post('/api/ingredients').send({ ...butter, packSize: 0 });
    expect(res.status).toBe(400);
  });

  test('unknown unit -> 400', async () => {
    const res = await request(app).post('/api/ingredients').send({ ...butter, unit: 'cups' });
    expect(res.status).toBe(400);
  });

  test('duplicate name (any case) -> 409', async () => {
    await request(app).post('/api/ingredients').send(butter);
    const res = await request(app).post('/api/ingredients').send({ ...butter, name: 'BUTTER' });
    expect(res.status).toBe(409);
  });
});

describe('GET /api/ingredients', () => {
  test('lists ingredients sorted by name and supports search', async () => {
    await request(app).post('/api/ingredients').send(butter);
    await request(app).post('/api/ingredients').send({ name: 'Almonds', unit: 'g', packSize: 250, packPrice: 300 });

    const all = await request(app).get('/api/ingredients');
    expect(all.body.map((i) => i.name)).toEqual(['Almonds', 'Butter']);

    const search = await request(app).get('/api/ingredients?search=but');
    expect(search.body.map((i) => i.name)).toEqual(['Butter']);
  });

  test('invalid id -> 400, unknown id -> 404', async () => {
    expect((await request(app).get('/api/ingredients/abc')).status).toBe(400);
    expect((await request(app).get('/api/ingredients/507f1f77bcf86cd799439011')).status).toBe(404);
  });
});

describe('PUT /api/ingredients/:id', () => {
  test('updates only the price', async () => {
    const created = await request(app).post('/api/ingredients').send(butter);
    const res = await request(app).put(`/api/ingredients/${created.body._id}`).send({ packPrice: 300 });
    expect(res.status).toBe(200);
    expect(res.body.packPrice).toBe(300);
    expect(res.body.name).toBe('Butter');
  });

  test('runs validation on update (negative price -> 400)', async () => {
    const created = await request(app).post('/api/ingredients').send(butter);
    const res = await request(app).put(`/api/ingredients/${created.body._id}`).send({ packPrice: -5 });
    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/ingredients/:id', () => {
  test('deletes an unused ingredient -> 204', async () => {
    const created = await request(app).post('/api/ingredients').send(butter);
    const res = await request(app).delete(`/api/ingredients/${created.body._id}`);
    expect(res.status).toBe(204);
    expect((await request(app).get(`/api/ingredients/${created.body._id}`)).status).toBe(404);
  });

  test('refuses to delete an ingredient used in a recipe -> 409', async () => {
    const created = await request(app).post('/api/ingredients').send(butter);
    await request(app)
      .post('/api/recipes')
      .send({ name: 'Cookies', items: [{ ingredient: created.body._id, quantity: 100 }], yieldCount: 10 });

    const res = await request(app).delete(`/api/ingredients/${created.body._id}`);
    expect(res.status).toBe(409);
    expect(res.body.error.details[0].message).toBe('Cookies');
  });
});
