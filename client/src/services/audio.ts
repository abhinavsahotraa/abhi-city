import { SoundPreferencesRecord } from '../types/game';

export type SfxName =
  | 'click'
  | 'diceRoll'
  | 'diceLand'
  | 'moveStep'
  | 'buy'
  | 'rent'
  | 'gain'
  | 'loss'
  | 'treasure'
  | 'surprise'
  | 'join'
  | 'leave'
  | 'turn'
  | 'win'
  | 'bankrupt';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private prefs: SoundPreferencesRecord = {
    musicVolume: 50,
    sfxVolume: 80,
    isMuted: false,
    reducedMotion: false,
  };
  private musicTimer: number | null = null;
  private musicActive = false;
  private musicStep = 0;

  constructor() {
    try {
      const saved = localStorage.getItem('abhi_city_sound_prefs');
      if (saved) {
        this.prefs = { ...this.prefs, ...JSON.parse(saved) };
      }
    } catch {
      // ignore storage errors
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  unlock(): void {
    this.ensureContext();
  }

  getPrefs(): SoundPreferencesRecord {
    return { ...this.prefs };
  }

  setPrefs(next: Partial<SoundPreferencesRecord>): void {
    this.prefs = { ...this.prefs, ...next };
    try {
      localStorage.setItem('abhi_city_sound_prefs', JSON.stringify(this.prefs));
    } catch {
      // ignore
    }
    if (this.prefs.isMuted || this.prefs.musicVolume === 0) {
      this.stopMusic();
    }
  }

  private playTone(freq: number, duration: number, type: OscillatorType, gainVal: number, delay = 0, slideTo?: number): void {
    if (this.prefs.isMuted || this.prefs.sfxVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const vol = (this.prefs.sfxVolume / 100) * gainVal;
    if (vol <= 0.001) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playSfx(name: SfxName): void {
    if (this.prefs.isMuted || this.prefs.sfxVolume <= 0) return;
    switch (name) {
      case 'click':
        this.playTone(620, 0.055, 'triangle', 0.14, 0, 420);
        break;
      case 'diceRoll':
        for (let i = 0; i < 4; i++) {
          this.playTone(220 + i * 70, 0.045, 'square', 0.08, i * 0.045, 160);
        }
        break;
      case 'diceLand':
        this.playTone(180, 0.09, 'triangle', 0.22, 0, 95);
        this.playTone(340, 0.07, 'sine', 0.14, 0.03);
        break;
      case 'moveStep':
        this.playTone(440, 0.05, 'sine', 0.12, 0, 520);
        break;
      case 'buy':
        this.playTone(523.25, 0.11, 'triangle', 0.18, 0);
        this.playTone(659.25, 0.12, 'triangle', 0.18, 0.07);
        this.playTone(783.99, 0.18, 'triangle', 0.2, 0.14);
        break;
      case 'rent':
        this.playTone(420, 0.12, 'sawtooth', 0.1, 0, 260);
        this.playTone(310, 0.16, 'triangle', 0.14, 0.08, 220);
        break;
      case 'gain':
        this.playTone(587.33, 0.1, 'sine', 0.18, 0);
        this.playTone(880, 0.2, 'sine', 0.2, 0.08);
        break;
      case 'loss':
        this.playTone(310, 0.14, 'triangle', 0.16, 0, 210);
        this.playTone(220, 0.22, 'triangle', 0.16, 0.11, 145);
        break;
      case 'treasure':
        this.playTone(523, 0.1, 'sine', 0.16, 0);
        this.playTone(659, 0.1, 'sine', 0.16, 0.07);
        this.playTone(1046, 0.24, 'triangle', 0.2, 0.14);
        break;
      case 'surprise':
        this.playTone(440, 0.08, 'triangle', 0.15, 0, 620);
        this.playTone(620, 0.16, 'sine', 0.16, 0.07, 780);
        break;
      case 'join':
        this.playTone(480, 0.09, 'sine', 0.14, 0);
        this.playTone(640, 0.12, 'sine', 0.14, 0.07);
        break;
      case 'leave':
        this.playTone(480, 0.09, 'sine', 0.12, 0, 320);
        break;
      case 'turn':
        this.playTone(660, 0.11, 'sine', 0.18, 0);
        this.playTone(880, 0.15, 'sine', 0.18, 0.09);
        break;
      case 'win':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this.playTone(f, 0.28, 'triangle', 0.22, idx * 0.11);
        });
        break;
      case 'bankrupt':
        [330, 293, 246, 174].forEach((f, idx) => {
          this.playTone(f, 0.22, 'sawtooth', 0.12, idx * 0.12);
        });
        break;
    }
  }

  startAmbientMusic(): void {
    if (this.musicActive || this.prefs.isMuted || this.prefs.musicVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.musicActive = true;
    // Soft upbeat lo-fi synth arpeggio progression (Cmin9 -> Abmaj7 -> Fm7 -> G7)
    const chords = [
      [261.63, 311.13, 392.0, 466.16],
      [207.65, 261.63, 311.13, 392.0],
      [174.61, 207.65, 261.63, 311.13],
      [196.0, 246.94, 293.66, 349.23],
    ];

    this.musicTimer = window.setInterval(() => {
      if (this.prefs.isMuted || this.prefs.musicVolume <= 0 || !this.ctx) return;
      const chord = chords[Math.floor(this.musicStep / 4) % chords.length];
      const note = chord[this.musicStep % 4];
      const vol = (this.prefs.musicVolume / 100) * 0.035;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.48);
      this.musicStep += 1;
    }, 460);
  }

  stopMusic(): void {
    this.musicActive = false;
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const audioEngine = new AudioEngine();
