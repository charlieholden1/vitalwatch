# VitalWatch — Smartwatch Health Monitoring Platform

**ENEB453 Web-Based Application Development · Spring 2026**  
**Team:** Charlie Holden · Dylan Dhawan  
**Instructor:** Dr. Nestor Michael C. Tiglao

---

## Overview

VitalWatch is a full-stack health monitoring platform for the **Samsung Galaxy Watch 6 Classic** paired with a **Pixel 9 XL**. It ingests biometric data (heart rate, SpO₂, steps, sleep, workouts) via Android Health Connect, stores it in Firebase Firestore, delivers it through a React web dashboard, and applies **Gemini 2.5 Flash** AI to provide personalized coaching.

---

## Project Structure

```
/
├── backend/                    ← Node.js / Express API  (port 4000)
│   ├── src/
│   │   ├── app.js              ← Express app (middleware, routes)
│   │   ├── server.js           ← Entry point
│   │   ├── config/firebase.js  ← Firebase Admin SDK init
│   │   ├── middleware/
│   │   │   ├── auth.js         ← JWT verification
│   │   │   └── validate.js     ← Joi schemas
│   │   ├── routes/
│   │   │   ├── sync.js         ← POST /api/sync/health-data
│   │   │   ├── health.js       ← GET  /api/health/*
│   │   │   └── coaching.js     ← POST /api/coaching/*
│   │   └── services/
│   │       ├── firestoreService.js
│   │       ├── geminiService.js
│   │       └── healthConnectProcessor.js
│   ├── serviceAccountKey.json  ← Firebase service account (local dev)
│   ├── .env                    ← Environment variables
│   └── package.json
│
├── android-companion/          ← Kotlin Android app (Pixel 9 XL)
│   └── app/src/main/java/...
│       ├── MainActivity.kt
│       ├── health/HealthConnectManager.kt
│       ├── sync/SyncWorker.kt
│       └── api/BackendApiService.kt
│
└── [WebFinalProject folder]    ← React frontend  (port 3000)
    ├── src/
    │   ├── App.jsx
    │   ├── pages/
    │   │   ├── Dashboard.jsx
    │   │   ├── Trends.jsx
    │   │   ├── Alerts.jsx
    │   │   ├── Coach.jsx
    │   │   └── Settings.jsx
    │   ├── components/
    │   ├── lib/
    │   │   ├── firebase.js
    │   │   ├── api.js
    │   │   └── AuthContext.jsx
    │   └── data/mockData.js
    └── package.json
```

---

## Quick Start — Running Locally Tomorrow

### Prerequisites

- Node.js 18+ (`node --version`)
- npm 9+
- Git
- Docker Desktop (optional, for Dockerized run)

---

### Step 1 — Run the Backend

```bash
# Navigate to backend
cd "Smartwatch Health Monitoring App/backend"

# Install dependencies
npm install

# Start the server (development mode with auto-restart)
npm run dev

# OR start in production mode
npm start
```

Backend starts at **http://localhost:4000**

Verify it's running:
```bash
curl http://localhost:4000/health
# Expected: {"status":"ok","timestamp":"..."}
```

**The `.env` file is already configured** with Firebase and Gemini API keys.  
The `serviceAccountKey.json` is already in the `backend/` folder for local dev.

---

### Step 2 — Run the Frontend

Open a **new terminal window**:

```bash
# Navigate to the React frontend
cd WebFinalProject

# Install dependencies (first run only)
npm install

# Start the development server
npm start
```

Frontend opens at **http://localhost:3000**

> The app auto-opens in your browser. If it doesn't, navigate there manually.

---

### Step 3 — Login

1. Go to **http://localhost:3000**
2. Click **Continue with Google**
3. Sign in with a Google account
4. You'll be redirected to the Dashboard

---

### All Pages

| Route | Page | Description |
|-------|------|-------------|
| `/` | Login | Google OAuth entry point |
| `/dashboard` | Dashboard | Live vitals tiles + HR chart + alerts |
| `/trends` | Trends | Multi-timeframe biometric charts |
| `/alerts` | Alerts | Critical/Warning/Info alert table |
| `/coach` | AI Coach | Gemini 2.5 Flash chat + insights |
| `/settings` | Settings | Device config + thresholds + profile |

---

## Environment Variables

The backend `.env` is already filled in for the demo. For reference, the required values are:

```env
# backend/.env
PORT=4000
NODE_ENV=development
GEMINI_API_KEY=<your Gemini key from aistudio.google.com>
FIREBASE_PROJECT_ID=webapp-24956
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173
```

The frontend uses Firebase config embedded in `src/lib/firebase.js` — no `.env` needed for the React app.

---

## API Endpoints

All endpoints require `Authorization: Bearer <Firebase ID token>` except `/health`.

