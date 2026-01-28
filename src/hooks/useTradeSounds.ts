import { useCallback, useRef } from 'react';
import { useSoundSettings } from './useSoundSettings';

export const useTradeSounds = () => {
  const audioContextRef = useRef<AudioContext | null>(null);
  const { soundEnabled } = useSoundSettings();

  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioContextRef.current;
  }, []);

  const playWinSound = useCallback(() => {
    if (!soundEnabled) return;
    
    try {
      const audioContext = getAudioContext();
      
      // Create a sequence of ascending tones for win
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      
      notes.forEach((freq, index) => {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(freq, audioContext.currentTime + index * 0.1);
        
        // Envelope
        gainNode.gain.setValueAtTime(0, audioContext.currentTime + index * 0.1);
        gainNode.gain.linearRampToValueAtTime(0.3, audioContext.currentTime + index * 0.1 + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + index * 0.1 + 0.3);
        
        oscillator.start(audioContext.currentTime + index * 0.1);
        oscillator.stop(audioContext.currentTime + index * 0.1 + 0.35);
      });
      
      // Add a final triumphant chord
      setTimeout(() => {
        const chordFreqs = [523.25, 659.25, 783.99]; // C major chord
        chordFreqs.forEach((freq) => {
          const osc = audioContext.createOscillator();
          const gain = audioContext.createGain();
          
          osc.connect(gain);
          gain.connect(audioContext.destination);
          
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, audioContext.currentTime);
          
          gain.gain.setValueAtTime(0.2, audioContext.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.8);
          
          osc.start(audioContext.currentTime);
          osc.stop(audioContext.currentTime + 0.8);
        });
      }, 400);
      
    } catch (error) {
      console.error('Error playing win sound:', error);
    }
  }, [getAudioContext, soundEnabled]);

  const playLossSound = useCallback(() => {
    if (!soundEnabled) return;
    
    try {
      const audioContext = getAudioContext();
      
      // Descending tones for loss
      const notes = [392.00, 349.23, 311.13]; // G4, F4, D#4
      
      notes.forEach((freq, index) => {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(freq, audioContext.currentTime + index * 0.15);
        
        // Envelope
        gainNode.gain.setValueAtTime(0, audioContext.currentTime + index * 0.15);
        gainNode.gain.linearRampToValueAtTime(0.25, audioContext.currentTime + index * 0.15 + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + index * 0.15 + 0.4);
        
        oscillator.start(audioContext.currentTime + index * 0.15);
        oscillator.stop(audioContext.currentTime + index * 0.15 + 0.45);
      });
      
      // Add a low "wah wah" sound
      setTimeout(() => {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        
        osc.connect(gain);
        gain.connect(audioContext.destination);
        
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, audioContext.currentTime);
        osc.frequency.exponentialRampToValueAtTime(100, audioContext.currentTime + 0.5);
        
        gain.gain.setValueAtTime(0.15, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        
        osc.start(audioContext.currentTime);
        osc.stop(audioContext.currentTime + 0.5);
      }, 450);
      
    } catch (error) {
      console.error('Error playing loss sound:', error);
    }
  }, [getAudioContext, soundEnabled]);

  const playTradeOpenSound = useCallback(() => {
    if (!soundEnabled) return;
    
    try {
      const audioContext = getAudioContext();
      
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(1760, audioContext.currentTime + 0.1);
      
      gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.15);
      
    } catch (error) {
      console.error('Error playing trade open sound:', error);
    }
  }, [getAudioContext, soundEnabled]);

  const playRefundSound = useCallback(() => {
    if (!soundEnabled) return;
    
    try {
      const audioContext = getAudioContext();
      
      // Neutral two-tone chime (same note twice with slight delay)
      const notes = [440, 440]; // A4 twice - neutral, informational tone
      
      notes.forEach((freq, index) => {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.type = 'triangle'; // Softer, more neutral sound
        oscillator.frequency.setValueAtTime(freq, audioContext.currentTime + index * 0.2);
        
        // Gentle envelope
        gainNode.gain.setValueAtTime(0, audioContext.currentTime + index * 0.2);
        gainNode.gain.linearRampToValueAtTime(0.2, audioContext.currentTime + index * 0.2 + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + index * 0.2 + 0.3);
        
        oscillator.start(audioContext.currentTime + index * 0.2);
        oscillator.stop(audioContext.currentTime + index * 0.2 + 0.35);
      });
      
      // Add a subtle "return" swoosh effect
      setTimeout(() => {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        
        osc.connect(gain);
        gain.connect(audioContext.destination);
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, audioContext.currentTime);
        osc.frequency.exponentialRampToValueAtTime(400, audioContext.currentTime + 0.15);
        osc.frequency.exponentialRampToValueAtTime(500, audioContext.currentTime + 0.3);
        
        gain.gain.setValueAtTime(0.1, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
        
        osc.start(audioContext.currentTime);
        osc.stop(audioContext.currentTime + 0.3);
      }, 400);
      
    } catch (error) {
      console.error('Error playing refund sound:', error);
    }
  }, [getAudioContext, soundEnabled]);

  return {
    playWinSound,
    playLossSound,
    playTradeOpenSound,
    playRefundSound,
  };
};
