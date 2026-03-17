import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import { User } from '@/types';

export type AuthUser = FirebaseAuthTypes.User;

// ─── Sign Up ─────────────────────────────────────────────────────────────────
export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string,
): Promise<AuthUser> {
  const credential = await auth().createUserWithEmailAndPassword(email, password);
  await credential.user.updateProfile({ displayName });

  // Create Firestore user doc
  await firestore().collection('users').doc(credential.user.uid).set({
    id: credential.user.uid,
    email,
    displayName,
    avatarUrl: null,
    createdAt: firestore.FieldValue.serverTimestamp(),
    totalCalls: 0,
    totalMinutes: 0,
  });

  return credential.user;
}

// ─── Sign In ─────────────────────────────────────────────────────────────────
export async function signInWithEmail(
  email: string,
  password: string,
): Promise<AuthUser> {
  const credential = await auth().signInWithEmailAndPassword(email, password);
  return credential.user;
}

// ─── Sign Out ────────────────────────────────────────────────────────────────
export async function signOut(): Promise<void> {
  await auth().signOut();
}

// ─── Password Reset ───────────────────────────────────────────────────────────
export async function sendPasswordReset(email: string): Promise<void> {
  await auth().sendPasswordResetEmail(email);
}

// ─── Auth State ───────────────────────────────────────────────────────────────
export function onAuthStateChanged(
  callback: (user: AuthUser | null) => void,
): () => void {
  return auth().onAuthStateChanged(callback);
}

export function getCurrentUser(): AuthUser | null {
  return auth().currentUser;
}

// ─── Firestore User Profile ───────────────────────────────────────────────────
export async function getUserProfile(uid: string): Promise<User | null> {
  const doc = await firestore().collection('users').doc(uid).get();
  if (!doc.exists) return null;
  return doc.data() as User;
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<User>,
): Promise<void> {
  await firestore().collection('users').doc(uid).update(updates);
}
