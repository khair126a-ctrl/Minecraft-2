import { BlockId, ToolKind } from './types';

export type BlockSoundMaterial =
  | 'grass'
  | 'dirt'
  | 'sand'
  | 'stone'
  | 'wood'
  | 'leaves'
  | 'glass'
  | 'wool'
  | 'diamond'
  | 'torch';

export function getBlockSoundMaterial(blockId: BlockId): BlockSoundMaterial {
  switch (blockId) {
    case BlockId.GRASS:
      return 'grass';
    case BlockId.DIRT:
      return 'dirt';
    case BlockId.SAND:
      return 'sand';
    case BlockId.OAK_LEAVES:
    case BlockId.BIRCH_LEAVES:
    case BlockId.CHERRY_LEAVES:
      return 'leaves';
    case BlockId.GLASS:
      return 'glass';
    case BlockId.WHITE_WOOL:
      return 'wool';
    case BlockId.DIAMOND_BLOCK:
      return 'diamond';
    case BlockId.TORCH:
      return 'torch';
    case BlockId.OAK_LOG:
    case BlockId.BIRCH_LOG:
    case BlockId.CHERRY_LOG:
    case BlockId.OAK_PLANKS:
    case BlockId.CRAFTING_TABLE:
    case BlockId.CHEST:
    case BlockId.BED:
    case BlockId.BED_HEAD:
      return 'wood';
    case BlockId.STONE:
    case BlockId.COBBLESTONE:
    case BlockId.COAL_ORE:
    case BlockId.IRON_ORE:
    case BlockId.DIAMOND_ORE:
    default:
      return 'stone';
  }
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private whiteNoise: AudioBuffer | null = null;
  private pinkNoise: AudioBuffer | null = null;
  private crackleNoise: AudioBuffer | null = null;
  private rainSrc: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (mute && this.rainGain && this.ctx) {
      this.rainGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private ensureContext(): { ctx: AudioContext; out: AudioNode } | null {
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
      if (!this.ctx) return null;

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.ctx.state === 'closed') {
        this.ctx = null;
        this.masterGain = null;
        this.whiteNoise = null;
        this.pinkNoise = null;
        this.crackleNoise = null;
        return null;
      }

      if (!this.masterGain) {
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-12, this.ctx.currentTime);
        comp.knee.setValueAtTime(16, this.ctx.currentTime);
        comp.ratio.setValueAtTime(4, this.ctx.currentTime);
        comp.attack.setValueAtTime(0.003, this.ctx.currentTime);
        comp.release.setValueAtTime(0.12, this.ctx.currentTime);

        const master = this.ctx.createGain();
        master.gain.setValueAtTime(0.95, this.ctx.currentTime);
        master.connect(comp);
        comp.connect(this.ctx.destination);
        this.masterGain = master;
      }

      if (!this.whiteNoise) {
        this.buildNoiseBuffers(this.ctx);
      }

      return { ctx: this.ctx, out: this.masterGain };
    } catch {
      return null;
    }
  }

  private buildNoiseBuffers(ctx: AudioContext): void {
    const sr = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sr * 0.65));

    // 1. White noise (glass, water splash, crisp clicks)
    const white = ctx.createBuffer(1, length, sr);
    const wData = white.getChannelData(0);
    for (let i = 0; i < length; i++) {
      wData[i] = Math.random() * 2 - 1;
    }
    this.whiteNoise = white;

    // 2. Pink noise via Paul Kellet's filter (organic wood, grass, wool, leaves)
    const pink = ctx.createBuffer(1, length, sr);
    const pData = pink.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const wn = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + wn * 0.0555179;
      b1 = 0.99332 * b1 + wn * 0.0750759;
      b2 = 0.969 * b2 + wn * 0.153852;
      b3 = 0.8665 * b3 + wn * 0.3104856;
      b4 = 0.55 * b4 + wn * 0.5329522;
      b5 = -0.7616 * b5 - wn * 0.016898;
      pData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + wn * 0.5362) * 0.11;
      b6 = wn * 0.115926;
    }
    this.pinkNoise = pink;

    // 3. Granular crackle noise (gravel, dirt, stone debris, foliage crunch)
    const crackle = ctx.createBuffer(1, length, sr);
    const cData = crackle.getChannelData(0);
    let env = 0;
    for (let i = 0; i < length; i++) {
      if (Math.random() < 0.032) {
        env = (Math.random() * 0.7 + 0.3) * (Math.random() < 0.5 ? 1 : -1);
      }
      env *= 0.86;
      cData[i] = Math.max(-1, Math.min(1, env + pData[i] * 0.45));
    }
    this.crackleNoise = crackle;
  }

  private pitchRand(spread = 0.14): number {
    return 1 + (Math.random() * 2 - 1) * spread;
  }

  private playFilteredNoise(
    ctx: AudioContext,
    out: AudioNode,
    buffer: AudioBuffer | null,
    startTime: number,
    duration: number,
    filterType: BiquadFilterType,
    freq: number,
    q: number,
    peakGain: number,
    freqEnd?: number,
    playbackRate = 1
  ): void {
    if (!buffer) return;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.setValueAtTime(Math.max(0.25, playbackRate), startTime);

    const maxOffset = Math.max(0, buffer.duration - duration - 0.02);
    const offset = maxOffset > 0 ? Math.random() * maxOffset : 0;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(40, freq), startTime);
    if (freqEnd !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(40, freqEnd),
        startTime + duration
      );
    }
    filter.Q.setValueAtTime(q, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.008, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(startTime, offset, duration + 0.02);
    src.stop(startTime + duration + 0.025);
  }

  private playTone(
    ctx: AudioContext,
    out: AudioNode,
    type: OscillatorType,
    startTime: number,
    duration: number,
    freqStart: number,
    freqEnd: number,
    peakGain: number,
    filterFreq?: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(25, freqStart), startTime);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(25, freqEnd),
      startTime + duration
    );

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.005, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    if (filterFreq !== undefined) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, startTime);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(out);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.015);
  }

  // =========================================================================
  // UI & INVENTORY SOUNDS (minecraft:ui.button.click, random.pop, armor)
  // =========================================================================

  /** Classic Minecraft crisp UI button click (random.click) */
  public playUiClick(pitchMul = 1.0, volume = 0.14): void {
    try {
      const audio = this.ensureContext();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const p = pitchMul * this.pitchRand(0.03);

      // Sharp mechanical wood-metal transient
      this.playTone(ctx, out, 'triangle', t, 0.024, 1180 * p, 540 * p, volume);
      this.playTone(ctx, out, 'sine', t, 0.014, 2400 * p, 1400 * p, volume * 0.45);
      this.playFilteredNoise(
        ctx,
        out,
        this.whiteNoise,
        t,
        0.016,
        'bandpass',
        2600 * p,
        2.2,
        volume * 0.55
      );
    } catch {
      // Ignore audio failures
    }
  }

  /** Subtle hotbar slot selection tick */
  public playHotbarClick(): void {
    this.playUiClick(1.16, 0.075);
  }

  /** Tactile slot pick-up / drop click inside Bag or Chest */
  public playSlotClick(pickedUp: boolean): void {
    this.playUiClick(pickedUp ? 1.12 : 0.9, 0.1);
  }

  /** Classic Minecraft item pickup bubble-pop (random.pop) */
  public playItemPop(delaySec = 0): void {
    try {
      const audio = this.ensureContext();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime + delaySec;
      const p = this.pitchRand(0.18);

      this.playTone(ctx, out, 'sine', t, 0.062, 430 * p, 1220 * p, 0.15);
      this.playTone(ctx, out, 'triangle', t + 0.008, 0.036, 680 * p, 1520 * p, 0.06);
    } catch {
      // Ignore audio failures
    }
  }

  /** Heavy diamond plate + crystal clink (item.armor.equip_diamond) */
  public playArmorEquip(): void {
    try {
      const audio = this.ensureContext();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const p = this.pitchRand(0.06);

      // Heavy plate thud
      this.playTone(ctx, out, 'triangle', t, 0.095, 195 * p, 78 * p, 0.17);
      this.playFilteredNoise(
        ctx,
        out,
        this.pinkNoise,
        t,
        0.075,
        'bandpass',
        620 * p,
        1.5,
        0.13
      );
      // Staggered diamond-metal clinks
      this.playTone(ctx, out, 'sine', t + 0.015, 0.13, 1380 * p, 1290 * p, 0.11);
      this.playTone(ctx, out, 'triangle', t + 0.038, 0.14, 2140 * p, 1960 * p, 0.08);
      this.playTone(ctx, out, 'sine', t + 0.065, 0.16, 1680 * p, 1600 * p, 0.07);
    } catch {
      // Ignore audio failures
    }
  }

  // =========================================================================
  // BLOCK HIT / BREAK / PLACE / STEP (Minecraft Sound Groups)
  // =========================================================================

  public playHit(blockId: BlockId): void {
    try {
      const audio = this.ensureContext();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const mat = getBlockSoundMaterial(blockId);
      const p = this.pitchRand(0.14);

      switch (mat) {
        case 'wood':
          this.playTone(ctx, out, 'triangle', t, 0.068, 210 * p, 102 * p, 0.14);
          this.playTone(ctx, out, 'sine', t, 0.045, 450 * p, 310 * p, 0.07);
          this.playFilteredNoise(ctx, out, this.pinkNoise, t, 0.055, 'bandpass', 620 * p, 2.0, 0.09);
          break;

        case 'stone':
        case 'diamond':
          this.playTone(ctx, out, 'triangle', t, 0.048, 260 * p, 115 * p, 0.11);
          this.playFilteredNoise(ctx, out, this.crackleNoise, t, 0.055, 'bandpass', 1280 * p, 1.8, 0.13);
          if (mat === 'diamond') {
            this.playTone(ctx, out, 'sine', t, 0.09, 1520 * p, 1460 * p, 0.07);
          }
          break;

        case 'grass':
          this.playTone(ctx, out, 'sine', t, 0.05, 130 * p, 68 * p, 0.08);
          this.playFilteredNoise(ctx, out, this.pinkNoise, t, 0.075, 'bandpass', 1050 * p, 1.2, 0.11);
          break;

        case 'dirt':
          this.playTone(ctx, out, 'sine', t, 0.055, 118 * p, 58 * p, 0.09);
          this.playFilteredNoise(ctx, out, this.crackleNoise, t, 0.07, 'bandpass', 640 * p, 1.3, 0.12);
          break;

        case 'sand':
          this.playFilteredNoise(ctx, out, this.whiteNoise, t, 0.08, 'bandpass', 2250 * p, 1.4, 0.09, 1500 * p);
          this.playTone(ctx, out, 'sine', t, 0.045, 95 * p, 55 * p, 0.05);
          break;

        case 'leaves':
          this.playFilteredNoise(ctx, out, this.pinkNoise, t, 0.08, 'highpass', 1750 * p, 0.9, 0.09);
          break;

        case 'glass':
          this.playTone(ctx, out, 'sine', t, 0.055, 3150 * p, 2900 * p, 0.07);
          this.playTone(ctx, out, 'sine', t + 0.008, 0.045, 4700 * p, 4400 * p, 0.045);
          this.playFilteredNoise(ctx, out, this.whiteNoise, t, 0.03, 'highpass', 2400, 1.0, 0.06);
          break;

        case 'wool':
          this.playTone(ctx, out, 'sine', t, 0.065, 128 * p, 66 * p, 0.11);
          this.playFilteredNoise(ctx, out, this.pinkNoise, t, 0.075, 'lowpass', 460 * p, 1.0, 0.09);
          break;

        case 'torch':
          this.playTone(ctx, out, 'triangle', t, 0.04, 340 * p, 180 * p, 0.08);
          break;
      }
    } catch {
      // Ignore audio failures
    }
  }

  public playBreak(blockId: BlockId): void {
    try {
      const audio = this.ensureContext();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const mat = getBlockSoundMaterial(blockId);
      const p = this.pitchRand(0.12);

      switch (mat) {
        case 'glass': {
          // Iconic Minecraft glass shatter: crisp silica crack + cascading shard tinkles
          this.playFilteredNoise(ctx, out, this.whiteNoise, t, 0.14, 'highpass', 1900, 1.0, 0.22);
          const shards = [2450, 3480, 4420, 5650, 3920];
          shards.forEach((f, i) => {
            const st = t + i * 0.02 + Math.random() * 0.01;
            this.playTone(
              ctx,
              out,
              'sine',
              st,
              0.085,
              f * p,
              f * 0.88 * p,
              0.085 - i * 0.01
            );
          });
          break;
        }

        case 'stone':
          this.playTone(ctx, out, 'triangle', t, 0.09, 165 * p, 56 * p, 0.18);
          this.playFilteredNoise(ctx, out, this.crackleNoise, t, 0.13, 'bandpass', 1150 * p, 1.2, 0.2);
          this.playFilteredNoise(ctx, out, this.crackleNoise, t + 0.045, 0.11, 'bandpass', 1850 * p, 1.5, 0.12);
          break;

        case 'diamond':
          this.playTone(ctx, out, 'triangle', t, 0.11, 210 * p, 74 * p, 0.18);
          this.playFilteredNoise(ctx, out, this.crackleNoise, t, 0.12, 'bandpass', 1450 * p, 1.4, 0.16);
          this.playTone(ctx, out, 'sine', t + 0.01, 0.2, 1280 * p, 1220 * p, 0.11);
          this.playTone(ctx, out, 'sine', t + 0.035, 0.22, 1920 * p, 1860 * p, 0.08);
          break;

        case 'wood':
          this.playTone(ctx, out, 'triangle', t, 0.1, 225 * p, 84 * p, 0.2);
          this.playTone(ctx, out, 'sine', t, 0.075, 440 * p, 260 * p, 0.09);
          this.playFilteredNoise(ctx, out, this.crackleNoise, t, 0.12, 'bandpass', 920 * p, 1.4, 0.15);
          break;

        case 'grass':
          this.playTone(ctx, out, 'sine', t, 0.095, 138 * p, 58 * p, 0.15);
          this.playFilteredNoise(ctx, out, this.pinkNoise, t, 0.15, 'bandpass', 1100 * p, 1.0, 0.19, 680 * p);
          this.playFilteredNoise(ctx, out, this.crackleNoise, t + 0.02, 0.11, 'bandpass', 1750 * p, 1.3, 0.09);
          break;

        case 'dirt':
          this.playTone(ctx, out, 'sine', t, 0.1, 122 * p, 52 * p, 0.16);
          this.playFilteredNoise(ctx, out, this.crackleNoise, t, 0.16, 'bandpass', 680 * p, 1.1, 0.2, 420 * p);
          break;

        case 'sand':
          this.playTone(ctx, out, 'sine', t, 0.08, 105 * p, 52 * p, 0.1);
          this.playFilteredNoise(ctx, out, this.whiteNoise, t, 0.2, 'bandpass', 2100 * p, 1.2, 0.16, 1200 * p);
          break;

        case 'leaves':
          this.playFilteredNoise(ctx, out, this.pinkNoise, t, 0.12, 'highpass', 1550 * p, 0.9, 0.15);
          this.playFilteredNoise(ctx, out, this.crackleNoise, t + 0.04, 0.11, 'highpass', 2200 * p, 1.0, 0.1);
          break;

        case 'wool':
          this.playTone(ctx, out, 'sine', t, 0.1, 132 * p, 58 * p, 0.16);
          this.playFilteredNoise(ctx, out, this.pinkNoise, t, 0.14, 'lowpass', 520 * p, 0.9, 0.16);
          break;

        case 'torch':
          this.playTone(ctx, out, 'triangle', t, 0.07, 310 * p, 145 * p, 0.12);
          this.playFilteredNoise(ctx, out, this.pinkNoise, t, 0.08, 'bandpass', 1400 * p, 1.5, 0.08);
          break;
      }
    } catch {
      // Ignore audio failures
    }
  }

  public playPlace(blockId: BlockId): void {
    try {
      const audio = this.ensureContext();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const mat = getBlockSoundMaterial(blockId);
      const p = this.pitchRand(0.11);

      switch (mat) {
        case 'wood':
          this.playTone(ctx, out, 'triangle', t, 0.088, 245 * p, 105 * p, 0.2);
          this.playTone(ctx, out, 'sine', t, 0.055, 490 * p, 310 * p, 0.09);
          this.playFilteredNoise(ctx, out, this.pinkNoise, t, 0.065, 'bandpass', 720 * p, 1.8, 0.11);
          if (blockId === BlockId.BED || blockId === BlockId.BED_HEAD) {
            this.playFilteredNoise(ctx, out, this.pinkNoise, t + 0.015, 0.08, 'lowpass', 460 * p, 0.9, 0.1);
          }
          break;

        case 'stone':
          this.playTone(ctx, out, 'triangle', t, 0.085, 210 * p, 78 * p, 0.19);
          this.playFilteredNoise(ctx, out, this.crackleNoise, t, 0.075, 'bandpass', 1200 * p, 1.6, 0.16);
          break;

        case 'diamond':
          this.playTone(ctx, out, 'triangle', t, 0.095, 240 * p, 88 * p, 0.19);
          this.playTone(ctx, out, 'sine', t, 0.16, 1340 * p, 1280 * p, 0.1);
          this.playTone(ctx, out, 'sine', t + 0.02, 0.15, 2010 * p, 1950 * p, 0.07);
          break;

        case 'grass':
          this.playTone(ctx, out, 'sine', t, 0.08, 145 * p, 64 * p, 0.15);
          this.playFilteredNoise(ctx, out, this.pinkNoise, t, 0.1, 'bandpass', 1020 * p, 1.1, 0.15);
          break;

        case 'dirt':
          this.playTone(ctx, out, 'sine', t, 0.085, 130 * p, 56 * p, 0.16);
          this.playFilteredNoise(ctx, out, this.crackleNoise, t, 0.1, 'bandpass', 640 * p, 1.2, 0.16);
          break;

        case 'sand':
          this.playTone(ctx, out, 'sine', t, 0.065, 110 * p, 58 * p, 0.1);
          this.playFilteredNoise(ctx, out, this.whiteNoise, t, 0.13, 'bandpass', 2000 * p, 1.2, 0.13, 1300 * p);
          break;

        case 'leaves':
          this.playFilteredNoise(ctx, out, this.pinkNoise, t, 0.11, 'highpass', 1650 * p, 0.9, 0.13);
          break;

        case 'glass':
          this.playTone(ctx, out, 'sine', t, 0.075, 2650 * p, 2450 * p, 0.09);
          this.playTone(ctx, out, 'sine', t + 0.01, 0.06, 4150 * p, 3900 * p, 0.06);
          this.playFilteredNoise(ctx, out, this.whiteNoise, t, 0.04, 'highpass', 2200, 1.0, 0.08);
          break;

        case 'wool':
          this.playTone(ctx, out, 'sine', t, 0.09, 135 * p, 62 * p, 0.16);
          this.playFilteredNoise(ctx, out, this.pinkNoise, t, 0.11, 'lowpass', 480 * p, 0.9, 0.15);
          break;

        case 'torch':
          this.playTone(ctx, out, 'triangle', t, 0.06, 360 * p, 175 * p, 0.13);
          this.playFilteredNoise(ctx, out, this.whiteNoise, t + 0.015, 0.09, 'bandpass', 2400 * p, 1.4, 0.08, 1200 * p);
          break;
      }
    } catch {
      // Ignore audio failures
    }
  }

  public playStep(surface: BlockId, inWater = false): void {
    try {
      const audio = this.ensureContext();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const p = this.pitchRand(0.14);

      if (inWater) {
        this.playFilteredNoise(
          ctx,
          out,
          this.pinkNoise,
          t,
          0.16,
          'bandpass',
          560 * p,
          1.1,
          0.12,
          820 * p
        );
        this.playTone(ctx, out, 'sine', t + 0.03, 0.055, 290 * p, 620 * p, 0.045);
        return;
      }

      const mat = getBlockSoundMaterial(surface);
      switch (mat) {
        case 'grass':
          this.playTone(ctx, out, 'sine', t, 0.045, 98 * p, 48 * p, 0.055);
          this.playFilteredNoise(ctx, out, this.pinkNoise, t, 0.075, 'bandpass', 1150 * p, 1.2, 0.065);
          break;
        case 'dirt':
          this.playTone(ctx, out, 'sine', t, 0.048, 92 * p, 44 * p, 0.06);
          this.playFilteredNoise(ctx, out, this.crackleNoise, t, 0.07, 'bandpass', 620 * p, 1.3, 0.07);
          break;
        case 'sand':
          this.playFilteredNoise(ctx, out, this.whiteNoise, t, 0.09, 'bandpass', 2200 * p, 1.3, 0.065, 1450 * p);
          break;
        case 'wood':
          this.playTone(ctx, out, 'triangle', t, 0.055, 175 * p, 84 * p, 0.075);
          this.playFilteredNoise(ctx, out, this.pinkNoise, t, 0.045, 'bandpass', 580 * p, 2.0, 0.045);
          break;
        case 'stone':
        case 'diamond':
          this.playTone(ctx, out, 'triangle', t, 0.045, 195 * p, 78 * p, 0.07);
          this.playFilteredNoise(ctx, out, this.crackleNoise, t, 0.042, 'bandpass', 1350 * p, 1.7, 0.065);
          break;
        case 'leaves':
          this.playFilteredNoise(ctx, out, this.pinkNoise, t, 0.085, 'highpass', 1800 * p, 0.9, 0.06);
          break;
        case 'glass':
          this.playTone(ctx, out, 'sine', t, 0.045, 2900 * p, 2650 * p, 0.04);
          this.playFilteredNoise(ctx, out, this.whiteNoise, t, 0.035, 'highpass', 2300, 1.0, 0.04);
          break;
        case 'wool':
          this.playTone(ctx, out, 'sine', t, 0.06, 95 * p, 48 * p, 0.06);
          this.playFilteredNoise(ctx, out, this.pinkNoise, t, 0.07, 'lowpass', 400 * p, 0.9, 0.05);
          break;
        default:
          this.playTone(ctx, out, 'sine', t, 0.05, 105 * p, 50 * p, 0.05);
          break;
      }
    } catch {
      // Ignore audio failures
    }
  }

  // =========================================================================
  // WATER SPLASH, JUMP & LANDING (random.splash, damage.fallsmall/big)
  // =========================================================================

  public playSplash(intensity = 0.7): void {
    try {
      const audio = this.ensureContext();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const amp = Math.max(0.35, Math.min(1, intensity));
      const p = this.pitchRand(0.12);

      this.playFilteredNoise(
        ctx,
        out,
        this.whiteNoise,
        t,
        0.28,
        'bandpass',
        980 * p,
        0.9,
        0.22 * amp,
        460 * p
      );
      this.playFilteredNoise(
        ctx,
        out,
        this.pinkNoise,
        t + 0.02,
        0.34,
        'lowpass',
        720 * p,
        0.8,
        0.16 * amp
      );
      // Bubble pops
      [0.03, 0.08, 0.15].forEach((offset, i) => {
        this.playTone(
          ctx,
          out,
          'sine',
          t + offset,
          0.065,
          (310 + i * 110) * p,
          (780 + i * 160) * p,
          0.065 * amp
        );
      });
    } catch {
      // Ignore audio failures
    }
  }

  public playJump(): void {
    try {
      const audio = this.ensureContext();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      this.playFilteredNoise(ctx, out, this.pinkNoise, t, 0.045, 'lowpass', 480, 1.0, 0.035);
    } catch {
      // Ignore audio failures
    }
  }

  public playLand(surface: BlockId, fallSpeed: number): void {
    try {
      const audio = this.ensureContext();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const p = this.pitchRand(0.1);
      const heavy = fallSpeed > 13.5;

      this.playStep(surface, false);
      this.playTone(
        ctx,
        out,
        'triangle',
        t,
        heavy ? 0.12 : 0.075,
        (heavy ? 125 : 105) * p,
        42 * p,
        heavy ? 0.2 : 0.11
      );
      if (heavy) {
        // Classic Minecraft fall crunch (damage.fallbig)
        this.playFilteredNoise(
          ctx,
          out,
          this.crackleNoise,
          t,
          0.095,
          'bandpass',
          1450 * p,
          1.3,
          0.18
        );
      }
    } catch {
      // Ignore audio failures
    }
  }

  // =========================================================================
  // CHEST, CRAFTING, SLEEP, TELEPORT & CHIMES
  // =========================================================================

  /** Authentic wooden chest hinge creak & lid thud (block.chest.open / close) */
  public playChest(open: boolean): void {
    try {
      const audio = this.ensureContext();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const p = this.pitchRand(0.08);

      if (open) {
        // Latch click
        this.playTone(ctx, out, 'triangle', t, 0.025, 1320 * p, 680 * p, 0.09);
        // Creaky wooden hinge
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(148 * p, t + 0.015);
        osc.frequency.linearRampToValueAtTime(268 * p, t + 0.14);
        osc.frequency.linearRampToValueAtTime(228 * p, t + 0.24);
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(590 * p, t);
        filter.Q.setValueAtTime(2.6, t);
        gain.gain.setValueAtTime(0.0001, t + 0.015);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(t + 0.015);
        osc.stop(t + 0.28);

        this.playFilteredNoise(ctx, out, this.pinkNoise, t + 0.02, 0.18, 'bandpass', 540 * p, 2.2, 0.08);
      } else {
        // Lid close creak + heavy wooden chest thud
        this.playTone(ctx, out, 'sawtooth', t, 0.09, 235 * p, 130 * p, 0.08, 620 * p);
        this.playTone(ctx, out, 'triangle', t + 0.075, 0.11, 185 * p, 72 * p, 0.22);
        this.playFilteredNoise(ctx, out, this.pinkNoise, t + 0.075, 0.09, 'bandpass', 520 * p, 1.6, 0.15);
        this.playTone(ctx, out, 'triangle', t + 0.085, 0.03, 1080 * p, 520 * p, 0.08);
      }
    } catch {
      // Ignore audio failures
    }
  }

  public playCraft(kind: ToolKind = 'none'): void {
    try {
      const audio = this.ensureContext();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const p = this.pitchRand(0.06);

      // Crafting table wooden tap + item pop
      this.playTone(ctx, out, 'triangle', t, 0.065, 250 * p, 125 * p, 0.14);
      this.playItemPop(0.045);

      if (kind !== 'none') {
        // Tool/gear forged ring
        this.playTone(ctx, out, 'sine', t + 0.06, 0.16, 659.25 * p, 659.25 * p, 0.09);
        this.playTone(ctx, out, 'sine', t + 0.11, 0.19, 880 * p, 880 * p, 0.08);
      }
    } catch {
      // Ignore audio failures
    }
  }

  public playTeleport(): void {
    try {
      const audio = this.ensureContext();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;

      this.playFilteredNoise(ctx, out, this.pinkNoise, t, 0.28, 'bandpass', 380, 1.6, 0.16, 1550);
      [587.33, 880, 1174.66].forEach((f, idx) => {
        this.playTone(ctx, out, 'sine', t + idx * 0.045, 0.28, f, f * 1.02, 0.09);
      });
    } catch {
      // Ignore audio failures
    }
  }

  public playBell(victory: boolean): void {
    try {
      const audio = this.ensureContext();
      if (!audio) return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      const freqs = victory ? [523.25, 659.25, 783.99, 1046.5] : [392, 349.23, 293.66];
      freqs.forEach((f, i) => {
        this.playTone(ctx, out, 'sine', now + i * 0.11, 0.56, f, f, 0.13);
      });
    } catch {
      // Ignore audio failures
    }
  }

  public playSleep(): void {
    try {
      const audio = this.ensureContext();
      if (!audio) return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      // Soft pillow wool thump + warm morning chime
      this.playTone(ctx, out, 'sine', now, 0.11, 130, 58, 0.14);
      this.playFilteredNoise(ctx, out, this.pinkNoise, now, 0.14, 'lowpass', 450, 0.9, 0.12);

      const notes = [392, 493.88, 587.33, 783.99];
      notes.forEach((f, i) => {
        this.playTone(ctx, out, 'sine', now + 0.08 + i * 0.13, 0.62, f, f, 0.09);
      });
    } catch {
      // Ignore audio failures
    }
  }

  // =========================================================================
  // MOB COMBAT & ANIMAL VOCALS (Pig, Cow, Sheep)
  // =========================================================================

  /** Classic Minecraft entity hit thud (game.player.hurt / mob hit) */
  public playMobHit(): void {
    try {
      const audio = this.ensureContext();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const p = this.pitchRand(0.12);

      this.playTone(ctx, out, 'triangle', t, 0.085, 165 * p, 58 * p, 0.2);
      this.playFilteredNoise(ctx, out, this.pinkNoise, t, 0.07, 'bandpass', 520 * p, 1.3, 0.16);
    } catch {
      // Ignore audio failures
    }
  }

  public playMobSound(kind: 'pig' | 'cow' | 'sheep' | 'zombie' | 'zombified_piglin'): void {
    try {
      const audio = this.ensureContext();
      if (!audio) return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      const p = this.pitchRand(0.11);

      if (kind === 'zombie') {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(102 * p, now);
        osc.frequency.exponentialRampToValueAtTime(74 * p, now + 0.48);
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(340 * p, now);
        filter.Q.setValueAtTime(2.6, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.13, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(now);
        osc.stop(now + 0.55);
        this.playFilteredNoise(ctx, out, this.pinkNoise, now, 0.25, 'bandpass', 420 * p, 2.0, 0.06);
      } else if (kind === 'zombified_piglin') {
        for (let i = 0; i < 2; i++) {
          const t = now + i * 0.14;
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime((126 + i * 16) * p, t);
          osc.frequency.exponentialRampToValueAtTime((92 - i * 8) * p, t + 0.12);
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(460 * p, t);
          filter.Q.setValueAtTime(2.2, t);
          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.linearRampToValueAtTime(0.12, t + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(out);
          osc.start(t);
          osc.stop(t + 0.16);
        }
      } else if (kind === 'pig') {
        // Two nasal formant-filtered snorts/oinks
        for (let i = 0; i < 2; i++) {
          const t = now + i * 0.135;
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime((158 + i * 24) * p, t);
          osc.frequency.exponentialRampToValueAtTime((235 + i * 18) * p, t + 0.085);
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(520 * p, t);
          filter.Q.setValueAtTime(2.0, t);
          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.115);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(out);
          osc.start(t);
          osc.stop(t + 0.125);
          this.playFilteredNoise(ctx, out, this.pinkNoise, t, 0.075, 'bandpass', 900 * p, 1.8, 0.05);
        }
      } else if (kind === 'sheep') {
        // Vibrato-modulated nasal "Baa!"
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(248 * p, now);
        osc.frequency.linearRampToValueAtTime(212 * p, now + 0.4);

        lfo.frequency.setValueAtTime(21, now);
        lfoGain.gain.setValueAtTime(17, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(760 * p, now);
        filter.Q.setValueAtTime(1.6, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.12, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        lfo.start(now);
        osc.start(now);
        lfo.stop(now + 0.46);
        osc.stop(now + 0.46);
      } else {
        // Deep resonant cow "Mooo"
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(118 * p, now);
        osc.frequency.linearRampToValueAtTime(92 * p, now + 0.26);
        osc.frequency.linearRampToValueAtTime(106 * p, now + 0.46);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(340 * p, now);
        filter.Q.setValueAtTime(1.8, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.13, now + 0.045);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(now);
        osc.stop(now + 0.52);
      }
    } catch {
      // Ignore audio failures
    }
  }

  // =========================================================================
  // WEATHER AMBIENCE (Rain loop & Thunder crack/rumble)
  // =========================================================================

  public setRainLevel(level: number): void {
    const clamped = Math.max(0, Math.min(1, level));
    try {
      if (clamped <= 0.01 || this.muted) {
        if (this.rainGain && this.ctx) {
          this.rainGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.14);
        }
        return;
      }
      const audio = this.ensureContext();
      if (!audio || !this.pinkNoise) return;
      const { ctx, out } = audio;
      if (!this.rainSrc || !this.rainGain) {
        const src = ctx.createBufferSource();
        src.buffer = this.pinkNoise;
        src.loop = true;

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(620, ctx.currentTime);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(3400, ctx.currentTime);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);

        src.connect(hp);
        hp.connect(lp);
        lp.connect(gain);
        gain.connect(out);
        src.start();
        this.rainSrc = src;
        this.rainGain = gain;
      }
      this.rainGain.gain.setTargetAtTime(0.11 * clamped, ctx.currentTime, 0.22);
    } catch {
      // Ignore audio failures
    }
  }

  public playThunder(): void {
    try {
      const audio = this.ensureContext();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const p = this.pitchRand(0.18);

      // Sharp atmospheric crack
      this.playFilteredNoise(
        ctx,
        out,
        this.whiteNoise,
        t,
        0.32,
        'bandpass',
        420 * p,
        0.9,
        0.26,
        140 * p
      );
      // Deep rolling rumble
      this.playFilteredNoise(
        ctx,
        out,
        this.pinkNoise,
        t + 0.08,
        1.45,
        'lowpass',
        260 * p,
        0.7,
        0.34,
        95 * p,
        0.45
      );
      this.playTone(ctx, out, 'sine', t + 0.04, 0.85, 62 * p, 34 * p, 0.2);
    } catch {
      // Ignore audio failures
    }
  }
}

export const soundEngine = new SoundEngine();
