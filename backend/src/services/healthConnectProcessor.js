/**
 * healthConnectProcessor.js
 *
 * Normalizes and aggregates raw Health Connect payloads from the
 * Pixel 9 XL / Samsung Galaxy Watch 6 Classic into daily summaries
 * suitable for AI analysis and chart display.
 *
 * Android Health Connect SDK reference:
 *   https://developer.android.com/health-and-fitness/guides/health-connect
 *
 * Samsung Health SDK syncs into Health Connect automatically on
 * Galaxy Watch 6 + Android 14+ — no separate Samsung integration needed.
 */

/**
 * Builds a compact daily summary from a raw sync payload.
 * Called after saving a sync to Firestore; result is upserted to dailySummaries.
 */
function buildDailySummary(payload) {
  const { metrics, timestamp, deviceInfo } = payload;
  const date = timestamp.slice(0, 10);

  const summary = {
    date,
    device: deviceInfo?.model ?? 'Unknown',
    watch: deviceInfo?.watchModel ?? 'Unknown',
    lastSyncedAt: timestamp,
  };

  // Steps
  if (metrics.steps) {
    summary.steps = metrics.steps.count ?? 0;
  }

  // Calories
  if (metrics.calories) {
    summary.activeCalories = metrics.calories.active ?? 0;
    summary.totalCalories = metrics.calories.total ?? 0;
  }

  // Heart rate — compute resting, average, max
  if (metrics.heartRate?.length) {
    const bpms = metrics.heartRate.map((r) => r.bpm);
    summary.heartRate = {
      avg: Math.round(average(bpms)),
      max: Math.max(...bpms),
      min: Math.min(...bpms),
      resting: computeRestingHR(metrics.heartRate),
      readingCount: bpms.length,
    };
  }

  // Sleep — total minutes, efficiency score, stage breakdown
  if (metrics.sleep) {
    summary.sleep = computeSleepSummary(metrics.sleep);
  }

  // Workouts
  if (metrics.workouts?.length) {
    summary.workouts = metrics.workouts.map((w) => ({
      type: w.type,
      durationMinutes: w.durationMinutes,
      calories: w.calories,
      avgHeartRate: w.avgHeartRate,
      maxHeartRate: w.maxHeartRate,
      distance: w.distance,
    }));
    summary.totalWorkoutMinutes = metrics.workouts.reduce(
      (acc, w) => acc + (w.durationMinutes ?? 0), 0
    );
  }

  // Blood oxygen (SpO2)
  if (metrics.bloodOxygen?.length) {
    const spO2s = metrics.bloodOxygen.map((r) => r.percentage);
    summary.bloodOxygen = {
      avg: parseFloat(average(spO2s).toFixed(1)),
      min: Math.min(...spO2s),
    };
  }

  // Stress (Samsung Health provides this via Galaxy Watch)
  if (metrics.stress?.length) {
    const levels = metrics.stress.map((r) => r.level);
    summary.stress = {
      avg: Math.round(average(levels)),
      max: Math.max(...levels),
      label: stressLabel(Math.round(average(levels))),
    };
  }

  // Body temperature
  if (metrics.bodyTemperature?.length) {
    const temps = metrics.bodyTemperature.map((r) => r.celsius);
    summary.bodyTemperature = {
      avg: parseFloat(average(temps).toFixed(2)),
    };
  }

  return summary;
}

// ── Sleep processing ──────────────────────────────────────────────────────────

