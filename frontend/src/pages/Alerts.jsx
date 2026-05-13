import { useState } from 'react';
import Badge from '../components/ui/Badge';
import { alerts as seedAlerts } from '../data/mockData';
import { TopBar } from './Dashboard';

const sevVariant = { Critical: 'danger', Warning: 'warning', Info: 'info' };

function Alerts() {
  const [rows, setRows] = useState(seedAlerts);
  const active = rows.filter(r => r.status !== 'Acknowledged');
  const counts = { Critical: 0, Warning: 0, Info: 0 };
  active.forEach(r => counts[r.severity]++);

  const ack = id => setRows(prev => prev.map(r => r.id === id ? { ...r, status: 'Acknowledged' } : r));
  const ackAll = () => setRows(prev => prev.map(r => ({ ...r, status: 'Acknowledged' })));

  return (
    <div className="dash-page">
      <TopBar
        title="Your"
        titleEm="alerts"
        subtitle="Automatic anomaly detection across your vitals"
        rightControls={
          <button className="btn btn-ghost btn-sm" onClick={ackAll}>Mark all read</button>
        }
      />

      <div className="hero-tiles">
        <div className="hero-tile hero-tile--ink">
          <div className="hero-tile-head">
            <div>
              <div className="hero-tile-label">All active</div>
              <div className="hero-tile-sub">across 3 levels</div>
            </div>
          </div>
          <div className="hero-tile-value-row">
            <span className="hero-tile-value">{active.length}</span>
          </div>
        </div>

        <div className="hero-tile hero-tile--peach">
          <div className="hero-tile-head">
            <div>
              <div className="hero-tile-label">Critical</div>
              <div className="hero-tile-sub">urgent action</div>
            </div>
            <div className="hero-tile-icon" style={{ background: 'var(--danger)', color: '#fff' }}>!</div>
          </div>
          <div className="hero-tile-value-row">
            <span className="hero-tile-value" style={{ color: 'var(--danger)' }}>{counts.Critical}</span>
          </div>
        </div>

        <div className="hero-tile hero-tile--butter">
          <div className="hero-tile-head">
            <div>
              <div className="hero-tile-label">Warning</div>
              <div className="hero-tile-sub">review soon</div>
            </div>
          </div>
          <div className="hero-tile-value-row">
            <span className="hero-tile-value">{counts.Warning}</span>
          </div>
        </div>

        <div className="hero-tile hero-tile--sky">
          <div className="hero-tile-head">
            <div>
              <div className="hero-tile-label">Info</div>
              <div className="hero-tile-sub">FYI only</div>
            </div>
          </div>
          <div className="hero-tile-value-row">
            <span className="hero-tile-value">{counts.Info}</span>
          </div>
        </div>
      </div>

      <div className="alerts-table-card">
        <div className="alerts-toolbar">
          <h3>Alert <em style={{ fontStyle: 'italic' }}>history</em></h3>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--fg-tertiary)' }}>{rows.length} total</span>
        </div>
        <table className="alerts-table">
          <thead>
            <tr>
              <th>Alert type</th>
              <th>Severity</th>
              <th>Message</th>
              <th>Time</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.id}>
                <td className="col-type">{r.type}</td>
                <td><Badge variant={sevVariant[r.severity]}>{r.severity}</Badge></td>
                <td className="col-message">{r.message}</td>
                <td className="col-time">{r.timestamp}</td>
                <td><Badge variant={r.status === 'Acknowledged' ? 'success' : 'neutral'}>{r.status}</Badge></td>
                <td style={{ textAlign: 'right' }}>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => ack(r.id)}
                    disabled={r.status === 'Acknowledged'}
                  >
                    {r.status === 'Acknowledged' ? 'Done' : 'Acknowledge'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Alerts;
