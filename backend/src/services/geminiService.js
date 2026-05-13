/**
 * geminiService.js
 *
 * All interactions with Gemini 2.5 Flash via Google's Generative AI SDK.
 * Provides four coaching capabilities:
 *   1. Daily personalized health insights
 *   2. Workout recommendations
 *   3. Sleep coaching
 *   4. Conversational "chat with your health data"
 */
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { summaryToText } = require('./healthConnectProcessor');

let genAI;
let model;

function getModel() {
  if (!model) {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: {
        temperature: 0.7,
        topP: 0.95,
        maxOutputTokens: 4096,
      },
    });
  }
  return model;
}

// ── System persona ────────────────────────────────────────────────────────────

const COACH_PERSONA = `You are a friendly, knowledgeable personal health coach integrated into a smartwatch health app.
The user wears a Samsung Galaxy Watch 6 Classic paired with a Pixel 9 XL. Their health data is synced via Android Health Connect.
You have access to their real metrics: steps, heart rate, sleep, workouts, calories, SpO2, stress, and body temperature.

Guidelines:
- Be warm, encouraging, and conversational — not clinical
- Give specific, actionable advice based on the actual data
- Flag any concerning patterns (e.g., consistently low SpO2, very high resting HR) with gentle concern
- Don't diagnose or prescribe; always suggest seeing a doctor for medical concerns
- Keep responses concise — 3-5 short paragraphs max unless the user asks for more detail
- Reference specific numbers from the data to make advice feel personal`;

// ── 1. Daily Insights ─────────────────────────────────────────────────────────

/**
 * Generates a personalized daily health summary for a given day.
 * @param {object} summary - Daily summary from Firestore (built by healthConnectProcessor)
 * @param {object|null} yesterdaySummary - Previous day summary for trend context
 */
async function generateDailyInsights(summary, yesterdaySummary = null) {
  const m = getModel();

  let contextText = `Today's health data:\n${summaryToText(summary)}`;
  if (yesterdaySummary) {
    contextText += `\n\nYesterday's data for comparison:\n${summaryToText(yesterdaySummary)}`;
  }

  const prompt = `${COACH_PERSONA}

${contextText}

Please provide:
1. A brief overall assessment of today's health metrics
2. What went well today
3. One or two areas to focus on tomorrow
4. A motivating closing thought

Keep it personal and reference the specific numbers.`;

  const result = await m.generateContent(prompt);
  return result.response.text();
}

// ── 2. Workout Recommendations ────────────────────────────────────────────────

/**
 * Recommends a workout based on recent health data and user goals.
 * @param {object[]} recentSummaries - Last 7 days of daily summaries
 * @param {string} goal - 'weight_loss' | 'muscle_gain' | 'endurance' | 'general_fitness' | 'recovery'
 * @param {number} availableMinutes - How long the user has today
 */
async function generateWorkoutRecommendation(recentSummaries, goal, availableMinutes) {
  const m = getModel();

  const recentContext = recentSummaries
    .slice(0, 7)
    .map((s) => summaryToText(s))
    .join('\n\n---\n\n');

  const latestSummary = recentSummaries[0];
  const avgRestingHR = latestSummary?.heartRate?.resting ?? 'unknown';
  const lastWorkouts = recentSummaries
    .flatMap((s) => s.workouts ?? [])
    .slice(0, 5)
    .map((w) => `${w.type} (${w.durationMinutes}min)`)
    .join(', ') || 'None logged';

  const prompt = `${COACH_PERSONA}

Recent 7-day health data:
${recentContext}

User goal: ${goal.replace('_', ' ')}
Available time today: ${availableMinutes} minutes
Current resting heart rate: ${avgRestingHR} bpm
Recent workouts: ${lastWorkouts}

Based on this data, please recommend:
1. The ideal workout type for today given their recovery state and goal
2. Specific structure: warm-up, main session, cool-down with durations
3. Target heart rate zones (use their resting HR to estimate max HR via 220-age formula if age unknown, otherwise note you're estimating)
4. Any modifications based on their recent stress or sleep data
5. What to watch for during the workout given their health metrics

Be specific and actionable.`;

  const result = await m.generateContent(prompt);
  return result.response.text();
}

// ── 3. Sleep Coaching ─────────────────────────────────────────────────────────

/**
 * Analyzes sleep patterns over recent nights and gives personalized coaching.
 * @param {object[]} sleepRecords - Recent sleep summaries (from dailySummaries)
 * @param {object[]} stressRecords - Corresponding daily stress data for context
 */
async function generateSleepCoaching(recentSummaries) {
  const m = getModel();

  const sleepContext = recentSummaries
    .filter((s) => s.sleep)
    .slice(0, 7)
    .map((s) => {
      const lines = [`Date: ${s.date}`, summaryToText(s)];
      return lines.join('\n');
    })
    .join('\n\n---\n\n');

  if (!sleepContext.trim()) {
    return "I don't see any sleep data synced yet. Make sure your Galaxy Watch 6 is worn to bed and sleep tracking is enabled in Samsung Health.";
  }

  const prompt = `${COACH_PERSONA}

Recent sleep data from the Samsung Galaxy Watch 6:
${sleepContext}

Please analyze their sleep patterns and provide:
1. Overall sleep quality assessment (referencing specific quality scores and stage breakdown)
2. Patterns you notice (consistency, deep sleep trends, REM amounts)
3. 3 specific, science-backed tips tailored to their data to improve sleep
4. Any red flags (e.g., very low deep sleep, poor efficiency) that warrant attention
5. A suggested bedtime routine based on when they typically go to sleep

Be specific — reference their actual numbers and trends.`;

  const result = await m.generateContent(prompt);
  return result.response.text();
}

// ── 4. Chat with health data ──────────────────────────────────────────────────

/**
 * Conversational health assistant. Answers questions about the user's own data.
 * Maintains multi-turn conversation history.
 *
 * @param {string} userMessage - The user's question
 * @param {object[]} conversationHistory - [{role: 'user'|'model', parts: [{text}]}]
 * @param {object[]} recentSummaries - Daily summaries for context
 */
async function chatWithHealthData(userMessage, conversationHistory, recentSummaries) {
  const m = getModel();

  const dataContext = recentSummaries
    .slice(0, 7)
    .map((s) => summaryToText(s))
    .join('\n\n---\n\n');

  // Build a system-like context injection as the first user turn
  const systemContext = `${COACH_PERSONA}

Here is the user's health data for context (last 7 days):
${dataContext}

Answer their question using this data. If they ask about something outside this window, let them know you have limited history. Always cite specific numbers when possible.`;

  // Build history for multi-turn chat
  const chat = m.startChat({
    history: [
      // Inject data context as the first exchange
      { role: 'user', parts: [{ text: systemContext }] },
      { role: 'model', parts: [{ text: "Got it! I have your health data loaded and I'm ready to help. What would you like to know?" }] },
      // Append existing conversation history
      ...conversationHistory,
    ],
  });

  const result = await chat.sendMessage(userMessage);
  return {
    reply: result.response.text(),
    updatedHistory: [
      ...conversationHistory,
      { role: 'user', parts: [{ text: userMessage }] },
      { role: 'model', parts: [{ text: result.response.text() }] },
    ],
  };
}

module.exports = {
  generateDailyInsights,
  generateWorkoutRecommendation,
  generateSleepCoaching,
  chatWithHealthData,
};
