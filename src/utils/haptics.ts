/**
 * Haptic feedback utility
 * Wraps react-native-haptic-feedback with graceful fallback.
 * Install: npm install react-native-haptic-feedback
 */
import { Platform } from 'react-native';

// Lazy import to avoid crash if package is not installed
let RNHapticFeedback: any = null;
try {
  RNHapticFeedback = require('react-native-haptic-feedback').default;
} catch {}

type HapticType =
  | 'impactLight'
  | 'impactMedium'
  | 'impactHeavy'
  | 'notificationSuccess'
  | 'notificationWarning'
  | 'notificationError'
  | 'selection';

const OPTIONS = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

function trigger(type: HapticType) {
  try {
    if (RNHapticFeedback) {
      RNHapticFeedback.trigger(type, OPTIONS);
    }
  } catch {
    // Silently fail — haptics are optional
  }
}

export const Haptics = {
  /** Light tap — buttons, toggles */
  light: () => trigger('impactLight'),

  /** Medium tap — selections, row taps */
  medium: () => trigger('impactMedium'),

  /** Heavy tap — destructive actions, errors */
  heavy: () => trigger('impactHeavy'),

  /** Success — payment, call completed */
  success: () => trigger('notificationSuccess'),

  /** Warning — low balance, permission issues */
  warning: () => trigger('notificationWarning'),

  /** Error — failed action, wrong input */
  error: () => trigger('notificationError'),

  /** Subtle — picker/slider value change */
  selection: () => trigger('selection'),

  /** Called when a call connects */
  callConnected: () => {
    trigger('notificationSuccess');
  },

  /** Called when a call ends */
  callEnded: () => {
    trigger('impactMedium');
  },
};
