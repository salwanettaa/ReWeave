export function RouteLoading({ label = "Memuat halaman..." }: { label?: string }) {
  return (
    <div className="route-loading" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-line" />
      <div className="skeleton-grid">
        <div className="skeleton skeleton-card" />
        <div className="skeleton skeleton-card" />
        <div className="skeleton skeleton-card" />
      </div>
      <div className="skeleton skeleton-panel" />
      <p className="route-loading-label" aria-hidden="true">{label}</p>
    </div>
  );
}
