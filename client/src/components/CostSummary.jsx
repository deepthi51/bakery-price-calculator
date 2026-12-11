// Displays the `cost` object the server returns for a recipe.
const rupees = (n) => `Rs ${Number(n).toFixed(2)}`;

export default function CostSummary({ cost, yieldUnit = 'piece' }) {
  if (!cost) return null;
  return (
    <div className="cost-summary">
      <div><span>Batch cost</span><strong>{rupees(cost.batchCost)}</strong></div>
      <div><span>Cost per {yieldUnit}</span><strong>{rupees(cost.costPerUnit)}</strong></div>
      <div><span>Suggested price</span><strong>{rupees(cost.suggestedPrice)}</strong></div>
      {cost.missingIngredients > 0 && (
        <p className="warning">{cost.missingIngredients} ingredient(s) were deleted. Update this recipe.</p>
      )}
    </div>
  );
}
