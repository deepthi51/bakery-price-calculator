// Routes only map URLs to controller functions. No logic lives here.
const router = require('express').Router();
const c = require('../controllers/ingredientController');

router.route('/').get(c.listIngredients).post(c.createIngredient);
router.route('/:id').get(c.getIngredient).put(c.updateIngredient).delete(c.deleteIngredient);

module.exports = router;
