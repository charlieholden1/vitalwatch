// Hard-coded data for the VitalWatch frontend demo.

export const currentUser = {
  name: 'Charlie Holden',
  email: 'holden.charlie73@gmail.com',
  initials: 'CH',
  dob: '1998-06-14',
  height: '5\'11" / 180 cm',
  weight: '172 lb / 78 kg',
  bloodType: 'O+',
};

export const currentReadings = {
  heartRate: 112,
  restingHR: 72,
  steps: 7340,
  stepsGoal: 10000,
  sleepHours: 6.4,
  sleepTarget: 7,
  workout: { type: 'Run', duration: 42, calories: 486 },
  spo2: 97,
};

export const heartRateHistory = [
  { time: '00:00', bpm: 62 }, { time: '01:00', bpm: 60 }, { time: '02:00', bpm: 58 },
  { time: '03:00', bpm: 57 }, { time: '04:00', bpm: 58 }, { time: '05:00', bpm: 61 },
  { time: '06:00', bpm: 68 }, { time: '07:00', bpm: 74 }, { time: '08:00', bpm: 82 },
  { time: '09:00', bpm: 78 }, { time: '10:00', bpm: 76 }, { time: '11:00', bpm: 81 },
  { time: '12:00', bpm: 88 }, { time: '13:00', bpm: 84 }, { time: '14:00', bpm: 90 },
  { time: '15:00', bpm: 95 }, { time: '16:00', bpm: 108 }, { time: '17:00', bpm: 128 },
  { time: '18:00', bpm: 104 }, { time: '19:00', bpm: 124 }, { time: '20:00', bpm: 96 },
  { time: '21:00', bpm: 82 }, { time: '22:00', bpm: 74 }, { time: '23:00', bpm: 68 },
];

// active = active minutes, sleep = sleep hours that night
export const stepHistory = [
  { day: 'Mon', steps: 8420,  active: 38, sleep: 7.2 },
  { day: 'Tue', steps: 11230, active: 52, sleep: 6.8 },
  { day: 'Wed', steps: 6540,  active: 22, sleep: 7.5 },
  { day: 'Thu', steps: 9870,  active: 45, sleep: 6.1 },
  { day: 'Fri', steps: 12450, active: 58, sleep: 7.0 },
  { day: 'Sat', steps: 4320,  active: 12, sleep: 8.1 },
  { day: 'Sun', steps: 7340,  active: 32, sleep: 6.4 },
];

// Spark data for hero tiles (7 values, most-recent last)
export const sleepSpark = [6.1, 7.2, 5.8, 6.9, 7.5, 8.1, 6.4];
export const rhrSpark   = [74, 73, 72, 71, 73, 72, 72];
export const spo2Spark  = [96.4, 97.1, 96.8, 97.3, 97.0, 97.2, 97];

const gen = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, n));
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const trendsData = {
  restingHR: {
    '7D': gen(7, (i) => ({ x: `Day ${i + 1}`, y: 68 + Math.sin(i * 0.9) * 4 + (i === 4 ? 3 : 0) })),
    '30D': gen(30, (i) => ({ x: `${i + 1}`, y: 70 + Math.sin(i * 0.4) * 5 + (i > 20 ? 2 : 0) })),
    '90D': gen(12, (i) => ({ x: `W${i + 1}`, y: 69 + Math.sin(i * 0.6) * 6 - (i > 7 ? 2 : 0) })),
    '1Y': gen(12, (i) => ({ x: months[i], y: 72 + Math.sin(i * 0.5) * 5 })),
  },
  sleep: {
    '7D': [
      { x: 'Mon', y: 6.1 }, { x: 'Tue', y: 7.2 }, { x: 'Wed', y: 5.8 },
      { x: 'Thu', y: 6.9 }, { x: 'Fri', y: 7.5 }, { x: 'Sat', y: 8.1 },
      { x: 'Sun', y: 6.4 },
    ],
    '30D': gen(30, (i) => ({ x: `${i + 1}`, y: 6.5 + Math.sin(i * 0.5) * 1.1 })),
    '90D': gen(12, (i) => ({ x: `W${i + 1}`, y: 6.8 + Math.sin(i * 0.7) * 0.9 })),
    '1Y': gen(12, (i) => ({ x: months[i], y: 7.0 + Math.sin(i * 0.5) * 0.8 })),
  },
  spo2: {
    '7D': gen(7, (i) => ({ x: `Day ${i + 1}`, y: 97 + Math.sin(i * 1.1) * 1.2 })),
    '30D': gen(30, (i) => ({ x: `${i + 1}`, y: 96.5 + Math.sin(i * 0.3) * 1.5 })),
    '90D': gen(12, (i) => ({ x: `W${i + 1}`, y: 96.8 + Math.sin(i * 0.5) * 1.4 })),
    '1Y': gen(12, (i) => ({ x: months[i], y: 97.0 + Math.sin(i * 0.4) * 1.2 })),
  },
  activity: {
    '7D': [
      { x: 'Mon', moderate: 28, vigorous: 12 }, { x: 'Tue', moderate: 42, vigorous: 18 },
      { x: 'Wed', moderate: 16, vigorous: 6 },  { x: 'Thu', moderate: 30, vigorous: 10 },
      { x: 'Fri', moderate: 50, vigorous: 22 }, { x: 'Sat', moderate: 12, vigorous: 4 },
      { x: 'Sun', moderate: 24, vigorous: 14 },
    ],
    '30D': gen(30, (i) => ({ x: `${i + 1}`, moderate: Math.round(25 + Math.sin(i * 0.5) * 15 + 10), vigorous: Math.round(10 + Math.sin(i * 0.7) * 6 + 4) })),
    '90D': gen(12, (i) => ({ x: `W${i + 1}`, moderate: Math.round(180 + Math.sin(i * 0.6) * 60), vigorous: Math.round(75 + Math.sin(i * 0.5) * 30) })),
    '1Y': gen(12, (i) => ({ x: months[i], moderate: Math.round(700 + Math.sin(i * 0.5) * 200), vigorous: Math.round(300 + Math.sin(i * 0.4) * 100) })),
  },
};

