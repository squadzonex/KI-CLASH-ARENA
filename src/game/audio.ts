import {
  AnnouncerCue,
  computeSpeechDelayMs,
  formatAnnouncerLine,
  getAnnouncerPriority,
  resolveAnnouncerDuckDurationMs,
  shouldResumeAudioContext,
  shouldThrottleSfx,
} from './rules';
import type { FighterStyleKey } from './types';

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
  private sfxCompressor: DynamicsCompressorNode | null = null;
  private sfxMaster: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private bgmDuckTimer: number | null = null;
  private bgmDuckMultiplier = 1;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmIntensity: BgmIntensity = 0;
  private bgmMode: BgmMode = 'duel';
  private lastSfxAt: Record<string, number> = {};
  private activeVoices = 0;
  private readonly maxTransientVoices = 24;
  private announceLockUntil = 0;
  private announceLockPriority = 0;
  private announceSeqId = 0;
  private speechTimer: number | null = null;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private voicesBound = false;
  private lastMoveAnnounceAt: Record<string, number> = {};
  public bgmEnabled = true;
  public announcerEnabled = true;
  public muted = false;

  private bindVoices(): void {
    if (this.voicesBound || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    this.voicesBound = true;
    const refresh = () => {
      try {
        const list = window.speechSynthesis.getVoices();
        if (list && list.length > 0) {
          this.cachedVoices = list;
        }
      } catch {
        // Safe no-op
      }
    };
    refresh();
    try {
      window.speechSynthesis.addEventListener?.('voiceschanged', refresh);
    } catch {
      // Safe fallback
    }
  }

  public unlock(): void {
    try {
      this.bindVoices();
      if (!this.ctx && typeof window !== 'undefined') {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AC) {
          this.ctx = new AC();
          this.noiseBuffer = this.createNoiseBuffer(this.ctx);
          this.sfxCompressor = this.ctx.createDynamicsCompressor();
          this.sfxCompressor.threshold.value = -14;
          this.sfxCompressor.knee.value = 18;
          this.sfxCompressor.ratio.value = 6;
          this.sfxCompressor.attack.value = 0.003;
          this.sfxCompressor.release.value = 0.16;
          this.sfxCompressor.connect(this.ctx.destination);

          this.sfxMaster = this.ctx.createGain();
          this.sfxMaster.gain.value = 1.05;
          this.sfxMaster.connect(this.sfxCompressor);

          this.bgmGain = this.ctx.createGain();
          this.bgmGain.gain.value = this.muted || !this.bgmEnabled ? 0 : 0.24;
          this.bgmGain.connect(this.sfxCompressor);
        }
      }
      if (this.ctx && shouldResumeAudioContext(this.ctx.state)) {
        this.ctx.resume().catch(() => {});
      }
      this.syncBgmLoop();
    } catch {
      // Ignore audio autoplay blocks inside Browser Source until user interacts
    }
  }

  public suspendForBackground(): void {
    this.announceLockUntil = 0;
    this.announceLockPriority = 0;
    this.announceSeqId += 1;
    if (this.speechTimer !== null) {
      window.clearTimeout(this.speechTimer);
      this.speechTimer = null;
    }
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  public resumeFromBackground(): void {
    if (this.ctx && shouldResumeAudioContext(this.ctx.state)) {
      this.ctx.resume().catch(() => {});
    }
    this.syncBgmLoop();
  }

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    this.updateBgmGain();
    if (nextMuted) {
      this.announceLockUntil = 0;
      this.announceLockPriority = 0;
      this.announceSeqId += 1;
      if (this.speechTimer !== null) {
        window.clearTimeout(this.speechTimer);
        this.speechTimer = null;
      }
    }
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
    if (!enabled) {
      this.announceLockUntil = 0;
      this.announceLockPriority = 0;
      this.announceSeqId += 1;
      if (this.speechTimer !== null) {
        window.clearTimeout(this.speechTimer);
        this.speechTimer = null;
      }
    }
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

  private duckBgm(durationMs = 1500, level = 0.28): void {
    if (typeof window === 'undefined' || !this.ctx || !this.bgmGain) return;
    this.bgmDuckMultiplier = Math.max(0.12, Math.min(1, level));
    this.updateBgmGain(0.045);
    if (this.bgmDuckTimer !== null) {
      window.clearTimeout(this.bgmDuckTimer);
    }
    this.bgmDuckTimer = window.setTimeout(() => {
      this.bgmDuckTimer = null;
      this.bgmDuckMultiplier = 1;
      this.updateBgmGain(0.24);
    }, Math.max(250, durationMs));
  }

  private updateBgmGain(timeConstant = 0.06): void {
    if (!this.ctx || !this.bgmGain) return;
    const base = this.bgmMode === 'boss' ? 0.3 : this.bgmIntensity === 2 ? 0.27 : 0.22;
    const target = this.muted || !this.bgmEnabled ? 0 : base * this.bgmDuckMultiplier;
    try {
      this.bgmGain.gain.setTargetAtTime(target, this.ctx.currentTime, timeConstant);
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
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  private canPlayTag(tag: string, cooldownMs: number): boolean {
    if (!this.canPlay()) return false;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.lastSfxAt[tag] || 0;
    if (shouldThrottleSfx(prev, nowMs, cooldownMs)) return false;
    this.lastSfxAt[tag] = nowMs;
    return true;
  }

  private tone(
    freq: number,
    type: OscillatorType,
    dur: number,
    vol: number,
    endFreq?: number,
    delay = 0,
  ): void {
    if (!this.canPlay() || !this.ctx || this.activeVoices >= this.maxTransientVoices) return;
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
      gain.connect(this.sfxMaster || this.ctx.destination);
      this.activeVoices += 1;
      osc.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
      };
      osc.start(now);
      osc.stop(now + dur + 0.01);
    } catch {
      // Safe no-op
    }
  }

  private noise(dur: number, vol: number, filterFreq: number, endFilterFreq?: number, delay = 0): void {
    if (!this.canPlay() || !this.ctx || !this.noiseBuffer || this.activeVoices >= this.maxTransientVoices) return;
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
      gain.connect(this.sfxMaster || this.ctx.destination);
      this.activeVoices += 1;
      src.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
      };
      src.start(now);
      src.stop(now + dur + 0.01);
    } catch {
      // Safe no-op
    }
  }

  public whoosh(): void {
    if (!this.canPlayTag('whoosh', 75)) return;
    const jitter = 0.92 + Math.random() * 0.16;
    this.noise(0.12, 0.065, 950 * jitter, 220 * jitter);
    this.tone(420 * jitter, 'triangle', 0.1, 0.036, 110 * jitter);
  }

  public slash(): void {
    if (!this.canPlayTag('slash', 70)) return;
    const jitter = 0.9 + Math.random() * 0.2;
    this.noise(0.095, 0.085, 2200 * jitter, 420 * jitter);
    this.tone(680 * jitter, 'sawtooth', 0.085, 0.048, 160 * jitter);
  }

  public vanish(): void {
    if (!this.canPlayTag('vanish', 90)) return;
    this.tone(1750, 'sine', 0.075, 0.068, 520);
    this.tone(920, 'triangle', 0.12, 0.052, 1950, 0.025);
    this.noise(0.08, 0.048, 2800, 900, 0.01);
  }

  public hit(crit: boolean, comboCount = 1, styleKey?: FighterStyleKey): void {
    if (!this.canPlayTag(crit ? 'hit_crit' : 'hit', crit ? 40 : 50)) return;
    const jitter = 0.92 + Math.random() * 0.16;
    const comboPitch = 1 + Math.min(8, Math.max(0, comboCount - 1)) * 0.035;
    if (crit) {
      // Heavy anime shockwave sub-punch + crisp transient crack
      this.tone(135 * jitter * comboPitch, 'sawtooth', 0.24, 0.135, 30);
      this.tone(78, 'sine', 0.36, 0.165, 22);
      this.noise(0.21, 0.135, 1650 * comboPitch, 150);
    } else {
      // Punchy bass body thud + fist crack
      this.tone(165 * jitter * comboPitch, 'sine', 0.12, 0.105, 34);
      this.tone(240 * jitter * comboPitch, 'sawtooth', 0.085, 0.062, 52);
      this.noise(0.075, 0.068, 1800 * jitter * comboPitch, 320);
    }

    if (styleKey === 'azure') {
      this.tone(1480 * jitter, 'triangle', 0.09, 0.032, 2320);
    } else if (styleKey === 'amber') {
      this.noise(0.06, 0.048, 3800, 1450);
      this.tone(1120 * jitter, 'square', 0.055, 0.024, 420);
    } else if (styleKey === 'solar' || styleKey === 'crimson') {
      this.noise(0.095, 0.05, 980, 340);
    } else if (styleKey === 'emerald') {
      this.noise(0.08, 0.042, 2400, 720);
    } else if (styleKey === 'violet') {
      this.tone(92, 'sine', 0.14, 0.052, 36);
    }
  }

  public flurryHit(): void {
    if (!this.canPlayTag('flurryHit', 55)) return;
    const jitter = 0.85 + Math.random() * 0.3;
    this.tone(210 * jitter, 'square', 0.055, 0.044, 58);
    this.tone(110 * jitter, 'sine', 0.065, 0.055, 38);
    this.noise(0.045, 0.05, 2100 * jitter, 520);
  }

  public kiBlast(): void {
    if (!this.canPlayTag('kiBlast', 60)) return;
    const jitter = 0.9 + Math.random() * 0.2;
    this.tone(860 * jitter, 'sawtooth', 0.11, 0.046, 210 * jitter);
    this.tone(1280 * jitter, 'sine', 0.07, 0.028, 360 * jitter);
  }

  public deflect(): void {
    if (!this.canPlayTag('deflect', 70)) return;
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
    this.duckBgm(950, 0.45);
    this.tone(175, 'sine', 0.22, 0.14, 42);
    this.tone(240, 'sine', 0.6, 0.085, 980);
    this.tone(120, 'sawtooth', 0.6, 0.075, 420);
    this.noise(0.55, 0.09, 320, 2600);
  }

  public beamRoar(): void {
    this.duckBgm(1200, 0.28);
    this.tone(108, 'sine', 0.72, 0.24, 28);
    this.tone(165, 'sawtooth', 0.7, 0.14, 52);
    this.tone(540, 'triangle', 0.52, 0.068, 170);
    this.noise(0.62, 0.16, 2200, 220);
  }

  public impactBoom(): void {
    this.tone(102, 'sawtooth', 0.42, 0.18, 22);
    this.tone(68, 'sine', 0.58, 0.25, 18);
    this.noise(0.42, 0.18, 1180, 95);
  }

  public finisherSlash(): void {
    this.noise(0.16, 0.18, 3800, 380);
    this.tone(1040, 'sawtooth', 0.18, 0.11, 130);
    this.tone(1820, 'sine', 0.13, 0.07, 580, 0.02);
  }

  public koSlowMoBoom(): void {
    // Dramatic bass-drop + vacuum hush + resonant anime ring for slow-motion KO finisher
    this.duckBgm(1800, 0.2);
    this.tone(118, 'sine', 0.92, 0.27, 18);
    this.tone(172, 'sawtooth', 0.52, 0.16, 24);
    this.tone(680, 'triangle', 0.36, 0.06, 210, 0.06);
    this.noise(0.62, 0.18, 1800, 80);
  }

  public ultimateCharge(styleKey: FighterStyleKey): void {
    this.duckBgm(1750, 0.28);
    // Vacuum implosion + rising dual power sweep
    this.tone(195, 'sine', 0.2, 0.18, 38);
    this.tone(130, 'sawtooth', 0.72, 0.095, 760, 0.04);
    this.tone(195, 'triangle', 0.72, 0.085, 1140, 0.05);
    this.noise(0.68, 0.11, 280, 3400, 0.04);

    if (styleKey === 'amber') {
      this.noise(0.14, 0.11, 4600, 1400, 0.14);
      this.tone(1480, 'square', 0.12, 0.05, 620, 0.28);
    } else if (styleKey === 'azure') {
      this.tone(880, 'sine', 0.35, 0.07, 1760, 0.18);
      this.tone(1318.5, 'triangle', 0.32, 0.055, 2093, 0.32);
    } else if (styleKey === 'violet') {
      this.tone(72, 'sine', 0.74, 0.2, 34, 0.04);
      this.tone(311.13, 'sawtooth', 0.55, 0.065, 155.56, 0.16);
    } else if (styleKey === 'emerald') {
      this.noise(0.55, 0.09, 900, 2900, 0.1);
      this.tone(523.25, 'triangle', 0.45, 0.06, 1046.5, 0.2);
    } else {
      // solar / crimson plasma gather
      this.tone(98, 'sawtooth', 0.6, 0.11, 392, 0.12);
    }
  }

  public ultimateFire(styleKey: FighterStyleKey): void {
    this.duckBgm(1350, 0.22);
    // Thunderous beam release + fifth harmonic roar
    this.tone(118, 'sine', 0.85, 0.28, 24);
    this.tone(240, 'sawtooth', 0.8, 0.16, 58);
    this.tone(360, 'sawtooth', 0.68, 0.1, 86, 0.015);
    this.noise(0.76, 0.2, 2800, 240);

    if (styleKey === 'amber') {
      this.noise(0.22, 0.16, 4800, 900, 0.02);
      this.tone(1320, 'square', 0.26, 0.075, 220, 0.02);
    } else if (styleKey === 'violet') {
      this.tone(64, 'sine', 0.9, 0.26, 20, 0.02);
      this.tone(440, 'triangle', 0.58, 0.08, 110, 0.04);
    } else if (styleKey === 'azure') {
      this.tone(1046.5, 'triangle', 0.42, 0.08, 392, 0.02);
    }
  }

  public ultimateImpact(styleKey: FighterStyleKey): void {
    this.duckBgm(1200, 0.2);
    // Deep seismic detonation + crisp shockwave crack
    this.tone(76, 'sine', 0.78, 0.3, 16);
    this.tone(168, 'sawtooth', 0.48, 0.19, 26);
    this.noise(0.54, 0.22, 3400, 140);
    this.tone(480, 'triangle', 0.28, 0.075, 110, 0.03);

    if (styleKey === 'amber') {
      this.noise(0.18, 0.15, 4400, 820, 0.05);
    } else if (styleKey === 'azure') {
      this.tone(1567.98, 'sine', 0.34, 0.06, 880, 0.06);
    } else if (styleKey === 'violet') {
      this.tone(54, 'sine', 0.75, 0.24, 18, 0.05);
    }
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
    if (!this.canPlayTag('orbPickup', 85)) return;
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

  public arenaEventAlert(): void {
    this.tone(660, 'triangle', 0.14, 0.08, 880);
    this.tone(880, 'triangle', 0.18, 0.08, 1174, 0.1);
  }

  public meteorImpact(): void {
    if (!this.canPlayTag('meteorImpact', 95)) return;
    const jitter = 0.88 + Math.random() * 0.24;
    this.tone(82 * jitter, 'sawtooth', 0.28, 0.12, 24);
    this.tone(54 * jitter, 'sine', 0.32, 0.14, 18);
    this.noise(0.24, 0.12, 760, 120);
  }

  public kingSlayerSfx(): void {
    this.tone(523.25, 'triangle', 0.14, 0.085, 659.25);
    this.tone(783.99, 'triangle', 0.16, 0.09, 1046.5, 0.09);
    this.tone(1318.5, 'sine', 0.34, 0.095, 1318.5, 0.18);
  }

  public playElementStinger(styleKey: FighterStyleKey): void {
    if (!this.canPlayTag(`el_${styleKey}`, 240)) return;
    switch (styleKey) {
      case 'solar':
        this.noise(0.18, 0.08, 1200, 320);
        this.tone(392, 'sawtooth', 0.16, 0.055, 784);
        break;
      case 'azure':
        this.tone(1046.5, 'triangle', 0.18, 0.055, 1760);
        this.tone(1567.98, 'sine', 0.22, 0.045, 2093, 0.05);
        break;
      case 'amber':
        this.noise(0.09, 0.08, 4200, 1200);
        this.tone(1320, 'square', 0.12, 0.038, 440);
        this.tone(880, 'sawtooth', 0.14, 0.032, 1760, 0.04);
        break;
      case 'emerald':
        this.noise(0.2, 0.065, 2600, 740);
        this.tone(587.33, 'sine', 0.18, 0.05, 880);
        break;
      case 'crimson':
        this.tone(110, 'sawtooth', 0.26, 0.085, 55);
        this.noise(0.22, 0.09, 680, 140);
        break;
      case 'violet':
        this.tone(246.94, 'sine', 0.28, 0.06, 98);
        this.tone(493.88, 'triangle', 0.24, 0.04, 185, 0.03);
        break;
    }
  }

  public reactionBurst(): void {
    if (!this.canPlayTag('reaction_burst', 260)) return;
    this.tone(196, 'sawtooth', 0.24, 0.08, 784);
    this.tone(523.25, 'triangle', 0.28, 0.075, 1046.5, 0.04);
    this.noise(0.22, 0.11, 2200, 260);
  }

  public teamRushSfx(): void {
    if (!this.canPlayTag('team_rush', 400)) return;
    this.tone(440, 'triangle', 0.11, 0.07, 554.37);
    this.tone(554.37, 'triangle', 0.12, 0.075, 659.25, 0.08);
    this.tone(659.25, 'sine', 0.24, 0.08, 880, 0.16);
  }

  public announce(cue: AnnouncerCue, label?: string): void {
    if (this.muted || !this.announcerEnabled) return;

    const now = Date.now();
    const priority = getAnnouncerPriority(cue);
    if (priority === 1) {
      const moveCooldownMs = cue === 'ultimate' || cue === 'super' ? 2800 : 1800;
      const lastMoveAt = this.lastMoveAnnounceAt[cue] || 0;
      if (now - lastMoveAt < moveCooldownMs) {
        return;
      }
      this.lastMoveAnnounceAt[cue] = now;
    }
    if (now < this.announceLockUntil && priority < this.announceLockPriority) {
      return;
    }
    this.announceLockPriority = priority;
    this.announceLockUntil = now + (priority >= 3 ? 2300 : priority === 2 ? 1800 : 1150);

    const duckMs = resolveAnnouncerDuckDurationMs(cue);
    this.duckBgm(duckMs, priority >= 3 ? 0.2 : 0.28);

    // Trigger accompanying dramatic WebAudio chime/stinger (Ultimate & Beam Clash use phase-synced SFX in engine)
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
    }

    // Client-side Web Speech Synthesis (race-free cancel + speak scheduling for Windows 11 / Chromium)
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        this.bindVoices();
        const synth = window.speechSynthesis;
        const wasSpeaking = Boolean(synth.speaking || synth.pending);
        const seqId = ++this.announceSeqId;
        if (this.speechTimer !== null) {
          window.clearTimeout(this.speechTimer);
          this.speechTimer = null;
        }
        if (wasSpeaking) {
          synth.cancel();
        }
        const delayMs = computeSpeechDelayMs(wasSpeaking);
        const speakNow = () => {
          if (this.muted || !this.announcerEnabled || this.announceSeqId !== seqId) return;
          try {
            if (synth.paused) {
              synth.resume();
            }
            const text = formatAnnouncerLine(cue, label);
            const utter = new SpeechSynthesisUtterance(text);
            utter.pitch = cue === 'ko' ? 1.08 : 1.12;
            utter.rate = cue === 'ko' ? 1.04 : 1.12;
            utter.volume = 1.0;

            const voices = this.cachedVoices.length > 0 ? this.cachedVoices : synth.getVoices();
            const preferred =
              voices.find(
                (v) =>
                  v.lang.toLowerCase().startsWith('en') &&
                  /natural|aria|guy|jenny|samantha|google/i.test(v.name),
              ) ||
              voices.find((v) => v.lang.toLowerCase().startsWith('en-us')) ||
              voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
              voices[0];
            if (preferred) {
              utter.voice = preferred;
              utter.lang = preferred.lang;
            } else {
              utter.lang = 'en-US';
            }

            const clearLock = () => {
              if (this.announceSeqId === seqId) {
                this.announceLockPriority = 0;
                this.announceLockUntil = 0;
              }
            };
            utter.onend = clearLock;
            utter.onerror = clearLock;
            synth.speak(utter);
          } catch {
            // Safe fallback if speech synthesis is restricted
          }
        };

        if (delayMs > 0) {
          this.speechTimer = window.setTimeout(() => {
            this.speechTimer = null;
            speakNow();
          }, delayMs);
        } else {
          speakNow();
        }
      } catch {
        // Safe fallback if speech synthesis is restricted
      }
    }
  }
}

export const AudioFX = new AnimeAudioFX();
