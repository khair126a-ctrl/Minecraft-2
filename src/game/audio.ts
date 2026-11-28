import { BlockId, ToolKind } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private noiseBuffer: AudioBuffer | null = null;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    try {
      if (!this.ctx && typeof window !== 'undefined') {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.ctx && this.ctx.state === 'closed') {
        this.ctx = null;
        this.noiseBuffer = null;
        return null;
      }
      if (this.ctx && !this.noiseBuffer) {
        const length = Math.max(1, Math.floor(this.ctx.sampleRate * 0.25));
        const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public playHit(blockId: BlockId): void {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const isStone =
        blockId === BlockId.STONE ||
        blockId === BlockId.COBBLESTONE ||
        blockId === BlockId.COAL_ORE ||
        blockId === BlockId.IRON_ORE ||
        blockId === BlockId.DIAMOND_ORE ||
        blockId === BlockId.DIAMOND_BLOCK;
      const isWood =
        blockId === BlockId.OAK_LOG ||
        blockId === BlockId.BIRCH_LOG ||
        blockId === BlockId.CHERRY_LOG ||
        blockId === BlockId.OAK_PLANKS ||
        blockId === BlockId.CRAFTING_TABLE ||
        blockId === BlockId.CHEST ||
        blockId === BlockId.BED;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      if (isStone) {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520 + Math.random() * 90, now);
        osc.frequency.exponentialRampToValueAtTime(190, now + 0.06);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      } else if (isWood) {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(220 + Math.random() * 35, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.08);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      } else {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150 + Math.random() * 30, now);
        osc.frequency.exponentialRampToValueAtTime(75, now + 0.06);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      }

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch {
      // Ignore audio failures
    }
  }

  public playBreak(blockId: BlockId): void {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;

      if (this.noiseBuffer) {
        const noise = ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        const isStone =
          blockId === BlockId.STONE ||
          blockId === BlockId.COBBLESTONE ||
          blockId === BlockId.COAL_ORE ||
          blockId === BlockId.IRON_ORE ||
          blockId === BlockId.DIAMOND_ORE ||
          blockId === BlockId.DIAMOND_BLOCK ||
          blockId === BlockId.GLASS;
        filter.frequency.setValueAtTime(isStone ? 1400 : 680, now);
        filter.Q.setValueAtTime(1.2, now);

        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.16, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.15);
      }

      const pop = ctx.createOscillator();
      const pGain = ctx.createGain();
      pop.type = 'sine';
      pop.frequency.setValueAtTime(
        blockId === BlockId.DIAMOND_ORE || blockId === BlockId.DIAMOND_BLOCK ? 520 : 340,
        now + 0.03
      );
      pop.frequency.exponentialRampToValueAtTime(
        blockId === BlockId.DIAMOND_ORE ? 960 : 640,
        now + 0.11
      );
      pGain.gain.setValueAtTime(0.08, now + 0.03);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      pop.connect(pGain);
      pGain.connect(ctx.destination);
      pop.start(now + 0.03);
      pop.stop(now + 0.13);
    } catch {
      // Ignore audio failures
    }
  }

  public playPlace(blockId: BlockId): void {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const isStone =
        blockId === BlockId.STONE ||
        blockId === BlockId.COBBLESTONE ||
        blockId === BlockId.DIAMOND_ORE ||
        blockId === BlockId.DIAMOND_BLOCK ||
        blockId === BlockId.GLASS;

      osc.type = isStone ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(isStone ? 310 : 185, now);
      osc.frequency.exponentialRampToValueAtTime(isStone ? 140 : 90, now + 0.09);

      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch {
      // Ignore audio failures
    }
  }

  public playStep(surface: BlockId, inWater = false): void {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      if (inWater && this.noiseBuffer) {
        const noise = ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(520, now);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.15);
        return;
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const isHard =
        surface === BlockId.STONE ||
        surface === BlockId.COBBLESTONE ||
        surface === BlockId.DIAMOND_BLOCK ||
        surface === BlockId.OAK_PLANKS;
      osc.type = 'sine';
      osc.frequency.setValueAtTime((isHard ? 140 : 95) + Math.random() * 18, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.055);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.065);
    } catch {
      // Ignore audio failures
    }
  }

  public playCraft(kind: ToolKind = 'none'): void {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = kind === 'none' ? [440, 554.37] : [440, 554.37, 659.25];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.055;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.19);
      });
    } catch {
      // Ignore audio failures
    }
  }

  public playBell(victory: boolean): void {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const freqs = victory ? [523.25, 659.25, 783.99, 1046.5] : [392, 349.23, 293.66];
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const t = now + i * 0.11;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.58);
      });
    } catch {
      // Ignore audio failures
    }
  }

  public playSleep(): void {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [392, 493.88, 587.33, 783.99];
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const t = now + i * 0.14;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.68);
      });
    } catch {
      // Ignore audio failures
    }
  }

  public playChest(open: boolean): void {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(open ? 175 : 250, now);
      osc.frequency.exponentialRampToValueAtTime(open ? 290 : 140, now + 0.14);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    } catch {
      // Ignore audio failures
    }
  }

  public playMobSound(kind: 'pig' | 'cow' | 'sheep'): void {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      if (kind === 'pig') {
        for (let i = 0; i < 2; i++) {
          const t = now + i * 0.13;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(165 + i * 25, t);
          osc.frequency.exponentialRampToValueAtTime(245 + i * 20, t + 0.08);
          gain.gain.setValueAtTime(0.08, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.12);
        }
      } else if (kind === 'sheep') {
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(255, now);
        osc.frequency.linearRampToValueAtTime(220, now + 0.38);

        lfo.frequency.setValueAtTime(22, now);
        lfoGain.gain.setValueAtTime(16, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(920, now);
        gain.gain.setValueAtTime(0.085, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        lfo.start(now);
        osc.start(now);
        lfo.stop(now + 0.44);
        osc.stop(now + 0.44);
      } else {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(126, now);
        osc.frequency.linearRampToValueAtTime(98, now + 0.25);
        osc.frequency.linearRampToValueAtTime(112, now + 0.44);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(360, now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.5);
      }
    } catch {
      // Ignore audio failures
    }
  }
}

export const soundEngine = new SoundEngine();
