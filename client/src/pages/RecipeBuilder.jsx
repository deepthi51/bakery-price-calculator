import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import useApi from '../hooks/useApi.js';
import ErrorBanner from '../components/ErrorBanner.jsx';
import CostSummary from '../components/CostSummary.jsx';

const emptyRecipe = {
  name: '',
  items: [{ ingredient: '', quantity: '' }],
  yieldCount: '',
  yieldUnit: 'piece',
  marginPercent: 40,
  extraCosts: 0,
};

// Turns the form's text values into the numbers the API expects.
// Rows with no ingredient picked are left out.
function toPayload(form) {
  return {
    name: form.name.trim(),
    items: form.items
      .filter((item) => item.ingredient)
      .map((item) => ({ ingredient: item.ingredient, quantity: Number(item.quantity) })),
    yieldCount: Number(form.yieldCount),
    yieldUnit: form.yieldUnit,
    marginPercent: Number(form.marginPercent),
    extraCosts: Number(form.extraCosts || 0),
  };
}

// Browser-side checks for the numbers the cost needs. Returns a message, or null if fine.
// Used both before saving and to decide whether the live preview can run yet.
function validateCostInputs(form) {
  const filled = form.items.filter((i) => i.ingredient);
  if (filled.length === 0) return 'Add at least one ingredient';
  if (filled.some((i) => !(Number(i.quantity) > 0))) return 'Every ingredient needs a quantity above 0';
  if (!(Number(form.yieldCount) > 0)) return 'Yield must be greater than 0';
  const margin = Number(form.marginPercent);
  if (!(margin >= 0 && margin <= 500)) return 'Margin must be between 0 and 500%';
  if (Number(form.extraCosts) < 0) return 'Extra costs cannot be negative';
  return null;
}

// Full check before saving: the cost inputs plus a name.
function validateRecipe(form) {
  if (form.name.trim().length < 2) return 'Give the recipe a name (at least 2 characters)';
  return validateCostInputs(form);
}

