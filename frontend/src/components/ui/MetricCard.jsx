function MetricCard({
  label,
  icon,
  value,
  unit,
  status,
  subtitle,
  progress,
  progressLabel,
  footer,
}) {
  const valueClass =
    status === 'danger'
      ? 'metric-value metric-value--danger'
      : status === 'warning' || status === 'elevated'
      ? 'metric-value metric-value--warning'
      : 'metric-value';

  const progressValue = Math.round(Math.min(100, Math.max(0, (progress || 0) * 100)));

  return (
    <div className="metric-card">
      <div className="metric-head">
        <span className="metric-label">{label}</span>
        {icon && <span className="metric-icon" aria-hidden>{icon}</span>}
      </div>

      <div className="metric-main">
        <span className={valueClass}>{value}</span>
        {unit && <span className="metric-unit">{unit}</span>}
      </div>

      {progress !== undefined && (
        <div
          className="progress"
          role="progressbar"
          aria-label={progressLabel || `${label} progress`}
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow={progressValue}
        >
          <div className="progress-fill" style={{ width: `${progressValue}%` }} />
        </div>
      )}

      <div className="metric-footer">
        <span>{subtitle}</span>
        {footer}
      </div>
    </div>
  );
}

export default MetricCard;
