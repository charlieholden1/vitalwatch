# Android Companion App — Setup Guide
## Pixel 9 XL + Samsung Galaxy Watch 6 Classic

This Android app bridges your physical devices to the backend:

```
Galaxy Watch 6 Classic
        ↓  (BLE sync, automatic)
Samsung Health (on Pixel 9 XL)
        ↓  (writes to Health Connect)
Android Health Connect
        ↓  (this app reads)
POST /api/sync/health-data
        ↓
Firestore  →  Gemini 2.5 Flash coaching
```

---

## Step 1 — Prerequisites

- Android Studio Hedgehog (2023.1.1) or newer
- Your Pixel 9 XL connected via USB (or use Wi-Fi debugging)
- Samsung Health installed on the Pixel and your Galaxy Watch 6 paired
- Your backend running (see `backend/SETUP.md`)

---

## Step 2 — Add google-services.json

This file links the Android app to your Firebase project.

1. In Firebase Console → Project Settings → General
2. Under "Your apps", click **"Add app"** → choose **Android**
3. Package name: `com.smartwatchhealth.companion`
4. App nickname: `Smart Health Companion`
5. Download `google-services.json`
6. Place it at: `android-companion/app/google-services.json`

---

## Step 3 — Add your Web Client ID for Google Sign-In

1. In Firebase Console → Project Settings → General → Your apps
2. Find the **Web app** (or add one if missing)
3. Copy the **Web Client ID** (looks like `123456789-abc.apps.googleusercontent.com`)
4. Open `app/src/main/res/values/strings.xml`
5. Replace `YOUR_WEB_CLIENT_ID_HERE.apps.googleusercontent.com` with your actual Web Client ID

---

## Step 4 — Set your backend URL

Open `app/build.gradle.kts` and find this line in `defaultConfig`:

```kotlin
buildConfigField("String", "BACKEND_BASE_URL", "\"http://10.0.2.2:4000\"")
```

Replace it with your actual backend address:

| Scenario | URL |
|----------|-----|
| Testing on a real Pixel over same WiFi | `http://192.168.1.X:4000` (your PC's LAN IP) |
| Emulator testing | `http://10.0.2.2:4000` (default — routes to localhost) |
| Deployed backend (Railway, Render, etc.) | `https://your-backend.railway.app` |

**Tip:** To find your PC's LAN IP on Windows: open Command Prompt → `ipconfig` → look for IPv4 Address.

---

## Step 5 — Open in Android Studio

```
File → Open → select the android-companion/ folder
```

Wait for Gradle sync to complete (first sync downloads dependencies, takes 1-2 min).

---

## Step 6 — Run on your Pixel 9 XL

1. Enable Developer Options on the Pixel: Settings → About phone → tap Build number 7 times
2. Enable USB Debugging: Settings → Developer options → USB debugging
3. Connect USB cable, accept the "Allow USB debugging?" prompt on the phone
4. In Android Studio, select your device from the device dropdown
5. Press ▶ Run

---

## Step 7 — In the app

1. Tap **"Sign in with Google"** — use the same account as your Firebase project
2. Tap **"Grant Health Connect Permissions"** — accept all permissions
3. Tap **"Sync Now"** to trigger an immediate sync

The app will then sync automatically every 30 minutes in the background, even when closed.

---

## Step 8 — Verify Samsung Health → Health Connect sync

For Galaxy Watch 6 data to appear:

1. Open **Samsung Health** on the Pixel
2. Go to **Settings → Connected services → Health Connect**
3. Make sure "Sync with Health Connect" is **ON**
4. Grant Samsung Health write permissions for all categories

Once this is set up, Watch data (sleep stages, SpO2, heart rate from overnight) flows automatically into Health Connect and gets picked up by the next sync.

---

## Troubleshooting

**"Backend not reachable"**
- Make sure `npm run dev` is running in the backend folder
- Check your BACKEND_BASE_URL in build.gradle.kts
- If testing on a real device over WiFi, your phone and PC must be on the same network

**"Missing permissions" / permissions keep getting denied**
- Go to Settings → Privacy → Health Connect on your Pixel
- Find "Smart Health Companion" → grant all permissions manually

**No sleep data syncing**
- Galaxy Watch must be worn to sleep with sleep tracking enabled
- Check Samsung Health → Sleep to confirm it's tracking
- Make sure Samsung Health has Health Connect sync enabled (Step 8 above)

**Auth errors in sync worker**
- Make sure you've signed in through the app UI at least once
- The worker reads the Firebase auth token from the cached signed-in session

---

## What data flows from each device

| Metric | Source |
|--------|--------|
| Steps | Pixel 9 XL (Tensor G4 sensor hub) |
| Heart rate (24/7) | Galaxy Watch 6 Classic |
| Sleep stages (deep/REM/light) | Galaxy Watch 6 Classic via Samsung Health |
| SpO2 | Galaxy Watch 6 Classic |
| Body temperature | Galaxy Watch 6 Classic |
| Workouts | Either device (Watch auto-detects, Phone via Google Fit/Samsung Health) |
| Calories | Both (aggregated by Health Connect) |
| Stress | Samsung Health internal — not exposed via standard Health Connect API |

---

## API endpoints the app uses

```
POST /api/sync/health-data   ← the app calls this
GET  /api/sync/status        ← for showing last sync time

All others are called by the React web frontend.
```
