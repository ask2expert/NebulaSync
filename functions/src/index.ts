/**
 * Firebase Cloud Functions — AI RolePlay Caller
 *
 * Single API function with routes for callables, plus separate triggers.
 */

import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { CloudTasksClient } from '@google-cloud/tasks';
import axios from 'axios';
import Stripe from 'stripe';
import express from 'express';
import cors from 'cors';

admin.initializeApp();

const db = admin.firestore();
const messaging = admin.messaging();
const auth = admin.auth();
const app = express();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? '', {
  apiVersion: '2024-06-20',
});

const CREDIT_PACKAGES_MAP: Record<string, { seconds: number; priceUsd: number; label: string; stripePriceId: string }> = {
  starter:    { seconds: 3600,  priceUsd: 4.99,  label: 'Starter (60 min)',    stripePriceId: 'price_starter_placeholder' },
  popular:    { seconds: 12000, priceUsd: 9.99,  label: 'Popular (200 min)',   stripePriceId: 'price_popular_placeholder' },
  pro:        { seconds: 30000, priceUsd: 19.99, label: 'Pro (500 min)',       stripePriceId: 'price_pro_placeholder' },
  enterprise: { seconds: 90000, priceUsd: 49.99, label: 'Enterprise (1500 min)', stripePriceId: 'price_enterprise_placeholder' },
};

const FREE_CREDITS_SECONDS = 3600; // 60 min on signup

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Extract project ID from the Firebase admin app. */
const PROJECT_ID = process.env.GCLOUD_PROJECT ?? '';
const LOCATION   = 'us-central1';                  // Cloud Tasks queue region
const QUEUE_NAME = 'scheduled-calls';              // Must exist in Cloud Tasks

/** Build the full Cloud Tasks queue path. */
function queuePath(): string {
  const client = new CloudTasksClient();
  return client.queuePath(PROJECT_ID, LOCATION, QUEUE_NAME);
}

/** Check if user has admin privileges */
function isAdmin(user: any): boolean {
  if (!user) {
    console.log('isAdmin check: no user');
    return false;
  }
  const adminUid = functions.config().admin?.uid;
  const hasAdminClaim = user.admin === true;
  const isAdminUid = user.uid === adminUid;
  console.log('isAdmin check:', { uid: user.uid, hasAdminClaim, isAdminUid, adminUid });
  return hasAdminClaim || isAdminUid;
}

// Middleware
app.use(cors({ 
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  preflightContinue: false,
  optionsSuccessStatus: 204
}));

// Raw body for Stripe webhook, JSON for everything else
app.use((req, res, next) => {
  if (req.path === '/stripeWebhook') {
    express.raw({ type: 'application/json' })(req, res, next);
  } else {
    express.json()(req, res, next);
  }
});

// Auth middleware
app.use(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = await auth.verifyIdToken(token);
      (req as any).user = decoded;
    } catch (e) {
      console.error('Token verification failed:', e);
    }
  }
  next();
});

// ---------------------------------------------------------------------------
// API Routes
// ---------------------------------------------------------------------------

// 1. scheduleCallNotification
app.post('/scheduleCallNotification', async (req, res) => {
  const user = (req as any).user;
  if (!user) return res.status(401).send('Unauthorized');

  const { scheduledCallId, scheduledTime, fcmToken, scenarioTitle, personaName } = req.body;

  if (!scheduledCallId || !scheduledTime || !fcmToken) {
    return res.status(400).send('Missing required fields.');
  }

  const delayMs = scheduledTime - Date.now();
  if (delayMs < 0) {
    return res.status(400).send('scheduledTime is in the past.');
  }

  try {
    const client = new CloudTasksClient();

    const payload = {
      uid: user.uid,
      scheduledCallId,
      fcmToken,
      scenarioTitle,
      personaName,
    };

    const task = {
      httpRequest: {
        httpMethod: 'POST' as const,
        url: `https://${LOCATION}-${PROJECT_ID}.cloudfunctions.net/sendCallNotification`,
        headers: { 'Content-Type': 'application/json' },
        body: Buffer.from(JSON.stringify(payload)).toString('base64'),
      },
      scheduleTime: {
        seconds: Math.floor(scheduledTime / 1000),
      },
    };

    const [response] = await client.createTask({ parent: queuePath(), task });

    await db
      .collection('users')
      .doc(user.uid)
      .collection('scheduledCalls')
      .doc(scheduledCallId)
      .set(
        { cloudTaskName: response.name, status: 'pending' },
        { merge: true },
      );

    res.json({ success: true, taskName: response.name });
    return;
  } catch (err) {
    console.error(err);
    res.status(500).send('Internal error');
    return;
  }
});

