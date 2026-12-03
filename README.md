# Nirvana

**Create before you consume.**  
Nirvana is a mindful productivity mobile application that pairs a **GitHub-style hobby & habit tracker** with a **Gatekeeper app limiter** to replace mindless scrolling with intentional creation.

---

## Core Features

### 1. 4-Tab Mobile Experience
- **Nirvana (Dashboard):**
  - Daily **Creation vs. Consumption** balance card and visual ratio bar.
  - **Acquired Time Bank** / **Remaining Daily Cap** status pill.
  - Master **All Creation** 14-week GitHub-style contribution heatmap.
  - Quick-start cards for active hobbies with mini heatmaps, streaks, and 1-tap **Focus** / **Quick Log** actions.
- **Studio (Hobbies & Craft):**
  - Full 14-week contribution heatmaps per hobby with distinct color themes (**Emerald**, **Amber**, **Sky**, **Violet**, **Rose**, **Teal**).
  - Tap any square on a heatmap to inspect or jump directly into **editing that date's logged minutes**.
  - **Focus Timer:** Live Stopwatch or 25-minute Pomodoro timer.
  - **Quick Manual Log:** Add offline sessions or switch to **Edit Total** (with **Prev / Next** date navigation) to update or clear minutes for today or past dates.
  - **Add & Remove Hobbies:** Create custom hobbies with icon, color, and daily/weekly goals; archive a hobby (`keepData`) to preserve historical stats or delete it completely.
- **Guard (Gatekeeper):**
  - **Access Enforcement Modes:**
    - **Daily Cap Mode:** Individual daily allowances per app (`0m Block` up to `120m`).
    - **Earned Access Mode:** Guarded apps draw from a shared **Acquired Time Bank** earned by logging hobby minutes at a configurable ratio.
  - **Optional Breath Pause:** Toggleable breathing countdown (`3s`–`30s`) before Gatekeeper check-ins.
  - **Silent Whole-App Enforcement (Android `.apk`):** `NirvanaMonitorService` uses `UsageStatsManager` (**Usage Access**) to track foreground time silently until an app's daily allowance hits `0m`, then pulls you into Nirvana's **Strict Lockout** screen (zero bypass).
  - **Instagram Reels & YouTube Shorts Blocking:**
    - **Sandboxed Reels-Free Instagram:** Built-in `react-native-webview` wrapper (`https://www.instagram.com/direct/inbox/`) with injected CSS and a `MutationObserver` route guard that hides Reels while keeping **Home, Stories, Profile, and Messages** intact—with zero Accessibility permissions.
    - **Scoped Native Reels/Shorts Blocker:** Optional `NirvanaReelsService` (`AccessibilityService`) strictly scoped via `android:packageNames` to `com.instagram.android` and `com.google.android.youtube` to back out of Reels/Shorts automatically.
  - **Installed Device App Picker:** Add any installed Android app to your guarded list.
- **Balance (Insights):**
  - 7-day **Creation vs. Consumption** bar chart.
  - Guarded app usage breakdown, most consistent hobby highlight, and streak milestones (`3d`, `7d`, `14d`, `30d`).

### 2. Android Home Screen Widget
- **Nirvana Hobby Streaks (`NirvanaStreakWidgetProvider`):** A 4×2 resizable dark-slate home screen widget showing up to 4 active hobbies, their color dots, today's logged minutes, and live streaks (`🔥 Xd`).

### 3. Cloud Sync & Authentication
- **JWT Auth + MongoDB:** Sign up or sign in to sync hobbies, daily activity logs, Gatekeeper settings, and app usage across sessions (plus a **Local Offline Mode** option).

---

## Tech Stack

- **Mobile App:** React Native, Expo (SDK 58), TypeScript, `react-native-webview`, `@react-native-async-storage/async-storage`, `@expo/vector-icons`
- **Native Android Plugins:** Expo Config Plugins (`plugins/withNirvanaBlocker.js`, `plugins/withNirvanaWidget.js`, `plugins/with-installed-apps.js`) generating Kotlin `Service`, `AccessibilityService`, `AppWidgetProvider`, and React Native bridge modules
- **Backend:** Node.js, Express, Mongoose (MongoDB), `bcryptjs`, `jsonwebtoken`

---

## Project Structure

```text
Nirvana/
├── App.tsx                          # Root mobile app, state management, & native bridge sync
├── app.json                         # Expo config & native plugins
├── eas.json                         # EAS Build profiles (preview APK & production)
├── plugins/
│   ├── withNirvanaBlocker.js        # UsageStats monitor + scoped Reels/Shorts Kotlin plugin
│   ├── withNirvanaWidget.js         # Android Home Screen Streak Widget plugin
│   └── with-installed-apps.js       # Installed Android app discovery plugin
├── src/
│   ├── components/                  # Tabs, heatmaps, Gatekeeper overlay, WebView & modals
│   ├── services/                    # API client (api.ts), nativeBlocker.ts, installedApps.ts
│   ├── utils/dateUtils.ts           # Date keys, heatmap grid builder, streak calculator
│   ├── data/initialData.ts          # Default hobby/app templates for offline mode
│   ├── theme.ts                     # Slate/Emerald/Amber palette & per-hobby color themes
│   └── types.ts                     # TypeScript interfaces
└── server/
    ├── index.js                     # Express REST API (auth, state, hobbies, logs, apps)
    ├── db.js                        # Mongoose schemas (User, Hobby, GuardedApp) & seeding
    └── .env.example                 # Backend environment variable template
```

---

## Getting Started

### 1. Backend Setup (`server/`)
```powershell
cd server
npm install
```

Create `server/.env` from `server/.env.example`:
```env
PORT=4000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/nirvana
JWT_SECRET=replace-with-a-strong-random-secret
```

Start the backend server:
```powershell
npm start
```

### 2. Mobile App Setup
From the repository root:
```powershell
npm install
```

Create `.env` from `.env.example`:
```env
EXPO_PUBLIC_API_URL=http://localhost:4000
```
*(Or point `EXPO_PUBLIC_API_URL` to your deployed Render backend URL.)*

Run in Expo Go (for UI & backend testing):
```powershell
npx expo start --tunnel
```
Or over USB on Android:
```powershell
npx expo start --localhost --android
```

---

## Building the Android APK (EAS Build)

Custom native modules (`NirvanaMonitorService`, `NirvanaReelsService`, and `NirvanaStreakWidgetProvider`) require a native `.apk` build rather than Expo Go:

```powershell
npx eas-cli login
npx eas-cli build -p android --profile preview
```

Once installed on Android:
1. Open the **Guard** tab → **Android System Blocker**.
2. Grant **Usage Access** and **Display Over Other Apps** for whole-app daily caps and `0m Block`.
3. Optionally enable **Reels & Shorts Blocker (IG/YT only)**, or use **Open Reels-Free Instagram** directly inside Nirvana.
4. Long-press your home screen → **Widgets → Nirvana → Nirvana Hobby Streaks** to pin the streak widget.

---

## Deploying the Backend to Render

1. Create a **Web Service** on [Render](https://dashboard.render.com) connected to this repository.
2. Set **Root Directory** to `server`.
3. Set **Build Command** to `npm install` and **Start Command** to `npm start`.
4. Add `MONGO_URI` and `JWT_SECRET` in Render's **Environment** tab (and allow `0.0.0.0/0` in MongoDB Atlas Network Access).
