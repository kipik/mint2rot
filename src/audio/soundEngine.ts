export type SoundKind =
  | 'deploy'
  | 'move'
  | 'sleep'
  | 'scarify'
  | 'awaken'
  | 'shatter'
  | 'finisher'
  | 'descent'
  | 'ascent'
  | 'resolve'
  | 'gild'
  | 'purify'
  | 'victory'
  | 'defeat'
  | 'undo'
  | 'seal'
  | 'click';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private droneNodes: {
    osc1: OscillatorNode;
    osc2: OscillatorNode;
    lfo: OscillatorNode;
    masterGain: GainNode;
  } | null = null;

  public muted: boolean = false;
  public ambientEnabled: boolean = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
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

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    this.syncAmbientDrone();
  }

  public setAmbientEnabled(enabled: boolean): void {
    this.ambientEnabled = enabled;
    this.syncAmbientDrone();
  }

  private syncAmbientDrone(): void {
    const shouldPlay = this.ambientEnabled && !this.muted;
    if (!shouldPlay) {
      if (this.droneNodes && this.ctx) {
        const now = this.ctx.currentTime;
        this.droneNodes.masterGain.gain.setTargetAtTime(0.0001, now, 0.15);
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.droneNodes) {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const masterGain = ctx.createGain();

      // Warm dark ritual fifth: D2 (73.42 Hz) + A2 (110 Hz) through a gentle lowpass filter
      osc1.type = 'triangle';
      osc1.frequency.value = 73.42;
      osc2.type = 'sine';
      osc2.frequency.value = 110.0;

      filter.type = 'lowpass';
      filter.frequency.value = 210;
      filter.Q.value = 1.4;

      lfo.type = 'sine';
      lfo.frequency.value = 0.11;
      lfoGain.gain.value = 65;

      masterGain.gain.value = 0.0001;

      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(masterGain);
      masterGain.connect(ctx.destination);

      osc1.start();
      osc2.start();
      lfo.start();

      this.droneNodes = { osc1, osc2, lfo, masterGain };
    }

    this.droneNodes.masterGain.gain.setTargetAtTime(
      0.022,
      ctx.currentTime,
      0.4
    );
  }

  public play(kind: SoundKind): void {
    if (this.muted) return;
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
      case 'undo':
        playTone(340, 520, 0.09, 'sine', 0.045);
        playTone(520, 390, 0.08, 'triangle', 0.03, 0.04);
        break;
      case 'seal':
        playTone(220, 220, 0.26, 'sine', 0.065);
        playTone(330, 440, 0.28, 'triangle', 0.045, 0.04);
        break;
      case 'deploy':
        playTone(180, 110, 0.14, 'triangle', 0.09);
        playTone(540, 420, 0.12, 'sine', 0.04, 0.03);
        break;
      case 'move':
        playTone(300, 440, 0.12, 'sine', 0.05);
        break;
      case 'sleep':
        playTone(392, 261.6, 0.22, 'sine', 0.05);
        playTone(293.7, 196, 0.24, 'triangle', 0.03, 0.04);
        break;
      case 'scarify':
        playTone(620, 140, 0.18, 'sawtooth', 0.07);
        playTone(880, 320, 0.14, 'triangle', 0.05, 0.04);
        break;
      case 'awaken':
        playTone(330, 660, 0.28, 'sine', 0.07);
        playTone(495, 990, 0.35, 'triangle', 0.05, 0.07);
        break;
      case 'shatter':
        playTone(1240, 260, 0.24, 'sawtooth', 0.065);
        playTone(1760, 480, 0.2, 'triangle', 0.045, 0.03);
        playTone(110, 52, 0.34, 'triangle', 0.085);
        break;
      case 'finisher':
        playTone(110, 48, 0.55, 'triangle', 0.13);
        playTone(220, 164, 0.48, 'sawtooth', 0.045);
        playTone(587.3, 880, 0.42, 'sine', 0.07, 0.1);
        break;
      case 'descent':
        playTone(135, 44, 0.62, 'triangle', 0.12);
        playTone(196, 98, 0.52, 'sawtooth', 0.032, 0.05);
        playTone(523, 392, 0.28, 'sine', 0.04, 0.12);
        break;
      case 'ascent':
        playTone(220, 330, 0.22, 'sine', 0.06);
        playTone(330, 494, 0.24, 'triangle', 0.055, 0.09);
        playTone(494, 659, 0.34, 'sine', 0.065, 0.19);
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
