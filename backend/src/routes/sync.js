/**
 * /api/sync
 *
 * Data ingestion from the Pixel 9 XL companion app.
 * The Android app uses Health Connect SDK to read data from the phone and
 * Samsung Galaxy Watch 6 Classic, then POSTs it here.
 *
 * All routes require Firebase auth.
 */
const express = require('express');
const router = express.Router();

const { authenticate } = require('../middleware/auth');
const { validate, healthSyncSchema } = require('../middleware/validate');
const { saveHealthSync, upsertDailySummary, getLatestSyncs } = require('../services/firestoreService');
const { buildDailySummary } = require('../services/healthConnectProcessor');

/**
 * POST /api/sync/health-data
 *
 * Main ingestion endpoint. The Android companion app calls this after
 * reading from Health Connect (which aggregates Pixel sensors + Galaxy Watch data).
 *
 * Body: healthSyncSchema (see middleware/validate.js)
 */
router.post('/health-data', authenticate, validate(healthSyncSchema), async (req, res) => {
  try {
    const uid = req.user.uid;
    const payload = req.body;

    // 1. Persist the raw sync document
    const syncId = await saveHealthSync(uid, payload);

    // 2. Build and upsert an aggregated daily summary for fast reads
    const summary = buildDailySummary(payload);
    await upsertDailySummary(uid, payload.timestamp, summary);

    console.log(`[sync] uid=${uid} date=${payload.timestamp.slice(0, 10)} syncId=${syncId}`);

    res.status(201).json({
      message: 'Health data synced successfully',
      syncId,
      date: payload.timestamp.slice(0, 10),
      summaryPreview: {
        steps: summary.steps,
        heartRateAvg: summary.heartRate?.avg,
        sleepMinutes: summary.sleep?.totalMinutes,
        workouts: summary.workouts?.length ?? 0,
      },
    });
  } catch (err) {
    console.error('[sync] Error saving health data:', err);
    res.status(500).json({ error: 'Failed to save health data' });
  }
});

/**
 * GET /api/sync/status
 *
 * Returns info about the user's last few syncs — useful for the app to
 * display "Last synced: X minutes ago" and detect stale data.
 */
router.get('/status', authenticate, async (req, res) => {
  try {
    const syncs = await getLatestSyncs(req.user.uid, 5);

    if (!syncs.length) {
      return res.json({ status: 'no_data', message: 'No syncs found yet.' });
    }

    const latest = syncs[0];
    const minutesAgo = Math.round((Date.now() - new Date(latest.syncedAt)) / 60000);

    res.json({
      status: 'ok',
      lastSyncedAt: latest.syncedAt,
      minutesAgo,
      device: latest.deviceInfo?.model,
      watch: latest.deviceInfo?.watchModel,
      recentSyncs: syncs.map((s) => ({
        id: s.id,
        syncedAt: s.syncedAt,
        date: s.timestamp?.slice(0, 10),
      })),
    });
  } catch (err) {
    console.error('[sync] Error fetching status:', err);
    res.status(500).json({ error: 'Failed to fetch sync status' });
  }
});

module.exports = router;
