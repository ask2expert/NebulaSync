import { useCallback, useEffect } from 'react';
import {
  scheduleCall,
  getUpcomingCalls,
  cancelScheduledCall,
  ScheduledCall,
} from '@/api/firebase/schedulingService';
import { useCallStore } from '@/stores/callStore';
import { useAuthStore } from '@/stores/authStore';
import { CallSettings } from '@/types';
import { logger } from '@/utils/logger';

export function useSchedule() {
  const { firebaseUser } = useAuthStore();
  const { scheduledCalls, setScheduledCalls, addScheduledCall, removeScheduledCall } = useCallStore();

  useEffect(() => {
    if (!firebaseUser?.uid) return;
    getUpcomingCalls(firebaseUser.uid).then(setScheduledCalls).catch(() => {});
  }, [firebaseUser?.uid]);

  const schedule = useCallback(
    async (settings: CallSettings, scheduledAt: Date, notifyBeforeMinutes = 5): Promise<ScheduledCall | null> => {
      if (!firebaseUser?.uid) return null;
      try {
        const call = await scheduleCall(firebaseUser.uid, settings, scheduledAt, notifyBeforeMinutes);
        addScheduledCall(call);
        return call;
      } catch (err) {
        logger.error('[useSchedule] schedule failed:', err);
        return null;
      }
    },
    [firebaseUser?.uid, addScheduledCall],
  );

  const cancel = useCallback(
    async (scheduledCallId: string) => {
      if (!firebaseUser?.uid) return;
      await cancelScheduledCall(scheduledCallId, firebaseUser.uid);
      removeScheduledCall(scheduledCallId);
    },
    [firebaseUser?.uid, removeScheduledCall],
  );

  return { scheduledCalls, schedule, cancel };
}