// 2. cancelScheduledCall
app.post('/cancelScheduledCall', async (req, res) => {
  const user = (req as any).user;
  if (!user) return res.status(401).send('Unauthorized');

  const { scheduledCallId } = req.body;
  if (!scheduledCallId) {
    return res.status(400).send('scheduledCallId is required.');
  }

  try {
    const docRef = db
      .collection('users')
      .doc(user.uid)
      .collection('scheduledCalls')
      .doc(scheduledCallId);

    const snap = await docRef.get();
    const taskName = snap.data()?.cloudTaskName;

    if (taskName) {
      try {
        const client = new CloudTasksClient();
        await client.deleteTask({ name: taskName });
      } catch (err: any) {
        if (err.code !== 5) throw err; // NOT_FOUND
      }
    }

    await docRef.update({ status: 'cancelled', cancelledAt: admin.firestore.FieldValue.serverTimestamp() });

    res.json({ success: true });
    return;
  } catch (err) {
    console.error(err);
    res.status(500).send('Internal error');
    return;
  }
});

// 3. createStripeCheckout
app.post('/createStripeCheckout', async (req, res) => {
  const user = (req as any).user;
  if (!user) return res.status(401).send('Unauthorized');

  const { packageId } = req.body;
  if (!packageId || !CREDIT_PACKAGES_MAP[packageId]) {
    return res.status(400).send('Invalid packageId.');
  }

  const pkg = CREDIT_PACKAGES_MAP[packageId];

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: pkg.label,
              description: `${Math.floor(pkg.seconds / 60)} minutes of call credits`,
            },
            unit_amount: Math.round(pkg.priceUsd * 100),
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `roleplayai://payment/success?session_id={CHECKOUT_SESSION_ID}&package_id=${packageId}`,
      cancel_url: 'roleplayai://payment/cancel',
      metadata: {
        userId: user.uid,
        packageId,
        creditsSeconds: pkg.seconds.toString(),
      },
    });

    if (!session.url) {
      throw new Error('No checkout URL');
    }

    res.json({ checkoutUrl: session.url });
    return;
  } catch (err) {
    console.error(err);
    res.status(500).send('Failed to create checkout session.');
    return;
  }
});

