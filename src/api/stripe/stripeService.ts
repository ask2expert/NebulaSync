import auth from '@react-native-firebase/auth';
import { Linking } from 'react-native';
import { CreditPackage } from '@/types';
import ENV from '@/config/env';

/**
 * Creates a Stripe Checkout session via the Cloud Function API and opens
 * the browser. On success, Stripe redirects back to:
 *   roleplayai://payment/success?session_id=xxx&package_id=xxx
 *
 * Requires ENV.FUNCTIONS_BASE_URL to point to your deployed Firebase project.
 */
export async function purchaseCredits(
  pkg: CreditPackage,
  _userId: string,  // kept for backwards compat; server derives user from JWT
): Promise<void> {
  const idToken = await auth().currentUser?.getIdToken();
  if (!idToken) throw new Error('Not authenticated');

  const response = await fetch(`${ENV.FUNCTIONS_BASE_URL}/createStripeCheckout`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ packageId: pkg.id }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Failed to create checkout session: ${response.status} ${body}`);
  }

  const { checkoutUrl } = await response.json();
  if (!checkoutUrl) throw new Error('Server returned no checkout URL');

  const canOpen = await Linking.canOpenURL(checkoutUrl);
  if (!canOpen) throw new Error('Cannot open payment URL');

  await Linking.openURL(checkoutUrl);
}