export const alerts = [
  { id: 'a1', type: 'High Heart Rate',       severity: 'Critical', message: '128 bpm detected at 17:04 during resting context',     timestamp: 'Today · 5:04 PM',       status: 'Active' },
  { id: 'a2', type: 'Low SpO2',               severity: 'Critical', message: '92% saturation during sleep, below threshold',           timestamp: 'Today · 3:18 AM',       status: 'Active' },
  { id: 'a3', type: 'Low Sleep Duration',     severity: 'Warning',  message: '5h 12m last night, 1h 48m below target',                 timestamp: 'Today · 7:00 AM',       status: 'Active' },
  { id: 'a4', type: 'High Resting HR Trend',  severity: 'Warning',  message: '7-day resting avg up 6 bpm vs 30-day baseline',          timestamp: 'Yesterday · 8:12 AM',   status: 'Acknowledged' },
  { id: 'a5', type: 'Prolonged Inactivity',   severity: 'Info',     message: 'No movement detected for 2h 15m',                        timestamp: 'Yesterday · 2:44 PM',   status: 'Acknowledged' },
  { id: 'a6', type: 'Step Goal Missed',        severity: 'Info',     message: '4,320 of 10,000 steps, 57% short',                       timestamp: '2 days ago · 11:59 PM', status: 'Acknowledged' },
  { id: 'a7', type: 'Irregular Rhythm',        severity: 'Warning',  message: 'Brief rhythm irregularity detected during exercise',      timestamp: '3 days ago · 6:21 PM',  status: 'Active' },
];

export const connectedDevice = {
  name: 'Apple Watch',
  model: 'Series 9 · 45mm',
  firmware: 'watchOS 10.4.1',
  battery: 78,
  syncStatus: 'Synced',
  lastSynced: '3 minutes ago',
};

export const thresholds = {
  maxHR: 100,
  minHR: 50,
  minSpO2: 94,
  sleepTarget: 7,
  stepGoal: 10000,
  inactivityMinutes: 120,
};

export const notificationPrefs = {
  matrix: {
    Critical: { push: true, email: true, sms: true },
    Warning:  { push: true, email: true, sms: false },
    Info:     { push: true, email: false, sms: false },
  },
  emergencyContact: {
    name: 'Morgan Holden',
    phone: '+1 (555) 421-0827',
    relationship: 'Spouse',
  },
};

