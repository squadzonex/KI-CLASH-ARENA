export type BgmIntensity = 0 | 1 | 2;
export type BgmMode = 'duel' | 'boss';

// Energetic shonen anime duel progression (D minor -> Bb -> C -> A) in Hz
const BASS_PATTERNS: Record<BgmIntensity, number[]> = {
  0: [73.42, 73.42, 87.31, 73.42, 58.27, 58.27, 65.41, 65.41, 73.42, 73.42, 87.31, 98.0, 65.41, 65.41, 55.0, 65.41],
  1: [73.42, 146.83, 73.42, 87.31, 58.27, 116.54, 65.41, 130.81, 73.42, 146.83, 98.0, 87.31, 65.41, 130.81, 55.0, 110.0],
  2: [146.83, 73.42, 174.61, 146.83, 116.54, 58.27, 130.81, 196.0, 146.83, 220.0, 174.61, 196.0, 130.81, 164.81, 110.0, 220.0],
};

const LEAD_PATTERNS: Record<BgmIntensity, number[]> = {
  0: [0, 293.66, 0, 349.23, 0, 329.63, 293.66, 0, 0, 349.23, 392.0, 0, 329.63, 0, 261.63, 0],
  1: [293.66, 349.23, 440.0, 392.0, 349.23, 293.66, 392.0, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63, 392.0, 440.0, 523.25],
  2: [587.33, 698.46, 880.0, 783.99, 698.46, 587.33, 783.99, 880.0, 1046.5, 880.0, 783.99, 698.46, 659.25, 783.99, 880.0, 1046.5],
};

// Dark ominous Raid Boss progression (C Phrygian dominant: C2 -> Db2 -> G2 -> B1) in Hz
const BOSS_BASS_PATTERNS: Record<BgmIntensity, number[]> = {
  0: [65.41, 0, 65.41, 69.3, 65.41, 0, 61.74, 0, 65.41, 0, 77.78, 69.3, 65.41, 0, 98.0, 69.3],
  1: [65.41, 65.41, 69.3, 65.41, 65.41, 77.78, 69.3, 61.74, 65.41, 65.41, 98.0, 69.3, 77.78, 69.3, 65.41, 61.74],
  2: [65.41, 130.81, 65.41, 69.3, 65.41, 155.56, 69.3, 61.74, 65.41, 130.81, 98.0, 103.83, 98.0, 77.78, 69.3, 61.74],
};

const BOSS_LEAD_PATTERNS: Record<BgmIntensity, number[]> = {
  0: [261.63, 0, 0, 277.18, 0, 0, 246.94, 0, 261.63, 0, 311.13, 0, 277.18, 0, 246.94, 0],
  1: [261.63, 277.18, 311.13, 277.18, 261.63, 0, 246.94, 261.63, 392.0, 369.99, 311.13, 277.18, 261.63, 246.94, 277.18, 0],
  2: [523.25, 554.37, 622.25, 554.37, 523.25, 493.88, 523.25, 622.25, 783.99, 739.99, 622.25, 554.37, 523.25, 493.88, 415.3, 392.0],
};

class AnimeAudioFX {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private bgmGain: GainNode | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmIntensity: BgmIntensity = 0;
  private bgmMode: BgmMode = 'duel';
  public bgmEnabled = true;
  public announcerEnabled = true;
  public muted = false;

