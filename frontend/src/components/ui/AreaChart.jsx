import { useState } from 'react';

function AreaChart({ data, xKey, yKey, yMin, yMax, threshold, height = 220, color = 'var(--ink)', fillColor = null }) {
  const [hover, setHover] = useState(null);
  const W = 900, H = height;
  const padL = 32, padR = 12, padT = 20, padB = 28;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const yScale = v => padT + plotH * (1 - (v - yMin) / (yMax - yMin));
  const step = plotW / Math.max(1, data.length - 1);
  const pts = data.map((d, i) => [padL + i * step, yScale(d[yKey])]);
  const line = pts.map(([x, y], i) => (i === 0 ? `M${x},${y}` : `L${x},${y}`)).join(' ');
  const area = `${line} L${pts[pts.length - 1][0]},${H - padB} L${pts[0][0]},${H - padB} Z`;
  const gradId = `ag-${Math.random().toString(36).slice(2, 7)}`;
  const yTicks = [yMin, Math.round((yMin + yMax) / 2), yMax];
  const fc = fillColor || color;

  return (
    <div style={{ position: 'relative' }}>
      <svg
        width="100%"
        viewBox={`0 0 ${W} ${H}`}
        style={{ display: 'block' }}
        preserveAspectRatio="none"
        onMouseMove={e => {
          const rect = e.currentTarget.getBoundingClientRect();
          const rel = ((e.clientX - rect.left) / rect.width) * W;
          const idx = Math.max(0, Math.min(data.length - 1, Math.round((rel - padL) / step)));
          setHover({ idx, x: pts[idx][0], y: pts[idx][1] });
        }}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={fc} stopOpacity="0.15" />
            <stop offset="100%" stopColor={fc} stopOpacity="0" />
          </linearGradient>
        </defs>
        {yTicks.map(v => (
          <g key={v}>
            <line x1={padL} x2={W - padR} y1={yScale(v)} y2={yScale(v)} stroke="rgba(17,20,17,0.06)" />
            <text x={padL - 8} y={yScale(v) + 4} textAnchor="end" fontSize="10" fill="var(--fg-muted)" fontFamily="var(--font-mono)">{v}</text>
          </g>
        ))}
        {threshold != null && (
          <>
            <line x1={padL} x2={W - padR} y1={yScale(threshold)} y2={yScale(threshold)} stroke="var(--danger)" strokeDasharray="4 4" opacity="0.6" />
            <text x={W - padR - 4} y={yScale(threshold) - 6} textAnchor="end" fontSize="10" fill="var(--danger)" fontFamily="var(--font-mono)">max {threshold}</text>
          </>
        )}
        <path d={area} fill={`url(#${gradId})`} />
        <path d={line} stroke={color} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        {threshold != null && data.map((d, i) => d[yKey] >= threshold && (
          <circle key={i} cx={pts[i][0]} cy={pts[i][1]} r={4} fill="var(--danger)" stroke="var(--paper)" strokeWidth={1.5} />
        ))}
        {data.map((d, i) => i % 3 === 0 && (
          <text key={i} x={pts[i][0]} y={H - padB + 16} textAnchor="middle" fontSize="10" fill="var(--fg-muted)" fontFamily="var(--font-mono)">{d[xKey]}</text>
        ))}
        {hover && (
          <g>
            <line x1={hover.x} x2={hover.x} y1={padT} y2={H - padB} stroke="var(--border-strong)" strokeDasharray="2 3" />
            <circle cx={hover.x} cy={hover.y} r={5} fill={color} stroke="var(--paper)" strokeWidth={2} />
            <rect x={hover.x - 38} y={hover.y - 34} width={76} height={24} rx="6" fill="var(--ink)" />
            <text x={hover.x} y={hover.y - 18} textAnchor="middle" fontSize="11" fill="#fff" fontFamily="var(--font-mono)" fontWeight="600">{data[hover.idx][yKey]} bpm</text>
          </g>
        )}
      </svg>
    </div>
  );
}

export default AreaChart;
