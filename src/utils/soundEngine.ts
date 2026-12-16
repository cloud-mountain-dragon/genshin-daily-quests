/**
 * Web Audio API 零依赖程序化合成音效引擎
 * 严格配置平滑 ADSR 指数衰减包络，支持 iOS/Android 首次交互自动唤醒
 */

const SOUND_STORAGE_KEY = 'genshin_daily_sound_enabled';

class GenshinSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private wishBusGain: GainNode | null = null;
  private activeWishNodes: AudioNode[] = [];
  private enabled: boolean = true;
  private noiseBuffer: AudioBuffer | null = null;
  private unlockAttached = false;

  constructor() {
    try {
      const saved = localStorage.getItem(SOUND_STORAGE_KEY);
      if (saved !== null) {
        this.enabled = saved === 'true';
      }
    } catch {
      this.enabled = true;
    }
    this.attachAutoUnlock();
  }

  private attachAutoUnlock() {
    if (this.unlockAttached || typeof window === 'undefined') return;
    this.unlockAttached = true;
    const unlock = () => {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.85 : 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const duration = 2.0;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    try {
      localStorage.setItem(SOUND_STORAGE_KEY, String(next));
    } catch {
      // ignore
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(next ? 0.85 : 0, now, 0.02);
    }
  }

  public toggle(): boolean {
    const next = !this.enabled;
    this.setEnabled(next);
    if (next) {
      this.playClick();
    }
    return next;
  }

  private createWishBus(ctx: AudioContext): GainNode {
    this.fadeOutWishSounds(0.05);
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(1.0, ctx.currentTime);
    bus.connect(this.masterGain!);
    this.wishBusGain = bus;
    this.activeWishNodes = [];
    return bus;
  }

  private getOrCreateWishBus(ctx: AudioContext): GainNode {
    if (this.wishBusGain) {
      return this.wishBusGain;
    }
    return this.createWishBus(ctx);
  }

  public fadeOutWishSounds(fadeSeconds = 0.14): void {
    const ctx = this.ctx;
    const bus = this.wishBusGain;
    const nodes = [...this.activeWishNodes];
    this.wishBusGain = null;
    this.activeWishNodes = [];
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    try {
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(Math.max(0.001, bus.gain.value), now);
      bus.gain.exponentialRampToValueAtTime(0.0001, now + fadeSeconds);
    } catch {
      // ignore
    }
    window.setTimeout(() => {
      nodes.forEach((n) => {
        try {
          if ('stop' in n && typeof (n as OscillatorNode).stop === 'function') {
            (n as OscillatorNode).stop();
          }
          n.disconnect();
        } catch {
          // already stopped
        }
      });
      try {
        bus.disconnect();
      } catch {
        // ignore
      }
    }, Math.ceil((fadeSeconds + 0.05) * 1000));
  }

  /**
   * 1. 通用按钮点击：正弦波 900Hz 快速上滑至 1350Hz，持续约 45ms
   */
  public playClick(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(900, now);
    osc.frequency.exponentialRampToValueAtTime(1350, now + 0.045);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.052);
  }

  /**
   * 2A. 任务勾选（委托完成）：C5 -> E5 -> G5，间隔 55ms，正弦 + 柔和三角波泛音，尾音 250ms
   */
  public playTaskComplete(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.055;
      const sine = ctx.createOscillator();
      const tri = ctx.createOscillator();
      const gain = ctx.createGain();
      const triGain = ctx.createGain();

      sine.type = 'sine';
      sine.frequency.setValueAtTime(freq, start);

      tri.type = 'triangle';
      tri.frequency.setValueAtTime(freq * 2, start);
      triGain.gain.setValueAtTime(0.16, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.26);

      sine.connect(gain);
      tri.connect(triGain);
      triGain.connect(gain);
      gain.connect(this.masterGain!);

      sine.start(start);
      tri.start(start);
      sine.stop(start + 0.28);
      tri.stop(start + 0.28);
    });
  }

  /**
   * 2B. 任务取消勾选：柔和下行双音 G4 -> E4
   */
  public playTaskUncheck(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const notes = [392.0, 329.63]; // G4, E4
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.13, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.19);

      osc.connect(gain);
      gain.connect(this.masterGain!);

      osc.start(start);
      osc.stop(start + 0.21);
    });
  }

  /**
   * 3. 探索派遣完成（番茄钟结束提示）：温暖竖琴/号角琶音 F4 -> A4 -> C5 -> F5，间隔 110ms，持续约 1.1s
   */
  public playDispatchComplete(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const notes = [349.23, 440.0, 523.25, 698.46]; // F4, A4, C5, F5
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.11;
      const tail = idx === notes.length - 1 ? 0.78 : 0.48;

      const tri = ctx.createOscillator();
      const sine = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      tri.type = 'triangle';
      tri.frequency.setValueAtTime(freq, start);

      sine.type = 'sine';
      sine.frequency.setValueAtTime(freq, start);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2200, start);
      lp.frequency.exponentialRampToValueAtTime(900, start + tail);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + tail);

      tri.connect(lp);
      sine.connect(lp);
      lp.connect(gain);
      gain.connect(this.masterGain!);

      tri.start(start);
      sine.start(start);
      tri.stop(start + tail + 0.03);
      sine.stop(start + tail + 0.03);
    });
  }

  /**
   * 4. 领取原石（全清奖励 / 派遣领奖 / 星辉兑换）：E6, B6, E7, G#7 错开 35ms，高通滤波润色，衰减 450ms
   */
  public playPrimogemReward(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const notes = [1318.51, 1975.53, 2637.02, 3322.44]; // E6, B6, E7, G#7
    const now = ctx.currentTime;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(950, now);
    hp.connect(this.masterGain);

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.035;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      const overGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 1.5, start);
      overGain.gain.setValueAtTime(0.08, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);

      osc.connect(gain);
      overtone.connect(overGain);
      overGain.connect(gain);
      gain.connect(hp);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + 0.47);
      overtone.stop(start + 0.47);
    });
  }

  /**
   * 5. 祈愿流星划过（蓄力拖尾）：白噪声带通扫频 300Hz -> 2600Hz + 低频正弦滑音（~1.2s）
   */
  public playWishMeteor(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const bus = this.createWishBus(ctx);
    const now = ctx.currentTime;
    const dur = 1.22;

    // White noise swoosh
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.Q.setValueAtTime(2.6, now);
    bandpass.frequency.setValueAtTime(300, now);
    bandpass.frequency.exponentialRampToValueAtTime(2600, now + dur);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.24, now + 0.35);
    noiseGain.gain.linearRampToValueAtTime(0.32, now + dur - 0.12);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    noise.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(bus);

    // Rising low-mid sine glide
    const sine = ctx.createOscillator();
    sine.type = 'sine';
    sine.frequency.setValueAtTime(115, now);
    sine.frequency.exponentialRampToValueAtTime(540, now + dur);

    const sineGain = ctx.createGain();
    sineGain.gain.setValueAtTime(0.0001, now);
    sineGain.gain.linearRampToValueAtTime(0.16, now + 0.45);
    sineGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    sine.connect(sineGain);
    sineGain.connect(bus);

    noise.start(now);
    sine.start(now);
    noise.stop(now + dur + 0.02);
    sine.stop(now + dur + 0.02);

    this.activeWishNodes.push(noise, sine);
  }

  /**
   * 6. 三星蓝光爆开：A5 清脆风铃声 + 轻微高频泛音，衰减 400ms
   */
  public playWishReveal3(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const bus = this.getOrCreateWishBus(ctx);
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const gain = ctx.createGain();
    const harmGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now); // A5

    harm.type = 'sine';
    harm.frequency.setValueAtTime(1760, now);
    harmGain.gain.setValueAtTime(0.22, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    osc.connect(gain);
    harm.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(bus);

    osc.start(now);
    harm.start(now);
    osc.stop(now + 0.44);
    harm.stop(now + 0.44);

    this.activeWishNodes.push(osc, harm);
  }

  /**
   * 7. 四星紫光爆开：A4 + C#5 + E5 + A5 紫晶和弦 + 短促高频白噪声闪光（~0.8s）
   */
  public playWishReveal4(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const bus = this.getOrCreateWishBus(ctx);
    const now = ctx.currentTime;
    const chord = [440.0, 554.37, 659.25, 880.0]; // A4, C#5, E5, A5

    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const tri = ctx.createOscillator();
      const gain = ctx.createGain();
      const triGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      tri.type = 'triangle';
      tri.frequency.setValueAtTime(freq * 2, now);
      triGain.gain.setValueAtTime(0.12, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.14 - i * 0.01, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.82);

      osc.connect(gain);
      tri.connect(triGain);
      triGain.connect(gain);
      gain.connect(bus);

      osc.start(now);
      tri.start(now);
      osc.stop(now + 0.85);
      tri.stop(now + 0.85);
      this.activeWishNodes.push(osc, tri);
    });

    // High-frequency sparkle burst
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(3200, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.18, now + 0.015);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(bus);

    noise.start(now);
    noise.stop(now + 0.3);
    this.activeWishNodes.push(noise);
  }

  /**
   * 8. 五星金光爆开：C4 + G4 + C5 + E5 + G5 辉煌大调和弦托底 + B5 -> D6 -> G6 风铃琶音 + 宽频光芒爆发（~1.6s）
   */
  public playWishReveal5(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const bus = this.getOrCreateWishBus(ctx);
    const now = ctx.currentTime;

    // Warm grand major chord foundation
    const foundation = [261.63, 392.0, 523.25, 659.25, 783.99]; // C4, G4, C5, E5, G5
    foundation.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const tri = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      tri.type = 'triangle';
      tri.frequency.setValueAtTime(freq, now);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3400, now);
      lp.frequency.exponentialRampToValueAtTime(1100, now + 1.55);

      const amp = idx === 0 ? 0.16 : 0.11;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);

      osc.connect(lp);
      tri.connect(lp);
      lp.connect(gain);
      gain.connect(bus);

      osc.start(now);
      tri.start(now);
      osc.stop(now + 1.64);
      tri.stop(now + 1.64);
      this.activeWishNodes.push(osc, tri);
    });

    // Radiant chime arpeggio: B5 -> D6 -> G6
    const chimes = [987.77, 1174.66, 1567.98, 2093.0];
    chimes.forEach((freq, idx) => {
      const start = now + 0.08 + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.15, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);

      osc.connect(gain);
      gain.connect(bus);

      osc.start(start);
      osc.stop(start + 0.94);
      this.activeWishNodes.push(osc);
    });

    // Wideband golden light burst
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(0.7, now);
    bp.frequency.setValueAtTime(2800, now);
    bp.frequency.exponentialRampToValueAtTime(900, now + 0.85);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.26, now + 0.02);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(bus);

    noise.start(now);
    noise.stop(now + 0.94);
    this.activeWishNodes.push(noise);
  }
}

export const soundEngine = new GenshinSoundEngine();
