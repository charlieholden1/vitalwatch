# Backend Setup Guide
## Smartwatch Health Monitoring App — Pixel 9 XL + Samsung Galaxy Watch 6 Classic

---

## Overview

This Node.js/Express backend:
- **Ingests health data** from your Pixel 9 XL via Android Health Connect (which automatically aggregates data from your Galaxy Watch 6 Classic)
- **Stores it** in Firebase Firestore
- **Powers AI coaching** via Gemini 2.5 Flash — daily insights, workout recommendations, sleep coaching, and a conversational health chat

---

## Prerequisites

- Node.js 18+
- A Firebase project (free Spark plan works)
- Your Gemini 2.5 Flash API key

---

## Step 1 — Firebase Setup

1. Go to [console.firebase.google.com](https://console.firebase.google.com) and create a new project (or use existing).
2. Enable **Firestore Database** → Start in production mode.
3. Enable **Authentication** → Sign-in method → Google (so your React app can log users in).
4. Go to **Project Settings → Service Accounts → Generate new private key**.
   - Download the JSON file.
   - For local development: rename it `serviceAccountKey.json` and place it in the `backend/` folder.
   - For production: minify the JSON into a single line and set it as `FIREBASE_SERVICE_ACCOUNT_KEY` env var.

**Firestore Security Rules** — paste this in Firestore → Rules:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
    match /userProfiles/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

---

## Step 2 — Environment Variables

```bash
cd backend
cp .env.example .env
```

Fill in `.env`:
```
GEMINI_API_KEY=<your Gemini 2.5 Flash key from aistudio.google.com>
FIREBASE_PROJECT_ID=<your-project-id>
```

For local dev, just have `serviceAccountKey.json` in the `backend/` folder — no need to set `FIREBASE_SERVICE_ACCOUNT_KEY`.

---

## Step 3 — Install & Run

```bash
cd backend
npm install
npm run dev     # development (nodemon auto-restarts)
# or
npm start       # production
```

Server starts at `http://localhost:4000`. Test it:
```bash
curl http://localhost:4000/health
# → {"status":"ok","timestamp":"..."}
```

---

## Step 4 — Android Health Connect Integration (Pixel 9 XL + Galaxy Watch 6)

The Galaxy Watch 6 Classic automatically syncs to **Samsung Health**, which writes into **Android Health Connect** on your Pixel 9 XL. Your backend just needs an Android companion app (or background service) to read from Health Connect and POST to this API.

### How it works

```
Galaxy Watch 6 Classic
        ↓ (BLE sync)
Samsung Health app (Pixel 9 XL)
        ↓ (writes to)
Android Health Connect
        ↓ (your app reads)
POST /api/sync/health-data → Firestore → Gemini
```

### Android app setup (React Native or native Android)

1. Add Health Connect dependency to your Android app:
   ```gradle
   implementation "androidx.health.connect:connect-client:1.1.0-alpha07"
   ```

2. Add permissions to `AndroidManifest.xml`:
   ```xml
   <uses-permission android:name="android.permission.health.READ_STEPS"/>
   <uses-permission android:name="android.permission.health.READ_HEART_RATE"/>
   <uses-permission android:name="android.permission.health.READ_SLEEP"/>
   <uses-permission android:name="android.permission.health.READ_EXERCISE"/>
   <uses-permission android:name="android.permission.health.READ_TOTAL_CALORIES_BURNED"/>
   <uses-permission android:name="android.permission.health.READ_OXYGEN_SATURATION"/>
   <uses-permission android:name="android.permission.health.READ_BODY_TEMPERATURE"/>
   ```

3. Read data and POST to your backend:
   ```kotlin
   // Read today's steps from Health Connect
   val client = HealthConnectClient.getOrCreate(context)
   val stepsRecord = client.readRecords(
     ReadRecordsRequest(StepsRecord::class, TimeRangeFilter.between(startOfDay, now))
   )
   
   // Build payload matching healthSyncSchema
   val payload = mapOf(
     "deviceInfo" to mapOf(
       "model" to "Pixel 9 XL",
       "watchModel" to "Samsung Galaxy Watch 6 Classic"
     ),
     "timestamp" to Instant.now().toString(),
     "metrics" to mapOf(
       "steps" to mapOf("count" to stepsRecord.records.sumOf { it.count })
       // ... add heartRate, sleep, workouts etc.
     )
   )
   
   // POST to backend (get Firebase ID token first)
   val token = FirebaseAuth.getInstance().currentUser?.getIdToken(false)?.await()?.token
   // Then POST payload with "Authorization: Bearer $token" header
   ```

4. Schedule this sync to run every 30 minutes using `WorkManager`.

---

## API Reference

### Authentication
All endpoints (except `/health`) require:
```
Authorization: Bearer <firebase_id_token>
```
Get the token in your React app:
```js
const token = await firebase.auth().currentUser.getIdToken();
```

### Data Ingestion
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/sync/health-data` | Push Health Connect data from phone |
| GET | `/api/sync/status` | Check last sync time |

### Health Data Queries
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health/today` | Today's snapshot for dashboard |
| GET | `/api/health/summaries?start=&end=` | Daily summaries for charts |
| GET | `/api/health/summary/:date` | Single day detail |
| GET | `/api/health/heart-rate/:date` | Minute-by-minute HR for a day |
| GET | `/api/health/workouts?start=&end=` | Workout sessions |
| GET | `/api/health/sleep?start=&end=` | Sleep records |
| GET/PUT | `/api/health/profile` | User profile (age, weight, goals) |

### AI Coaching (Gemini 2.5 Flash)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/coaching/insights` | Daily health summary + tips |
| POST | `/api/coaching/workout` | Personalized workout recommendation |
| GET | `/api/coaching/sleep` | Sleep pattern analysis + coaching |
| POST | `/api/coaching/chat` | Multi-turn health data chat |

#### Example: Get daily insights
```bash
curl -X POST http://localhost:4000/api/coaching/insights \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"date": "2026-04-29"}'
```

#### Example: Chat with your data
```bash
curl -X POST http://localhost:4000/api/coaching/chat \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "How was my sleep this week compared to last week?",
    "conversationHistory": []
  }'
```

#### Example: Workout recommendation
```bash
curl -X POST http://localhost:4000/api/coaching/workout \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"goal": "endurance", "availableMinutes": 60}'
```

---

## React Frontend Integration

Install the Firebase SDK in your React app:
```bash
npm install firebase
```

```js
// src/lib/firebase.js
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';

const app = initializeApp({
  apiKey: "...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
});

export const auth = getAuth(app);

// Helper: get auth header for API calls
export async function authHeader() {
  const token = await auth.currentUser?.getIdToken();
  return { Authorization: `Bearer ${token}` };
}
```

```js
// Example: fetch today's data
const headers = await authHeader();
const res = await fetch('http://localhost:4000/api/health/today', { headers });
const data = await res.json();
```

---

## Project Structure

```
backend/
├── src/
│   ├── config/
│   │   └── firebase.js          # Firebase Admin SDK init
│   ├── middleware/
│   │   ├── auth.js              # Firebase token verification
│   │   └── validate.js          # Joi request validation schemas
│   ├── routes/
│   │   ├── sync.js              # POST /api/sync/health-data
│   │   ├── health.js            # GET /api/health/*
│   │   └── coaching.js          # POST /api/coaching/*
│   ├── services/
│   │   ├── firestoreService.js  # All Firestore read/write operations
│   │   ├── geminiService.js     # Gemini 2.5 Flash AI coaching
│   │   └── healthConnectProcessor.js  # Data normalization & aggregation
│   ├── app.js                   # Express app (middleware, routes)
│   └── server.js                # Entry point
├── .env.example
├── .gitignore
├── package.json
└── SETUP.md                     # This file
```