### Data Ingestion
```
POST   /api/sync/health-data    Push Health Connect payload
GET    /api/sync/status         Last sync time + device info
```

### Health Queries
```
GET    /api/health/today                 Today's dashboard snapshot
GET    /api/health/summaries?start=&end= Daily summaries (date range)
GET    /api/health/heart-rate/:date      Minute-by-minute HR readings
GET    /api/health/sleep?start=&end=     Sleep records
GET    /api/health/workouts?start=&end=  Workout sessions
GET    /api/health/profile               User profile + thresholds
PUT    /api/health/profile               Update thresholds
```

### AI Coaching (Gemini 2.5 Flash)
```
POST   /api/coaching/insights    Daily health summary + tips
POST   /api/coaching/workout     Workout recommendation
GET    /api/coaching/sleep       Sleep coaching analysis
POST   /api/coaching/chat        Multi-turn health chat
```

---

## Docker — Containerized Run

### Option A: Docker Compose (Recommended)

Both services start together with one command:

```bash
# From the project root
docker-compose up --build
```

- Frontend → http://localhost:3000
- Backend  → http://localhost:4000

Stop everything:
```bash
docker-compose down
```

---

### Option B: Build Images Individually

**Backend:**
```bash
cd "Smartwatch Health Monitoring App/backend"
docker build -t vitalwatch-backend .
docker run -p 4000:4000 --env-file .env vitalwatch-backend
```

**Frontend:**
```bash
cd WebFinalProject
docker build -t vitalwatch-frontend .
docker run -p 3000:3000 vitalwatch-frontend
```

---

### Docker Files

The following Docker files are required for submission. Create them as shown:

#### `backend/Dockerfile`
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 4000
CMD ["node", "src/server.js"]
```

#### `backend/.dockerignore`
```
node_modules
.env
serviceAccountKey.json
*.log
```

#### `WebFinalProject/Dockerfile`
```dockerfile
FROM node:18-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/build /usr/share/nginx/html
EXPOSE 3000
CMD ["nginx", "-g", "daemon off;"]
```

#### `WebFinalProject/.dockerignore`
```
node_modules
build
*.log
```

#### `docker-compose.yml` (project root)
```yaml
version: "3.9"
services:
  backend:
    build: ./Smartwatch Health Monitoring App/backend
    ports:
      - "4000:4000"
    env_file:
      - ./Smartwatch Health Monitoring App/backend/.env
    container_name: vitalwatch-backend

  frontend:
    build: ./WebFinalProject
    ports:
      - "3000:80"
    depends_on:
      - backend
    container_name: vitalwatch-frontend
```

---

## Demo Checklist (for Tomorrow)

Run through this before presenting:

- [ ] `cd backend && npm run dev` — server running on port 4000
- [ ] `cd WebFinalProject && npm start` — React app on port 3000
- [ ] `curl localhost:4000/health` returns `{"status":"ok"}`
- [ ] Login with Google works
- [ ] Dashboard shows metric tiles + HR chart
- [ ] Navigate to Trends — toggle 7D / 30D
- [ ] Navigate to Alerts — acknowledge a critical alert
- [ ] Navigate to Coach — Gemini responds to a chat message
- [ ] Settings — edit a threshold value

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, React Router v6, Recharts, Firebase SDK 10 |
| Backend | Node.js 18, Express 4, Helmet, express-rate-limit, Morgan |
| Validation | Joi |
| Database | Cloud Firestore (NoSQL) |
| Auth | Firebase Auth (Google OAuth) |
| AI Coaching | Google Gemini 2.5 Flash |
| Mobile | Kotlin, Android Health Connect SDK, WorkManager |
| Containerization | Docker, Docker Compose |

---

## Firebase Project Info

- **Project ID:** `webapp-24956`
- **Auth:** Google OAuth enabled
- **Database:** Cloud Firestore (production rules with uid scoping)
- **Grant editor access to:** `ntiglao@umd.edu`

---

## Contribution Log

| Component | Charlie Holden | Dylan Dhawan |
|-----------|---------------|--------------|
| React frontend (all 5 pages) | ✅ Primary | Review |
| Node.js backend (all routes) | ✅ Primary | Review |
| Firebase config + Auth | ✅ | ✅ |
| Gemini AI coaching service | ✅ Primary | Review |
| Android Kotlin companion app | Review | ✅ Primary |
| Android Health Connect integration | Review | ✅ Primary |
| Firestore schema design | ✅ | ✅ |
| Docker / deployment setup | ✅ | ✅ |
| Presentation slides | ✅ | ✅ |

---

## AI Tool Disclosure

Per ENEB453 academic integrity policy: AI tools (Claude, Gemini, GitHub Copilot) were used to assist with code generation, debugging, and architecture suggestions. All generated code was reviewed, understood, and integrated by the team. We remain fully responsible for the correctness and originality of this work.
