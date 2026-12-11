import { useState } from 'react';
import { api } from '../api/client.js';
import useApi from '../hooks/useApi.js';
import ErrorBanner from '../components/ErrorBanner.jsx';
import IngredientRow from '../components/IngredientRow.jsx';

const emptyForm = { name: '', unit: 'g', packSize: '', packPrice: '' };

// Browser-side checks for quick feedback. The server checks again (never trust the client).
function validateIngredient({ name, packSize, packPrice }) {
  if (name.trim().length < 2) return 'Name must be at least 2 characters';
  if (!(Number(packSize) > 0)) return 'Pack size must be greater than 0';
  if (packPrice === '' || !(Number(packPrice) >= 0)) return 'Pack price must be 0 or more';
  return null;
}

export default function Ingredients() {
  const [search, setSearch] = useState('');
  // Re-runs the request whenever `search` changes.
  const { data: ingredients, loading, error, reload } = useApi(() => api.getIngredients(search), [search]);

  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);
  const [rowError, setRowError] = useState(null);

  // One change handler for every input, using the input's name attribute.
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    const problem = validateIngredient(form);
    if (problem) return setFormError(new Error(problem));

    setSaving(true);
    try {
      await api.createIngredient({
        name: form.name.trim(),
        unit: form.unit,
        packSize: Number(form.packSize),
        packPrice: Number(form.packPrice),
      });
      setForm(emptyForm);
      reload();
    } catch (err) {
      setFormError(err); // e.g. 409 duplicate name from the server
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (id, changes) => {
    setRowError(null);
    await api.updateIngredient(id, changes); // errors are shown inside the row
    reload();
  };

  const handleDelete = async (ingredient) => {
    if (!window.confirm(`Delete ${ingredient.name}?`)) return;
    setRowError(null);
    try {
      await api.deleteIngredient(ingredient._id);
      reload();
    } catch (err) {
      setRowError(err); // 409 lists the recipes that still use it
    }
  };

  return (
    <section>
      <h1>Ingredients</h1>
      <p className="muted">Enter what you pay for a pack. The app works out the price per gram, ml or piece.</p>

      <form className="card form-row" onSubmit={handleSubmit} noValidate>
        <input name="name" placeholder="Name (e.g. Butter)" value={form.name} onChange={handleChange} aria-label="Name" />
        <select name="unit" value={form.unit} onChange={handleChange} aria-label="Unit">
          <option value="g">g</option>
          <option value="ml">ml</option>
          <option value="piece">piece</option>
        </select>
        <input name="packSize" type="number" min="0" step="any" placeholder="Pack size" value={form.packSize} onChange={handleChange} aria-label="Pack size" />
        <input name="packPrice" type="number" min="0" step="any" placeholder="Pack price (Rs)" value={form.packPrice} onChange={handleChange} aria-label="Pack price" />
        <button disabled={saving}>{saving ? 'Saving…' : 'Add ingredient'}</button>
      </form>
      <ErrorBanner error={formError} />

      <input
        className="search"
        type="search"
        placeholder="Search ingredients…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        aria-label="Search ingredients"
      />

      <ErrorBanner error={rowError} />
      <ErrorBanner error={error} />
      {loading && !ingredients && <p>Loading…</p>}
      {ingredients && ingredients.length === 0 && (
        <p className="muted">{search ? 'No ingredients match your search.' : 'No ingredients yet. Add your first one above.'}</p>
      )}
      {ingredients && ingredients.length > 0 && (
        <table className="table">
          <thead>
            <tr><th>Name</th><th>Pack</th><th>Pack price</th><th>Price per unit</th><th /></tr>
          </thead>
          <tbody>
            {ingredients.map((ing) => (
              <IngredientRow key={ing._id} ingredient={ing} onUpdate={handleUpdate} onDelete={handleDelete} />
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
