import { CreditPackage } from '@/types';

export const CREDIT_PACKAGES: CreditPackage[] = [
  {
    id: 'starter',
    label: 'Starter',
    minutes: 60,
    seconds: 3600,
    priceUsd: 4.99,
    stripePriceId: 'price_starter_placeholder',   // replace in Stripe dashboard
    color: '#6C63FF',
  },
  {
    id: 'popular',
    label: 'Popular',
    badge: 'Best Value',
    minutes: 200,
    seconds: 12000,
    priceUsd: 9.99,
    stripePriceId: 'price_popular_placeholder',
    color: '#4CAF50',
  },
  {
    id: 'pro',
    label: 'Pro',
    minutes: 500,
    seconds: 30000,
    priceUsd: 19.99,
    stripePriceId: 'price_pro_placeholder',
    color: '#FF9800',
  },
  {
    id: 'enterprise',
    label: 'Enterprise',
    minutes: 1500,
    seconds: 90000,
    priceUsd: 49.99,
    stripePriceId: 'price_enterprise_placeholder',
    color: '#F44336',
  },
];

export const FREE_CREDITS_SECONDS = 3600; // 60 minutes free on signup
export const LOW_BALANCE_THRESHOLD_SECONDS = 300; // warn when < 5 min left
