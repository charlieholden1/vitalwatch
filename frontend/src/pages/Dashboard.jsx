import { useEffect, useState } from 'react';
import { thresholds, heartRateHistory, stepHistory, currentReadings } from '../data/mockData';
import AreaChart from '../components/ui/AreaChart';
import StackedBarChart from '../components/ui/StackedBarChart';
import { Link } from 'react-router-dom';
import { fetchToday, fetchSummaries, fetchHeartRateForDay, fetchSyncStatus, daysAgo, todayStr } from '../lib/api';
import { signOutUser } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';

// ── TopBar ────────────────────────────────────────────────────────────────────

function TopBar({ title, titleEm, subtitle, rightControls }) {
  const { user } = useAuth();
  const initials = user?.displayName
    ? user.displayName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : 'CH';

  return (
    <div className="topbar">
      <div className="topbar-title">
        <h1>{title} <em>{titleEm}</em></h1>
        <div className="sub">{subtitle}</div>
      </div>
      {rightControls && <div>{rightControls}</div>}
      <div className="searchbox" style={{ marginLeft: 'auto' }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
        <input placeholder="Search metrics…" />
      </div>
      <button className="icon-btn">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
        <span className="bell-dot" />
      </button>
      <div className="avatar-chip" onClick={() => signOutUser()} title="Sign out" style={{ cursor: 'pointer' }}>
        <div className="avatar">{initials}</div>
        <div className="who">{user?.displayName?.split(' ')[0] ?? 'Charlie'}<small>Patient</small></div>
      </div>
    </div>
  );
}

export { TopBar };

// ── Helpers ───────────────────────────────────────────────────────────────────

function minutesToHours(min) { return min ? parseFloat((min / 60).toFixed(1)) : null; }

/** Converts backend dailySummaries array into the chart shape Dashboard expects. */
function summariesToWeeklyData(summaries) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return summaries.slice(0, 7).reverse().map(s => ({
    day: days[new Date(s.date + 'T12:00:00').getDay()],
    steps:  Math.round((s.steps ?? 0) / 1000 * 10),
    active: s.totalWorkoutMinutes ?? 0,
    sleep:  Math.round((s.sleep?.totalMinutes ?? 0) / 60 * 10),
  }));
}

/** Converts raw HeartRate readings from backend into chart format. */
function hrReadingsToChart(readings) {
  if (!readings?.length) return [];
  return readings.map(r => ({
    time: new Date(r.time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }),
    bpm: r.bpm,
  }));
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

