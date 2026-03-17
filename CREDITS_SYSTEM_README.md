# Credits / Minutes & Stripe Payment System Documentation

## Overview

This implementation provides a complete credits/minutes system with Stripe payments integration and a full-featured admin dashboard for managing users, credits, payments, and platform analytics.

## Components

### 1. Mobile App (React Native)

#### Credits Screen (`src/screens/CreditsScreen.tsx`)
- Circular balance gauge showing remaining minutes
- Total purchased and used statistics
- Four credit package cards (Starter, Popular, Pro, Enterprise)
- Payment history with expandable details
- Low balance warning banner

#### Payment Success Screen (`src/screens/PaymentSuccessScreen.tsx`)
- Animated success confirmation
- Auto-navigates to Credits screen after 2 seconds

#### Credits Store (`src/stores/creditsStore.ts`)
- Zustand store with Immer middleware
- Real-time Firestore listener subscription
- Load credits and payment history functions

#### Credits Service (`src/api/firebase/creditsService.ts`)
- `getCreditsBalance()` - Fetch current credits
- `deductCredits()` - Deduct seconds on call end
- `getPaymentHistory()` - Fetch user payments
- `listenToCredits()` - Real-time listener

#### Stripe Service (`src/api/stripe/stripeService.ts`)
- `purchaseCredits()` - Create Stripe checkout and open browser

### 2. Cloud Functions (Firebase)

#### grantFreeCredits (Auth onCreate)
- Initializes new user with 3600 seconds (60 minutes) free
- Sets up user document structure

#### createStripeCheckout (HTTPS callable)
- Creates Stripe Checkout session
- Returns checkout URL for browser redirect
- Metadata includes userId, packageId, creditsSeconds

#### stripeWebhook (HTTPS onRequest)
- Handles `checkout.session.completed` events
- Adds credits to user balance
- Records payment in Firestore

#### deductCallMinutes (Firestore trigger)
- Listens to session status changes
- Deducts durationSeconds from user when call ends

#### getAdminStats (HTTPS callable)
- Returns KPIs: totalUsers, totalRevenue, totalCalls, callsToday, activeUsersToday, newUsersThisWeek
- Admin-only (checks custom claim)

#### adminGetUsers (HTTPS callable)
- Returns paginated user list with credits and call stats
- Supports filtering and pagination
- Admin-only

#### adminUpdateCredits (HTTPS callable)
- Adjusts user credits (add or remove)
- Logs action to audit trail
- Admin-only

#### adminSetClaim (HTTPS callable)
- Grants/revokes admin privileges
- Admin-only

#### adminSuspendUser (HTTPS callable)
- Suspends user account (disables auth and calls)
- Admin-only

### 3. Admin Web Dashboard (Vite + React)

#### App.tsx
- Auth state management
- Admin claim verification
- Route-based navigation (dashboard, users, sessions, revenue)

#### Dashboard Page
- 4 KPI cards (Total Users, Revenue, Calls, Active Today)
- Line chart: daily calls & revenue (30 days)
- Bar chart: monthly revenue
- Recent sessions table

#### Users Page
- User list with search/filter
- Expandable details (joined date, total purchased, usage)
- Adjust Credits modal with reason
- Suspend/Unsuspend functionality
- Admin grant button

#### Sessions Page
- Call sessions with filters (all, ended, active)
- Expandable transcript view
- Score display and difficulty level
- Session metadata (user, date, duration)

#### Revenue Page
- KPI cards: Total Revenue, Avg Order Value, Transactions, Completed Payments
- Monthly revenue bar chart
- Revenue by package pie chart
- Payments table with status badges
- CSV export functionality

## Setup Instructions

### 1. Firebase Configuration

#### Cloud Functions
```bash
cd functions
npm install
npm run build
npm run deploy
```

#### Environment Variables (functions/.env)
```
STRIPE_SECRET_KEY=sk_live_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
```

#### Firestore Rules & Indexes
```bash
firebase deploy --only firestore:rules
firebase deploy --only firestore:indexes
```

### 2. Stripe Setup

1. Create Stripe account and get API keys
2. Create Checkout Price IDs:
   - Starter: 60 min → $4.99
   - Popular: 200 min → $9.99
   - Pro: 500 min → $19.99
   - Enterprise: 1500 min → $49.99

3. Update price IDs in:
   - `src/constants/creditPackages.ts` (mobile)
   - `functions/src/index.ts` (backend)

4. Create webhook endpoint:
   - URL: `https://us-central1-{PROJECT}.cloudfunctions.net/stripeWebhook`
   - Events: `checkout.session.completed`

### 3. Mobile App Setup

