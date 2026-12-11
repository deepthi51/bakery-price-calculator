const mongoose = require('mongoose');
const Recipe = require('../models/Recipe');
const Ingredient = require('../models/Ingredient');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { buildRecipeCost } = require('../utils/costing');

// Only these fields can be set by the client.
function pickRecipeFields(body) {
  const { name, items, yieldCount, yieldUnit, marginPercent, extraCosts } = body;
  return { name, items, yieldCount, yieldUnit, marginPercent, extraCosts };
}

/**
 * Checks the items list before we save it, and returns the Ingredient documents
 * it refers to (keyed by id) so the caller can calculate costs without a second query.
 * Mongoose checks types and numbers; this checks things that need the database
 * or need to look at the whole list (duplicates).
 */
async function checkItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'A recipe needs at least one ingredient');
  }

  const ids = items.map((item) => String(item?.ingredient ?? ''));

  const badId = ids.find((id) => !mongoose.isValidObjectId(id));
  if (badId !== undefined) throw new ApiError(400, `Invalid ingredient id: "${badId}"`);

  if (new Set(ids).size !== ids.length) {
    throw new ApiError(400, 'The same ingredient is listed more than once. Combine the quantities instead.');
  }

  // One query for all ids instead of one query per item.
  const found = await Ingredient.find({ _id: { $in: ids } });
  if (found.length !== ids.length) {
    const foundIds = new Set(found.map((i) => String(i._id)));
    const missing = ids.filter((id) => !foundIds.has(id));
    throw new ApiError(400, 'Some ingredients do not exist', missing.map((id) => ({ message: `Unknown ingredient ${id}` })));
  }

  return new Map(found.map((i) => [String(i._id), i]));
}

// Adds a calculated `cost` object to a recipe whose items.ingredient are populated.
function withCost(recipeDoc) {
  const recipe = recipeDoc.toJSON();
  return { ...recipe, cost: buildRecipeCost(recipe) };
}

// GET /api/recipes
const listRecipes = asyncHandler(async (req, res) => {
  // populate() swaps each ingredient id for the full Ingredient document,
  // so we always calculate with the LATEST prices.
  const recipes = await Recipe.find().populate('items.ingredient').sort({ updatedAt: -1 });
  res.json(recipes.map(withCost));
});

// GET /api/recipes/:id
const getRecipe = asyncHandler(async (req, res) => {
  const recipe = await Recipe.findById(req.params.id).populate('items.ingredient');
  if (!recipe) throw new ApiError(404, 'Recipe not found');
  res.json(withCost(recipe));
});

// POST /api/recipes
const createRecipe = asyncHandler(async (req, res) => {
  const data = pickRecipeFields(req.body);
  await checkItems(data.items);
  const recipe = await Recipe.create(data); // Mongoose validators run here
  await recipe.populate('items.ingredient');
  res.status(201).json(withCost(recipe));
});

// PUT /api/recipes/:id  (send the whole recipe, like the form does)
const updateRecipe = asyncHandler(async (req, res) => {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) throw new ApiError(404, 'Recipe not found');

  const data = pickRecipeFields(req.body);
  if (data.items !== undefined) await checkItems(data.items);
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) recipe[key] = value;
  }

  await recipe.save();
  await recipe.populate('items.ingredient');
  res.json(withCost(recipe));
});

// DELETE /api/recipes/:id
const deleteRecipe = asyncHandler(async (req, res) => {
  const recipe = await Recipe.findByIdAndDelete(req.params.id);
  if (!recipe) throw new ApiError(404, 'Recipe not found');
  res.status(204).end();
});

// POST /api/recipes/:id/duplicate
const duplicateRecipe = asyncHandler(async (req, res) => {
  const recipe = await Recipe.findById(req.params.id).populate('items.ingredient');
  if (!recipe) throw new ApiError(404, 'Recipe not found');

  const copy = await Recipe.create({
    name: `Copy of ${recipe.name}`,
    items: recipe.items.map((item) => ({
      ingredient: item.ingredient._id,
      quantity: item.quantity,
    })),
    yieldCount: recipe.yieldCount,
    yieldUnit: recipe.yieldUnit,
    marginPercent: recipe.marginPercent,
    extraCosts: recipe.extraCosts,
  });
  await copy.populate('items.ingredient');
  res.status(201).json(withCost(copy));
});

// POST /api/recipes/preview
// Calculates the cost of form data that hasn't been saved yet (for the live cost panel).
// It runs the same validation as saving, but never writes to the database.
const previewRecipe = asyncHandler(async (req, res) => {
  const data = pickRecipeFields(req.body);
  const ingredientsById = await checkItems(data.items);

  // validate() runs the schema rules (yield > 0, margin 0-500...) without saving.
  const draft = new Recipe(data);
  await draft.validate();

  const cost = buildRecipeCost({
    items: draft.items.map((item) => ({
      ingredient: ingredientsById.get(String(item.ingredient)),
      quantity: item.quantity,
    })),
    yieldCount: draft.yieldCount,
    marginPercent: draft.marginPercent,
    extraCosts: draft.extraCosts,
  });
  res.json({ cost });
});

module.exports = { listRecipes, getRecipe, createRecipe, updateRecipe, deleteRecipe, previewRecipe, duplicateRecipe };