function computeSleepSummary(sleep) {
  const summary = {
    startTime: sleep.startTime,
    endTime: sleep.endTime,
    totalMinutes: sleep.totalMinutes ?? minutesBetween(sleep.startTime, sleep.endTime),
  };

  if (sleep.stages?.length) {
    const stageTotals = { awake: 0, light: 0, deep: 0, rem: 0 };
    for (const s of sleep.stages) {
      const mins = minutesBetween(s.startTime, s.endTime);
      stageTotals[s.stage] = (stageTotals[s.stage] ?? 0) + mins;
    }
    summary.stages = stageTotals;

    // Sleep efficiency = time asleep / time in bed
    const inBed = summary.totalMinutes;
    const asleep = inBed - (stageTotals.awake ?? 0);
    summary.efficiency = inBed > 0 ? parseFloat(((asleep / inBed) * 100).toFixed(1)) : 0;

    // Quality score (0–100): weights: deep 40%, REM 30%, light 20%, efficiency 10%
    const deepPct  = inBed > 0 ? stageTotals.deep / inBed : 0;
    const remPct   = inBed > 0 ? stageTotals.rem  / inBed : 0;
    const lightPct = inBed > 0 ? stageTotals.light / inBed : 0;
    summary.qualityScore = Math.min(100, Math.round(
      (deepPct  * 40 / 0.20) +   // ideal deep ~20% of sleep
      (remPct   * 30 / 0.22) +   // ideal REM  ~22%
      (lightPct * 20 / 0.50) +   // ideal light ~50%
      (summary.efficiency * 0.10)
    ));
  }

  return summary;
}

// ── Heart rate helpers ────────────────────────────────────────────────────────

/**
 * Resting HR = average of readings tagged 'resting', or lowest 10th percentile.
 */
function computeRestingHR(readings) {
  const resting = readings.filter((r) => r.type === 'resting');
  if (resting.length > 0) {
    return Math.round(average(resting.map((r) => r.bpm)));
  }
  const sorted = [...readings].sort((a, b) => a.bpm - b.bpm);
  const p10 = sorted.slice(0, Math.max(1, Math.floor(sorted.length * 0.1)));
  return Math.round(average(p10.map((r) => r.bpm)));
}

// ── Utility ───────────────────────────────────────────────────────────────────

function average(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function minutesBetween(start, end) {
  return Math.round((new Date(end) - new Date(start)) / 60000);
}

function stressLabel(avg) {
  if (avg < 25)  return 'low';
  if (avg < 50)  return 'moderate';
  if (avg < 75)  return 'high';
  return 'very_high';
}

/**
 * Returns a plain-English summary string of a daily summary object.
 * Used as context when prompting Gemini.
 */
function summaryToText(summary) {
  const lines = [`Date: ${summary.date}`];

  if (summary.steps !== undefined)
    lines.push(`Steps: ${summary.steps.toLocaleString()}`);

  if (summary.heartRate)
    lines.push(`Heart rate — avg: ${summary.heartRate.avg} bpm, resting: ${summary.heartRate.resting} bpm, max: ${summary.heartRate.max} bpm`);

  if (summary.sleep) {
    lines.push(`Sleep — ${summary.sleep.totalMinutes} min total`);
    if (summary.sleep.stages)
      lines.push(`  Stages — deep: ${summary.sleep.stages.deep}m, REM: ${summary.sleep.stages.rem}m, light: ${summary.sleep.stages.light}m, awake: ${summary.sleep.stages.awake}m`);
    if (summary.sleep.qualityScore !== undefined)
      lines.push(`  Quality score: ${summary.sleep.qualityScore}/100, Efficiency: ${summary.sleep.efficiency}%`);
  }

  if (summary.workouts?.length)
    lines.push(`Workouts: ${summary.workouts.map((w) => `${w.type} (${w.durationMinutes}min)`).join(', ')}`);

  if (summary.activeCalories !== undefined)
    lines.push(`Calories — active: ${summary.activeCalories} kcal, total: ${summary.totalCalories} kcal`);

  if (summary.bloodOxygen)
    lines.push(`SpO2 — avg: ${summary.bloodOxygen.avg}%, min: ${summary.bloodOxygen.min}%`);

  if (summary.stress)
    lines.push(`Stress — avg: ${summary.stress.avg}/100 (${summary.stress.label}), peak: ${summary.stress.max}`);

  if (summary.bodyTemperature)
    lines.push(`Body temperature: ${summary.bodyTemperature.avg}°C`);

  return lines.join('\n');
}

module.exports = { buildDailySummary, summaryToText };
