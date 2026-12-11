// Pure cost calculations. No database here, which makes it easy to unit test.

// Round money to 2 decimal places.
// Computers store decimals in binary, so 12.875 * 1.4 comes out as 18.024999999999998
// instead of 18.025, and a naive Math.round(x * 100) / 100 gives 18.02.
// toPrecision(12) first trims that tiny binary error (back to 18.025),
// then we round using the "e2" trick, which shifts the decimal point as text, not as math.
function round2(value) {
  const cleaned = Number(value.toPrecision(12));
  return Number(Math.round(cleaned + 'e2') + 'e-2');
}

// Price of one unit (1 g, 1 ml or 1 piece) of an ingredient.
function pricePerUnit(ingredient) {
  return ingredient.packPrice / ingredient.packSize;
}

/**
 * Calculates the cost of a recipe.
 * @param {Object} recipe
 * @param {Array<{ingredient: Object|null, quantity: number}>} recipe.items
 *        ingredient must be a populated Ingredient (or null if it was deleted)
 * @param {number} recipe.yieldCount   how many pieces / kg the batch makes
 * @param {number} recipe.marginPercent profit margin, e.g. 40 for 40%
 * @param {number} [recipe.extraCosts=0] gas, boxes, packaging for the batch
 */
function buildRecipeCost({ items, yieldCount, marginPercent, extraCosts = 0 }) {
  const lines = [];
  const missing = [];

  for (const item of items) {
    if (!item.ingredient) {
      missing.push(item); // ingredient was deleted; report it instead of pretending it costs 0
      continue;
    }
    const lineCost = item.quantity * pricePerUnit(item.ingredient);
    lines.push({
      ingredientId: item.ingredient._id,
      name: item.ingredient.name,
      quantity: item.quantity,
      unit: item.ingredient.unit,
      lineCost: round2(lineCost),
      rawCost: lineCost, // unrounded, used for the total so rounding errors don't add up
    });
  }

  const batchCost = lines.reduce((sum, l) => sum + l.rawCost, 0) + extraCosts;
  const costPerUnit = batchCost / yieldCount;
  const suggestedPrice = costPerUnit * (1 + marginPercent / 100);

  return {
    lines: lines.map(({ rawCost, ...rest }) => rest),
    missingIngredients: missing.length,
    batchCost: round2(batchCost),
    costPerUnit: round2(costPerUnit),
    suggestedPrice: round2(suggestedPrice),
  };
}

module.exports = { round2, pricePerUnit, buildRecipeCost };
