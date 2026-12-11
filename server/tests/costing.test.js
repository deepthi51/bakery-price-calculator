// Unit tests for the pure cost functions. No database needed.
const { buildRecipeCost, round2 } = require('../src/utils/costing');

const butter = { _id: 'b', name: 'Butter', unit: 'g', packSize: 500, packPrice: 280 };
const flour = { _id: 'f', name: 'Flour', unit: 'g', packSize: 1000, packPrice: 60 };
const sugar = { _id: 's', name: 'Sugar', unit: 'g', packSize: 1000, packPrice: 50 };

describe('buildRecipeCost', () => {
  test('worked example from the plan: 12 cupcakes at 40% margin', () => {
    const cost = buildRecipeCost({
      items: [
        { ingredient: butter, quantity: 200 }, // 112.00
        { ingredient: flour, quantity: 250 }, // 15.00
        { ingredient: sugar, quantity: 150 }, // 7.50
      ],
      yieldCount: 12,
      marginPercent: 40,
      extraCosts: 20,
    });
    expect(cost.lines.map((l) => l.lineCost)).toEqual([112, 15, 7.5]);
    expect(cost.batchCost).toBe(154.5);
    expect(cost.costPerUnit).toBe(12.88); // 154.5 / 12 = 12.875
    expect(cost.suggestedPrice).toBe(18.03); // 12.875 * 1.4 = 18.025
  });

  test('0% margin means the price equals the cost', () => {
    const cost = buildRecipeCost({ items: [{ ingredient: butter, quantity: 500 }], yieldCount: 1, marginPercent: 0 });
    expect(cost.suggestedPrice).toBe(cost.costPerUnit);
  });

  test('a deleted ingredient is reported, not counted as free', () => {
    const cost = buildRecipeCost({
      items: [{ ingredient: null, quantity: 100 }, { ingredient: flour, quantity: 1000 }],
      yieldCount: 1,
      marginPercent: 0,
    });
    expect(cost.missingIngredients).toBe(1);
    expect(cost.batchCost).toBe(60);
  });

  test("extra costs are added once per batch, not per item", () => {
    const cost = buildRecipeCost({
      items: [{ ingredient: flour, quantity: 1000 }, { ingredient: sugar, quantity: 1000 }],
      yieldCount: 1,
      marginPercent: 0,
      extraCosts: 10,
    });
    expect(cost.batchCost).toBe(120); // 60 + 50 + 10, not 60 + 50 + 20
  });
});

describe('round2', () => {
  test('rounds half up correctly', () => {
    expect(round2(1.005)).toBe(1.01);
    expect(round2(12.875)).toBe(12.88);
  });
});

test('floating-point edge case: 12.875 * 1.4 rounds to 18.03, not 18.02', () => {
  expect(round2(12.875 * 1.4)).toBe(18.03);
});
