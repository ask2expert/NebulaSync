/**
 * RoleCall — production-safe logger
 *
 * In development (__DEV__ = true) all levels are printed.
 * In production only `error` is logged (no console.log/warn noise).
 */
const IS_DEV = __DEV__;

export const logger = {
  /** General diagnostic messages — dev only */
  info:  (...args: unknown[]) => { if (IS_DEV) { console.log('[RoleCall]', ...args); } },
  /** Recoverable warnings — dev only */
  warn:  (...args: unknown[]) => { if (IS_DEV) { console.warn('[RoleCall]', ...args); } },
  /** Hard errors — always logged (crash reporters etc. pick these up) */
  error: (...args: unknown[]) => { console.error('[RoleCall]', ...args); },
};
