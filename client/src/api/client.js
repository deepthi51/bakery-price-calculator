// The ONLY place the app talks to the server. Pages call these functions
// instead of using fetch directly, so error handling lives in one spot.

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    // fetch only throws when the server can't be reached at all
    throw new Error('Cannot reach the server. Is it running?');
  }

  if (res.status === 204) return null; // e.g. successful DELETE has no body

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // Our server always sends { error: { message, details } }
    const err = new Error(data?.error?.message || `Request failed (${res.status})`);
    err.details = data?.error?.details;
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  // Ingredients
  getIngredients: (search = '') => request(`/ingredients?search=${encodeURIComponent(search)}`),
  createIngredient: (body) => request('/ingredients', { method: 'POST', body: JSON.stringify(body) }),
  updateIngredient: (id, body) => request(`/ingredients/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteIngredient: (id) => request(`/ingredients/${id}`, { method: 'DELETE' }),

  // Recipes
  getRecipes: () => request('/recipes'),
  getRecipe: (id) => request(`/recipes/${id}`),
  createRecipe: (body) => request('/recipes', { method: 'POST', body: JSON.stringify(body) }),
  updateRecipe: (id, body) => request(`/recipes/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteRecipe: (id) => request(`/recipes/${id}`, { method: 'DELETE' }),
  previewRecipe: (body) => request('/recipes/preview', { method: 'POST', body: JSON.stringify(body) }),
  duplicateRecipe: (id) => request(`/recipes/${id}/duplicate`, { method: 'POST' }),
};
