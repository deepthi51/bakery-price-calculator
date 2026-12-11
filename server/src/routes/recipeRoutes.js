const router = require('express').Router();
const c = require('../controllers/recipeController');

// '/preview' and '/:id/duplicate' must be declared before '/:id',
// otherwise Express would treat "preview" or "duplicate" as an id.
router.post('/preview', c.previewRecipe);
router.post('/:id/duplicate', c.duplicateRecipe);
router.route('/').get(c.listRecipes).post(c.createRecipe);
router.route('/:id').get(c.getRecipe).put(c.updateRecipe).delete(c.deleteRecipe);

module.exports = router;
