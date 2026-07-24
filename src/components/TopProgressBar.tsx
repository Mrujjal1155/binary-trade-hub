import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useIsFetching, useIsMutating } from '@tanstack/react-query';

/**
 * YouTube-style top loading progress bar.
 * Triggers on route changes and while any query/mutation is in flight.
 */
const TopProgressBar = () => {
  const location = useLocation();
  const isFetching = useIsFetching();
  const isMutating = useIsMutating();
  const busy = isFetching + isMutating > 0;

  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<number | null>(null);
  const hideRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (timerRef.current) { window.clearInterval(timerRef.current); timerRef.current = null; }
    if (hideRef.current) { window.clearTimeout(hideRef.current); hideRef.current = null; }
  };

  const start = () => {
    clearTimers();
    setVisible(true);
    setProgress(8);
    timerRef.current = window.setInterval(() => {
      setProgress((p) => {
        if (p >= 90) return p;
        // ease toward 90
        const step = p < 40 ? 8 : p < 70 ? 4 : 1.5;
        return Math.min(90, p + step);
      });
    }, 200);
  };

  const finish = () => {
    clearTimers();
    setProgress(100);
    hideRef.current = window.setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 350);
  };

  // Route change: quick pulse
  useEffect(() => {
    start();
    const t = window.setTimeout(finish, 600);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // Query / mutation activity
  useEffect(() => {
    if (busy) {
      if (!visible) start();
    } else if (visible && progress < 100) {
      finish();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy]);

  useEffect(() => () => clearTimers(), []);

  if (!visible) return null;

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[9999] pointer-events-none"
      aria-hidden="true"
    >
      <div
        className="h-[3px] bg-primary shadow-[0_0_10px_hsl(var(--primary)),0_0_5px_hsl(var(--primary))] transition-[width] duration-200 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
};

export default TopProgressBar;
