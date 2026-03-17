# RoleCall 🎤

**Master Every Conversation.**

RoleCall is an AI-powered voice roleplay practice app for iOS and Android. Practice job interviews, negotiations, sales pitches, dating conversations, and more — with a real-time AI counterpart that listens, responds, and coaches you.

---

## Features

- **Real-time AI voice calls** — powered by OpenAI GPT-4o Realtime API (WebSocket, low latency)
- **6 built-in scenario categories** — Job Interview, Negotiation, Sales, Dating, Customer Support, Custom
- **Post-call AI feedback** — overall score, performance breakdown by metric, strengths, and improvement areas
- **Cross-session memory** — AI remembers what you worked on in previous calls
- **Credits / minutes system** — top up via Stripe, balance tracked in real time
- **Call scheduling** — schedule practice calls in advance with local notifications
- **Transcript saving** — every call is saved; review at any time in History
- **Deep app customisation** — AI voice, coaching style, default difficulty, speech speed, notification prefs
- **Admin dashboard** — Vite + React web app with real-time Firestore data: users, sessions, revenue

---

## Tech Stack

| Layer | Tech |
|---|---|
| Mobile | React Native 0.75.4, TypeScript strict |
| State | Zustand + Immer |
| Backend | Firebase (Auth, Firestore, Storage, FCM, Cloud Functions) |
| AI | OpenAI Realtime API (GPT-4o), WebSocket |
| Payments | Stripe URL-based checkout + deep-link return |
| Navigation | React Navigation v6 (native stack + bottom tabs) |
| Admin | Vite + React + TypeScript + Recharts |

---

## Project Structure

```
src/
├── App.tsx                    # Root — bootstraps preferences, deep links
├── navigation/
│   ├── RootNavigator.tsx      # Auth vs Main stack switcher
│   ├── AuthNavigator.tsx      # Consent → Onboarding → Login/Signup
│   └── MainNavigator.tsx      # Tab bar + all main screens
├── screens/
│   ├── SplashScreen.tsx
│   ├── onboarding/
│   │   └── OnboardingScreen.tsx
│   ├── legal/
│   │   ├── ConsentScreen.tsx
│   │   ├── PrivacyPolicyScreen.tsx
│   │   └── TermsScreen.tsx
│   ├── auth/
│   │   ├── LoginScreen.tsx
│   │   └── SignupScreen.tsx
│   ├── ScenarioSelectionScreen.tsx   # Home / practice tab
│   ├── ScenarioDetailScreen.tsx      # Quick Start or Configure
│   ├── CallSetupScreen.tsx           # Configure call before starting
│   ├── CallScreen.tsx                # Live call UI
│   ├── CallSummaryScreen.tsx         # Post-call feedback + share
│   ├── HistoryScreen.tsx             # Past calls with search & filters
│   ├── ProfileScreen.tsx             # Stats, credits, settings link
│   ├── SettingsScreen.tsx            # Full app customisation
│   ├── CreditsScreen.tsx             # Top-up / purchase minutes
│   └── PaymentSuccessScreen.tsx
├── stores/
│   ├── authStore.ts           # Firebase Auth state
│   ├── callStore.ts           # Active call state (WebSocket)
│   ├── sessionStore.ts        # Call history / session CRUD
│   ├── creditsStore.ts        # Balance, real-time Firestore listener
│   └── preferencesStore.ts    # User prefs, AsyncStorage persisted
├── hooks/
│   ├── useAuth.ts
│   ├── useCall.ts             # WebSocket lifecycle, credits check
│   └── useSchedule.ts
├── api/
│   ├── firebase/              # Firestore helpers, credits, sessions
│   └── openai/                # Realtime WebSocket client
├── components/
│   ├── common/                # Button, Avatar, ScoreRing, etc.
│   └── history/               # CallHistoryItem
├── constants/
│   ├── theme.ts               # Colors, Typography, Spacing
│   ├── scenarios.ts           # Scenario configs, AI voices
│   └── creditPackages.ts      # Stripe package definitions
├── utils/
│   ├── haptics.ts             # Haptic feedback wrapper
│   ├── formatters.ts
│   ├── consent.ts
│   └── generateId.ts
├── assets/
│   └── images/                # icon, logo, wordmark, onboarding_1-4
└── types/
    └── index.ts               # All shared TypeScript types

admin/                         # Firebase Hosting — Admin Dashboard
├── src/
│   ├── pages/
│   │   ├── DashboardPage.tsx  # KPIs, active users, recent sessions
│   │   ├── UsersPage.tsx
│   │   ├── SessionsPage.tsx   # Paginated with filters + transcript
│   │   └── RevenuePage.tsx    # Real Firestore payments, CSV export
│   └── lib/firebase.ts
└── vite.config.ts

functions/                     # Firebase Cloud Functions (15 exported)
├── src/
│   ├── onboarding.ts          # grantFreeCredits on new user
│   ├── credits.ts             # deductCredits trigger, validateBalance
│   ├── feedback.ts            # generateFeedback (calls OpenAI)
│   ├── sessions.ts            # saveSession, loadSessionMemory
│   ├── payments.ts            # stripeWebhook, createCheckoutSession
│   └── admin.ts               # getStats, suspendUser
└── package.json
```

