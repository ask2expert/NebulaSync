import firestore from '@react-native-firebase/firestore';
import { UserCredits, PaymentRecord } from '@/types';
import { FREE_CREDITS_SECONDS } from '@/constants/creditPackages';

const usersCol = () => firestore().collection('users');
const paymentsCol = () => firestore().collection('payments');

export async function getCreditsBalance(userId: string): Promise<UserCredits> {
  const snap = await usersCol().doc(userId).get();
  const data = snap.data();
  if (!data?.credits) {
    // Default for new users (will be properly set by Cloud Function)
    return {
      balanceSeconds: FREE_CREDITS_SECONDS,
      totalPurchasedSeconds: 0,
      totalUsedSeconds: 0,
      freeCreditsGranted: false,
    };
  }
  return data.credits as UserCredits;
}

export async function deductCredits(userId: string, secondsUsed: number): Promise<void> {
  await usersCol().doc(userId).update({
    'credits.balanceSeconds': firestore.FieldValue.increment(-secondsUsed),
    'credits.totalUsedSeconds': firestore.FieldValue.increment(secondsUsed),
  });
}

export async function getPaymentHistory(userId: string, limitCount = 20): Promise<PaymentRecord[]> {
  const snap = await paymentsCol()
    .where('userId', '==', userId)
    .orderBy('createdAt', 'desc')
    .limit(limitCount)
    .get();
  return snap.docs.map(d => d.data() as PaymentRecord);
}

export function listenToCredits(
  userId: string,
  callback: (credits: UserCredits) => void,
): () => void {
  return usersCol().doc(userId).onSnapshot(snap => {
    const credits = snap.data()?.credits as UserCredits | undefined;
    if (credits) callback(credits);
  });
}
