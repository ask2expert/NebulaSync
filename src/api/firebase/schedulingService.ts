import firestore from '@react-native-firebase/firestore';
import messaging from '@react-native-firebase/messaging';
import auth from '@react-native-firebase/auth';
import { CallSettings } from '@/types';
import { logger } from '@/utils/logger';
import ENV from '@/config/env';

export interface ScheduledCall {
  id: string;
  userId: string;
  settings: CallSettings;
  scheduledAt: number;       // Unix timestamp ms
  notifyBefore: number;      // minutes before
  status: 'pending' | 'notified' | 'completed' | 'cancelled';
  createdAt: number;
  fcmToken?: string;
}

const scheduledCallsCol = () => firestore().collection('scheduledCalls');
const userScheduledCol = (uid: string) =>
  firestore().collection('users').doc(uid).collection('scheduledCalls');

// ─── Register FCM Token ───────────────────────────────────────────────────────
export async function registerFCMToken(userId: string): Promise<string | null> {
  try {
    const authStatus = await messaging().requestPermission();
    const enabled =
      authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
      authStatus === messaging.AuthorizationStatus.PROVISIONAL;

    if (!enabled) return null;

    const fcmToken = await messaging().getToken();
    await firestore().collection('users').doc(userId).update({ fcmToken });
    return fcmToken;
  } catch {
    return null;
  }
}

// ─── Schedule a Call ──────────────────────────────────────────────────────────
export async function scheduleCall(
  userId: string,
  settings: CallSettings,
  scheduledAt: Date,
  notifyBeforeMinutes = 5,
): Promise<ScheduledCall> {
  // Get FCM token for the push notification
  const fcmToken = await messaging().getToken().catch(() => undefined);

  const scheduled: ScheduledCall = {
    id: `sched_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    userId,
    settings,
    scheduledAt: scheduledAt.getTime(),
    notifyBefore: notifyBeforeMinutes,
    status: 'pending',
    createdAt: Date.now(),
    fcmToken: fcmToken ?? undefined,
  };

  const batch = firestore().batch();
  batch.set(scheduledCallsCol().doc(scheduled.id), scheduled);
  batch.set(userScheduledCol(userId).doc(scheduled.id), scheduled);
  await batch.commit();

  // Trigger Cloud Function to schedule the FCM push notification via Cloud Tasks
  const idToken = await auth().currentUser?.getIdToken();
  await fetch(`${ENV.FUNCTIONS_BASE_URL}/scheduleCallNotification`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
    },
    body: JSON.stringify({
      scheduledCallId: scheduled.id,
      scheduledTime: scheduledAt.getTime(),
      fcmToken: fcmToken ?? '',
      scenarioTitle: settings.scenario.title,          // fixed: was settings.scenarioTitle
      personaName: settings.aiPersonaName ?? 'AI Partner', // fixed: was settings.personaName
    }),
  }).catch(err => {
    // Non-fatal: notification scheduling failed but the local call record is saved
    logger.warn('[Schedule] Cloud function call failed — FCM notification may not fire:', err);
  });

  return scheduled;
}

// ─── Cancel Scheduled Call ────────────────────────────────────────────────────
export async function cancelScheduledCall(
  scheduledCallId: string,
  userId: string,
): Promise<void> {
  const update = { status: 'cancelled' as const };
  const batch = firestore().batch();
  batch.update(scheduledCallsCol().doc(scheduledCallId), update);
  batch.update(userScheduledCol(userId).doc(scheduledCallId), update);
  await batch.commit();

  // Ask Cloud Function to delete the pending Cloud Task (non-fatal if it fails)
  const idToken = await auth().currentUser?.getIdToken();
  await fetch(`${ENV.FUNCTIONS_BASE_URL}/cancelScheduledCall`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
    },
    body: JSON.stringify({ scheduledCallId }),
  }).catch(() => {});
}

// ─── Get Upcoming Calls ───────────────────────────────────────────────────────
export async function getUpcomingCalls(userId: string): Promise<ScheduledCall[]> {
  const now = Date.now();
  const snap = await userScheduledCol(userId)
    .where('status', '==', 'pending')
    .where('scheduledAt', '>=', now)
    .orderBy('scheduledAt', 'asc')
    .get();
  return snap.docs.map(d => d.data() as ScheduledCall);
}

// ─── FCM Foreground Handler ───────────────────────────────────────────────────
export function setupFCMForegroundHandler(
  onCallTrigger: (scheduledCallId: string, settings: CallSettings) => void,
): () => void {
  return messaging().onMessage(async remoteMessage => {
    const data = remoteMessage.data;
    if (data?.type === 'SCHEDULED_CALL') {
      try {
        const settingsStr = data.settings as string | undefined;
        if (settingsStr) {
          onCallTrigger(
            data.scheduledCallId as string,
            JSON.parse(settingsStr) as CallSettings,
          );
        }
      } catch (err) {
        logger.warn('[FCM Foreground] Failed to parse scheduled call data:', err);
      }
    }
  });
}

// ─── FCM Background / Quit Handler ───────────────────────────────────────────
// Call this from the top-level index.js (outside React) for background messages.
export function setupFCMBackgroundHandler(): void {
  messaging().setBackgroundMessageHandler(async remoteMessage => {
    logger.info('[FCM Background]', remoteMessage.notification?.title ?? '(no title)');
  });
}