---

## Getting Started

### Prerequisites

- Node 18+
- Ruby 3.x (iOS CocoaPods)
- Xcode 15+ (iOS)
- Android Studio Hedgehog+ (Android)
- Firebase project with Auth, Firestore, Storage, FCM enabled
- OpenAI API key with Realtime API access
- Stripe account with products created

### Environment Setup

Copy `.env.example` to `.env` and fill in:

```bash
OPENAI_API_KEY=sk-...
FIREBASE_PROJECT_ID=your-project-id
STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

### Install & Run

```bash
# Install JS deps
npm install

# iOS
cd ios && pod install && cd ..
npx react-native run-ios

# Android
npx react-native run-android
```

### Firebase Functions Deploy

```bash
cd functions
npm install
firebase deploy --only functions
```

### Admin Dashboard

```bash
cd admin
npm install
npm run dev          # local dev
npm run build        # production build
firebase deploy --only hosting:admin
```

---

## App Customisation (User Settings)

Users can personalise their experience via **Profile → App Settings**:

| Setting | Options |
|---|---|
| AI Voice | Alloy, Echo, Fable, Onyx, Nova (default), Shimmer |
| Coaching Style | Encouraging · Neutral · Critical |
| Speech Speed | 0.8× to 1.2× |
| Default Difficulty | Beginner · Intermediate · Advanced |
| Default Session Length | 5 / 10 / 15 / 20 / 30 min |
| Show Transcript During Call | On/Off |
| Practice Reminders | On/Off with time picker |
| Low Balance Alert | On/Off |
| Haptic Feedback | On/Off |
| Auto-Save Transcripts | On/Off |

Settings are persisted to AsyncStorage (`@rolecall_prefs_v1`) and automatically loaded on app start.

---

## Credits System

- New users receive **5 free minutes** on signup
- Balance is tracked in Firestore and deducted server-side via a Cloud Function trigger
- Real-time listener in `creditsStore` keeps balance updated without polling
- Low-balance warning appears in the scenario selection header (< 5 min remaining)
- Top-up packages available via Stripe Checkout (URL-based, returns to app via deep link `roleplayai://payment/success`)

---

## Security & Compliance

- All Firestore collections protected by Security Rules (users can only read/write their own data)
- Microphone usage string required on iOS (Info.plist)
- RECORD_AUDIO permission declared on Android (AndroidManifest.xml)
- Network Security Config enforces TLS for all non-localhost traffic (Android)
- GDPR/CCPA consent gate on first launch (ConsentScreen)
- Users can delete their account and all associated data from the app
- Admin access controlled via `isAdmin: true` Firestore flag + Cloud Function auth check
- Stripe webhook verified with signature before processing

---

## Deep Links

| URL | Destination |
|---|---|
| `roleplayai://payment/success?session_id=...` | PaymentSuccessScreen |

---

## App Info

- **Name:** RoleCall
- **Bundle ID:** `com.rolecall.app`
- **Version:** 1.0.0
- **Support:** support@rolecall.app
- **Privacy:** privacy@rolecall.app