function Dashboard() {
  const t = thresholds;

  // ── Live data state (falls back to mock when null) ────────────────────────
  const [today,       setToday]       = useState(null);
  const [hrReadings,  setHrReadings]  = useState(null);
  const [weeklySums,  setWeeklySums]  = useState(null);
  const [syncStatus,  setSyncStatus]  = useState(null);
  const [dataLoading, setDataLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const [tod, sums, sync] = await Promise.allSettled([
          fetchToday(),
          fetchSummaries(daysAgo(7), todayStr()),
          fetchSyncStatus(),
        ]);

        if (!alive) return;
        if (tod.status   === 'fulfilled') setToday(tod.value);
        if (sums.status  === 'fulfilled') setWeeklySums(sums.value);
        if (sync.status  === 'fulfilled') setSyncStatus(sync.value);

        // Load HR readings for today separately (can be large)
        const hrResult = await fetchHeartRateForDay(todayStr()).catch(() => null);
        if (alive && hrResult?.length) setHrReadings(hrResult);
      } catch (e) {
        console.warn('Dashboard data fetch failed, using mock data:', e.message);
      } finally {
        if (alive) setDataLoading(false);
      }
    }
    load();
    return () => { alive = false; };
  }, []);

  // ── Real data when synced, demo data otherwise ───────────────────────────
  const hasSyncedData = today !== null;

  const r = {
    heartRate:   today?.heartRate?.avg       ?? currentReadings.heartRate,
    restingHR:   today?.heartRate?.resting   ?? currentReadings.restingHR,
    steps:       today?.steps                ?? currentReadings.steps,
    stepsGoal:   10000,
    sleepHours:  minutesToHours(today?.sleep?.totalMinutes) ?? currentReadings.sleepHours,
    sleepTarget: 7,
    spo2:        today?.bloodOxygen?.avg     ?? currentReadings.spo2,
  };

  const hrElevated = r.heartRate > t.maxHR;
  const stepPct    = Math.round((r.steps / r.stepsGoal) * 100);
  const pulseDur   = Math.round(60000 / r.heartRate);

  const hrData  = hrReadings?.length ? hrReadingsToChart(hrReadings) : heartRateHistory;
  const avgBpm  = Math.round(hrData.reduce((a, b) => a + b.bpm, 0) / hrData.length);
  const peakBpm = Math.max(...hrData.map(d => d.bpm));

  const weeklyData = weeklySums?.length
    ? summariesToWeeklyData(weeklySums)
    : stepHistory.map(d => ({ day: d.day, steps: Math.round(d.steps / 1000 * 10), active: d.active, sleep: Math.round(d.sleep * 10) }));

  // ── Sync subtitle ─────────────────────────────────────────────────────────
  const syncSubtitle = syncStatus?.minutesAgo != null
    ? `Galaxy Watch 6 · last sync ${syncStatus.minutesAgo}m ago`
    : dataLoading
      ? 'Loading sync status…'
      : 'Galaxy Watch 6 · sync pending';

  return (
    <div className="dash-page">
      <TopBar
        title="Monitor your"
        titleEm="vitals"
        subtitle={
          <>
            <span className={`pulse-dot${hrElevated ? ' pulse-dot--danger' : ''}`} style={{ '--pulse-dur': `${pulseDur}ms` }} />
            {syncSubtitle}
          </>
        }
      />

      {!dataLoading && !hasSyncedData && (
        <div style={{ padding: '6px 14px', background: 'var(--ink-2)', borderRadius: 8, border: '1px dashed var(--border)', fontSize: 12, color: 'var(--fg-tertiary)', marginBottom: 'var(--s-3)' }}>
          Showing demo data · Sync your watch to see live readings
        </div>
      )}

      <div className="hero-tiles">
        <div className="hero-tile hero-tile--lime">
          <div className="hero-tile-head">
            <div>
              <div className="hero-tile-label">Heart Rate</div>
              <div className="hero-tile-sub">BPM · {dataLoading ? 'loading…' : 'live'}</div>
            </div>
            <div className="hero-tile-icon" style={{ background: 'rgba(17,20,17,0.1)' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 21s-7-4.5-7-11a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6.5-7 11-7 11z" /></svg>
            </div>
          </div>
          <div className="hero-tile-value-row">
            <span className="hero-tile-value" style={{ color: hrElevated ? '#5a1f10' : 'var(--accent-ink)' }}>{r.heartRate}</span>
            <span className={`hero-tile-delta ${hrElevated ? 'bad' : 'up'}`}>{hrElevated ? '▲ above max' : '— in range'}</span>
          </div>
        </div>

        <div className="hero-tile hero-tile--lilac">
          <div className="hero-tile-head">
            <div>
              <div className="hero-tile-label">Resting HR</div>
              <div className="hero-tile-sub">today's reading</div>
            </div>
            <div className="hero-tile-icon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M22 12h-4l-3 9L9 3l-3 9H2" /></svg>
            </div>
          </div>
          <div className="hero-tile-value-row">
            <span className="hero-tile-value">{r.restingHR}</span>
          </div>
        </div>

        <div className="hero-tile hero-tile--sky">
          <div className="hero-tile-head">
            <div>
              <div className="hero-tile-label">Steps</div>
              <div className="hero-tile-sub">{stepPct}% · goal {r.stepsGoal.toLocaleString()}</div>
            </div>
            <div className="hero-tile-icon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="8" cy="6" r="2" /><path d="m5 22 3-8 4 2 4-6 3 4" /></svg>
            </div>
          </div>
          <div className="hero-tile-value-row">
            <span className="hero-tile-value">{(r.steps / 1000).toFixed(1)}<span style={{ fontSize: 22 }}>k</span></span>
          </div>
          <div style={{ height: 8, background: 'rgba(17,20,17,0.08)', borderRadius: 999, overflow: 'hidden', marginTop: 8 }}>
            <div style={{ height: '100%', width: `${Math.min(stepPct, 100)}%`, background: 'var(--ink)', borderRadius: 999 }} />
          </div>
        </div>

        <div className="hero-tile hero-tile--butter">
          <div className="hero-tile-head">
            <div>
              <div className="hero-tile-label">Sleep last night</div>
              <div className="hero-tile-sub">Target {r.sleepTarget}h</div>
            </div>
            <div className="hero-tile-icon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
            </div>
          </div>
          <div className="hero-tile-value-row">
            <span className="hero-tile-value">{r.sleepHours.toFixed(1)}<span style={{ fontSize: 22 }}>h</span></span>
            <span className={`hero-tile-delta ${r.sleepHours >= r.sleepTarget ? 'up' : 'bad'}`}>
              {r.sleepHours >= r.sleepTarget ? '✓ on target' : `−${((r.sleepTarget - r.sleepHours) * 60).toFixed(0)}m`}
            </span>
          </div>
        </div>
      </div>

      <div className="dash-grid">
        <div className="hr-chart-card">
          <div className="hr-chart-head">
            <div>
              <h2>Heart rate <em>today</em></h2>
              <div className="hr-chart-legend" style={{ marginTop: 8 }}>
                <span><span className="dot" style={{ background: 'var(--ink)' }} />BPM</span>
                <span><span className="dot" style={{ background: 'var(--danger)' }} />Peak &gt; {t.maxHR}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--fg-muted)' }}>Range 40–140</span>
              </div>
            </div>
          </div>
          <div className="hr-now-row">
            <span className={`hr-now-big${hrElevated ? ' danger' : ''}`}>{r.heartRate ?? '--'}</span>
            <span className="hr-now-unit">bpm · current</span>
            <div className="hr-now-meta">
              <div className="hr-now-meta-item"><span className="hr-now-meta-k">24h avg</span><span className="hr-now-meta-v">{avgBpm != null ? `${avgBpm} bpm` : '--'}</span></div>
              <div className="hr-now-meta-item"><span className="hr-now-meta-k">24h peak</span><span className="hr-now-meta-v" style={{ color: 'var(--danger)' }}>{peakBpm != null ? `${peakBpm} bpm` : '--'}</span></div>
            </div>
          </div>
          <AreaChart data={hrData} xKey="time" yKey="bpm" yMin={40} yMax={140} threshold={t.maxHR} height={220} color="var(--ink)" />
        </div>

        <div className="vitals-circles-card">
          <div>
            <h3>Body <em>balance</em></h3>
            <div className="sub" style={{ marginTop: 4 }}>Live · Galaxy Watch 6</div>
          </div>
          <div className="overlap-circles">
            <div className="bubble" style={{ left: '4%', top: '10%', width: 130, height: 130, background: 'var(--pastel-lilac)', color: 'var(--ink)' }}>
              <span className="bubble-val" style={{ fontSize: 36 }}>{r.spo2}<small style={{ fontSize: 14 }}>%</small></span>
              <span className="bubble-unit">Oxygen</span>
            </div>
            <div className="bubble" style={{ right: '4%', top: '0%', width: 100, height: 100, background: 'var(--ink-2)', color: '#fff', border: '2px solid rgba(255,255,255,0.08)' }}>
              <span className="bubble-val" style={{ fontSize: 26, color: 'var(--accent)' }}>{r.restingHR}</span>
              <span className="bubble-unit">Rest BPM</span>
            </div>
            <div className="bubble" style={{ right: '20%', bottom: '0%', width: 120, height: 120, background: 'var(--accent)', color: 'var(--accent-ink)' }}>
              <span className="bubble-val" style={{ fontSize: 30 }}>{r.sleepHours.toFixed(1)}<small style={{ fontSize: 13 }}>h</small></span>
              <span className="bubble-unit">Sleep</span>
            </div>
          </div>
          <div style={{ paddingTop: 'var(--s-3)', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
            <div className="vitals-bar-row">
              <span className="vitals-bar-label">Move</span>
              <div className="vitals-bar-track"><div className="vitals-bar-fill" style={{ '--pct': `${Math.min(stepPct, 100)}%`, '--bar': 'var(--accent)' }} /></div>
              <span className="vitals-bar-pct">{stepPct}<small>%</small></span>
            </div>
            <div className="vitals-bar-row">
              <span className="vitals-bar-label">SpO2</span>
              <div className="vitals-bar-track"><div className="vitals-bar-fill" style={{ '--pct': `${Math.min(r.spo2, 100)}%`, '--bar': 'var(--pastel-lilac)' }} /></div>
              <span className="vitals-bar-pct">{r.spo2}<small>%</small></span>
            </div>
          </div>
        </div>
      </div>

      <div className="third-grid">
        <div className="weekly-chart-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--s-3)' }}>
            <div>
              <h3>Weekly <em>rhythm</em></h3>
              <div style={{ fontSize: 12, color: 'var(--fg-tertiary)', marginTop: 4, fontFamily: 'var(--font-mono)' }}>Steps · active min · sleep × 7 days</div>
            </div>
            <div className="hr-chart-legend">
              <span><span className="dot" style={{ background: 'var(--ink)' }} />Steps (k)</span>
              <span><span className="dot" style={{ background: 'var(--accent)' }} />Active min</span>
              <span><span className="dot" style={{ background: 'var(--pastel-lilac)' }} />Sleep (h)</span>
            </div>
          </div>
          <StackedBarChart data={weeklyData} xKey="day" series={[{ key: 'steps', color: 'var(--ink)' }, { key: 'active', color: 'var(--accent)' }, { key: 'sleep', color: 'var(--pastel-lilac)' }]} height={240} />
        </div>

        <div className="alerts-mini-card">
          <h3>Recent alerts <span className="count">3</span></h3>
          {[
            { id: 'a1', severity: 'Critical', type: 'High Heart Rate', message: `${peakBpm} bpm detected at 17:04`, time: '5:04 PM' },
            { id: 'a2', severity: 'Critical', type: 'Low SpO2',         message: '92% saturation during sleep',   time: '3:18 AM' },
            { id: 'a3', severity: 'Warning',  type: 'Low Sleep',        message: `${r.sleepHours.toFixed(1)}h, below ${r.sleepTarget}h target`, time: '7:00 AM' },
          ].map(a => {
            const v = a.severity === 'Critical' ? 'crit' : 'warn';
            return (
              <div key={a.id} className="alert-mini">
                <div className={`alert-mini-icon ${v}`}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 9v4M12 17h.01" /><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3z" /></svg>
                </div>
                <div className="alert-mini-body">
                  <div className="alert-mini-title">{a.type}</div>
                  <div className="alert-mini-meta">{a.severity} · {a.message}</div>
                </div>
                <span className="alert-mini-time">{a.time}</span>
              </div>
            );
          })}
          <Link to="/alerts" style={{ display: 'block', textAlign: 'center', fontSize: 12, fontWeight: 600, color: 'var(--ink)', marginTop: 'var(--s-2)', paddingTop: 'var(--s-2)', borderTop: '1px solid var(--border)' }}>
            View all alerts →
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
