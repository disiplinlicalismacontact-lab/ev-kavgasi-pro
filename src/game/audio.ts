export class SoundFX {
  private ctx: AudioContext | null = null;
  private muted = false;

  public unlock(): void {
    if (this.muted) return;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(m: boolean): void {
    this.muted = m;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private tone(
    f1: number,
    f2: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    delay = 0
  ): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(25, f1), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, f2), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private noise(dur: number, freq: number, vol: number, q = 1): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = freq;
    flt.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(ctx.destination);
    src.start();
  }

  public playUiClick(): void {
    this.tone(560, 780, 0.06, 'triangle', 0.11);
  }

  public playShopBuy(): void {
    this.tone(523, 784, 0.1, 'triangle', 0.16);
    this.tone(784, 1046, 0.16, 'sine', 0.18, 0.07);
  }

  public playPickup(): void {
    this.tone(310, 620, 0.1, 'sine', 0.16);
  }

  public playLiftDenied(): void {
    this.tone(170, 95, 0.16, 'sawtooth', 0.15);
    this.tone(130, 80, 0.16, 'square', 0.1, 0.08);
  }

  public playThrow(heavy = false): void {
    this.noise(heavy ? 0.22 : 0.14, heavy ? 420 : 880, heavy ? 0.22 : 0.15, 0.8);
    this.tone(heavy ? 220 : 410, heavy ? 85 : 170, 0.16, 'triangle', 0.15);
  }

  public playKick(): void {
    this.noise(0.14, 520, 0.26, 0.7);
    this.tone(190, 58, 0.14, 'sine', 0.25);
  }

  public playPistolShot(gold = false): void {
    this.noise(0.14, gold ? 2200 : 1700, 0.3, 0.9);
    this.tone(gold ? 920 : 720, 140, 0.12, 'sawtooth', 0.2);
  }

  public playArmorBreak(): void {
    this.noise(0.24, 2800, 0.3, 1.4);
    this.tone(1100, 320, 0.22, 'square', 0.16);
  }

  public playHpHit(heavy = false): void {
    this.tone(heavy ? 140 : 210, 48, 0.2, 'sine', 0.28);
    this.noise(0.18, 950, 0.24, 1.0);
  }

  public playPropShatter(): void {
    this.noise(0.26, 1800, 0.28, 1.2);
    this.tone(420, 120, 0.18, 'sawtooth', 0.12);
  }

  public playDoorOpenTeleport(): void {
    this.tone(240, 880, 0.55, 'sine', 0.2);
    this.tone(480, 1420, 0.6, 'triangle', 0.16, 0.12);
    this.noise(0.65, 1100, 0.15, 0.6);
  }

  public playMedkitHeal(): void {
    this.tone(523, 659, 0.1, 'sine', 0.16);
    this.tone(659, 784, 0.1, 'sine', 0.16, 0.08);
    this.tone(784, 1046, 0.18, 'triangle', 0.18, 0.16);
  }

  public playTauntPop(): void {
    this.tone(440, 620, 0.08, 'triangle', 0.12);
  }

  public playDash(): void {
    this.noise(0.15, 1200, 0.16, 0.7);
  }

  public playJump(): void {
    this.tone(240, 520, 0.13, 'sine', 0.14);
  }

  public playRoomWin(): void {
    this.tone(523, 523, 0.11, 'triangle', 0.18, 0);
    this.tone(659, 659, 0.11, 'triangle', 0.18, 0.09);
    this.tone(784, 784, 0.11, 'triangle', 0.18, 0.18);
    this.tone(1046, 1046, 0.3, 'sine', 0.2, 0.27);
  }

  public playBossLaugh(): void {
    this.tone(160, 110, 0.14, 'sawtooth', 0.14, 0);
    this.tone(145, 95, 0.14, 'sawtooth', 0.14, 0.16);
    this.tone(130, 75, 0.22, 'sawtooth', 0.16, 0.32);
  }
}
