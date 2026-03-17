import firestore, {
  FirebaseFirestoreTypes,
} from '@react-native-firebase/firestore';
import storage from '@react-native-firebase/storage';
import { CallSession, CallFeedback, TranscriptEntry } from '@/types';

type Timestamp = FirebaseFirestoreTypes.Timestamp;

const sessionsCol = () => firestore().collection('sessions');
const userSessionsCol = (uid: string) =>
  firestore().collection('users').doc(uid).collection('sessions');

// ─── Create Session ───────────────────────────────────────────────────────────
export async function createSession(
  session: Omit<CallSession, 'transcript' | 'feedback'>,
): Promise<void> {
  const batch = firestore().batch();

  const globalRef = sessionsCol().doc(session.id);
  const userRef = userSessionsCol(session.userId).doc(session.id);

  const data = {
    ...session,
    transcript: [],
    createdAt: firestore.FieldValue.serverTimestamp(),
  };

  batch.set(globalRef, data);
  batch.set(userRef, data);
  await batch.commit();
}

// ─── Update Session Status ────────────────────────────────────────────────────
export async function updateSessionStatus(
  sessionId: string,
  userId: string,
  updates: Partial<CallSession>,
): Promise<void> {
  const batch = firestore().batch();
  batch.update(sessionsCol().doc(sessionId), updates);
  batch.update(userSessionsCol(userId).doc(sessionId), updates);
  await batch.commit();
}

// ─── Append Transcript Entry ──────────────────────────────────────────────────
export async function appendTranscriptEntry(
  sessionId: string,
  userId: string,
  entry: TranscriptEntry,
): Promise<void> {
  const update = {
    transcript: firestore.FieldValue.arrayUnion(entry),
    updatedAt: firestore.FieldValue.serverTimestamp(),
  };
  const batch = firestore().batch();
  batch.update(sessionsCol().doc(sessionId), update);
  batch.update(userSessionsCol(userId).doc(sessionId), update);
  await batch.commit();
}

// ─── Save Feedback ────────────────────────────────────────────────────────────
export async function saveFeedback(
  sessionId: string,
  userId: string,
  feedback: CallFeedback,
): Promise<void> {
  const batch = firestore().batch();
  batch.update(sessionsCol().doc(sessionId), { feedback });
  batch.update(userSessionsCol(userId).doc(sessionId), { feedback });
  // Update user stats
  batch.update(firestore().collection('users').doc(userId), {
    totalCalls: firestore.FieldValue.increment(1),
  });
  await batch.commit();
}

// ─── Get Session ──────────────────────────────────────────────────────────────
export async function getSession(sessionId: string): Promise<CallSession | null> {
  const doc = await sessionsCol().doc(sessionId).get();
  if (!doc.exists) return null;
  return doc.data() as CallSession;
}

// ─── Get User History ─────────────────────────────────────────────────────────
export async function getUserHistory(
  userId: string,
  limitCount = 20,
): Promise<CallSession[]> {
  const snap = await userSessionsCol(userId)
    .orderBy('createdAt', 'desc')
    .limit(limitCount)
    .get();

  return snap.docs.map(d => d.data() as CallSession);
}

// ─── Get Previous Sessions for Scenario (for AI memory) ───────────────────────
// Returns the last `limitCount` completed sessions for a given scenario,
// ordered most-recent first. Includes full transcript so the caller can
// build a memory string for the AI's system prompt.
export async function getPreviousSessionsForScenario(
  userId: string,
  scenarioId: string,
  limitCount = 3,
): Promise<CallSession[]> {
  // 'ended' is the terminal success status (see CallStatus type + endSession())
  const snap = await userSessionsCol(userId)
    .where('settings.scenario.id', '==', scenarioId)
    .where('status', '==', 'ended')
    .orderBy('createdAt', 'desc')
    .limit(limitCount)
    .get();

  return snap.docs.map(d => d.data() as CallSession);
}

// ─── Real-time Session Listener ───────────────────────────────────────────────
export function listenToSession(
  sessionId: string,
  onUpdate: (session: CallSession) => void,
): () => void {
  return sessionsCol()
    .doc(sessionId)
    .onSnapshot(snap => {
      if (snap.exists) {
        onUpdate(snap.data() as CallSession);
      }
    });
}

// ─── Upload Audio Recording ───────────────────────────────────────────────────
export async function uploadCallRecording(
  sessionId: string,
  localPath: string,
): Promise<string> {
  const ref = storage().ref(`recordings/${sessionId}/call.mp4`);
  await ref.putFile(localPath);
  return await ref.getDownloadURL();
}
