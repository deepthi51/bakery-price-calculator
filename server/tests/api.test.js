// API tests with Supertest. These ones don't need a database.
// The database tests are in ingredients.test.js and recipes.test.js.
const request = require('supertest');
const app = require('../src/app');

describe('basic API behaviour', () => {
  test('GET /api/health responds with status ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('unknown route returns 404 JSON', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toMatch(/Route not found/);
  });

  test('invalid JSON body returns 400', async () => {
    const res = await request(app)
      .post('/api/ingredients')
      .set('Content-Type', 'application/json')
      .send('{"name": ');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Request body is not valid JSON');
  });
});
