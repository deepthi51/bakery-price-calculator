// Shows an error from the API, including field details for validation errors.
export default function ErrorBanner({ error }) {
  if (!error) return null;
  return (
    <div className="error" role="alert">
      <strong>{error.message}</strong>
      {error.details?.length > 0 && (
        <ul>
          {error.details.map((d, i) => (
            <li key={i}>{d.message || JSON.stringify(d)}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
