import { useState, useCallback } from 'react';

const SOUND_ENABLED_KEY = 'trading_sound_enabled';

export const useSoundSettings = () => {
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(SOUND_ENABLED_KEY);
      return stored !== null ? stored === 'true' : true; // Default to enabled
    }
    return true;
  });

  const setSoundEnabled = useCallback((enabled: boolean) => {
    setSoundEnabledState(enabled);
    localStorage.setItem(SOUND_ENABLED_KEY, String(enabled));
  }, []);

  return { soundEnabled, setSoundEnabled };
};
