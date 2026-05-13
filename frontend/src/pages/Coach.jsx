import { useState, useEffect, useRef } from 'react';
import { aiHealthSummary, aiRecommendations, aiWeeklyPlan } from '../data/mockData';
import { TopBar } from './Dashboard';
import { useCoach } from '../lib/CoachContext';

function SliderInput({ label, unit, value, min, max, step, onChange }) {
  return (
    <div className="slider-row">
      <div className="slider-head">
        <label>{label}</label>
        <span className="slider-val">
          {typeof value === 'number' && value % 1 !== 0 ? value.toFixed(1) : value.toLocaleString()}
          <span className="unit">{unit}</span>
        </span>
      </div>
      <input
        type="range" className="slider"
        min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))}
      />
      <div className="slider-range"><span>{min.toLocaleString()}</span><span>{max.toLocaleString()}</span></div>
    </div>
  );
}

function scoreColor(st) {
  if (st === 'danger')  return 'var(--danger)';
  if (st === 'warning') return 'var(--warning)';
  if (st === 'success') return 'var(--success)';
  return 'var(--ink)';
}

// ── Markdown-lite renderer (bold and newlines only) ───────────────────────────
function renderText(text) {
  if (!text) return null;
  return text.split('\n').map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
      part.startsWith('**') && part.endsWith('**')
        ? <strong key={j}>{part.slice(2, -2)}</strong>
        : part
    );
    return <span key={i}>{parts}{i < text.split('\n').length - 1 && <br />}</span>;
  });
}

