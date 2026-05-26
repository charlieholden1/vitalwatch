const { getDb } = require('../config/firebase');
const { v4: uuidv4 } = require('uuid');

// ── Collection paths ──────────────────────────────────────────────────────────
const col = (uid) => `users/${uid}/healthData`;
const summaryCol = (uid) => `users/${uid}/dailySummaries`;
const profileCol = () => `userProfiles`;

// ── Write ─────────────────────────────────────────────────────────────────────

/**
 * Saves a full health sync payload from the phone/watch.
 * Each sync is stored as its own document under the user's healthData sub-collection.
 */
async function saveHealthSync(uid, payload) {
  const db = getDb();
  const id = uuidv4();
  const doc = {
    id,
    uid,
    syncedAt: new Date().toISOString(),
    ...payload,
  };
  await db.collection(col(uid)).doc(id).set(doc);
  return id;
}

/**
 * Upserts (creates or merges) a daily summary document.
 * Key: YYYY-MM-DD derived from a given date string.
 */
async function upsertDailySummary(uid, date, summaryData) {
  const db = getDb();
  const dateKey = date.slice(0, 10); // YYYY-MM-DD
  const ref = db.collection(summaryCol(uid)).doc(dateKey);
  await ref.set({ uid, date: dateKey, updatedAt: new Date().toISOString(), ...summaryData }, { merge: true });
  return dateKey;
}

// ── Read ──────────────────────────────────────────────────────────────────────

/**
 * Returns all health sync documents for a user within a date range.
 * startDate / endDate: ISO date strings (YYYY-MM-DD or full ISO)
 */
async function getHealthData(uid, startDate, endDate) {
  const db = getDb();
  let query = db.collection(col(uid));

  if (startDate) query = query.where('timestamp', '>=', startDate);
  if (endDate)   query = query.where('timestamp', '<=', endDate + 'T23:59:59Z');

  query = query.orderBy('timestamp', 'desc').limit(500);

  const snap = await query.get();
  return snap.docs.map((d) => d.data());
}

/**
 * Returns daily summaries for a date range.
 */
async function getDailySummaries(uid, startDate, endDate) {
  const db = getDb();
  let query = db.collection(summaryCol(uid));
  if (startDate) query = query.where('date', '>=', startDate.slice(0, 10));
  if (endDate)   query = query.where('date', '<=', endDate.slice(0, 10));
  query = query.orderBy('date', 'desc').limit(90);

  const snap = await query.get();
  return snap.docs.map((d) => d.data());
}

/**
 * Returns a single day's summary, or null if not found.
 */
async function getDailySummaryByDate(uid, dateStr) {
  const db = getDb();
  const dateKey = dateStr.slice(0, 10);
  const doc = await db.collection(summaryCol(uid)).doc(dateKey).get();
  return doc.exists ? doc.data() : null;
}

/**
 * Returns the latest N syncs (for showing "last synced" info).
 */
async function getLatestSyncs(uid, limit = 5) {
  const db = getDb();
  const snap = await db.collection(col(uid)).orderBy('syncedAt', 'desc').limit(limit).get();
  return snap.docs.map((d) => d.data());
}

/**
 * Returns raw heart rate readings for a day (useful for detailed charts).
 */
async function getHeartRateForDay(uid, dateStr) {
  const records = await getHealthData(uid, dateStr, dateStr);
  const allReadings = records.flatMap((r) => r.metrics?.heartRate ?? []);
  return allReadings.sort((a, b) => new Date(a.time) - new Date(b.time));
}

/**
 * Returns all workout sessions in a date range.
 */
async function getWorkouts(uid, startDate, endDate) {
  const records = await getHealthData(uid, startDate, endDate);
  return records.flatMap((r) => r.metrics?.workouts ?? []);
}

/**
 * Returns all sleep records in a date range.
 */
async function getSleepRecords(uid, startDate, endDate) {
  const records = await getHealthData(uid, startDate, endDate);
  return records.flatMap((r) => (r.metrics?.sleep ? [r.metrics.sleep] : []));
}

// ── User profile ──────────────────────────────────────────────────────────────

async function getUserProfile(uid) {
  const db = getDb();
  const doc = await db.collection(profileCol()).doc(uid).get();
  return doc.exists ? doc.data() : null;
}

async function upsertUserProfile(uid, profileData) {
  const db = getDb();
  await db.collection(profileCol()).doc(uid).set(
    { uid, updatedAt: new Date().toISOString(), ...profileData },
    { merge: true }
  );
}

async function deleteUserAllData(uid) {
  const db = getDb();

  const deleteCollection = async (collectionPath) => {
    const snap = await db.collection(collectionPath).get();
    if (snap.empty) return;
    for (let i = 0; i < snap.docs.length; i += 500) {
      const batch = db.batch();
      snap.docs.slice(i, i + 500).forEach(doc => batch.delete(doc.ref));
      await batch.commit();
    }
  };

  await deleteCollection(`users/${uid}/healthData`);
  await deleteCollection(`users/${uid}/dailySummaries`);
  await db.collection(profileCol()).doc(uid).delete();
}

module.exports = {
  saveHealthSync,
  upsertDailySummary,
  getHealthData,
  getDailySummaries,
  getDailySummaryByDate,
  getLatestSyncs,
  getHeartRateForDay,
  getWorkouts,
  getSleepRecords,
  getUserProfile,
  upsertUserProfile,
  deleteUserAllData,
};