export default function RecipeBuilder() {
  const { id } = useParams(); // undefined on /recipes/new
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const { data: ingredients, error: ingredientsError } = useApi(() => api.getIngredients());
  const [form, setForm] = useState(emptyRecipe);
  const [loadError, setLoadError] = useState(null);
  const [saveError, setSaveError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(null);

  // Edit mode: load the recipe and turn it back into form values.
  useEffect(() => {
    if (!isEdit) return;
    api
      .getRecipe(id)
      .then((r) =>
        setForm({
          name: r.name,
          // a deleted ingredient comes back as null; keep the row so the user sees it's missing
          items: r.items.map((i) => ({ ingredient: i.ingredient?._id || '', quantity: String(i.quantity) })),
          yieldCount: String(r.yieldCount),
          yieldUnit: r.yieldUnit,
          marginPercent: String(r.marginPercent),
          extraCosts: String(r.extraCosts),
        })
      )
      .catch(setLoadError);
  }, [id, isEdit]);

  // Live cost preview: wait 400 ms after the last change, then ask the server.
  // "cancelled" stops an older, slower response from overwriting a newer one.
  useEffect(() => {
    if (validateCostInputs(form)) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      api
        .previewRecipe({ ...toPayload(form), name: 'Preview' }) // the name doesn't affect cost
        .then((res) => !cancelled && setPreview(res.cost))
        .catch(() => !cancelled && setPreview(null));
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [form]);

  // Hide an old error as soon as the user changes something.
  useEffect(() => setSaveError(null), [form]);

  const setField = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const setItem = (index, field, value) => {
    const items = form.items.map((item, i) => (i === index ? { ...item, [field]: value } : item));
    setForm({ ...form, items });
  };
  const addItem = () => setForm({ ...form, items: [...form.items, { ingredient: '', quantity: '' }] });
  const removeItem = (index) => setForm({ ...form, items: form.items.filter((_, i) => i !== index) });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaveError(null);
    const problem = validateRecipe(form);
    if (problem) return setSaveError(new Error(problem));

    setSaving(true);
    try {
      if (isEdit) await api.updateRecipe(id, toPayload(form));
      else await api.createRecipe(toPayload(form));
      navigate('/recipes');
    } catch (err) {
      setSaveError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete ${form.name}?`)) return;
    try {
      await api.deleteRecipe(id);
      navigate('/recipes');
    } catch (err) {
      setSaveError(err);
    }
  };

  if (loadError) return <ErrorBanner error={loadError} />;

  // An ingredient can only be picked once, so hide ones already used in other rows.
  const usedIds = new Set(form.items.map((i) => i.ingredient));
  const unitOf = (ingredientId) => ingredients?.find((i) => i._id === ingredientId)?.unit || '';

  return (
    <section>
      <h1>{isEdit ? 'Edit recipe' : 'New recipe'}</h1>
      <ErrorBanner error={ingredientsError} />
      {ingredients && ingredients.length === 0 && (
        <p className="warning">You have no ingredients yet. Add some on the Ingredients page first.</p>
      )}

      <div className="builder">
        <form className="card" onSubmit={handleSubmit} noValidate>
          <label>
            Recipe name
            <input name="name" value={form.name} onChange={setField} placeholder="e.g. Vanilla cupcakes" />
          </label>

          <h3>Ingredients</h3>
          {form.items.map((item, index) => (
            <div className="item-row" key={index}>
              <select
                value={item.ingredient}
                onChange={(e) => setItem(index, 'ingredient', e.target.value)}
                aria-label={`Ingredient ${index + 1}`}
              >
                <option value="">Choose ingredient…</option>
                {ingredients
                  ?.filter((ing) => ing._id === item.ingredient || !usedIds.has(ing._id))
                  .map((ing) => (
                    <option key={ing._id} value={ing._id}>{ing.name}</option>
                  ))}
              </select>
              <input
                type="number" min="0" step="any" placeholder="Qty"
                value={item.quantity}
                onChange={(e) => setItem(index, 'quantity', e.target.value)}
                aria-label={`Quantity ${index + 1}`}
              />
              <span className="unit">{unitOf(item.ingredient)}</span>
              <button type="button" className="secondary" onClick={() => removeItem(index)} disabled={form.items.length === 1}>
                Remove
              </button>
            </div>
          ))}
          <button type="button" className="secondary" onClick={addItem}>+ Add ingredient</button>

          <h3>Batch</h3>
          <div className="form-row">
            <label>
              Makes
              <input name="yieldCount" type="number" min="0" step="any" value={form.yieldCount} onChange={setField} />
            </label>
            <label>
              Unit
              <select name="yieldUnit" value={form.yieldUnit} onChange={setField}>
                <option value="piece">pieces</option>
                <option value="kg">kg</option>
              </select>
            </label>
            <label>
              Margin %
              <input name="marginPercent" type="number" min="0" max="500" value={form.marginPercent} onChange={setField} />
            </label>
            <label>
              Extra costs (Rs)
              <input name="extraCosts" type="number" min="0" step="any" value={form.extraCosts} onChange={setField} />
            </label>
          </div>

          <ErrorBanner error={saveError} />
          <div className="form-row">
            <button disabled={saving}>{saving ? 'Saving…' : isEdit ? 'Save changes' : 'Save recipe'}</button>
            {isEdit && <button type="button" className="danger" onClick={handleDelete}>Delete recipe</button>}
          </div>
        </form>

        <aside className="card">
          <h3>Cost</h3>
          {preview ? (
            <>
              <CostSummary cost={preview} yieldUnit={form.yieldUnit} />
              <table className="table compact">
                <tbody>
                  {preview.lines.map((l) => (
                    <tr key={l.ingredientId}>
                      <td>{l.name}</td>
                      <td>{l.quantity} {l.unit}</td>
                      <td>Rs {l.lineCost.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <p className="muted">Pick ingredients, quantities and a yield to see the cost.</p>
          )}
        </aside>
      </div>
    </section>
  );
}
