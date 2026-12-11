const Ingredient = require('../models/Ingredient');
const Recipe = require('../models/Recipe');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

// Only these fields can be set by the client. Anything else in req.body
// (like _id or createdAt) is ignored. This is called "whitelisting".
function pickIngredientFields(body) {
  const { name, unit, packSize, packPrice } = body;
  return { name, unit, packSize, packPrice };
}

// GET /api/ingredients?search=but
const listIngredients = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.search) {
    // Escape regex special characters so a search like "c++" can't break the query.
    const safe = req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.name = { $regex: safe, $options: 'i' }; // 'i' = ignore upper/lower case
  }
  const ingredients = await Ingredient.find(filter).sort({ name: 1 });
  res.json(ingredients);
});

// GET /api/ingredients/:id
const getIngredient = asyncHandler(async (req, res) => {
  const ingredient = await Ingredient.findById(req.params.id); // bad id -> CastError -> 400
  if (!ingredient) throw new ApiError(404, 'Ingredient not found');
  res.json(ingredient);
});

// POST /api/ingredients
const createIngredient = asyncHandler(async (req, res) => {
  const ingredient = await Ingredient.create(pickIngredientFields(req.body));
  res.status(201).json(ingredient); // 201 = "Created"
});

// PUT /api/ingredients/:id
const updateIngredient = asyncHandler(async (req, res) => {
  const ingredient = await Ingredient.findById(req.params.id);
  if (!ingredient) throw new ApiError(404, 'Ingredient not found');

  // Only overwrite fields the client actually sent, so a price-only update works.
  const updates = pickIngredientFields(req.body);
  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined) ingredient[key] = value;
  }

  // save() runs the schema validators (findByIdAndUpdate would skip them by default).
  await ingredient.save();
  res.json(ingredient);
});

// DELETE /api/ingredients/:id
const deleteIngredient = asyncHandler(async (req, res) => {
  const ingredient = await Ingredient.findById(req.params.id);
  if (!ingredient) throw new ApiError(404, 'Ingredient not found');

  // Don't let a recipe end up pointing at an ingredient that no longer exists.
  const usedIn = await Recipe.find({ 'items.ingredient': ingredient._id }).select('name');
  if (usedIn.length > 0) {
    throw new ApiError(
      409, // 409 = "Conflict": the request clashes with the current data
      `${ingredient.name} is used in ${usedIn.length} recipe(s). Remove it from them first.`,
      usedIn.map((r) => ({ message: r.name }))
    );
  }

  await ingredient.deleteOne();
  res.status(204).end(); // 204 = "No Content": success with nothing to send back
});

module.exports = { listIngredients, getIngredient, createIngredient, updateIngredient, deleteIngredient };
