import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import useApi from '../hooks/useApi.js';
import ErrorBanner from '../components/ErrorBanner.jsx';

const rupees = (n) => `Rs ${Number(n).toFixed(2)}`;

export default function Dashboard() {
  // Load both lists at the same time with Promise.all.
  const { data, loading, error } = useApi(() =>
    Promise.all([api.getIngredients(), api.getRecipes()]).then(([ingredients, recipes]) => ({ ingredients, recipes }))
  );

  // Profit per piece/kg = suggested price - cost. Show the three lowest first.
  const lowestProfit = data?.recipes
    .map((r) => ({ ...r, profit: r.cost.suggestedPrice - r.cost.costPerUnit }))
    .sort((a, b) => a.profit - b.profit)
    .slice(0, 3);

  return (
    <section>
      <h1>Dashboard</h1>
      <p className="muted">Know what every bake really costs before you quote a price.</p>
      <ErrorBanner error={error} />
      {loading && <p>Loading…</p>}

      {data && (
        <>
          <div className="stats">
            <Link to="/ingredients" className="card stat"><span>Ingredients</span><strong>{data.ingredients.length}</strong></Link>
            <Link to="/recipes" className="card stat"><span>Recipes</span><strong>{data.recipes.length}</strong></Link>
          </div>

          <h2>Lowest profit per unit</h2>
          {lowestProfit.length === 0 ? (
            <p className="muted">No recipes yet. <Link to="/recipes/new">Create one</Link>.</p>
          ) : (
            <table className="table">
              <thead><tr><th>Recipe</th><th>Cost</th><th>Suggested price</th><th>Profit</th></tr></thead>
              <tbody>
                {lowestProfit.map((r) => (
                  <tr key={r._id}>
                    <td><Link to={`/recipes/${r._id}`}>{r.name}</Link></td>
                    <td>{rupees(r.cost.costPerUnit)} / {r.yieldUnit}</td>
                    <td>{rupees(r.cost.suggestedPrice)}</td>
                    <td>{rupees(r.profit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </section>
  );
}