  public unlock(): void {
    try {
      if (!this.ctx && typeof window !== 'undefined') {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AC) {
          this.ctx = new AC();
          this.noiseBuffer = this.createNoiseBuffer(this.ctx);
          this.bgmGain = this.ctx.createGain();
          this.bgmGain.gain.value = this.muted || !this.bgmEnabled ? 0 : 0.24;
          this.bgmGain.connect(this.ctx.destination);
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.syncBgmLoop();
    } catch {
      // Ignore audio autoplay blocks inside Browser Source until user interacts
    }
  }

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    this.updateBgmGain();
    if (nextMuted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Safe no-op
      }
    }
  }

  public setBgmEnabled(enabled: boolean): void {
    this.bgmEnabled = enabled;
    this.updateBgmGain();
    this.syncBgmLoop();
  }

  public setAnnouncerEnabled(enabled: boolean): void {
    this.announcerEnabled = enabled;
    if (!enabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Safe no-op
      }
    }
  }

  public setBgmMode(mode: BgmMode): void {
    if (this.bgmMode !== mode) {
      this.bgmMode = mode;
      this.bgmStep = 0;
      this.updateBgmGain();
      if (this.bgmTimer !== null) {
        window.clearInterval(this.bgmTimer);
        this.bgmTimer = null;
        this.syncBgmLoop();
      }
    }
  }

  public setBgmIntensity(level: BgmIntensity): void {
    if (this.bgmIntensity !== level) {
      this.bgmIntensity = level;
      if (this.bgmTimer !== null) {
        window.clearInterval(this.bgmTimer);
        this.bgmTimer = null;
        this.syncBgmLoop();
      }
    }
  }

  private updateBgmGain(): void {
    if (!this.ctx || !this.bgmGain) return;
    const base = this.bgmMode === 'boss' ? 0.3 : this.bgmIntensity === 2 ? 0.27 : 0.22;
    const target = this.muted || !this.bgmEnabled ? 0 : base;
    try {
      this.bgmGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
    } catch {
      this.bgmGain.gain.value = target;
    }
  }

  private syncBgmLoop(): void {
    if (typeof window === 'undefined') return;
    if (!this.bgmEnabled || this.muted || !this.ctx) {
      if (this.bgmTimer !== null) {
        window.clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
      return;
    }
    if (this.bgmTimer !== null) return;
    const stepMs =
      this.bgmMode === 'boss'
        ? this.bgmIntensity === 2
          ? 142
          : this.bgmIntensity === 1
            ? 158
            : 185
        : this.bgmIntensity === 2
          ? 126
          : this.bgmIntensity === 1
            ? 145
            : 165;
    this.bgmTimer = window.setInterval(() => this.tickBgm(), stepMs);
  }

  private tickBgm(): void {
    if (this.muted || !this.bgmEnabled || !this.ctx || this.ctx.state !== 'running' || !this.bgmGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const step = this.bgmStep % 16;
    this.bgmStep += 1;

    if (this.bgmMode === 'boss') {
      this.tickBossBgm(now, step);
      return;
    }

    const bassFreq = BASS_PATTERNS[this.bgmIntensity][step];
    const leadFreq = LEAD_PATTERNS[this.bgmIntensity][step];

    // Driving anime duel bass synth
    try {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(bassFreq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.bgmIntensity === 2 ? 1050 : 680, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.105, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 0.14);

      // Punchy kick drum on beats 0, 4, 8, 12 (+ offbeat on high intensity)
      if (step % 4 === 0 || (this.bgmIntensity >= 1 && step === 10)) {
        const kOsc = this.ctx.createOscillator();
        const kGain = this.ctx.createGain();
        kOsc.type = 'sine';
        kOsc.frequency.setValueAtTime(120, now);
        kOsc.frequency.exponentialRampToValueAtTime(36, now + 0.085);
        kGain.gain.setValueAtTime(0.17, now);
        kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
        kOsc.connect(kGain);
        kGain.connect(this.bgmGain);
        kOsc.start(now);
        kOsc.stop(now + 0.1);
      }

      // Crisp hi-hat tick on offbeats for bright anime rock groove
      if (step % 2 === 1 && this.noiseBuffer) {
        const hSrc = this.ctx.createBufferSource();
        hSrc.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 5200;
        const hGain = this.ctx.createGain();
        hGain.gain.setValueAtTime(0.025, now);
        hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
        hSrc.connect(hp);
        hp.connect(hGain);
        hGain.connect(this.bgmGain);
        hSrc.start(now);
        hSrc.stop(now + 0.04);
      }

      // Tight snare snap on beats 4 & 12
      if ((step === 4 || step === 12) && this.noiseBuffer) {
        const sSrc = this.ctx.createBufferSource();
        sSrc.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1400;
        const sGain = this.ctx.createGain();
        sGain.gain.setValueAtTime(0.085, now);
        sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
        sSrc.connect(hp);
        hp.connect(sGain);
        sGain.connect(this.bgmGain);
        sSrc.start(now);
        sSrc.stop(now + 0.09);
      }

      // Energetic anime synth lead melody
      if (leadFreq > 0) {
        const lOsc = this.ctx.createOscillator();
        const lGain = this.ctx.createGain();
        lOsc.type = this.bgmIntensity === 2 ? 'square' : 'triangle';
        lOsc.frequency.setValueAtTime(leadFreq, now);
        const vol = this.bgmIntensity === 2 ? 0.062 : 0.075;
        lGain.gain.setValueAtTime(0.001, now);
        lGain.gain.linearRampToValueAtTime(vol, now + 0.012);
        lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        lOsc.connect(lGain);
        lGain.connect(this.bgmGain);
        lOsc.start(now);
        lOsc.stop(now + 0.15);
      }
    } catch {
      // Safe no-op
    }
  }

  private tickBossBgm(now: number, step: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const bassFreq = BOSS_BASS_PATTERNS[this.bgmIntensity][step];
    const leadFreq = BOSS_LEAD_PATTERNS[this.bgmIntensity][step];

    try {
      // Menacing low brass/sub-drone on bar starts (0 & 8)
      if (step === 0 || step === 8) {
        const drone = this.ctx.createOscillator();
        const dFilter = this.ctx.createBiquadFilter();
        const dGain = this.ctx.createGain();
        drone.type = 'sawtooth';
        drone.frequency.setValueAtTime(step === 0 ? 65.41 : 61.74, now);
        dFilter.type = 'lowpass';
        dFilter.frequency.setValueAtTime(240, now);
        dGain.gain.setValueAtTime(0.001, now);
        dGain.gain.linearRampToValueAtTime(0.095, now + 0.08);
        dGain.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
        drone.connect(dFilter);
        dFilter.connect(dGain);
        dGain.connect(this.bgmGain);
        drone.start(now);
        drone.stop(now + 0.95);
      }

      // Heavy distorted chug bass
      if (bassFreq > 0) {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(bassFreq, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(this.bgmIntensity === 2 ? 540 : 380, now);
        filter.Q.value = 3.2;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.13, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.145);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.bgmGain);
        osc.start(now);
        osc.stop(now + 0.155);
      }

      // Heavy timpani / war-drum double-kick in Phase 2/3
      const doubleKick =
        step % 4 === 0 ||
        (this.bgmIntensity >= 1 && (step === 2 || step === 10 || step === 14)) ||
        (this.bgmIntensity === 2 && (step === 6 || step === 11));
      if (doubleKick) {
        const kOsc = this.ctx.createOscillator();
        const kGain = this.ctx.createGain();
        kOsc.type = 'sine';
        kOsc.frequency.setValueAtTime(86, now);
        kOsc.frequency.exponentialRampToValueAtTime(24, now + 0.13);
        kGain.gain.setValueAtTime(step % 4 === 0 ? 0.24 : 0.16, now);
        kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        kOsc.connect(kGain);
        kGain.connect(this.bgmGain);
        kOsc.start(now);
        kOsc.stop(now + 0.16);
      }

      // Heavy metallic anvil/snare slam on beats 4 & 12
      if ((step === 4 || step === 12) && this.noiseBuffer) {
        const sSrc = this.ctx.createBufferSource();
        sSrc.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 680;
        bp.Q.value = 1.6;
        const sGain = this.ctx.createGain();
        sGain.gain.setValueAtTime(0.14, now);
        sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        sSrc.connect(bp);
        bp.connect(sGain);
        sGain.connect(this.bgmGain);
        sSrc.start(now);
        sSrc.stop(now + 0.16);
      }

      // Dissonant gothic organ / choir lead ostinato
      if (leadFreq > 0) {
        const lOsc = this.ctx.createOscillator();
        const lOsc2 = this.ctx.createOscillator();
        const lFilter = this.ctx.createBiquadFilter();
        const lGain = this.ctx.createGain();
        lOsc.type = 'sawtooth';
        lOsc2.type = 'square';
        lOsc.frequency.setValueAtTime(leadFreq, now);
        lOsc2.frequency.setValueAtTime(leadFreq * 1.006, now);
        lFilter.type = 'lowpass';
        lFilter.frequency.setValueAtTime(this.bgmIntensity === 2 ? 1500 : 950, now);
        lGain.gain.setValueAtTime(0.001, now);
        lGain.gain.linearRampToValueAtTime(0.055, now + 0.018);
        lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        lOsc.connect(lFilter);
        lOsc2.connect(lFilter);
        lFilter.connect(lGain);
        lGain.connect(this.bgmGain);
        lOsc.start(now);
        lOsc2.start(now);
        lOsc.stop(now + 0.19);
        lOsc2.stop(now + 0.19);
      }
    } catch {
      // Safe no-op
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.45);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private canPlay(): boolean {
    if (this.muted) return false;
    this.unlock();
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  private tone(
    freq: number,
    type: OscillatorType,
    dur: number,
    vol: number,
    endFreq?: number,
    delay = 0,
  ): void {
    if (!this.canPlay() || !this.ctx) return;
    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), now);
      if (typeof endFreq === 'number') {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.012, dur * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    } catch {
      // Safe no-op
    }
  }

  private noise(dur: number, vol: number, filterFreq: number, endFilterFreq?: number, delay = 0): void {
    if (!this.canPlay() || !this.ctx || !this.noiseBuffer) return;
    try {
      const now = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.1;
      filter.frequency.setValueAtTime(Math.max(60, filterFreq), now);
      if (typeof endFilterFreq === 'number') {
        filter.frequency.exponentialRampToValueAtTime(Math.max(60, endFilterFreq), now + dur);
      }
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.01);
    } catch {
      // Safe no-op
    }
  }

  public whoosh(): void {
    const jitter = 0.92 + Math.random() * 0.16;
    this.noise(0.12, 0.065, 950 * jitter, 220 * jitter);
    this.tone(420 * jitter, 'triangle', 0.1, 0.036, 110 * jitter);
  }

  public slash(): void {
    const jitter = 0.9 + Math.random() * 0.2;
    this.noise(0.095, 0.085, 2200 * jitter, 420 * jitter);
    this.tone(680 * jitter, 'sawtooth', 0.085, 0.048, 160 * jitter);
  }

  public vanish(): void {
    this.tone(1750, 'sine', 0.075, 0.068, 520);
    this.tone(920, 'triangle', 0.12, 0.052, 1950, 0.025);
    this.noise(0.08, 0.048, 2800, 900, 0.01);
  }

  public hit(crit: boolean): void {
    const jitter = 0.92 + Math.random() * 0.16;
    if (crit) {
      // Heavy anime shockwave sub-punch + crisp transient crack
      this.tone(135 * jitter, 'sawtooth', 0.24, 0.13, 30);
      this.tone(78, 'sine', 0.34, 0.16, 22);
      this.noise(0.2, 0.13, 1550, 150);
    } else {
      // Punchy bass body thud + fist crack
      this.tone(165 * jitter, 'sine', 0.12, 0.105, 34);
      this.tone(240 * jitter, 'sawtooth', 0.085, 0.062, 52);
      this.noise(0.075, 0.068, 1800 * jitter, 320);
    }
  }

  public flurryHit(): void {
    const jitter = 0.85 + Math.random() * 0.3;
    this.tone(210 * jitter, 'square', 0.055, 0.044, 58);
    this.tone(110 * jitter, 'sine', 0.065, 0.055, 38);
    this.noise(0.045, 0.05, 2100 * jitter, 520);
  }

  public kiBlast(): void {
    const jitter = 0.9 + Math.random() * 0.2;
    this.tone(860 * jitter, 'sawtooth', 0.11, 0.046, 210 * jitter);
    this.tone(1280 * jitter, 'sine', 0.07, 0.028, 360 * jitter);
  }

  public deflect(): void {
    this.tone(1320, 'triangle', 0.12, 0.065, 2240);
    this.noise(0.06, 0.055, 3200, 1200);
  }

  public heal(): void {
    this.tone(523, 'sine', 0.14, 0.065, 659);
    this.tone(659, 'sine', 0.18, 0.065, 784, 0.07);
    this.tone(1046, 'triangle', 0.26, 0.055, 1174, 0.14);
  }

  public powerUp(): void {
    this.tone(110, 'sawtooth', 0.42, 0.08, 460);
    this.tone(220, 'triangle', 0.44, 0.06, 880, 0.06);
    this.noise(0.38, 0.09, 360, 1850);
  }

  public chargeBeam(): void {
    this.tone(260, 'sine', 0.55, 0.06, 920);
    this.tone(130, 'sawtooth', 0.55, 0.05, 380);
  }

  public beamRoar(): void {
    this.tone(145, 'sawtooth', 0.65, 0.11, 56);
    this.tone(540, 'triangle', 0.48, 0.052, 190);
    this.noise(0.45, 0.11, 1200, 220);
  }

  public impactBoom(): void {
    this.tone(96, 'sawtooth', 0.38, 0.14, 24);
    this.tone(62, 'sine', 0.48, 0.17, 20);
    this.noise(0.36, 0.14, 920, 110);
  }

  public koSlowMoBoom(): void {
    // Dramatic bass-drop + vacuum hush for slow-motion KO finisher
    this.tone(110, 'sine', 0.72, 0.18, 22);
    this.tone(160, 'sawtooth', 0.42, 0.11, 28);
    this.noise(0.48, 0.14, 1400, 95);
  }

  public winFanfare(): void {
    this.tone(523.25, 'triangle', 0.17, 0.075, 523.25);
    this.tone(659.25, 'triangle', 0.17, 0.075, 659.25, 0.12);
    this.tone(783.99, 'triangle', 0.19, 0.08, 783.99, 0.24);
    this.tone(1046.5, 'sine', 0.42, 0.09, 1046.5, 0.36);
  }

  public transform(): void {
    this.tone(95, 'sawtooth', 0.55, 0.1, 620);
    this.tone(190, 'triangle', 0.62, 0.075, 1180, 0.05);
    this.tone(523.25, 'sine', 0.35, 0.055, 1046.5, 0.12);
    this.noise(0.5, 0.11, 240, 2600);
  }

  public orbPickup(): void {
    this.tone(740, 'sine', 0.1, 0.06, 1120);
    this.tone(1120, 'triangle', 0.16, 0.055, 1480, 0.06);
  }

  public bossSiren(): void {
    this.tone(880, 'sawtooth', 0.18, 0.08, 440);
    this.tone(960, 'sawtooth', 0.22, 0.085, 480, 0.18);
    this.tone(880, 'sawtooth', 0.24, 0.08, 440, 0.4);
  }

  public bossRoar(): void {
    this.tone(80, 'sawtooth', 0.65, 0.14, 25);
    this.tone(140, 'sawtooth', 0.55, 0.09, 35, 0.05);
    this.noise(0.6, 0.15, 380, 95);
  }

  public bossStomp(): void {
    this.tone(70, 'sine', 0.45, 0.18, 18);
    this.tone(120, 'sawtooth', 0.28, 0.12, 28);
    this.noise(0.35, 0.16, 850, 110);
  }

  public bossPunch(): void {
    this.tone(95, 'sawtooth', 0.26, 0.15, 24);
    this.tone(62, 'sine', 0.34, 0.18, 18);
    this.noise(0.22, 0.16, 1200, 140);
  }

  public bossSlash(): void {
    this.noise(0.14, 0.15, 2600, 380);
    this.tone(540, 'sawtooth', 0.16, 0.09, 120);
    this.noise(0.14, 0.14, 2100, 320, 0.06);
  }

  public bossLaser(): void {
    this.tone(110, 'sawtooth', 0.72, 0.15, 38);
    this.tone(330, 'square', 0.66, 0.08, 72);
    this.noise(0.62, 0.15, 1600, 180);
  }

  public raidFailHorn(): void {
    this.tone(130.81, 'sawtooth', 0.52, 0.13, 123.47);
    this.tone(98.0, 'sawtooth', 0.85, 0.14, 65.41, 0.28);
    this.noise(0.65, 0.12, 420, 95, 0.25);
  }

  public announcerGong(): void {
    this.tone(587.33, 'triangle', 0.45, 0.09, 293.66);
    this.tone(880.0, 'sine', 0.35, 0.07, 440.0, 0.03);
  }

  public announce(
    cue: 'boss_incoming' | 'boss_defeated' | 'raid_failed' | 'ko' | 'beam_clash' | 'ultimate' | 'super',
    label?: string,
  ): void {
    if (this.muted || !this.announcerEnabled) return;

    // Trigger accompanying dramatic WebAudio chime/stinger
    if (cue === 'boss_incoming') {
      this.bossSiren();
      this.bossRoar();
    } else if (cue === 'boss_defeated') {
      this.winFanfare();
      this.announcerGong();
    } else if (cue === 'raid_failed') {
      this.raidFailHorn();
    } else if (cue === 'ko') {
      this.announcerGong();
    } else if (cue === 'beam_clash') {
      this.tone(880, 'triangle', 0.22, 0.08, 440);
    } else if (cue === 'ultimate') {
      this.tone(659, 'sawtooth', 0.25, 0.07, 330);
    }

    // Client-side Web Speech Synthesis (SpeechSynthesisUtterance)
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel(); // clear previous queue to prevent delay
        let text = '';
        switch (cue) {
          case 'boss_incoming':
            text = 'Warning! Raid Boss Voidrax appears!';
            break;
          case 'boss_defeated':
            text = `Raid Cleared! Victory to ${label || 'Raiders'}!`;
            break;
          case 'raid_failed':
            text = 'Raid Failed! Voidrax wins!';
            break;
          case 'ko':
            text = `${label || 'Winner'}! K.O.!`;
            break;
          case 'beam_clash':
            text = 'Beam Clash! Push!';
            break;
          case 'ultimate':
            text = `${label || 'Ultimate'}!`;
            break;
          case 'super':
            text = `${label || 'Super'} Awakening!`;
            break;
        }

        const utter = new SpeechSynthesisUtterance(text);
        utter.pitch = 1.32;
        utter.rate = 1.25;
        utter.volume = 0.95;

        // Try to pick an English or Japanese energetic voice if available
        const voices = window.speechSynthesis.getVoices();
        const preferred =
          voices.find((v) => v.lang.startsWith('en') && v.name.toLowerCase().includes('natural')) ||
          voices.find((v) => v.lang.startsWith('en')) ||
          voices[0];
        if (preferred) utter.voice = preferred;

        window.speechSynthesis.speak(utter);
      } catch {
        // Safe fallback if speech synthesis is restricted
      }
    }
  }
}

export const AudioFX = new AnimeAudioFX();