#### Deep Link Configuration (Android)
```xml
<!-- android/app/src/main/AndroidManifest.xml -->
<intent-filter android:label="roleplayai">
  <action android:name="android.intent.action.VIEW" />
  <category android:name="android.intent.category.DEFAULT" />
  <category android:name="android.intent.category.BROWSABLE" />
  <data android:scheme="roleplayai" android:host="payment" />
</intent-filter>
```

#### Deep Link Configuration (iOS)
```xml
<!-- ios/RolePlayAI/Info.plist -->
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleURLName</key>
    <string>com.roleplayai</string>
    <key>CFBundleURLSchemes</key>
    <array>
      <string>roleplayai</string>
    </array>
  </dict>
</array>
```

### 4. Admin Dashboard Setup

#### Firebase Web Config
Update `admin/src/firebase.ts` with your Firebase project credentials.

#### Build and Deploy
```bash
cd admin
npm install
npm run build
firebase deploy --only hosting:admin
```

#### First Admin User
```bash
firebase functions:shell
const admin = require('firebase-admin');
admin.auth().setCustomUserClaims('USER_UID', { admin: true });
admin.firestore().collection('users').doc('USER_UID').update({ isAdmin: true });
```

## Database Schema

### Users Document
```typescript
{
  uid: string;
  email: string;
  displayName: string;
  createdAt: Timestamp;
  credits: {
    balanceSeconds: number;
    totalPurchasedSeconds: number;
    totalUsedSeconds: number;
    freeCreditsGranted: boolean;
    lastTopUpAt?: Timestamp;
  };
  isSuspended?: boolean;
  isAdmin?: boolean;
}
```

### Payments Collection
```typescript
{
  id: string;
  userId: string;
  packageId: string;
  packageLabel: string;
  creditsAdded: number;        // in seconds
  amountUsd: number;
  stripeSessionId: string;
  createdAt: number;           // Unix timestamp
  status: 'pending' | 'completed' | 'failed';
}
```

### Sessions Collection
```typescript
{
  id: string;
  userId: string;
  status: 'idle' | 'connecting' | 'ringing' | 'active' | 'ended' | 'error';
  startedAt?: Timestamp;
  endedAt?: Timestamp;
  durationSeconds?: number;    // automatically deducts from credits
  // ... other session fields
}
```

## Integration Points

### Starting a Call
Check credits before initiating (in `useCall.ts`):
```typescript
const credits = await getCreditsBalance(userId);
if (credits.balanceSeconds < 60) {
  // Show low balance alert and navigate to Credits screen
}
```

### Credit Balance Chip
Added to ScenarioSelectionScreen header:
- Shows "X min" in colored pill
- Green if > 30 min, orange if 5-30 min, red if < 5 min
- Tap navigates to Credits screen

### Payment Flow
1. User taps package card on Credits screen
2. Confirm alert appears
3. `purchaseCredits()` called with package
4. Stripe Checkout opens in browser
5. After payment, Stripe redirects to `roleplayai://payment/success?session_id=xxx`
6. Deep link handler navigates to PaymentSuccess screen
7. Auto-navigates back to Credits after 2 seconds
8. Cloud Function webhook adds credits to user

## Testing

### Stripe Test Cards
- Visa: 4242 4242 4242 4242 (success)
- Visa: 4000 0000 0000 0002 (decline)

### Test Admin Functions
```bash
firebase functions:shell
const fns = require('firebase-functions');

// Get stats
getAdminStats.call({ uid: 'ADMIN_UID', token: { admin: true } }, {});

// Get users
adminGetUsers.call({ uid: 'ADMIN_UID', token: { admin: true } }, { pageSize: 20 });

// Update credits
adminUpdateCredits.call(
  { uid: 'ADMIN_UID', token: { admin: true } },
  { uid: 'USER_UID', adjustSeconds: 3600, reason: 'Test credit' }
);
```

## Monitoring & Maintenance

### Firestore
- Monitor payments collection size
- Set up alerts for high credit adjustments
- Regular backup of payments for accounting

### Stripe
- Monitor webhook failures in Stripe dashboard
- Set up email alerts for failed transactions
- Reconcile payments monthly

### Cloud Functions
- Monitor function execution times
- Set up alerts for high error rates
- Review Cloud Tasks queue status

## Troubleshooting

### Webhook Not Adding Credits
1. Check Stripe webhook is pointing to correct URL
2. Verify `STRIPE_WEBHOOK_SECRET` in environment
3. Check Cloud Function logs for errors

### Missing Admin Dashboard
1. Run `npm install` in admin/
2. Update Firebase config in `admin/src/firebase.ts`
3. Ensure first user has admin custom claim set

### Credits Not Deducting
1. Verify session document has `durationSeconds`
2. Check Firestore trigger is deployed
3. Ensure user document exists before call

## Security Notes

1. All admin functions check custom claim token
2. Users can only access their own credits/payments
3. Stripe webhook verifies signature
4. Audit trail logs all credit adjustments
5. Firestore rules enforce access control
