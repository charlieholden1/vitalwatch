import axios from 'axios';
import { getIdToken } from './firebase';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000';

// ── Axios instance ────────────────────────────────────────────────────────────

const client = axios.create({ baseURL: BASE_URL, timeout: 60000 });

// Automatically attach Firebase ID token to every request
client.interceptors.request.use(async config => {
  try {
    const token = await getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  } catch (_) {
    // Not signed in — request will get a 401 from the backend
  }
  return config;
});

// ── Health data ───────────────────────────────────────────────────────────────

/** Today's snapshot — used for the Dashboard hero tiles. */
export async function fetchToday() {
  const { data } = await client.get('/api/health/today');
  return data;
}

/**
 * Daily summaries for a date range — used for charts.
 * @param {string} start  YYYY-MM-DD
 * @param {string} end    YYYY-MM-DD
 */
export async function fetchSummaries(start, end) {
  const { data } = await client.get('/api/health/summaries', { params: { start, end } });
  return data.summaries ?? [];
}

/** Minute-level heart rate for a specific day. */
export async function fetchHeartRateForDay(date) {
  const { data } = await client.get(`/api/health/heart-rate/${date}`);
  return data.readings ?? [];
}

/** Sleep records for a date range. */
export async function fetchSleep(start, end) {
  const { data } = await client.get('/api/health/sleep', { params: { start, end } });
  return data.sleep ?? [];
}

/** Last sync status — for the subtitle "last sync X min ago". */
export async function fetchSyncStatus() {
  const { data } = await client.get('/api/sync/status');
  return data;
}

// ── AI Coaching ───────────────────────────────────────────────────────────────

/**
 * Daily health insights from Gemini.
 * @param {string} [date]  YYYY-MM-DD, defaults to today
 */
export async function fetchDailyInsights(date) {
  const { data } = await client.post('/api/coaching/insights', date ? { date } : {});
  return data;
}

/**
 * Workout recommendation from Gemini.
 * @param {string} goal              weight_loss | muscle_gain | endurance | general_fitness | recovery
 * @param {number} availableMinutes
 */
export async function fetchWorkoutRecommendation(goal = 'general_fitness', availableMinutes = 45) {
  const { data } = await client.post('/api/coaching/workout', { goal, availableMinutes }, { timeout: 90000 });
  return data;
}

/** Sleep coaching — analyzes last 7 nights. */
export async function fetchSleepCoaching() {
  const { data } = await client.get('/api/coaching/sleep');
  return data;
}

/**
 * Send a chat message to the Gemini coach.
 * @param {string}   message
 * @param {Array}    conversationHistory  [{role, parts}]
 * @returns {{ reply: string, updatedHistory: Array }}
 */
export async function sendChatMessage(message, conversationHistory = []) {
  const { data } = await client.post('/api/coaching/chat', { message, conversationHistory });
  return data;
}

// ── User profile ──────────────────────────────────────────────────────────────

export async function fetchProfile() {
  const { data } = await client.get('/api/health/profile');
  return data;
}

export async function updateProfile(profileData) {
  const { data } = await client.put('/api/health/profile', profileData);
  return data;
}

export async function deleteAccount() {
  const { data } = await client.delete('/api/health/profile');
  return data;
}

// ── Utility ───────────────────────────────────────────────────────────────────

/** Returns YYYY-MM-DD for N days ago. */
export function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

export function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
