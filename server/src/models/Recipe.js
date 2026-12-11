const mongoose = require('mongoose');

// One line of a recipe: which ingredient and how much of it.
// We store only the ingredient's id (a reference), not its price,
// so price changes on the Ingredient show up in every recipe automatically.
const recipeItemSchema = new mongoose.Schema(
  {
    ingredient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ingredient', // lets us call .populate('items.ingredient') later
      required: [true, 'Each item needs an ingredient'],
    },
    quantity: {
      type: Number,
      required: [true, 'Each item needs a quantity'],
      min: [0.0001, 'Quantity must be greater than 0'],
    },
  },
  { _id: false } // items don't need their own ids
);

const recipeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name must be at most 80 characters'],
    },
    items: {
      type: [recipeItemSchema],
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: 'A recipe needs at least one ingredient',
      },
    },
    yieldCount: {
      type: Number,
      required: [true, 'Yield is required (how many pieces or kg the batch makes)'],
      min: [0.0001, 'Yield must be greater than 0'],
    },
    yieldUnit: {
      type: String,
      enum: { values: ['piece', 'kg'], message: 'Yield unit must be piece or kg' },
      default: 'piece',
    },
    marginPercent: {
      type: Number,
      min: [0, 'Margin cannot be negative'],
      max: [500, 'Margin cannot be more than 500%'],
      default: 40,
    },
    extraCosts: {
      type: Number,
      min: [0, 'Extra costs cannot be negative'],
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Recipe', recipeSchema);
