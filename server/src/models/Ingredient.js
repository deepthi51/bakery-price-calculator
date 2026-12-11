const mongoose = require('mongoose');

const UNITS = ['g', 'ml', 'piece'];

const ingredientSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [50, 'Name must be at most 50 characters'],
    },
    unit: {
      type: String,
      enum: { values: UNITS, message: 'Unit must be one of: ' + UNITS.join(', ') },
      required: [true, 'Unit is required'],
    },
    packSize: {
      type: Number,
      required: [true, 'Pack size is required'],
      min: [0.0001, 'Pack size must be greater than 0'],
    },
    packPrice: {
      type: Number,
      required: [true, 'Pack price is required'],
      min: [0, 'Pack price cannot be negative'],
    },
  },
  {
    timestamps: true, // adds createdAt and updatedAt
    toJSON: { virtuals: true }, // include pricePerUnit when sending JSON
  }
);

// Not stored in the database; calculated whenever we read the document.
ingredientSchema.virtual('pricePerUnit').get(function () {
  return this.packPrice / this.packSize;
});

// Unique name, ignoring upper/lower case ("Butter" and "butter" clash).
ingredientSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

module.exports = mongoose.model('Ingredient', ingredientSchema);
module.exports.UNITS = UNITS;
