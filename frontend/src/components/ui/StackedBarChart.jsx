function StackedBarChart({ data, xKey, series, height = 240 }) {
  const W = 900, H = height;
  const padL = 32, padR = 12, padT = 20, padB = 28;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const max = Math.max(...data.map(d => series.reduce((s, k) => s + (d[k.key] || 0), 0)));
  const colW = plotW / data.length;
  const barW = Math.min(18, colW * 0.25);
  const gap = 3;
  const yTicks = [0, Math.round(max / 2), max];

  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: 'block' }}>
      {yTicks.map(v => (
        <g key={v}>
          <line x1={padL} x2={W - padR} y1={padT + plotH * (1 - v / max)} y2={padT + plotH * (1 - v / max)} stroke="rgba(17,20,17,0.06)" />
          <text x={padL - 8} y={padT + plotH * (1 - v / max) + 4} textAnchor="end" fontSize="10" fill="var(--fg-muted)" fontFamily="var(--font-mono)">
            {v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v}
          </text>
        </g>
      ))}
      {data.map((d, i) => {
        const cx = padL + i * colW + colW / 2;
        const groupW = series.length * barW + (series.length - 1) * gap;
        const startX = cx - groupW / 2;
        return (
          <g key={i}>
            {series.map((s, si) => {
              const v = d[s.key] || 0;
              const h = Math.max(3, plotH * (v / max));
              const x = startX + si * (barW + gap);
              const y = padT + plotH - h;
              return <rect key={s.key} x={x} y={y} width={barW} height={h} fill={s.color} rx={barW / 2} />;
            })}
            <text x={cx} y={H - padB + 16} textAnchor="middle" fontSize="11" fill="var(--fg-tertiary)" fontFamily="var(--font-sans)" fontWeight="500">{d[xKey]}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default StackedBarChart;
