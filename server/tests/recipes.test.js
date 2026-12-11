const request = require('supertest');
const app = require('../src/app');
const db = require('./dbHelper');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

// Creates the three ingredients from the plan's worked example.
async function seedIngredients() {
  const make = (body) => request(app).post('/api/ingredients').send(body).then((r) => r.body);
  return {
    butter: await make({ name: 'Butter', unit: 'g', packSize: 500, packPrice: 280 }),
    flour: await make({ name: 'Flour', unit: 'g', packSize: 1000, packPrice: 60 }),
    sugar: await make({ name: 'Sugar', unit: 'g', packSize: 1000, packPrice: 50 }),
  };
}

function cupcakes({ butter, flour, sugar }) {
  return {
    name: 'Vanilla cupcakes',
    items: [
      { ingredient: butter._id, quantity: 200 },
      { ingredient: flour._id, quantity: 250 },
      { ingredient: sugar._id, quantity: 150 },
    ],
    yieldCount: 12,
    marginPercent: 40,
    extraCosts: 20,
  };
}

describe('POST /api/recipes', () => {
  test('creates a recipe and returns the cost breakdown', async () => {
    const ing = await seedIngredients();
    const res = await request(app).post('/api/recipes').send(cupcakes(ing));
    expect(res.status).toBe(201);
    expect(res.body.cost).toMatchObject({ batchCost: 154.5, costPerUnit: 12.88, suggestedPrice: 18.03 });
    expect(res.body.items[0].ingredient.name).toBe('Butter'); // populated, not just an id
  });

  test('no items -> 400', async () => {
    const res = await request(app).post('/api/recipes').send({ name: 'Empty', items: [], yieldCount: 1 });
    expect(res.status).toBe(400);
  });

  test('unknown ingredient id -> 400', async () => {
    const res = await request(app)
      .post('/api/recipes')
      .send({ name: 'Ghost', items: [{ ingredient: '507f1f77bcf86cd799439011', quantity: 1 }], yieldCount: 1 });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Some ingredients do not exist');
  });

  test('same ingredient twice -> 400', async () => {
    const { butter } = await seedIngredients();
    const res = await request(app)
      .post('/api/recipes')
      .send({
        name: 'Double butter',
        items: [{ ingredient: butter._id, quantity: 1 }, { ingredient: butter._id, quantity: 2 }],
        yieldCount: 1,
      });
    expect(res.status).toBe(400);
  });

  test('yield 0 or margin over 500 -> 400', async () => {
    const ing = await seedIngredients();
    expect((await request(app).post('/api/recipes').send({ ...cupcakes(ing), yieldCount: 0 })).status).toBe(400);
    expect((await request(app).post('/api/recipes').send({ ...cupcakes(ing), marginPercent: 900 })).status).toBe(400);
  });
});

describe('the main feature: price changes flow into recipes', () => {
  test('changing butter price changes the recipe cost', async () => {
    const ing = await seedIngredients();
    const recipe = (await request(app).post('/api/recipes').send(cupcakes(ing))).body;

    await request(app).put(`/api/ingredients/${ing.butter._id}`).send({ packPrice: 330 }); // +50 per 500 g

    const res = await request(app).get(`/api/recipes/${recipe._id}`);
    // butter line goes from 112 to 132, so the batch goes from 154.50 to 174.50
    expect(res.body.cost.batchCost).toBe(174.5);
  });
});

describe('other recipe routes', () => {
  test('list, update and delete', async () => {
    const ing = await seedIngredients();
    const created = (await request(app).post('/api/recipes').send(cupcakes(ing))).body;

    const list = await request(app).get('/api/recipes');
    expect(list.body).toHaveLength(1);
    expect(list.body[0].cost.batchCost).toBe(154.5);

    const updated = await request(app)
      .put(`/api/recipes/${created._id}`)
      .send({ ...cupcakes(ing), yieldCount: 24 });
    expect(updated.status).toBe(200);
    expect(updated.body.cost.costPerUnit).toBe(6.44); // 154.5 / 24 = 6.4375

    expect((await request(app).delete(`/api/recipes/${created._id}`)).status).toBe(204);
    expect((await request(app).get(`/api/recipes/${created._id}`)).status).toBe(404);
  });

  test('preview calculates cost without saving', async () => {
    const ing = await seedIngredients();
    const res = await request(app).post('/api/recipes/preview').send(cupcakes(ing));
    expect(res.status).toBe(200);
    expect(res.body.cost.suggestedPrice).toBe(18.03);
    expect((await request(app).get('/api/recipes')).body).toHaveLength(0);
  });
});

describe('POST /api/recipes/:id/duplicate', () => {
  test('creates a "Copy of <name>" with the same ingredients, yield and settings', async () => {
    const ing = await seedIngredients();
    const created = (await request(app).post('/api/recipes').send(cupcakes(ing))).body;

    const res = await request(app).post(`/api/recipes/${created._id}/duplicate`);
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Copy of Vanilla cupcakes');
    expect(res.body.items).toEqual(created.items);
    expect(res.body.items[0].ingredient.name).toBe('Butter'); // populated
    expect(res.body.yieldCount).toBe(created.yieldCount);
    expect(res.body.marginPercent).toBe(created.marginPercent);
    expect(res.body.extraCosts).toBe(created.extraCosts);
    expect(res.body.cost.batchCost).toBe(created.cost.batchCost);

    // original is untouched
    const orig = (await request(app).get(`/api/recipes/${created._id}`)).body;
    expect(orig.name).toBe('Vanilla cupcakes');
    expect((await request(app).get('/api/recipes')).body).toHaveLength(2);
  });

  test('unknown recipe id -> 404', async () => {
    const res = await request(app).post('/api/recipes/000000000000000000000000/duplicate');
    expect(res.status).toBe(404);
  });
});
