import { SoundType } from '../types';

// Simple AudioContext wrapper to generate sounds synthetically
// This ensures the app works without needing external mp3 files

let audioCtx: AudioContext | null = null;

const getContext = () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return audioCtx;
};

export const playSound = (type: SoundType, isMuted: boolean) => {
  if (isMuted) return;

  const ctx = getContext();
  if (ctx.state === 'suspended') {
    ctx.resume();
  }

  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);

  const now = ctx.currentTime;

  switch (type) {
    case SoundType.CORRECT:
      // High pitched ascending Arpeggio
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(523.25, now); // C5
      oscillator.frequency.linearRampToValueAtTime(659.25, now + 0.1); // E5
      oscillator.frequency.linearRampToValueAtTime(783.99, now + 0.2); // G5
      gainNode.gain.setValueAtTime(0.1, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      oscillator.start(now);
      oscillator.stop(now + 0.6);
      break;

    case SoundType.WRONG:
      // Low pitched buzz
      oscillator.type = 'sawtooth';
      oscillator.frequency.setValueAtTime(100, now);
      oscillator.frequency.linearRampToValueAtTime(80, now + 0.3);
      gainNode.gain.setValueAtTime(0.2, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      oscillator.start(now);
      oscillator.stop(now + 0.5);
      break;

    case SoundType.WIN:
      // Fanfare-like sequence
      playNote(ctx, 523.25, now, 0.2, 'square'); // C5
      playNote(ctx, 659.25, now + 0.2, 0.2, 'square'); // E5
      playNote(ctx, 783.99, now + 0.4, 0.2, 'square'); // G5
      playNote(ctx, 1046.50, now + 0.6, 0.8, 'square'); // C6
      break;
      
    case SoundType.CLICK:
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(800, now);
      gainNode.gain.setValueAtTime(0.05, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      oscillator.start(now);
      oscillator.stop(now + 0.1);
      break;
  }
};

const playNote = (ctx: AudioContext, freq: number, startTime: number, duration: number, type: OscillatorType = 'sine') => {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  gain.gain.setValueAtTime(0.1, startTime);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
  osc.start(startTime);
  osc.stop(startTime + duration);
};