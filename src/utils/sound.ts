class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  // Ambient BGM state (Noir Tavern / High-Stakes Lounge soundtrack)
  private bgmGain: GainNode | null = null;
  private bgmNodes: AudioNode[] = [];
  private bgmOscillators: OscillatorNode[] = [];
  private bgmStepTimer: number | null = null;
  private bgmStepIndex = 0;
  private bgmActive = false;

  private getContext(allowCreate = true): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx && allowCreate) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended' && !this.muted) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getSfxContext(): AudioContext | null {
    if (this.muted) return null;
    return this.getContext(true);
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    const ctx = this.getContext(false);
    if (ctx && this.bgmGain) {
      const now = ctx.currentTime;
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setTargetAtTime(muted ? 0 : 0.085, now, 0.08);
    }
    if (!muted) {
      this.ensureBgm();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  // Atmospheric late-night underground lounge soundtrack (Dm9 -> Bbmaj7 -> Gm9 -> A7)
  public ensureBgm() {
    if (this.muted || this.bgmActive) return;
    const ctx = this.getContext(true);
    if (!ctx) return;

    try {
      const now = ctx.currentTime;

      // Master BGM bus with gentle warm compression/lowpass
      const master = ctx.createGain();
      master.gain.setValueAtTime(0, now);
      master.gain.linearRampToValueAtTime(this.muted ? 0 : 0.085, now + 1.4);

      const warmthFilter = ctx.createBiquadFilter();
      warmthFilter.type = 'lowpass';
      warmthFilter.frequency.setValueAtTime(3400, now);
      warmthFilter.Q.setValueAtTime(0.6, now);

      warmthFilter.connect(master);
      master.connect(ctx.destination);

      // Spacious dark-room echo bus (380ms dotted echo)
      const delay = ctx.createDelay(1.0);
      delay.delayTime.setValueAtTime(0.38, now);
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.setValueAtTime(1150, now);
      const delayFeedback = ctx.createGain();
      delayFeedback.gain.setValueAtTime(0.34, now);
      const delayWet = ctx.createGain();
      delayWet.gain.setValueAtTime(0.42, now);

      delay.connect(delayFilter);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(delay);
      delayFilter.connect(delayWet);
      delayWet.connect(warmthFilter);

      // Lush evolving 3-voice analog pad
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(360, now);
      padFilter.Q.setValueAtTime(1.1, now);

      const padLfo = ctx.createOscillator();
      padLfo.type = 'sine';
      padLfo.frequency.setValueAtTime(0.14, now);
      const padLfoGain = ctx.createGain();
      padLfoGain.gain.setValueAtTime(135, now);
      padLfo.connect(padLfoGain);
      padLfoGain.connect(padFilter.frequency);

      const padGain = ctx.createGain();
      padGain.gain.setValueAtTime(0.24, now);

      const padSend = ctx.createGain();
      padSend.gain.setValueAtTime(0.3, now);

      const padOscA = ctx.createOscillator();
      padOscA.type = 'triangle';
      padOscA.frequency.setValueAtTime(146.83, now); // D3

      const padOscB = ctx.createOscillator();
      padOscB.type = 'sine';
      padOscB.detune.setValueAtTime(6, now);
      padOscB.frequency.setValueAtTime(220.0, now); // A3

      const padOscC = ctx.createOscillator();
      padOscC.type = 'sine';
      padOscC.detune.setValueAtTime(-5, now);
      padOscC.frequency.setValueAtTime(261.63, now); // C4

      padOscA.connect(padFilter);
      padOscB.connect(padFilter);
      padOscC.connect(padFilter);
      padFilter.connect(padGain);
      padGain.connect(warmthFilter);
      padGain.connect(padSend);
      padSend.connect(delay);

      padOscA.start(now);
      padOscB.start(now);
      padOscC.start(now);
      padLfo.start(now);

      this.bgmGain = master;
      this.bgmOscillators = [padOscA, padOscB, padOscC, padLfo];
      this.bgmNodes = [
        master,
        warmthFilter,
        delay,
        delayFilter,
        delayFeedback,
        delayWet,
        padFilter,
        padLfoGain,
        padGain,
        padSend,
      ];
      this.bgmStepIndex = 0;
      this.bgmActive = true;

      // 4-bar noir progression: Dm9 -> Bbmaj7 -> Gm9 -> A7
      const bars = [
        {
          bass: [73.42, 110.0], // D2 -> A2
          pad: [146.83, 220.0, 261.63], // D3, A3, C4
          arp: [293.66, 349.23, 440.0, 523.25, 659.25, 523.25, 440.0, 349.23],
        },
        {
          bass: [58.27, 87.31], // Bb1 -> F2
          pad: [116.54, 174.61, 220.0], // Bb2, F3, A3
          arp: [233.08, 293.66, 349.23, 440.0, 587.33, 440.0, 349.23, 293.66],
        },
        {
          bass: [49.0, 73.42], // G1 -> D2
          pad: [98.0, 174.61, 233.08], // G2, F3, Bb3 (Gm7)
          arp: [233.08, 293.66, 349.23, 440.0, 587.33, 440.0, 349.23, 293.66],
        },
        {
          bass: [55.0, 82.41], // A1 -> E2
          pad: [110.0, 164.81, 196.0], // A2, E3, G3
          arp: [220.0, 329.63, 392.0, 440.0, 554.37, 440.0, 329.63, 277.18],
        },
      ];

      // Prebuild tiny brushed-shaker noise buffer for classy tavern pulse
      const brushSize = Math.floor(ctx.sampleRate * 0.06);
      const brushBuf = ctx.createBuffer(1, brushSize, ctx.sampleRate);
      const brushData = brushBuf.getChannelData(0);
      for (let i = 0; i < brushSize; i++) {
        brushData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.015));
      }

      const playRhodesNote = (freq: number, t: number, vel: number) => {
        const oscMain = ctx.createOscillator();
        const oscOver = ctx.createOscillator();
        const env = ctx.createGain();
        const overGain = ctx.createGain();

        oscMain.type = 'sine';
        oscMain.frequency.setValueAtTime(freq, t);

        oscOver.type = 'triangle';
        oscOver.frequency.setValueAtTime(freq * 2, t);
        overGain.gain.setValueAtTime(0.16, t);
        overGain.gain.exponentialRampToValueAtTime(0.01, t + 0.22);

        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(vel, t + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0008, t + 1.35);

        oscMain.connect(env);
        oscOver.connect(overGain);
        overGain.connect(env);
        env.connect(warmthFilter);
        env.connect(delay);

        oscMain.start(t);
        oscOver.start(t);
        oscMain.stop(t + 1.4);
        oscOver.stop(t + 1.4);
      };

      const playBassNote = (freq: number, t: number, dur: number, vel: number) => {
        const osc = ctx.createOscillator();
        const f = ctx.createBiquadFilter();
        const env = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);

        f.type = 'lowpass';
        f.frequency.setValueAtTime(280, t);
        f.frequency.exponentialRampToValueAtTime(110, t + dur);

        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(vel, t + 0.025);
        env.gain.exponentialRampToValueAtTime(0.001, t + dur);

        osc.connect(f);
        f.connect(env);
        env.connect(warmthFilter);

        osc.start(t);
        osc.stop(t + dur + 0.05);
      };

      const playBrushTap = (t: number, vel: number) => {
        const src = ctx.createBufferSource();
        src.buffer = brushBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(3200, t);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(6200, t);
        const env = ctx.createGain();
        env.gain.setValueAtTime(vel, t);
        env.gain.exponentialRampToValueAtTime(0.001, t + 0.055);

        src.connect(hp);
        hp.connect(lp);
        lp.connect(env);
        env.connect(warmthFilter);
        src.start(t);
      };

      const runStep = () => {
        if (!this.bgmActive || this.muted || !this.ctx || this.ctx.state !== 'running') return;
        const t = this.ctx.currentTime + 0.02;
        const barIdx = Math.floor(this.bgmStepIndex / 8) % bars.length;
        const stepInBar = this.bgmStepIndex % 8;
        const bar = bars[barIdx];

        // Smoothly glide pad harmony on each new bar
        if (stepInBar === 0) {
          padOscA.frequency.setTargetAtTime(bar.pad[0], t, 0.35);
          padOscB.frequency.setTargetAtTime(bar.pad[1], t, 0.35);
          padOscC.frequency.setTargetAtTime(bar.pad[2], t, 0.35);
        }

        // Deep moody bass pulse on beat 1 & turnaround beat 3.5
        if (stepInBar === 0) {
          playBassNote(bar.bass[0], t, 1.4, 0.38);
        } else if (stepInBar === 5) {
          playBassNote(bar.bass[1], t, 0.75, 0.24);
        }

        // Expressive Rhodes arpeggio with breathing space
        if (stepInBar === 0 || stepInBar === 2 || stepInBar === 4 || stepInBar === 5 || stepInBar === 7) {
          const vel = stepInBar === 0 ? 0.16 : stepInBar === 4 ? 0.13 : 0.095;
          playRhodesNote(bar.arp[stepInBar], t, vel);
        }

        // Whisper-soft jazz brush groove on backbeats
        if (stepInBar === 2 || stepInBar === 6) {
          playBrushTap(t, 0.032);
        }

        this.bgmStepIndex = (this.bgmStepIndex + 1) % 32;
      };

      // Trigger first bar gently and continue on 420ms eighth-note clock
      runStep();
      this.bgmStepTimer = window.setInterval(runStep, 420);
    } catch {
      // Ignore if AudioContext blocked prior to user gesture
    }
  }

  public stopBgm() {
    if (this.bgmStepTimer !== null) {
      window.clearInterval(this.bgmStepTimer);
      this.bgmStepTimer = null;
    }
    for (const osc of this.bgmOscillators) {
      try {
        osc.stop();
      } catch {
        // ignore
      }
      try {
        osc.disconnect();
      } catch {
        // ignore
      }
    }
    for (const node of this.bgmNodes) {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.bgmOscillators = [];
    this.bgmNodes = [];
    this.bgmGain = null;
    this.bgmStepIndex = 0;
    this.bgmActive = false;
  }

  // Realistic 2-stage shotgun shell loading + pump-action clack
  public playLoadShell(index = 0) {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Shell brass slide click
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(380 + index * 32, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.065);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);

    // 2. Metallic steel breech snap
    const snap = ctx.createOscillator();
    const snapGain = ctx.createGain();
    snap.type = 'square';
    snap.frequency.setValueAtTime(1100, now + 0.045);
    snap.frequency.exponentialRampToValueAtTime(420, now + 0.08);
    snapGain.gain.setValueAtTime(0.06, now + 0.045);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    snap.connect(snapGain);
    snapGain.connect(ctx.destination);
    snap.start(now + 0.045);
    snap.stop(now + 0.095);
  }

  // Heavy layered 12-gauge shotgun blast
  public playLiveShot(overcharged = false) {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Punchy sub-bass chest thump
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(overcharged ? 195 : 155, now);
    osc.frequency.exponentialRampToValueAtTime(26, now + (overcharged ? 0.42 : 0.32));
    gain.gain.setValueAtTime(overcharged ? 0.46 : 0.36, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (overcharged ? 0.44 : 0.34));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);

    // Explosive broadband powder blast + room tail
    const dur = overcharged ? 0.38 : 0.28;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * (overcharged ? 0.085 : 0.065)));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(overcharged ? 3200 : 2300, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + dur);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(overcharged ? 0.48 : 0.38, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
  }

  // Crisp dry-fire metallic "tạch!" click
  public playBlankClick() {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1450, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.032);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);

    // Tiny hammer latch resonance
    const hammer = ctx.createOscillator();
    const hGain = ctx.createGain();
    hammer.type = 'triangle';
    hammer.frequency.setValueAtTime(620, now + 0.025);
    hammer.frequency.exponentialRampToValueAtTime(240, now + 0.06);
    hGain.gain.setValueAtTime(0.09, now + 0.025);
    hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    hammer.connect(hGain);
    hGain.connect(ctx.destination);
    hammer.start(now + 0.025);
    hammer.stop(now + 0.07);
  }

  // Realistic 3-bounce brass shell casing clinking onto tabletop
  public playShellBounce() {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bounces = [
      { delay: 0.06, vol: 0.11, pitch: 2350 },
      { delay: 0.23, vol: 0.075, pitch: 2520 },
      { delay: 0.34, vol: 0.045, pitch: 2680 },
    ];
    bounces.forEach((b) => {
      const t = now + b.delay;
      [b.pitch, b.pitch * 1.54].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.94, t + 0.065);
        gain.gain.setValueAtTime(idx === 0 ? b.vol : b.vol * 0.55, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.08);
      });
    });
  }

  // Heavy shockwave pressure boom for All-In / Overcharge critical hits
  public playShockwaveImpact() {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(115, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.52);
    subGain.gain.setValueAtTime(0.42, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.56);
  }

  // Crisp metallic gold coin reward chime
  public playCoinReward() {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1318.51, 1760.0, 2093.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.14, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.25);
    });
  }

  public playMagnifier() {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.14, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.22);
    });
  }

  public playOvercharge() {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.24);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playHandcuffs() {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1200, 1650].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.18, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.1);
    });
  }

  public playEject() {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.18);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playHeal() {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.13, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.2);
    });
  }

  public playVictory() {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.1);
      gain.gain.setValueAtTime(0.18, now + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.1);
      osc.stop(now + i * 0.1 + 0.35);
    });
  }

  public playDefeat() {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [293.66, 261.63, 220, 174.61].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.12, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.32);
    });
  }

  // Intense panic double-thump heartbeat for final 3 seconds
  public playHeartbeat(intensity = 1) {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = Math.min(0.46, 0.24 + intensity * 0.08);
    [0, 0.14].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 84 : 68, now + offset);
      osc.frequency.exponentialRampToValueAtTime(34, now + offset + 0.13);
      gain.gain.setValueAtTime(idx === 0 ? vol : vol * 0.82, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.15);
    });
  }

  public playAllInArm() {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [330, 493.88, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.05);
      gain.gain.setValueAtTime(0.12, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.18);
    });
  }

  public playBluffPing() {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.08);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playReverseShell() {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [340, 580, 420, 760].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + i * 0.055 + 0.14);
      gain.gain.setValueAtTime(0.16, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.16);
    });
  }

  public playAchievement() {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 739.99, 880, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.075);
      gain.gain.setValueAtTime(0.14, now + i * 0.075);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.29);
    });
  }

  public playWheelTick() {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.025);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playWheelWin(isJackpot = false) {
    const ctx = this.getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = isJackpot
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
      : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isJackpot ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.16, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.35);
    });
  }
}

export const soundFX = new SoundEngine();
