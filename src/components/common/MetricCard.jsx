export default function MetricCard({ title, icon, value, detail, chart }) {
  return (
    <article className="workspace-metric">
      <div className="workspace-metric-header">
        <p>{title}</p>
        <span className="workspace-metric-icon" aria-hidden="true">{icon}</span>
      </div>
      <div className="workspace-metric-body">
        <div className="workspace-metric-content">
          <p className="workspace-metric-value">{value}</p>
          <div className="workspace-metric-detail">{detail}</div>
        </div>
        {chart && <div className="workspace-metric-chart">{chart}</div>}
      </div>
    </article>
  );
}
