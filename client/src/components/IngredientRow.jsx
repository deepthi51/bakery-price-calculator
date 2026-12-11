import { useState } from 'react';

// One row of the ingredients table. Click "Edit price" to change the pack price in place.
export default function IngredientRow({ ingredient, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [price, setPrice] = useState(String(ingredient.packPrice));
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (price === '' || !(Number(price) >= 0)) return setError('Price must be 0 or more');
    setSaving(true);
    setError(null);
    try {
      await onUpdate(ingredient._id, { packPrice: Number(price) });
      setEditing(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const cancel = () => {
    setPrice(String(ingredient.packPrice));
    setError(null);
    setEditing(false);
  };

  return (
    <tr>
      <td>{ingredient.name}</td>
      <td>{ingredient.packSize} {ingredient.unit}</td>
      <td>
        {editing ? (
          <>
            <input
              type="number" min="0" step="any" value={price} autoFocus
              onChange={(e) => setPrice(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') cancel(); }}
              className="small-input" aria-label={`New price for ${ingredient.name}`}
            />
            {error && <div className="field-error">{error}</div>}
          </>
        ) : (
          `Rs ${ingredient.packPrice.toFixed(2)}`
        )}
      </td>
      <td>Rs {ingredient.pricePerUnit.toFixed(3)} / {ingredient.unit}</td>
      <td className="actions">
        {editing ? (
          <>
            <button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
            <button className="secondary" onClick={cancel}>Cancel</button>
          </>
        ) : (
          <>
            <button className="secondary" onClick={() => setEditing(true)}>Edit price</button>
            <button className="danger" onClick={() => onDelete(ingredient)}>Delete</button>
          </>
        )}
      </td>
    </tr>
  );
}
