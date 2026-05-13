function trendClass(trend) {
  if (trend === 'up') return 'trend-arrow trend-arrow--up';
  if (trend === 'down') return 'trend-arrow trend-arrow--down';
  return 'trend-arrow trend-arrow--flat';
}

function trendGlyph(trend) {
  if (trend === 'up') return 'UP';
  if (trend === 'down') return 'DOWN';
  return 'FLAT';
}

function ChartCard({ title, subtitle, trend, children }) {
  return (
    <section className="chart-card">
      <header className="chart-card-header">
        <div>
          <h3 className="chart-title">{title}</h3>
          {subtitle && (
            <div className="chart-subtitle">
              {subtitle}
              {trend && <span className={trendClass(trend)}>{trendGlyph(trend)}</span>}
            </div>
          )}
        </div>
      </header>
      <div className="chart-body">{children}</div>
    </section>
  );
}

export default ChartCard;
