import { useState, Fragment } from 'react';
import Badge from '../components/ui/Badge';
import ToggleSwitch from '../components/ui/ToggleSwitch';
import {
  connectedDevice as seedDevice,
  thresholds as seedThresholds, notificationPrefs as seedPrefs,
} from '../data/mockData';
import { TopBar } from './Dashboard';
import { useAuth } from '../lib/AuthContext';

function RowKV({ k, v }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--s-3)', padding: 'var(--s-2) 0', fontSize: 13, borderBottom: '1px dashed var(--border)' }}>
      <span style={{ color: 'var(--fg-tertiary)' }}>{k}</span>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--ink)', fontWeight: 600 }}>{v}</span>
    </div>
  );
}

function ThField({ label, value, step = 1, onChange }) {
  return (
    <div className="field">
      <label className="field-label">{label}</label>
      <input
        className="input"
        type="number"
        step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value) || 0)}
      />
    </div>
  );
}

function Settings() {
  const { user } = useAuth();
  const [device] = useState(seedDevice);
  const [t, setT] = useState(seedThresholds);
  const [prefs, setPrefs] = useState(seedPrefs.matrix);
  const [toast, setToast] = useState(null);

  const displayName = user?.displayName ?? 'Unknown';
  const email       = user?.email ?? '';
  const photoURL    = user?.photoURL;
  const initials    = displayName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  const say = msg => { setToast(msg); setTimeout(() => setToast(null), 1800); };
  const SEV = ['Critical', 'Warning', 'Info'];
  const CH = ['push', 'email', 'sms'];

  return (
    <div className="dash-page">
      <TopBar
        title="Account"
        titleEm="settings"
        subtitle="Profile · device · thresholds · notifications"
      />

      <div className="settings-grid">
        <div className="card card--lg">
          <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 24, letterSpacing: '-0.5px', fontWeight: 400, marginBottom: 'var(--s-4)' }}>
            Connected <em style={{ fontStyle: 'italic' }}>device</em>
          </h3>
          <RowKV k="Device" v={`${device.name} · ${device.model}`} />
          <RowKV k="Firmware" v={device.firmware} />
          <RowKV k="Battery" v={`${device.battery}%`} />
          <RowKV k="Sync" v={<Badge variant="success">{device.syncStatus}</Badge>} />
          <RowKV k="Last synced" v={device.lastSynced} />
          <div style={{ height: 1, background: 'var(--border)', margin: 'var(--s-3) 0' }} />
          <div style={{ display: 'flex', gap: 'var(--s-2)' }}>
            <button className="btn btn-primary btn-sm" onClick={() => say('Device synced ✓')}>Sync now</button>
            <button className="btn btn-danger btn-sm" onClick={() => say('Device disconnected')}>Disconnect</button>
          </div>
        </div>

        <form className="card card--lg" onSubmit={e => { e.preventDefault(); say('Thresholds saved ✓'); }}>
          <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 24, letterSpacing: '-0.5px', fontWeight: 400, marginBottom: 'var(--s-4)' }}>
            Alert <em style={{ fontStyle: 'italic' }}>thresholds</em>
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--s-3)' }}>
            <ThField label="Max HR (bpm)" value={t.maxHR} onChange={v => setT({ ...t, maxHR: v })} />
            <ThField label="Min HR (bpm)" value={t.minHR} onChange={v => setT({ ...t, minHR: v })} />
            <ThField label="Min SpO2 (%)" value={t.minSpO2} onChange={v => setT({ ...t, minSpO2: v })} />
            <ThField label="Sleep target (h)" value={t.sleepTarget} step={0.1} onChange={v => setT({ ...t, sleepTarget: v })} />
            <ThField label="Step goal" value={t.stepGoal} step={100} onChange={v => setT({ ...t, stepGoal: v })} />
            <ThField label="Inactivity (min)" value={t.inactivityMinutes} onChange={v => setT({ ...t, inactivityMinutes: v })} />
          </div>
          <div style={{ height: 1, background: 'var(--border)', margin: 'var(--s-4) 0' }} />
          <button type="submit" className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start' }}>Save changes</button>
        </form>

        <div className="card card--lg">
          <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 24, letterSpacing: '-0.5px', fontWeight: 400, marginBottom: 'var(--s-4)' }}>
            User <em style={{ fontStyle: 'italic' }}>profile</em>
          </h3>
          <div style={{ display: 'flex', gap: 'var(--s-3)', alignItems: 'center', marginBottom: 'var(--s-3)' }}>
            {photoURL
              ? <img src={photoURL} alt={displayName} style={{ width: 56, height: 56, borderRadius: 999, objectFit: 'cover' }} />
              : <div style={{ width: 56, height: 56, borderRadius: 999, background: 'var(--pastel-lilac)', display: 'grid', placeItems: 'center', fontSize: 18, fontWeight: 700 }}>{initials}</div>
            }
            <div>
              <div style={{ fontSize: 17, fontWeight: 600 }}>{displayName}</div>
              <div style={{ color: 'var(--fg-tertiary)', fontSize: 13 }}>{email}</div>
            </div>
          </div>
          <RowKV k="Signed in via" v="Google" />
          <RowKV k="Firebase UID" v={user?.uid?.slice(0, 16) + '…'} />
          <div style={{ marginTop: 'var(--s-3)' }}>
            <button className="btn btn-ghost btn-sm">Edit profile</button>
          </div>
        </div>

        <div className="card card--lg">
          <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 24, letterSpacing: '-0.5px', fontWeight: 400, marginBottom: 'var(--s-4)' }}>
            <em style={{ fontStyle: 'italic' }}>Notifications</em>
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 48px 48px 48px', gap: 'var(--s-3)', alignItems: 'center', fontSize: 12 }}>
            <span />
            {CH.map(c => (
              <span key={c} style={{ textTransform: 'uppercase', fontSize: 10, fontWeight: 700, color: 'var(--fg-tertiary)', textAlign: 'center' }}>{c}</span>
            ))}
            {SEV.map(sv => (
              <Fragment key={sv}>
                <span style={{ color: 'var(--ink)', fontWeight: 500 }}>{sv}</span>
                {CH.map(ch => (
                  <div key={ch} style={{ justifySelf: 'center' }}>
                    <ToggleSwitch
                      checked={prefs[sv][ch]}
                      onChange={v => setPrefs(p => ({ ...p, [sv]: { ...p[sv], [ch]: v } }))}
                      ariaLabel={`${sv} ${ch}`}
                    />
                  </div>
                ))}
              </Fragment>
            ))}
          </div>
          <div style={{ height: 1, background: 'var(--border)', margin: 'var(--s-4) 0' }} />
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 'var(--s-3)' }}>Emergency contact</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s-2)' }}>
            <div className="field">
              <label className="field-label">Name</label>
              <input className="input" defaultValue="Morgan Holden" />
            </div>
            <div className="field">
              <label className="field-label">Phone</label>
              <input className="input" defaultValue="+1 (555) 421-0827" />
            </div>
            <div className="field">
              <label className="field-label">Relationship</label>
              <input className="input" defaultValue="Spouse" />
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className="toast">
          <span style={{ width: 6, height: 6, borderRadius: 999, background: 'var(--accent)', flexShrink: 0 }} />
          {toast}
        </div>
      )}
    </div>
  );
}

export default Settings;
