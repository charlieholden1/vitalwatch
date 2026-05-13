import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { sendChatMessage, fetchDailyInsights, fetchWorkoutRecommendation } from './api';
import { auth } from './firebase';

const CoachContext = createContext(null);

const WORKOUT_KEYWORDS = /workout|plan|exercise|training|cardio|strength|run|lift|modify|change|shorter|longer|easier|harder|swap|replace|add|remove|instead/i;

export function CoachProvider({ children }) {
  // ── Chat ──────────────────────────────────────────────────────────────────
  const [chat, setChat]               = useState([]);
  const [chatHistory, setChatHistory] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);

  // ── Daily insights ────────────────────────────────────────────────────────
  const [insights, setInsights]             = useState(null);
  const [insightsLoading, setInsightsLoading] = useState(true);
  const insightsFetched = useRef(false);

  useEffect(() => {
    if (insightsFetched.current) return;
    insightsFetched.current = true;

    fetchDailyInsights()
      .then(data => {
        if (data?.insights) {
          setInsights(data.insights);
          setChat([{ who: 'coach', text: data.insights.split('\n\n')[0] ?? data.insights }]);
        }
      })
      .catch(() => {
        const firstName = auth.currentUser?.displayName?.split(' ')[0] ?? 'there';
        setChat([{ who: 'coach', text: `Hi ${firstName}! I'm your AI health coach. Ask me anything about your health data.` }]);
      })
      .finally(() => setInsightsLoading(false));
  }, []);

  // ── Workout ───────────────────────────────────────────────────────────────
  const [goal, setGoal]           = useState('general_fitness');
  const [mins, setMins]           = useState(45);
  const [workoutRec, setWorkoutRec]     = useState(null);
  const [workoutLoading, setWorkoutLoading] = useState(false);

  const getWorkoutPlan = async (overrideGoal, overrideMins) => {
    setWorkoutLoading(true);
    setWorkoutRec(null);
    try {
      console.log('[workout] fetching plan, goal=', overrideGoal ?? goal, 'mins=', overrideMins ?? mins);
      const data = await fetchWorkoutRecommendation(overrideGoal ?? goal, overrideMins ?? mins);
      console.log('[workout] success', data);
      setWorkoutRec(data.recommendation);
      return data.recommendation;
    } catch (err) {
      console.error('[workout] error', err?.response?.status, err?.response?.data, err?.message);
      const serverMsg = err?.response?.data?.error;
      const msg = serverMsg
        ? `Error from server: ${serverMsg}`
        : `Request failed: ${err?.message ?? 'unknown error'}`;
      setWorkoutRec(msg);
      return msg;
    } finally {
      setWorkoutLoading(false);
    }
  };

  // ── Refine workout plan (dedicated — updates plan panel, not chat) ────────
  const [refineLoading, setRefineLoading] = useState(false);

  const refinePlan = async (instruction) => {
    if (!instruction?.trim() || !workoutRec || refineLoading) return;
    setRefineLoading(true);
    try {
      // Pass the existing plan as history so it stays under the 2000-char message limit
      const historyWithPlan = [
        { role: 'user',  parts: [{ text: `Here is the current workout plan:\n\n${workoutRec}` }] },
        { role: 'model', parts: [{ text: 'Got it, I have the workout plan. What changes would you like?' }] },
      ];
      const { reply } = await sendChatMessage(
        `Please rewrite the full workout plan with this change: ${instruction}. Return only the updated plan, no preamble.`,
        historyWithPlan
      );
      console.log('[refinePlan] reply:', reply);
      if (reply) setWorkoutRec(reply);
    } catch (err) {
      console.error('[refinePlan] error:', err?.response?.status, err?.response?.data, err?.message);
      setWorkoutRec(prev => prev); // keep existing plan
    } finally {
      setRefineLoading(false);
    }
  };

  // ── Send chat ─────────────────────────────────────────────────────────────
  const send = async (text) => {
    const msg = text?.trim();
    if (!msg || chatLoading) return;

    setChat(c => [...c, { who: 'you', text: msg }]);
    setChatLoading(true);

    try {
      const { reply, updatedHistory } = await sendChatMessage(msg, chatHistory);
      setChat(c => [...c, { who: 'coach', text: reply }]);
      setChatHistory(updatedHistory);
    } catch {
      setChat(c => [...c, { who: 'coach', text: "Sorry, I couldn't reach the coaching server right now." }]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <CoachContext.Provider value={{
      chat, setChat,
      chatHistory, chatLoading,
      send,
      insights, insightsLoading,
      goal, setGoal,
      mins, setMins,
      workoutRec, setWorkoutRec,
      workoutLoading,
      getWorkoutPlan,
      refinePlan, refineLoading,
    }}>
      {children}
    </CoachContext.Provider>
  );
}

export function useCoach() {
  const ctx = useContext(CoachContext);
  if (!ctx) throw new Error('useCoach must be used inside <CoachProvider>');
  return ctx;
}
