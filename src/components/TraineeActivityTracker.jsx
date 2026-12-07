import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const HEARTBEAT_INTERVAL_MS = 5 * 60 * 1000;
const ACTIVE_WINDOW_MS = 10 * 60 * 1000;

export default function TraineeActivityTracker() {
  const { token, user } = useAuth();

  useEffect(() => {
    if (!token || !user || user.isAdmin || user.role === 'admin' || user.role === 'trainer') {
      return undefined;
    }

    let lastInteractionAt = Date.now();
    let lastRecordedAt = 0;
    let mounted = true;

    const recordActivity = (force = false) => {
      const now = Date.now();
      if (!mounted || document.visibilityState !== 'visible') return;
      if (!force && (
        now - lastInteractionAt > ACTIVE_WINDOW_MS
        || now - lastRecordedAt < HEARTBEAT_INTERVAL_MS
      )) return;

      lastRecordedAt = now;
      api.recordTraineeActivity().catch((error) => {
        console.warn('Unable to update trainee activity timestamp:', error);
      });
    };

    const markInteraction = () => {
      lastInteractionAt = Date.now();
      recordActivity();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') markInteraction();
    };

    recordActivity(true);
    window.addEventListener('pointerdown', markInteraction, { passive: true });
    window.addEventListener('keydown', markInteraction);
    window.addEventListener('touchstart', markInteraction, { passive: true });
    window.addEventListener('scroll', markInteraction, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const interval = setInterval(() => recordActivity(), HEARTBEAT_INTERVAL_MS);

    return () => {
      mounted = false;
      clearInterval(interval);
      window.removeEventListener('pointerdown', markInteraction);
      window.removeEventListener('keydown', markInteraction);
      window.removeEventListener('touchstart', markInteraction);
      window.removeEventListener('scroll', markInteraction);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [token, user, user?._id, user?.isAdmin, user?.role]);

  return null;
}
