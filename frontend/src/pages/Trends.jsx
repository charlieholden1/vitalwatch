import { useState } from 'react';
import { trendsData } from '../data/mockData';
import { TopBar } from './Dashboard';

function TrendCard({ title, em, subtitle, trend, data, yMin, yMax, color, kind = 'line' }) {
  const W = 540, H = 220;
  const padL = 32, padR = 12, padT = 20, padB = 28;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const yScale = v => padT + plotH * (1 - (v - yMin) / (yMax - yMin));
  const step = plotW / Math.max(1, data.length - 1);
  const pts = data.map((d, i) => [padL + i * step, yScale(d.y)]);
  const line = pts.map(([x, y], i) => (i === 0 ? `M${x},${y}` : `L${x},${y}`)).join(' ');
  const trendLabel = trend === 'up' ? '▲ rising' : trend === 'down' ? '▼ improving' : '— stable';
  const trendColor = trend === 'up' ? 'var(--danger)' : trend === 'down' ? 'var(--success)' : 'var(--fg-tertiary)';

  return (
    <div className="card card--lg">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--s-3)' }}>
        <div>
          <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 24, letterSpacing: '-0.5px', fontWeight: 400 }}>
            {title}{em && <> <em style={{ fontStyle: 'italic' }}>{em}</em></>}
          </h3>
          <div style={{ fontSize: 12, color: 'var(--fg-tertiary)', marginTop: 4, fontFamily: 'var(--font-mono)' }}>
            <span style={{ color: trendColor, fontWeight: 600, marginRight: 8 }}>{trendLabel}</span>
            {subtitle}
          </div>
        </div>
      </div>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: 'block' }}>
        {[yMin, (yMin + yMax) / 2, yMax].map(v => (
          <g key={v}>
            <line x1={padL} x2={W - padR} y1={yScale(v)} y2={yScale(v)} stroke="rgba(17,20,17,0.06)" />
            <text x={padL - 6} y={yScale(v) + 4} textAnchor="end" fontSize="10" fill="var(--fg-muted)" fontFamily="var(--font-mono)">
              {Number.isInteger(v) ? v : v.toFixed(1)}
            </text>
          </g>
        ))}
        {kind === 'line' ? (
          <path d={line} stroke={color} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        ) : (
          data.map((d, i) => {
            const bw = step * 0.55;
            const x = padL + i * step - bw / 2;
            const y = yScale(d.y);
            return <rect key={i} x={x} y={y} width={bw} height={H - padB - y} fill={color} rx={bw / 3} />;
          })
        )}
        {data.map((d, i) => i % Math.max(1, Math.floor(data.length / 7)) === 0 && (
          <text key={i} x={padL + i * step} y={H - padB + 16} textAnchor="middle" fontSize="10" fill="var(--fg-muted)" fontFamily="var(--font-mono)">{d.x}</text>
        ))}
      </svg>
    </div>
  );
}

function Trends() {
  const [range, setRange] = useState('7D');
  const RANGES = ['7D', '30D', '90D', '1Y'];

  const rhrData = trendsData.restingHR[range];
  const sleepData = trendsData.sleep[range];
  const spo2Data = trendsData.spo2[range];
  const actData = trendsData.activity[range];

  const avg = (arr, key = 'y') => (arr.reduce((s, p) => s + p[key], 0) / arr.length);

  const actLineData = actData.map(d => ({ x: d.x, y: (d.moderate || 0) + (d.vigorous || 0) }));

  return (
    <div className="dash-page">
      <TopBar
        title="Your"
        titleEm="trends"
        subtitle="Longitudinal view of your vitals"
        rightControls={
          <div className="pill-group">
            {RANGES.map(r => (
              <button key={r} className={range === r ? 'active' : ''} onClick={() => setRange(r)}>{r}</button>
            ))}
          </div>
        }
      />

      <div className="trends-grid">
        <TrendCard
          title="Resting heart" em="rate"
          subtitle={`${Math.round(avg(rhrData))} bpm avg`}
          trend="down"
          data={rhrData}
          yMin={55} yMax={85}
          color="var(--ink)"
        />
        <TrendCard
          title="Sleep" em="duration"
          subtitle={`${avg(sleepData).toFixed(1)} hrs avg`}
          trend="flat"
          data={sleepData}
          yMin={0} yMax={10}
          color="var(--ink)"
          kind="bar"
        />
        <TrendCard
          title="SpO2" em="saturation"
          subtitle={`${avg(spo2Data).toFixed(1)}% avg`}
          trend="flat"
          data={spo2Data}
          yMin={90} yMax={100}
          color="var(--success)"
        />
        <TrendCard
          title="Activity" em="minutes"
          subtitle={`${Math.round(avg(actLineData))} min avg`}
          trend="up"
          data={actLineData}
          yMin={0} yMax={100}
          color="var(--accent)"
          kind="bar"
        />
      </div>
    </div>
  );
}

export default Trends;