export const aiHealthSummary = {
  overallScore: 82,
  priority: 'Stabilize elevated heart rate by pairing lighter activity with a stronger sleep routine.',
  strongestMetric: 'Oxygen saturation has stayed in range for the last 7 days.',
  weakestMetric: 'Sleep consistency is pulling recovery down and may be contributing to higher resting HR.',
  riskFlags: [
    { title: 'Two heart-rate spikes above 120 bpm in the last 24 hours', meta: 'HR · last 24h' },
    { title: 'Sleep landed 36 minutes under target last night',           meta: 'Sleep · last night' },
    { title: 'Step count is 2,660 below today\'s goal',                   meta: 'Activity · today' },
    { title: 'Resting HR trending +4 bpm vs 30-day baseline',             meta: 'RHR · 7-day window' },
  ],
  scores: [
    { label: 'Sleep',      value: 76, status: 'warning', trend: '+3 vs last wk' },
    { label: 'Activity',   value: 73, status: 'warning', trend: '-5 vs last wk' },
    { label: 'Heart Rate', value: 68, status: 'danger',  trend: '-8 vs last wk' },
    { label: 'Oxygen',     value: 94, status: 'success', trend: 'stable' },
    { label: 'Recovery',   value: 80, status: 'info',    trend: '+2 vs last wk' },
  ],
};

export const aiRecommendations = [
  { id: 'rec1', category: 'Heart Rate', priority: 'High', difficulty: 'Low',
    title: '10-min cooldown walk after peaks',
    reason: 'HR above threshold with late-day spikes while sleep is under target.',
    impactNum: '-4 bpm', impactLabel: 'est. evening peak', window: 'Today · 6-8 PM' },
  { id: 'rec2', category: 'Sleep', priority: 'High', difficulty: 'Med',
    title: 'Bed 25 min earlier · 3 nights',
    reason: 'Short sleep is the clearest modifiable factor tied to morning recovery.',
    impactNum: '+0.5h', impactLabel: 'avg sleep', window: 'Mon–Wed' },
  { id: 'rec3', category: 'Activity', priority: 'Med', difficulty: 'Low',
    title: 'Two 12-min walks today',
    reason: 'You\'re close enough to target that short walks will close the gap.',
    impactNum: '+2,400', impactLabel: 'steps', window: 'Before lunch + after dinner' },
  { id: 'rec4', category: 'Recovery', priority: 'Med', difficulty: 'Med',
    title: 'Keep tomorrow Zone 2 only',
    reason: 'Recent training load is rising; skip intervals tomorrow.',
    impactNum: '-12%', impactLabel: 'strain', window: 'Tue workout' },
  { id: 'rec5', category: 'Oxygen', priority: 'Low', difficulty: 'Low',
    title: 'Continue logging sleep SpO2',
    reason: 'Stable at 97% — maintenance only, no new intervention needed.',
    impactNum: '97%', impactLabel: 'maintained', window: 'Ongoing' },
];

export const aiWeeklyPlan = [
  { day: 'Mon', move: { label: 'Z2 walk',    pct: 35 }, sleep: { label: '7.0h',    pct: 70 }, recover: { label: 'Breath',   pct: 30 }, hydrate: { label: '2 btl',    pct: 50 } },
  { day: 'Tue', move: { label: 'Bike easy',  pct: 50 }, sleep: { label: '7.2h',    pct: 75 }, recover: { label: 'Stretch',  pct: 45 }, hydrate: { label: 'Electro',  pct: 65 } },
  { day: 'Wed', move: { label: '2×12 walks', pct: 45 }, sleep: { label: '7.0h',    pct: 70 }, recover: { label: 'Light',    pct: 35 }, hydrate: { label: 'Meals',    pct: 55 } },
  { day: 'Thu', move: { label: 'Walk 25m',   pct: 45 }, sleep: { label: '7.0h',    pct: 70 }, recover: { label: 'Cooldown', pct: 40 }, hydrate: { label: '72 oz',    pct: 75 } },
  { day: 'Fri', move: { label: 'Strength',   pct: 80 }, sleep: { label: '7.0h',    pct: 70 }, recover: { label: 'No HIIT',  pct: 50 }, hydrate: { label: '2 refill', pct: 60 } },
  { day: 'Sat', move: { label: 'Long walk',  pct: 90 }, sleep: { label: '7.5h',    pct: 85 }, recover: { label: 'Mobility', pct: 70 }, hydrate: { label: 'Before☕', pct: 65 } },
  { day: 'Sun', move: { label: 'Recovery',   pct: 30 }, sleep: { label: 'Plan wk', pct: 70 }, recover: { label: 'Review',   pct: 55 }, hydrate: { label: 'Even',     pct: 50 } },
];

export const coachScripts = [
  'Hello Charlie. I see two HR peaks above 120 bpm today. Want the cooldown plan?',
  'Based on last night\'s 6.4h sleep, I\'d recommend a 25-min earlier bedtime — target 7.0h for 3 nights.',
  'Your SpO2 is stable at 97%. No intervention needed there.',
];

export const aiMetricTargets = {
  sleepHours: 7,
  steps: 10000,
  restingHR: 68,
  spo2: 95,
  activityMinutes: 35,
};
