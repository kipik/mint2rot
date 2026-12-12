type SoundKind =
  | 'deploy'
  | 'move'
  | 'scarify'
  | 'awaken'
  | 'resolve'
  | 'gild'
  | 'purify'
  | 'victory'
  | 'defeat'
  | 'click';

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted: boolean = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public play(kind: SoundKind): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const playTone = (
      freq: number,
      endFreq: number,
      duration: number,
      type: OscillatorType,
      gainVal: number,
      delay = 0
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + delay);
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, endFreq),
        now + delay + duration
      );
      gain.gain.setValueAtTime(0.001, now + delay);
      gain.gain.linearRampToValueAtTime(gainVal, now + delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + duration + 0.02);
    };

    switch (kind) {
      case 'click':
        playTone(420, 280, 0.06, 'triangle', 0.04);
        break;
      case 'deploy':
        playTone(180, 110, 0.14, 'triangle', 0.09);
        playTone(540, 420, 0.12, 'sine', 0.04, 0.03);
        break;
      case 'move':
        playTone(300, 440, 0.12, 'sine', 0.05);
        break;
      case 'scarify':
        playTone(620, 140, 0.18, 'sawtooth', 0.07);
        playTone(880, 320, 0.14, 'triangle', 0.05, 0.04);
        break;
      case 'awaken':
        playTone(330, 660, 0.28, 'sine', 0.07);
        playTone(495, 990, 0.35, 'triangle', 0.05, 0.07);
        break;
      case 'resolve':
        playTone(146, 98, 0.38, 'triangle', 0.1);
        playTone(293, 220, 0.32, 'sine', 0.06, 0.05);
        break;
      case 'gild':
        playTone(523, 784, 0.25, 'sine', 0.07);
        playTone(1046, 1568, 0.35, 'triangle', 0.05, 0.08);
        break;
      case 'purify':
        playTone(440, 660, 0.22, 'sine', 0.06);
        break;
      case 'victory':
        playTone(261.6, 329.6, 0.22, 'triangle', 0.08);
        playTone(329.6, 392.0, 0.22, 'triangle', 0.08, 0.12);
        playTone(392.0, 523.2, 0.4, 'sine', 0.09, 0.24);
        break;
      case 'defeat':
        playTone(220, 110, 0.45, 'sawtooth', 0.07);
        playTone(165, 82, 0.55, 'triangle', 0.08, 0.15);
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