// 4. getAdminStats
app.post('/getAdminStats', async (req, res) => {
  const user = (req as any).user;
  console.log('getAdminStats called by:', user?.uid);
  if (!isAdmin(user)) {
    console.log('getAdminStats: Access denied');
    return res.status(403).send('Admin access required.');
  }

  try {
    console.log('Fetching admin stats...');
    const usersSnap = await db.collection('users').count().get();
    const totalUsers = usersSnap.data().count;

    // Get all payments and sum revenue (no index needed)
    const paymentsSnap = await db.collection('payments').get();
    const totalRevenue = paymentsSnap.docs
      .filter(doc => doc.data().status === 'completed')
      .reduce((sum, doc) => sum + (doc.data().amountUsd ?? 0), 0);

    const sessionsSnap = await db.collection('sessions').where('status', '==', 'ended').count().get();
    const totalCalls = sessionsSnap.data().count;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todaySnap = await db
      .collection('sessions')
      .where('status', '==', 'ended')
      .where('createdAt', '>=', admin.firestore.Timestamp.fromDate(today))
      .count()
      .get();
    const callsToday = todaySnap.data().count;

    const sessionsDay = await db
      .collection('sessions')
      .where('createdAt', '>=', admin.firestore.Timestamp.fromDate(today))
      .select('userId')
      .get();
    const activeUsersToday = new Set(sessionsDay.docs.map(d => d.data().userId)).size;

    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);
    const newUsersSnap = await db
      .collection('users')
      .where('createdAt', '>=', admin.firestore.Timestamp.fromDate(weekAgo))
      .count()
      .get();
    const newUsersThisWeek = newUsersSnap.data().count;

    console.log('Stats fetched successfully');
    res.json({
      totalUsers,
      totalRevenue,
      totalCalls,
      callsToday,
      activeUsersToday,
      newUsersThisWeek,
    });
    return;
  } catch (err) {
    console.error('getAdminStats error:', err);
    res.status(500).send('Failed to fetch stats');
    return;
  }
});

// 5. adminGetUsers
app.post('/adminGetUsers', async (req, res) => {
  const user = (req as any).user;
  if (!isAdmin(user)) return res.status(403).send('Admin access required.');

  const { pageSize = 20, startAfter = null } = req.body;

  try {
    let query = db.collection('users').limit(pageSize + 1);
    if (startAfter) {
      const startDoc = await db.collection('users').doc(startAfter).get();
      query = query.startAfter(startDoc);
    }

    const snap = await query.get();
    const users: any[] = [];

    for (const doc of snap.docs.slice(0, pageSize)) {
      const userData = doc.data();
      const sessionsSnap = await db
        .collection('sessions')
        .where('userId', '==', doc.id)
        .where('status', '==', 'ended')
        .get();

      const totalMinutesUsed = sessionsSnap.docs.reduce((sum, s) => sum + ((s.data().durationSeconds ?? 0) / 60), 0);

      users.push({
        uid: doc.id,
        email: userData.email ?? '',
        displayName: userData.displayName ?? '',
        credits: userData.credits ?? { balanceSeconds: 0, totalPurchasedSeconds: 0, totalUsedSeconds: 0 },
        totalCalls: sessionsSnap.size,
        totalMinutesUsed: Math.floor(totalMinutesUsed),
        joinedAt: userData.createdAt?.toMillis?.() ?? 0,
        isSuspended: userData.isSuspended ?? false,
        isAdmin: userData.isAdmin ?? false,
      });
    }

    const hasMore = snap.size > pageSize;
    const nextStartAfter = hasMore ? snap.docs[pageSize - 1].id : null;

    res.json({
      users,
      hasMore,
      nextStartAfter,
    });
    return;
  } catch (err) {
    console.error(err);
    res.status(500).send('Failed to fetch users.');
    return;
  }
});

