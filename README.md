# Whisk and Quote: Bakery Price Calculator

> TODO: one or two sentences in your own words. Example: Home bakers often guess prices and lose money because they don't count what each ingredient really costs. This app stores ingredient prices, builds recipes from them, and calculates the batch cost, cost per piece and a suggested selling price.

## Features
- Ingredients: add, search, edit price in place, delete (blocked with a clear message if a recipe still uses it). Price per g / ml / piece is calculated automatically.
- Recipes: build from ingredients with quantities, yield (pieces or kg), profit margin and extra costs (gas, boxes).
- Live cost panel while building a recipe: cost of each line, batch cost, cost per unit, suggested price.
- Change an ingredient's price once and every recipe using it is re-priced automatically.
- Dashboard with counts and the recipes earning the least per unit.
- Validation in the browser and on the server, with clear error messages. Works on phone screens.

## Tech stack
MongoDB (Mongoose), Express.js, React (Vite, React Router), Node.js, Jest + Supertest.

## Architecture
```
client/                React app (Vite)
  src/api/client.js    the only place that calls the server
  src/hooks/useApi.js  loading / error / data for every page
  src/pages/           Dashboard, Ingredients, Recipes, RecipeBuilder
  src/components/      Navbar, ErrorBanner, CostSummary ...
server/                Express API
  src/app.js           middleware -> routes -> error handlers
  src/routes/          URL -> controller mapping
  src/controllers/     request handling and business rules
  src/models/          Mongoose schemas (Ingredient, Recipe)
  src/utils/costing.js pure cost calculations (unit tested)
  src/middleware/      notFound + errorHandler (one JSON error shape)
  tests/               Jest + Supertest
```
Request flow: React page -> `api/client.js` -> Express route -> controller -> Mongoose model -> MongoDB. Any error -> `errorHandler` -> `{ error: { message, details } }`.

Recipe costs are calculated on read (not stored), so changing an ingredient's price updates every recipe automatically.

## Setup
Requirements: Node.js 18+ and a MongoDB connection string (free MongoDB Atlas cluster or local MongoDB).

```bash
git clone <your repo url>
cd <repo>/server && npm install && cp .env.example .env   # then edit MONGODB_URI
cd ../client && npm install
cd ../server && npm run seed   # optional: sample ingredients and recipes
```

## Run
```bash
# terminal 1
cd server && npm run dev      # API on http://localhost:5000
# terminal 2
cd client && npm run dev      # app on http://localhost:5173
# tests
cd server && npm test
```

## Screenshots
| Dashboard | Ingredients | Recipe builder |
| --- | --- | --- |
| ![Dashboard](docs/screenshots/1-dashboard.png) | ![Ingredients](docs/screenshots/2-ingredients.png) | ![Recipe builder](docs/screenshots/4-recipe-builder.png) |

More in [`docs/screenshots/`](docs/screenshots/).

## Testing
`cd server && npm test` runs 28 tests with Jest + Supertest. Database tests use `mongodb-memory-server`, a throwaway in-memory MongoDB (first run downloads it once).
- `costing.test.js`: cost maths and rounding edge cases
- `ingredients.test.js`: create, validation (400), duplicates (409), search, update, delete rules
- `recipes.test.js`: create with cost, invalid items, price change flows into recipe cost, preview, update, delete
- `api.test.js`: health check, unknown route 404, invalid JSON 400

TODO: add the manual checks you ran and the bugs you found and fixed.

## Known limitations
- No login: one baker per installation.
- One currency (Rs).
- No unit conversion: a 1 kg pack is entered as 1000 g.
- No pagination (fine for a home bakery's ingredient list).

## AI development experience (Code0)
TODO: a short paragraph on how you used Code0 overall, what it was good at, and where you had to correct it.

### Tasks where I used Code0
For each task: what I asked, how it helped, what I verified myself, final outcome.

1. TODO
2. TODO
3. TODO
4. TODO
5. TODO
