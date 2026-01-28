import { useCallback, useRef, useEffect, useState } from 'react';

export const useAdminNotificationSound = () => {
  const audioContextRef = useRef<AudioContext | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('admin-notification-sound') !== 'false';
    }
    return true;
  });

  useEffect(() => {
    localStorage.setItem('admin-notification-sound', String(soundEnabled));
  }, [soundEnabled]);

  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioContextRef.current;
  }, []);

  // Deposit notification sound - ascending chime (money coming in)
  const playDepositSound = useCallback(() => {
    if (!soundEnabled) return;
    
    try {
      const audioContext = getAudioContext();
      
      // Ascending "cha-ching" sound
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      
      notes.forEach((freq, index) => {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(freq, audioContext.currentTime + index * 0.08);
        
        gainNode.gain.setValueAtTime(0, audioContext.currentTime + index * 0.08);
        gainNode.gain.linearRampToValueAtTime(0.25, audioContext.currentTime + index * 0.08 + 0.03);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + index * 0.08 + 0.25);
        
        oscillator.start(audioContext.currentTime + index * 0.08);
        oscillator.stop(audioContext.currentTime + index * 0.08 + 0.3);
      });

      // Add coin drop effect
      setTimeout(() => {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        
        osc.connect(gain);
        gain.connect(audioContext.destination);
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(2000, audioContext.currentTime);
        osc.frequency.exponentialRampToValueAtTime(4000, audioContext.currentTime + 0.05);
        osc.frequency.exponentialRampToValueAtTime(3000, audioContext.currentTime + 0.1);
        
        gain.gain.setValueAtTime(0.15, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);
        
        osc.start(audioContext.currentTime);
        osc.stop(audioContext.currentTime + 0.15);
      }, 350);
      
    } catch (error) {
      console.error('Error playing deposit sound:', error);
    }
  }, [getAudioContext, soundEnabled]);

  // Withdrawal notification sound - attention alert
  const playWithdrawalSound = useCallback(() => {
    if (!soundEnabled) return;
    
    try {
      const audioContext = getAudioContext();
      
      // Alert-style double beep
      [0, 0.15].forEach((delay) => {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(880, audioContext.currentTime + delay);
        
        gainNode.gain.setValueAtTime(0, audioContext.currentTime + delay);
        gainNode.gain.linearRampToValueAtTime(0.3, audioContext.currentTime + delay + 0.02);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + delay + 0.1);
        
        oscillator.start(audioContext.currentTime + delay);
        oscillator.stop(audioContext.currentTime + delay + 0.12);
      });

      // Add warning undertone
      setTimeout(() => {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        
        osc.connect(gain);
        gain.connect(audioContext.destination);
        
        osc.type = 'square';
        osc.frequency.setValueAtTime(220, audioContext.currentTime);
        
        gain.gain.setValueAtTime(0.08, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
        
        osc.start(audioContext.currentTime);
        osc.stop(audioContext.currentTime + 0.2);
      }, 300);
      
    } catch (error) {
      console.error('Error playing withdrawal sound:', error);
    }
  }, [getAudioContext, soundEnabled]);

  // General notification sound (for support tickets, etc.)
  const playNotificationSound = useCallback(() => {
    if (!soundEnabled) return;
    
    try {
      const audioContext = getAudioContext();
      
      // Pleasant notification chime
      const notes = [659.25, 783.99]; // E5, G5
      
      notes.forEach((freq, index) => {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(freq, audioContext.currentTime + index * 0.12);
        
        gainNode.gain.setValueAtTime(0, audioContext.currentTime + index * 0.12);
        gainNode.gain.linearRampToValueAtTime(0.2, audioContext.currentTime + index * 0.12 + 0.03);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + index * 0.12 + 0.4);
        
        oscillator.start(audioContext.currentTime + index * 0.12);
        oscillator.stop(audioContext.currentTime + index * 0.12 + 0.45);
      });
      
    } catch (error) {
      console.error('Error playing notification sound:', error);
    }
  }, [getAudioContext, soundEnabled]);

  const toggleSound = useCallback(() => {
    setSoundEnabled(prev => !prev);
  }, []);

  return {
    soundEnabled,
    toggleSound,
    playDepositSound,
    playWithdrawalSound,
    playNotificationSound,
  };
};
