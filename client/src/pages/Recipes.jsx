import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import useApi from '../hooks/useApi.js';
import ErrorBanner from '../components/ErrorBanner.jsx';
import CostSummary from '../components/CostSummary.jsx';

export default function Recipes() {
  const { data: recipes, loading, error } = useApi(() => api.getRecipes());

  return (
    <section>
      <div className="page-header">
        <h1>Recipes</h1>
        <Link className="button" to="/recipes/new">+ New recipe</Link>
      </div>

      <ErrorBanner error={error} />
      {loading && <p>Loading…</p>}
      {recipes && recipes.length === 0 && <p className="muted">No recipes yet. Create one to see what it costs.</p>}

      <div className="grid">
        {recipes?.map((r) => (
          <Link key={r._id} to={`/recipes/${r._id}`} className="card recipe-card">
            <h3>{r.name}</h3>
            <p className="muted">
              {r.items.length} ingredients · makes {r.yieldCount} {r.yieldUnit} · {r.marginPercent}% margin
            </p>
            <CostSummary cost={r.cost} yieldUnit={r.yieldUnit} />
          </Link>
        ))}
      </div>
    </section>
  );
}