function Coach() {
  const s = aiHealthSummary;
  const [targets, setTargets] = useState({ sleepHours: 7, steps: 10000, restingHR: 68, spo2: 95, activityMinutes: 35 });
  const [doneSet, setDoneSet] = useState(new Set());
  const [input, setInput]     = useState('');
  const chatLogRef = useRef(null);

  const [refineInput, setRefineInput] = useState('');

  const {
    chat, chatLoading, send: ctxSend,
    insights, insightsLoading,
    goal, setGoal, mins, setMins,
    workoutRec, workoutLoading, getWorkoutPlan,
    refinePlan, refineLoading,
  } = useCoach();

  // Auto-scroll chat log
  useEffect(() => {
    if (chatLogRef.current) {
      chatLogRef.current.scrollTop = chatLogRef.current.scrollHeight;
    }
  }, [chat]);

  const send = (text) => {
    const msg = (text ?? input).trim();
    if (!msg) return;
    setInput('');
    ctxSend(msg);
  };

  const dialC = 2 * Math.PI * 62;

  const tracks = [
    { key: 'move',    label: 'Movement', color: 'var(--ink)' },
    { key: 'sleep',   label: 'Sleep',    color: 'var(--pastel-lilac)' },
    { key: 'recover', label: 'Recovery', color: 'var(--pastel-mint)' },
    { key: 'hydrate', label: 'Hydrate',  color: 'var(--accent)' },
  ];

  return (
    <div className="coach-page">
      <TopBar
        title="Your AI"
        titleEm="coach"
        subtitle="Powered by Gemini 2.5 Flash · educational, not diagnostic"
        rightControls={
          <button className="btn btn-lime btn-sm" onClick={() => getWorkoutPlan()} disabled={workoutLoading}>
            {workoutLoading ? 'Generating…' : 'Generate workout plan'}
          </button>
        }
      />

      <div className="coach-hero">
        <div className="coach-hero-priority">
          <div className="score-dial">
            <svg width={150} height={150}>
              <circle cx={75} cy={75} r={62} className="score-dial-track" />
              <circle
                cx={75} cy={75} r={62}
                className="score-dial-fill"
                strokeDasharray={dialC}
                strokeDashoffset={dialC * (1 - s.overallScore / 100)}
                transform="rotate(-90 75 75)"
              />
            </svg>
            <div className="score-dial-center">
              <span className="score-dial-val">{s.overallScore}</span>
              <span className="score-dial-sub">Health score</span>
            </div>
          </div>
          <div style={{ zIndex: 2 }}>
            <span className="eyebrow">
              {insightsLoading ? 'Loading insights…' : 'Today\'s insight'}
            </span>
            <h2>
              {insights
                ? insights.split('\n\n')[0].replace(/\*\*/g, '').slice(0, 120) + (insights.length > 120 ? '…' : '')
                : s.priority}
            </h2>
            <div className="meta-row">
              <span>Powered by · <b>Gemini 2.5 Flash</b></span>
              <span>Source · <b>Galaxy Watch 6</b></span>
            </div>
          </div>
        </div>

        {/* ── Chat ── */}
        <div className="coach-ask">
          <h3>
            <span className="pulse-dot" style={{ '--pulse-dur': '2000ms' }} />
            Ask the coach
          </h3>
          <div className="coach-ask-log" ref={chatLogRef}>
            {chat.length === 0 && insightsLoading && (
              <div className="coach-msg coach" style={{ opacity: 0.5 }}>Loading your daily insights…</div>
            )}
            {chat.map((m, i) => (
              <div key={i} className={`coach-msg ${m.who}`}>
                {m.who === 'coach' ? renderText(m.text) : m.text}
              </div>
            ))}
            {chatLoading && (
              <div className="coach-msg coach" style={{ opacity: 0.6 }}>Thinking…</div>
            )}
          </div>
          <div className="coach-ask-suggestions">
            <span className="chip-sug" onClick={() => send('Why is my resting heart rate elevated?')}>Why is RHR higher?</span>
            <span className="chip-sug" onClick={() => send('How was my sleep this week?')}>Sleep this week?</span>
            <span className="chip-sug" onClick={() => send('What workout should I do today?')}>Today\'s workout?</span>
            {workoutRec && <span className="chip-sug" onClick={() => send('Can you modify my workout plan to be shorter and more intense?')}>Modify my plan</span>}
          </div>
          <div className="coach-ask-row">
            <input
              placeholder="Type a question…"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && send()}
              disabled={chatLoading}
            />
            <button onClick={() => send()} disabled={chatLoading || !input.trim()}>Send</button>
          </div>
        </div>
      </div>

      {/* ── Workout recommendation panel ── */}
      {workoutRec && (
        <div className="card" style={{ margin: 'var(--s-4) 0', padding: 'var(--s-4)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 'var(--s-3)' }}>
            <h3>Your workout plan <em>today</em></h3>
            {refineLoading && <span style={{ fontSize: 12, color: 'var(--fg-tertiary)' }}>Updating plan…</span>}
          </div>
          <div style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--fg)', whiteSpace: 'pre-wrap', marginBottom: 'var(--s-4)' }}>
            {renderText(workoutRec)}
          </div>
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 'var(--s-3)' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fg-tertiary)', marginBottom: 'var(--s-2)' }}>Tweak this plan</div>
            <div style={{ display: 'flex', gap: 'var(--s-2)', marginBottom: 'var(--s-2)', flexWrap: 'wrap' }}>
              {['Make it shorter', 'More cardio', 'Lower intensity', 'Add stretching'].map(s => (
                <span key={s} className="chip-sug" style={{ fontSize: 11 }} onClick={() => { refinePlan(s); }}>{s}</span>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 'var(--s-2)' }}>
              <input
                style={{ flex: 1, padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--fg)', fontSize: 13 }}
                placeholder="e.g. swap running for cycling, cut to 30 min…"
                value={refineInput}
                onChange={e => setRefineInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && refineInput.trim()) { refinePlan(refineInput); setRefineInput(''); } }}
                disabled={refineLoading}
              />
              <button
                className="btn btn-lime btn-sm"
                disabled={refineLoading || !refineInput.trim()}
                onClick={() => { refinePlan(refineInput); setRefineInput(''); }}
              >
                {refineLoading ? '…' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="coach-scores">
        {s.scores.map(sc => (
          <div key={sc.label} className="score-tile">
            <div className="score-tile-ring">
              <svg width={44} height={44}>
                <circle cx={22} cy={22} r={18} className="score-tile-ring-track" />
                <circle
                  cx={22} cy={22} r={18}
                  className="score-tile-ring-fill"
                  stroke={scoreColor(sc.status)}
                  strokeDasharray={2 * Math.PI * 18}
                  strokeDashoffset={2 * Math.PI * 18 * (1 - sc.value / 100)}
                  transform="rotate(-90 22 22)"
                />
              </svg>
            </div>
            <div className="score-tile-body">
              <span className="score-tile-label">{sc.label}</span>
              <span className="score-tile-val">{sc.value}</span>
              <span className="score-tile-trend">{sc.trend}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="coach-grid">
        <section className="card coach-panel">
          <div>
            <h3>Plan inputs</h3>
            <div className="sub">Tune targets — regenerate workout plan live</div>
          </div>
          <SliderInput label="Sleep target" unit="hrs" value={targets.sleepHours} min={5} max={10} step={0.1} onChange={v => setTargets(t => ({ ...t, sleepHours: v }))} />
          <SliderInput label="Step goal" unit="steps" value={targets.steps} min={3000} max={20000} step={500} onChange={v => setTargets(t => ({ ...t, steps: v }))} />
          <SliderInput label="Resting HR goal" unit="bpm" value={targets.restingHR} min={50} max={90} step={1} onChange={v => setTargets(t => ({ ...t, restingHR: v }))} />
          <SliderInput label="SpO2 floor" unit="%" value={targets.spo2} min={90} max={100} step={1} onChange={v => setTargets(t => ({ ...t, spo2: v }))} />
          <SliderInput label="Available minutes" unit="min" value={mins} min={10} max={120} step={5} onChange={v => setMins(v)} />
          <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
            {['general_fitness', 'endurance', 'recovery', 'weight_loss'].map(g => (
              <button
                key={g}
                className={`btn btn-sm ${goal === g ? 'btn-lime' : 'btn-ghost'}`}
                onClick={() => setGoal(g)}
                style={{ fontSize: 11, padding: '4px 10px' }}
              >
                {g.replace('_', ' ')}
              </button>
            ))}
          </div>
          <button className="btn btn-lime btn-full" style={{ marginTop: 8 }} onClick={() => getWorkoutPlan()} disabled={workoutLoading}>
            {workoutLoading ? 'Generating…' : 'Generate workout plan'}
          </button>
        </section>

        <section>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 'var(--s-3)' }}>
            <div>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 22, letterSpacing: '-0.4px', fontWeight: 400 }}>Recommendations</h3>
              <div style={{ fontSize: 12, color: 'var(--fg-tertiary)', marginTop: 2 }}>{doneSet.size} of {aiRecommendations.length} completed today</div>
            </div>
          </div>
          <div className="rec-list">
            {aiRecommendations.map(r => {
              const done = doneSet.has(r.id);
              const prio = r.priority === 'High' ? 'high' : r.priority === 'Med' ? 'med' : 'low';
              return (
                <article key={r.id} className={`rec-item${done ? ' done' : ''}`} onClick={() => setDoneSet(prev => { const n = new Set(prev); n.has(r.id) ? n.delete(r.id) : n.add(r.id); return n; })}>
                  <div className="rec-check">✓</div>
                  <div className="rec-body">
                    <div className="rec-head">
                      <span className="cat-pill">{r.category}</span>
                      <span className={`prio-pill ${prio}`}>{r.priority}</span>
                      <span style={{ marginLeft: 'auto' }}>difficulty · {r.difficulty}</span>
                    </div>
                    <div className="rec-title">{r.title}</div>
                    <div className="rec-reason">{r.reason}</div>
                    <div className="rec-meta">
                      <span><b>{r.impactNum}</b> {r.impactLabel}</span>
                      <span>window · <b>{r.window}</b></span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="card coach-panel">
          <div>
            <h3>Signals</h3>
            <div className="sub">Inputs from your Galaxy Watch 6</div>
          </div>
          <div className="signals-list">
            {s.riskFlags.map((f, i) => (
              <div key={i} className="signal-item">
                <span className="dot-sq" />
                <div>
                  <div className="signal-title">{f.title}</div>
                  <div className="signal-meta">{f.meta}</div>
                </div>
              </div>
            ))}
          </div>
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 'var(--s-3)' }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>Disclaimer</div>
            <p style={{ fontSize: 11, color: 'var(--fg-muted)', marginTop: 6, lineHeight: 1.5 }}>
              Educational planning only. Not a diagnosis or emergency guidance. Share changes with your clinician.
            </p>
          </div>
        </section>
      </div>

      <section className="weekly-plan">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 'var(--s-2)' }}>
          <div>
            <h3>Weekly <em style={{ fontSize: 16, color: 'var(--fg-tertiary)', fontStyle: 'italic' }}>rhythm</em></h3>
            <div style={{ fontSize: 12, color: 'var(--fg-tertiary)', marginTop: 4 }}>4 tracks × 7 days · bar height = plan intensity</div>
          </div>
        </div>
        <div className="weekly-rhythm">
          <div className="weekly-row-head">
            <span>Track</span>
            {aiWeeklyPlan.map(d => <span key={d.day}>{d.day}</span>)}
          </div>
          {tracks.map(track => (
            <div key={track.key} className="weekly-row">
              <span className="weekly-label">
                <span className="weekly-label-dot" style={{ background: track.color }} />
                {track.label}
              </span>
              {aiWeeklyPlan.map(d => (
                <div key={d.day} className="weekly-cell" style={{ '--bar': `${d[track.key].pct}%`, '--bar-color': track.color }}>
                  <span className="weekly-cell-bar" />
                  <b>{d[track.key].label}</b>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default Coach;