// 6. adminUpdateCredits
app.post('/adminUpdateCredits', async (req, res) => {
  const user = (req as any).user;
  if (!isAdmin(user)) return res.status(403).send('Admin access required.');

  const { uid, adjustSeconds, reason } = req.body;

  if (!uid || typeof adjustSeconds !== 'number' || !reason) {
    return res.status(400).send('Missing required fields.');
  }

  try {
    const increment = adjustSeconds;
    await db.collection('users').doc(uid).update({
      'credits.balanceSeconds': admin.firestore.FieldValue.increment(increment),
      ...(increment > 0 && {
        'credits.totalPurchasedSeconds': admin.firestore.FieldValue.increment(increment),
      }),
    });

    await db.collection('audit').add({
      adminUid: user.uid,
      targetUid: uid,
      action: 'adjust_credits',
      adjustSeconds,
      reason,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    console.log(`Admin ${user.uid} adjusted credits for user ${uid} by ${adjustSeconds}s`);

    res.json({ success: true });
    return;
  } catch (err) {
    console.error(err);
    res.status(500).send('Failed to update credits.');
    return;
  }
});

// 7. adminSetClaim
app.post('/adminSetClaim', async (req, res) => {
  const user = (req as any).user;
  if (!isAdmin(user)) return res.status(403).send('Admin access required.');

  const { targetUid, isAdmin: adminStatus } = req.body;

  if (!targetUid || typeof adminStatus !== 'boolean') {
    return res.status(400).send('Missing required fields.');
  }

  try {
    await auth.setCustomUserClaims(targetUid, { admin: adminStatus });

    await db.collection('users').doc(targetUid).update({
      isAdmin: adminStatus,
      adminSetAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    console.log(`Admin ${user.uid} set admin=${adminStatus} for user ${targetUid}`);

    res.json({ success: true });
    return;
  } catch (err) {
    console.error(err);
    res.status(500).send('Failed to set admin claim.');
    return;
  }
});

// 8. adminSuspendUser
app.post('/adminSuspendUser', async (req, res) => {
  const user = (req as any).user;
  if (!isAdmin(user)) return res.status(403).send('Admin access required.');

  const { targetUid, isSuspended } = req.body;

  if (!targetUid || typeof isSuspended !== 'boolean') {
    return res.status(400).send('Missing required fields.');
  }

  try {
    await auth.updateUser(targetUid, { disabled: isSuspended });

    await db.collection('users').doc(targetUid).update({
      isSuspended,
      suspendedAt: isSuspended ? admin.firestore.FieldValue.serverTimestamp() : null,
    });

    console.log(`Admin ${user.uid} ${isSuspended ? 'suspended' : 'unsuspended'} user ${targetUid}`);

    res.json({ success: true });
    return;
  } catch (err) {
    console.error(err);
    res.status(500).send('Failed to update user suspension.');
    return;
  }
});

// 9. setAdmin (temporary for setup)
app.post('/setAdmin', async (req, res) => {
  const user = (req as any).user;
  if (!user) return res.status(401).send('Unauthorized');

  try {
    await auth.setCustomUserClaims(user.uid, { admin: true });
    return res.json({ success: true, message: 'Admin privileges granted' });
  } catch (err) {
    console.error(err);
    return res.status(500).send('Failed to set admin privileges');
  }
});

// 10. stripeWebhook
app.post('/stripeWebhook', async (req, res) => {
  const signature = req.headers['stripe-signature'] as string;
  const secret = process.env.STRIPE_WEBHOOK_SECRET ?? '';

  if (!signature || !secret) {
    return res.status(400).send('Missing signature or webhook secret');
  }

  try {
    const event = stripe.webhooks.constructEvent(req.body, signature, secret);

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const metadata = session.metadata as { userId: string; packageId: string; creditsSeconds: string } | null;

      if (!metadata || !metadata.userId || !metadata.creditsSeconds) {
        console.warn('Missing metadata in completed session:', session.id);
        return res.status(200).send('OK');
      }

      const userId = metadata.userId;
      const creditsSeconds = parseInt(metadata.creditsSeconds, 10);
      const packageId = metadata.packageId;

      await db.collection('users').doc(userId).update({
        'credits.balanceSeconds': admin.firestore.FieldValue.increment(creditsSeconds),
        'credits.totalPurchasedSeconds': admin.firestore.FieldValue.increment(creditsSeconds),
        'credits.lastTopUpAt': admin.firestore.FieldValue.serverTimestamp(),
      });

      const pkg = CREDIT_PACKAGES_MAP[packageId];
      const paymentId = `payment_${session.id}`;
      await db.collection('payments').doc(paymentId).set({
        id: paymentId,
        userId,
        packageId,
        packageLabel: pkg?.label ?? packageId,
        creditsAdded: creditsSeconds,
        amountUsd: (session.amount_total ?? 0) / 100,
        stripeSessionId: session.id,
        createdAt: Date.now(),
        status: 'completed',
      });

      console.log(`Payment completed for user ${userId}: ${creditsSeconds} seconds`);
    }

    res.status(200).send({ received: true });
    return;
  } catch (err: any) {
    console.error('stripeWebhook error:', err);
    res.status(400).send(`Webhook error: ${err.message}`);
    return;
  }
});

// 10. sendCallNotification (HTTP endpoint for Cloud Tasks)
app.post('/sendCallNotification', async (req, res) => {
  const { uid, scheduledCallId, fcmToken, scenarioTitle, personaName } = req.body;

  if (!uid || !scheduledCallId || !fcmToken) {
    return res.status(400).send('Missing required fields');
  }

  try {
    const callDoc = await db
      .collection('users')
      .doc(uid)
      .collection('scheduledCalls')
      .doc(scheduledCallId)
      .get();

    if (callDoc.data()?.status === 'cancelled') {
      return res.status(200).send('Call was cancelled — notification suppressed.');
    }

    const message: admin.messaging.Message = {
      token: fcmToken,
      data: {
        type: 'SCHEDULED_CALL',
        scheduledCallId,
        scenarioTitle: scenarioTitle ?? 'Practice Call',
        personaName: personaName ?? 'AI Partner',
        timestamp: Date.now().toString(),
      },
      android: {
        priority: 'high',
        notification: {
          channelId: 'scheduled_calls',
          title: '📞 Your Practice Call is Starting',
          body: `${scenarioTitle} with ${personaName} is ready.`,
          clickAction: 'SCHEDULED_CALL_ACTION',
        },
      },
      apns: {
        headers: { 'apns-priority': '10' },
        payload: {
          aps: {
            alert: {
              title: '📞 Your Practice Call is Starting',
              body: `${scenarioTitle} with ${personaName} is ready.`,
            },
            sound: 'default',
            badge: 1,
            category: 'SCHEDULED_CALL',
            contentAvailable: true,
          },
        },
      },
    };

    await messaging.send(message);

    await db
      .collection('users')
      .doc(uid)
      .collection('scheduledCalls')
      .doc(scheduledCallId)
      .update({
        status: 'notified',
        notifiedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

    res.status(200).send('Notification sent.');
    return;
  } catch (err) {
    console.error('sendCallNotification error:', err);
    res.status(500).send('Internal error');
    return;
  }
});

// Export the API function
export const api = functions.https.onRequest(app);

// ---------------------------------------------------------------------------
// Triggers (separate functions)
// ---------------------------------------------------------------------------

// 4. onSessionEnded — generate AI feedback when a session transitions to 'ended'
// Uses onUpdate (not onCreate) because sessions are created with status 'connecting'
// and only later updated to 'ended' once the call finishes.
export const onSessionEnded = functions.firestore
  .document('sessions/{sessionId}')
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();

    // Only fire when status transitions TO 'ended' and feedback not already present
    if (before.status === 'ended' || after.status !== 'ended' || after.feedback) return;

    const transcript = (after.transcript as Array<{ role: string; content: string }> | undefined) ?? [];
    if (transcript.length === 0) return;

    const OPENAI_KEY = process.env.OPENAI_API_KEY;
    if (!OPENAI_KEY) {
      console.error('OPENAI_API_KEY not set in Cloud Functions config.');
      return;
    }

    const systemPrompt = `You are an expert communication coach. Analyze the following role-play conversation and provide structured JSON feedback.

The user was practicing: ${after.scenarioTitle ?? 'a conversation scenario'}
Difficulty: ${after.difficulty ?? 'intermediate'}
Duration: ${Math.round((after.durationSeconds ?? 0) / 60)} minutes

Return ONLY valid JSON with this exact shape:
{
  "overallScore": <number 0-100>,
  "metrics": {
    "confidence": <number 0-100>,
    "clarity": <number 0-100>,
    "empathy": <number 0-100>,
    "persuasion": <number 0-100>
  },
  "strengths": [<string>, ...],
  "improvements": [<string>, ...],
  "summary": "<2-3 sentence overall summary>"
}`;

    const userContent = transcript
      .map((t) => `${t.role === 'user' ? 'User' : 'AI'}: ${t.content}`)
      .join('\n');

    try {
      const response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: 'gpt-4o',
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userContent },
          ],
          temperature: 0.3,
          max_tokens: 600,
        },
        {
          headers: {
            Authorization: `Bearer ${OPENAI_KEY}`,
            'Content-Type': 'application/json',
          },
          timeout: 30000,
        },
      );

      const feedbackJson = JSON.parse(response.data.choices[0].message.content);

      await change.after.ref.update({
        feedback: feedbackJson,
        feedbackGeneratedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      if (after.userId) {
        await db
          .collection('users')
          .doc(after.userId)
          .collection('sessions')
          .doc(context.params.sessionId)
          .update({
            feedback: feedbackJson,
            feedbackGeneratedAt: admin.firestore.FieldValue.serverTimestamp(),
          });
      }

      console.log(`Feedback generated for session ${context.params.sessionId}`);
    } catch (err) {
      console.error('onSessionEnded feedback error:', err);
    }
  });

// 5. cleanupOldSessions
export const cleanupOldSessions = functions.pubsub
  .schedule('every 24 hours')
  .onRun(async () => {
    const cutoff = admin.firestore.Timestamp.fromDate(
      new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
    );

    const oldSessions = await db
      .collection('sessions')
      .where('createdAt', '<', cutoff)
      .limit(500)
      .get();

    if (oldSessions.empty) {
      console.log('No old sessions to clean up.');
      return;
    }

    const batch = db.batch();
    oldSessions.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();

    console.log(`Deleted ${oldSessions.size} sessions older than 90 days.`);
  });

// 6. onUserDeleted
export const onUserDeleted = functions.auth.user().onDelete(async (user) => {
  const uid = user.uid;
  const batch = db.batch();

  batch.delete(db.collection('users').doc(uid));

  const [sessions, scheduledCalls] = await Promise.all([
    db.collection('users').doc(uid).collection('sessions').get(),
    db.collection('users').doc(uid).collection('scheduledCalls').get(),
  ]);

  sessions.docs.forEach((d) => batch.delete(d.ref));
  scheduledCalls.docs.forEach((d) => batch.delete(d.ref));

  await batch.commit();

  try {
    const bucket = admin.storage().bucket();
    await bucket.deleteFiles({ prefix: `audio/${uid}/` });
  } catch (err) {
    console.error(`Storage cleanup failed for user ${uid}:`, err);
  }

  console.log(`Deleted all data for user ${uid}`);
});

// 7. grantFreeCredits
export const grantFreeCredits = functions.auth.user().onCreate(async (user) => {
  const uid = user.uid;
  const email = user.email ?? '';

  await db.collection('users').doc(uid).set(
    {
      email,
      displayName: user.displayName ?? '',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      credits: {
        balanceSeconds: FREE_CREDITS_SECONDS,
        totalPurchasedSeconds: 0,
        totalUsedSeconds: 0,
        freeCreditsGranted: true,
        lastTopUpAt: null,
      },
    },
    { merge: true },
  );

  console.log(`Granted free credits to user ${uid}`);
});

// 11. deductCallMinutes
export const deductCallMinutes = functions.firestore
  .document('sessions/{sessionId}')
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();

    if (before.status === 'ended' || after.status !== 'ended' || !after.durationSeconds) {
      return;
    }

    const userId = after.userId as string;
    if (!userId) return;

    const durationSeconds = after.durationSeconds as number;

    try {
      await db.collection('users').doc(userId).update({
        'credits.balanceSeconds': admin.firestore.FieldValue.increment(-durationSeconds),
        'credits.totalUsedSeconds': admin.firestore.FieldValue.increment(durationSeconds),
      });

      console.log(`Deducted ${durationSeconds}s from user ${userId}`);
    } catch (err) {
      console.error('deductCallMinutes error:', err);
    }
  });


