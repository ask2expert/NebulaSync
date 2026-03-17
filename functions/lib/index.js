"use strict";
/**
 * Firebase Cloud Functions — AI RolePlay Caller
 *
 * Single API function with routes for callables, plus separate triggers.
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var _a, _b;
Object.defineProperty(exports, "__esModule", { value: true });
exports.deductCallMinutes = exports.grantFreeCredits = exports.onUserDeleted = exports.cleanupOldSessions = exports.onSessionEnded = exports.api = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const tasks_1 = require("@google-cloud/tasks");
const axios_1 = __importDefault(require("axios"));
const stripe_1 = __importDefault(require("stripe"));
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
admin.initializeApp();
const db = admin.firestore();
const messaging = admin.messaging();
const auth = admin.auth();
const app = (0, express_1.default)();
const stripe = new stripe_1.default((_a = process.env.STRIPE_SECRET_KEY) !== null && _a !== void 0 ? _a : '', {
    apiVersion: '2024-06-20',
});
const CREDIT_PACKAGES_MAP = {
    starter: { seconds: 3600, priceUsd: 4.99, label: 'Starter (60 min)', stripePriceId: 'price_starter_placeholder' },
    popular: { seconds: 12000, priceUsd: 9.99, label: 'Popular (200 min)', stripePriceId: 'price_popular_placeholder' },
    pro: { seconds: 30000, priceUsd: 19.99, label: 'Pro (500 min)', stripePriceId: 'price_pro_placeholder' },
    enterprise: { seconds: 90000, priceUsd: 49.99, label: 'Enterprise (1500 min)', stripePriceId: 'price_enterprise_placeholder' },
};
const FREE_CREDITS_SECONDS = 3600; // 60 min on signup
// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
/** Extract project ID from the Firebase admin app. */
const PROJECT_ID = (_b = process.env.GCLOUD_PROJECT) !== null && _b !== void 0 ? _b : '';
const LOCATION = 'us-central1'; // Cloud Tasks queue region
const QUEUE_NAME = 'scheduled-calls'; // Must exist in Cloud Tasks
/** Build the full Cloud Tasks queue path. */
function queuePath() {
    const client = new tasks_1.CloudTasksClient();
    return client.queuePath(PROJECT_ID, LOCATION, QUEUE_NAME);
}
/** Check if user has admin privileges */
function isAdmin(user) {
    var _a;
    if (!user) {
        console.log('isAdmin check: no user');
        return false;
    }
    const adminUid = (_a = functions.config().admin) === null || _a === void 0 ? void 0 : _a.uid;
    const hasAdminClaim = user.admin === true;
    const isAdminUid = user.uid === adminUid;
    console.log('isAdmin check:', { uid: user.uid, hasAdminClaim, isAdminUid, adminUid });
    return hasAdminClaim || isAdminUid;
}
// Middleware
app.use((0, cors_1.default)({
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
        express_1.default.raw({ type: 'application/json' })(req, res, next);
    }
    else {
        express_1.default.json()(req, res, next);
    }
});
// Auth middleware
app.use(async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.split(' ')[1];
        try {
            const decoded = await auth.verifyIdToken(token);
            req.user = decoded;
        }
        catch (e) {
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
    const user = req.user;
    if (!user)
        return res.status(401).send('Unauthorized');
    const { scheduledCallId, scheduledTime, fcmToken, scenarioTitle, personaName } = req.body;
    if (!scheduledCallId || !scheduledTime || !fcmToken) {
        return res.status(400).send('Missing required fields.');
    }
    const delayMs = scheduledTime - Date.now();
    if (delayMs < 0) {
        return res.status(400).send('scheduledTime is in the past.');
    }
    try {
        const client = new tasks_1.CloudTasksClient();
        const payload = {
            uid: user.uid,
            scheduledCallId,
            fcmToken,
            scenarioTitle,
            personaName,
        };
        const task = {
            httpRequest: {
                httpMethod: 'POST',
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
            .set({ cloudTaskName: response.name, status: 'pending' }, { merge: true });
        res.json({ success: true, taskName: response.name });
        return;
    }
    catch (err) {
        console.error(err);
        res.status(500).send('Internal error');
        return;
    }
});
// 2. cancelScheduledCall
app.post('/cancelScheduledCall', async (req, res) => {
    var _a;
    const user = req.user;
    if (!user)
        return res.status(401).send('Unauthorized');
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
        const taskName = (_a = snap.data()) === null || _a === void 0 ? void 0 : _a.cloudTaskName;
        if (taskName) {
            try {
                const client = new tasks_1.CloudTasksClient();
                await client.deleteTask({ name: taskName });
            }
            catch (err) {
                if (err.code !== 5)
                    throw err; // NOT_FOUND
            }
        }
        await docRef.update({ status: 'cancelled', cancelledAt: admin.firestore.FieldValue.serverTimestamp() });
        res.json({ success: true });
        return;
    }
    catch (err) {
        console.error(err);
        res.status(500).send('Internal error');
        return;
    }
});
// 3. createStripeCheckout
app.post('/createStripeCheckout', async (req, res) => {
    const user = req.user;
    if (!user)
        return res.status(401).send('Unauthorized');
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
    }
    catch (err) {
        console.error(err);
        res.status(500).send('Failed to create checkout session.');
        return;
    }
});
// 4. getAdminStats
app.post('/getAdminStats', async (req, res) => {
    const user = req.user;
    console.log('getAdminStats called by:', user === null || user === void 0 ? void 0 : user.uid);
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
            .reduce((sum, doc) => { var _a; return sum + ((_a = doc.data().amountUsd) !== null && _a !== void 0 ? _a : 0); }, 0);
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
    }
    catch (err) {
        console.error('getAdminStats error:', err);
        res.status(500).send('Failed to fetch stats');
        return;
    }
});
// 5. adminGetUsers
app.post('/adminGetUsers', async (req, res) => {
    var _a, _b, _c, _d, _e, _f, _g, _h;
    const user = req.user;
    if (!isAdmin(user))
        return res.status(403).send('Admin access required.');
    const { pageSize = 20, startAfter = null } = req.body;
    try {
        let query = db.collection('users').limit(pageSize + 1);
        if (startAfter) {
            const startDoc = await db.collection('users').doc(startAfter).get();
            query = query.startAfter(startDoc);
        }
        const snap = await query.get();
        const users = [];
        for (const doc of snap.docs.slice(0, pageSize)) {
            const userData = doc.data();
            const sessionsSnap = await db
                .collection('sessions')
                .where('userId', '==', doc.id)
                .where('status', '==', 'ended')
                .get();
            const totalMinutesUsed = sessionsSnap.docs.reduce((sum, s) => { var _a; return sum + (((_a = s.data().durationSeconds) !== null && _a !== void 0 ? _a : 0) / 60); }, 0);
            users.push({
                uid: doc.id,
                email: (_a = userData.email) !== null && _a !== void 0 ? _a : '',
                displayName: (_b = userData.displayName) !== null && _b !== void 0 ? _b : '',
                credits: (_c = userData.credits) !== null && _c !== void 0 ? _c : { balanceSeconds: 0, totalPurchasedSeconds: 0, totalUsedSeconds: 0 },
                totalCalls: sessionsSnap.size,
                totalMinutesUsed: Math.floor(totalMinutesUsed),
                joinedAt: (_f = (_e = (_d = userData.createdAt) === null || _d === void 0 ? void 0 : _d.toMillis) === null || _e === void 0 ? void 0 : _e.call(_d)) !== null && _f !== void 0 ? _f : 0,
                isSuspended: (_g = userData.isSuspended) !== null && _g !== void 0 ? _g : false,
                isAdmin: (_h = userData.isAdmin) !== null && _h !== void 0 ? _h : false,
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
    }
    catch (err) {
        console.error(err);
        res.status(500).send('Failed to fetch users.');
        return;
    }
});
// 6. adminUpdateCredits
app.post('/adminUpdateCredits', async (req, res) => {
    const user = req.user;
    if (!isAdmin(user))
        return res.status(403).send('Admin access required.');
    const { uid, adjustSeconds, reason } = req.body;
    if (!uid || typeof adjustSeconds !== 'number' || !reason) {
        return res.status(400).send('Missing required fields.');
    }
    try {
        const increment = adjustSeconds;
        await db.collection('users').doc(uid).update(Object.assign({ 'credits.balanceSeconds': admin.firestore.FieldValue.increment(increment) }, (increment > 0 && {
            'credits.totalPurchasedSeconds': admin.firestore.FieldValue.increment(increment),
        })));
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
    }
    catch (err) {
        console.error(err);
        res.status(500).send('Failed to update credits.');
        return;
    }
});
// 7. adminSetClaim
app.post('/adminSetClaim', async (req, res) => {
    const user = req.user;
    if (!isAdmin(user))
        return res.status(403).send('Admin access required.');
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
    }
    catch (err) {
        console.error(err);
        res.status(500).send('Failed to set admin claim.');
        return;
    }
});
// 8. adminSuspendUser
app.post('/adminSuspendUser', async (req, res) => {
    const user = req.user;
    if (!isAdmin(user))
        return res.status(403).send('Admin access required.');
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
    }
    catch (err) {
        console.error(err);
        res.status(500).send('Failed to update user suspension.');
        return;
    }
});
// 9. setAdmin (temporary for setup)
app.post('/setAdmin', async (req, res) => {
    const user = req.user;
    if (!user)
        return res.status(401).send('Unauthorized');
    try {
        await auth.setCustomUserClaims(user.uid, { admin: true });
        return res.json({ success: true, message: 'Admin privileges granted' });
    }
    catch (err) {
        console.error(err);
        return res.status(500).send('Failed to set admin privileges');
    }
});
// 10. stripeWebhook
app.post('/stripeWebhook', async (req, res) => {
    var _a, _b, _c;
    const signature = req.headers['stripe-signature'];
    const secret = (_a = process.env.STRIPE_WEBHOOK_SECRET) !== null && _a !== void 0 ? _a : '';
    if (!signature || !secret) {
        return res.status(400).send('Missing signature or webhook secret');
    }
    try {
        const event = stripe.webhooks.constructEvent(req.body, signature, secret);
        if (event.type === 'checkout.session.completed') {
            const session = event.data.object;
            const metadata = session.metadata;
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
                packageLabel: (_b = pkg === null || pkg === void 0 ? void 0 : pkg.label) !== null && _b !== void 0 ? _b : packageId,
                creditsAdded: creditsSeconds,
                amountUsd: ((_c = session.amount_total) !== null && _c !== void 0 ? _c : 0) / 100,
                stripeSessionId: session.id,
                createdAt: Date.now(),
                status: 'completed',
            });
            console.log(`Payment completed for user ${userId}: ${creditsSeconds} seconds`);
        }
        res.status(200).send({ received: true });
        return;
    }
    catch (err) {
        console.error('stripeWebhook error:', err);
        res.status(400).send(`Webhook error: ${err.message}`);
        return;
    }
});
// 10. sendCallNotification (HTTP endpoint for Cloud Tasks)
app.post('/sendCallNotification', async (req, res) => {
    var _a;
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
        if (((_a = callDoc.data()) === null || _a === void 0 ? void 0 : _a.status) === 'cancelled') {
            return res.status(200).send('Call was cancelled — notification suppressed.');
        }
        const message = {
            token: fcmToken,
            data: {
                type: 'SCHEDULED_CALL',
                scheduledCallId,
                scenarioTitle: scenarioTitle !== null && scenarioTitle !== void 0 ? scenarioTitle : 'Practice Call',
                personaName: personaName !== null && personaName !== void 0 ? personaName : 'AI Partner',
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
    }
    catch (err) {
        console.error('sendCallNotification error:', err);
        res.status(500).send('Internal error');
        return;
    }
});
// Export the API function
exports.api = functions.https.onRequest(app);
// ---------------------------------------------------------------------------
// Triggers (separate functions)
// ---------------------------------------------------------------------------
// 4. onSessionEnded — generate AI feedback when a session transitions to 'ended'
// Uses onUpdate (not onCreate) because sessions are created with status 'connecting'
// and only later updated to 'ended' once the call finishes.
exports.onSessionEnded = functions.firestore
    .document('sessions/{sessionId}')
    .onUpdate(async (change, context) => {
    var _a, _b, _c, _d;
    const before = change.before.data();
    const after = change.after.data();
    // Only fire when status transitions TO 'ended' and feedback not already present
    if (before.status === 'ended' || after.status !== 'ended' || after.feedback)
        return;
    const transcript = (_a = after.transcript) !== null && _a !== void 0 ? _a : [];
    if (transcript.length === 0)
        return;
    const OPENAI_KEY = process.env.OPENAI_API_KEY;
    if (!OPENAI_KEY) {
        console.error('OPENAI_API_KEY not set in Cloud Functions config.');
        return;
    }
    const systemPrompt = `You are an expert communication coach. Analyze the following role-play conversation and provide structured JSON feedback.

The user was practicing: ${(_b = after.scenarioTitle) !== null && _b !== void 0 ? _b : 'a conversation scenario'}
Difficulty: ${(_c = after.difficulty) !== null && _c !== void 0 ? _c : 'intermediate'}
Duration: ${Math.round(((_d = after.durationSeconds) !== null && _d !== void 0 ? _d : 0) / 60)} minutes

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
        const response = await axios_1.default.post('https://api.openai.com/v1/chat/completions', {
            model: 'gpt-4o',
            response_format: { type: 'json_object' },
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userContent },
            ],
            temperature: 0.3,
            max_tokens: 600,
        }, {
            headers: {
                Authorization: `Bearer ${OPENAI_KEY}`,
                'Content-Type': 'application/json',
            },
            timeout: 30000,
        });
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
    }
    catch (err) {
        console.error('onSessionEnded feedback error:', err);
    }
});
// 5. cleanupOldSessions
exports.cleanupOldSessions = functions.pubsub
    .schedule('every 24 hours')
    .onRun(async () => {
    const cutoff = admin.firestore.Timestamp.fromDate(new Date(Date.now() - 90 * 24 * 60 * 60 * 1000));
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
exports.onUserDeleted = functions.auth.user().onDelete(async (user) => {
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
    }
    catch (err) {
        console.error(`Storage cleanup failed for user ${uid}:`, err);
    }
    console.log(`Deleted all data for user ${uid}`);
});
// 7. grantFreeCredits
exports.grantFreeCredits = functions.auth.user().onCreate(async (user) => {
    var _a, _b;
    const uid = user.uid;
    const email = (_a = user.email) !== null && _a !== void 0 ? _a : '';
    await db.collection('users').doc(uid).set({
        email,
        displayName: (_b = user.displayName) !== null && _b !== void 0 ? _b : '',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        credits: {
            balanceSeconds: FREE_CREDITS_SECONDS,
            totalPurchasedSeconds: 0,
            totalUsedSeconds: 0,
            freeCreditsGranted: true,
            lastTopUpAt: null,
        },
    }, { merge: true });
    console.log(`Granted free credits to user ${uid}`);
});
// 11. deductCallMinutes
exports.deductCallMinutes = functions.firestore
    .document('sessions/{sessionId}')
    .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();
    if (before.status === 'ended' || after.status !== 'ended' || !after.durationSeconds) {
        return;
    }
    const userId = after.userId;
    if (!userId)
        return;
    const durationSeconds = after.durationSeconds;
    try {
        await db.collection('users').doc(userId).update({
            'credits.balanceSeconds': admin.firestore.FieldValue.increment(-durationSeconds),
            'credits.totalUsedSeconds': admin.firestore.FieldValue.increment(durationSeconds),
        });
        console.log(`Deducted ${durationSeconds}s from user ${userId}`);
    }
    catch (err) {
        console.error('deductCallMinutes error:', err);
    }
});
//# sourceMappingURL=index.js.map