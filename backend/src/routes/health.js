/**
 * /api/health
 *
 * Query routes for the React frontend to retrieve stored health data.
 * All routes require Firebase authentication.
 */
const express = require('express');
const router = express.Router();

const { authenticate } = require('../middleware/auth');
const {
  getDailySummaries,
  getDailySummaryByDate,
  getHeartRateForDay,
  getWorkouts,
  getSleepRecords,
  getUserProfile,
  upsertUserProfile,
  deleteUserAllData,
} = require('../services/firestoreService');
const { getAuth } = require('../config/firebase');

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function nDaysAgo(n) {
  const d = new Date(); d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

// ── Daily summaries ───────────────────────────────────────────────────────────

/**
 * GET /api/health/summaries?start=YYYY-MM-DD&end=YYYY-MM-DD
 * Returns daily summaries for a date range (default: last 30 days).
 * This is the primary endpoint for dashboard charts.
 */
router.get('/summaries', authenticate, async (req, res) => {
  try {
    const uid = req.user.uid;
    const start = req.query.start ?? nDaysAgo(30);
    const end   = req.query.end   ?? todayStr();

    const summaries = await getDailySummaries(uid, start, end);
    res.json({ summaries, count: summaries.length, start, end });
  } catch (err) {
    console.error('[health/summaries]', err);
    res.status(500).json({ error: 'Failed to fetch summaries' });
  }
});

/**
 * GET /api/health/summary/:date
 * Returns a single day's summary (YYYY-MM-DD).
 */
router.get('/summary/:date', authenticate, async (req, res) => {
  try {
    const summary = await getDailySummaryByDate(req.user.uid, req.params.date);
    if (!summary) return res.status(404).json({ error: 'No data for this date' });
    res.json(summary);
  } catch (err) {
    console.error('[health/summary/:date]', err);
    res.status(500).json({ error: 'Failed to fetch summary' });
  }
});

// ── Heart rate ────────────────────────────────────────────────────────────────

/**
 * GET /api/health/heart-rate/:date
 * Returns all heart rate readings for a day (for detailed line charts).
 */
router.get('/heart-rate/:date', authenticate, async (req, res) => {
  try {
    const readings = await getHeartRateForDay(req.user.uid, req.params.date);
    res.json({ date: req.params.date, readings, count: readings.length });
  } catch (err) {
    console.error('[health/heart-rate]', err);
    res.status(500).json({ error: 'Failed to fetch heart rate data' });
  }
});

// ── Workouts ──────────────────────────────────────────────────────────────────

/**
 * GET /api/health/workouts?start=YYYY-MM-DD&end=YYYY-MM-DD
 * Returns all workout sessions in a date range.
 */
router.get('/workouts', authenticate, async (req, res) => {
  try {
    const uid = req.user.uid;
    const start = req.query.start ?? nDaysAgo(30);
    const end   = req.query.end   ?? todayStr();

    const workouts = await getWorkouts(uid, start, end);
    res.json({ workouts, count: workouts.length, start, end });
  } catch (err) {
    console.error('[health/workouts]', err);
    res.status(500).json({ error: 'Failed to fetch workouts' });
  }
});

// ── Sleep ─────────────────────────────────────────────────────────────────────

/**
 * GET /api/health/sleep?start=YYYY-MM-DD&end=YYYY-MM-DD
 * Returns sleep records in a date range.
 */
router.get('/sleep', authenticate, async (req, res) => {
  try {
    const uid = req.user.uid;
    const start = req.query.start ?? nDaysAgo(14);
    const end   = req.query.end   ?? todayStr();

    const records = await getSleepRecords(uid, start, end);
    res.json({ sleep: records, count: records.length, start, end });
  } catch (err) {
    console.error('[health/sleep]', err);
    res.status(500).json({ error: 'Failed to fetch sleep records' });
  }
});

// ── Today snapshot ────────────────────────────────────────────────────────────

/**
 * GET /api/health/today
 * Returns today's summary — convenience endpoint for the dashboard home card.
 */
router.get('/today', authenticate, async (req, res) => {
  try {
    const summary = await getDailySummaryByDate(req.user.uid, todayStr());
    res.json(summary ?? { message: 'No data synced today yet.' });
  } catch (err) {
    console.error('[health/today]', err);
    res.status(500).json({ error: 'Failed to fetch today summary' });
  }
});

// ── User profile ──────────────────────────────────────────────────────────────

/**
 * GET /api/health/profile
 * Returns user's saved profile (age, weight, height, goals).
 */
router.get('/profile', authenticate, async (req, res) => {
  try {
    const profile = await getUserProfile(req.user.uid);
    res.json(profile ?? {});
  } catch (err) {
    console.error('[health/profile GET]', err);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

/**
 * PUT /api/health/profile
 * Upserts user profile data.
 * Body: { age?, weightKg?, heightCm?, fitnessGoal?, name? }
 */
router.put('/profile', authenticate, async (req, res) => {
  try {
    await upsertUserProfile(req.user.uid, req.body);
    res.json({ message: 'Profile updated' });
  } catch (err) {
    console.error('[health/profile PUT]', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

/**
 * DELETE /api/health/profile
 * Permanently deletes all user data from Firestore and removes the Firebase Auth account.
 */
router.delete('/profile', authenticate, async (req, res) => {
  const uid = req.user.uid;
  try {
    await deleteUserAllData(uid);
    await getAuth().deleteUser(uid);
    res.json({ message: 'Account deleted' });
  } catch (err) {
    console.error('[health/profile DELETE]', err);
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

module.exports = router;
