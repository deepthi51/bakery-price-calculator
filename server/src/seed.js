// Fills the database with sample data so the app isn't empty on first run.
// Run with: npm run seed   (WARNING: deletes existing ingredients and recipes)
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Ingredient = require('./models/Ingredient');
const Recipe = require('./models/Recipe');

const ingredients = [
  { name: 'Butter', unit: 'g', packSize: 500, packPrice: 280 },
  { name: 'Maida (flour)', unit: 'g', packSize: 1000, packPrice: 60 },
  { name: 'Sugar', unit: 'g', packSize: 1000, packPrice: 50 },
  { name: 'Eggs', unit: 'piece', packSize: 12, packPrice: 84 },
  { name: 'Cocoa powder', unit: 'g', packSize: 200, packPrice: 190 },
  { name: 'Whipping cream', unit: 'ml', packSize: 1000, packPrice: 320 },
  { name: 'Milk', unit: 'ml', packSize: 500, packPrice: 30 },
  { name: 'Vanilla essence', unit: 'ml', packSize: 50, packPrice: 45 },
];

async function seed() {
  await connectDB(process.env.MONGODB_URI);
  await Recipe.deleteMany({});
  await Ingredient.deleteMany({});

  const docs = await Ingredient.insertMany(ingredients);
  const id = (name) => docs.find((d) => d.name === name)._id;

  await Recipe.insertMany([
    {
      name: 'Vanilla cupcakes',
      items: [
        { ingredient: id('Butter'), quantity: 200 },
        { ingredient: id('Maida (flour)'), quantity: 250 },
        { ingredient: id('Sugar'), quantity: 150 },
        { ingredient: id('Eggs'), quantity: 3 },
        { ingredient: id('Vanilla essence'), quantity: 5 },
      ],
      yieldCount: 12,
      yieldUnit: 'piece',
      marginPercent: 40,
      extraCosts: 20,
    },
    {
      name: 'Chocolate truffle cake',
      items: [
        { ingredient: id('Butter'), quantity: 150 },
        { ingredient: id('Maida (flour)'), quantity: 200 },
        { ingredient: id('Sugar'), quantity: 200 },
        { ingredient: id('Cocoa powder'), quantity: 60 },
        { ingredient: id('Eggs'), quantity: 4 },
        { ingredient: id('Whipping cream'), quantity: 400 },
      ],
      yieldCount: 1,
      yieldUnit: 'kg',
      marginPercent: 60,
      extraCosts: 80,
    },
    {
      name: 'Brownies',
      items: [
        { ingredient: id('Butter'), quantity: 180 },
        { ingredient: id('Sugar'), quantity: 220 },
        { ingredient: id('Cocoa powder'), quantity: 70 },
        { ingredient: id('Maida (flour)'), quantity: 100 },
        { ingredient: id('Eggs'), quantity: 3 },
      ],
      yieldCount: 16,
      yieldUnit: 'piece',
      marginPercent: 50,
      extraCosts: 30,
    },
  ]);

  console.log(`Seeded ${docs.length} ingredients and 3 recipes`);
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('Seeding failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
