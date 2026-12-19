/**
 * Web Audio API - Quién Quiere Ser Millonario Sound & Suspense Music Engine
 * Procedural synthesizers recreating the iconic Keith Strachan game show soundtrack:
 * - Authentic 4-bar minor suspense chord loop (Dm -> Bb/D -> Dm9 -> C#dim)
 * - Heartbeat sub-bass pulse ("lub-dub" monitor tension)
 * - Millionaire tension clock metronome (subtle high metallic ticks)
 * - Level-scaling orchestral string filters and high-tension tremolo pedals
 * - Iconic show stingers: Question Intro, Final Answer Lock-in, Correct Reveal, Wrong Reveal, and Grand Fanfare
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private isMuted: boolean = false;
  private masterVolume: number = (() => {
    try {
      const v = localStorage.getItem("qqsm_master_vol");
      if (v !== null) {
        const parsed = parseFloat(v);
        if (!isNaN(parsed) && isFinite(parsed)) return Math.max(0, Math.min(1, parsed));
      }
    } catch {}
    return 0.85;
  })();

  private musicVolume: number = (() => {
    try {
      const v = localStorage.getItem("qqsm_music_vol");
      if (v !== null) {
        const parsed = parseFloat(v);
        if (!isNaN(parsed) && isFinite(parsed)) return Math.max(0, Math.min(1, parsed));
      }
    } catch {}
    return 0.6;
  })();

  private sfxVolume: number = (() => {
    try {
      const v = localStorage.getItem("qqsm_sfx_vol");
      if (v !== null) {
        const parsed = parseFloat(v);
        if (!isNaN(parsed) && isFinite(parsed)) return Math.max(0, Math.min(1, parsed));
      }
    } catch {}
    return 0.75;
  })();

  private isMusicPlaying: boolean = false;
  private currentLevel: number = 1;
  private previewTimeout: number | null = null;

  // Music synthesis nodes
  private chordIntervalTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private clockTickTimer: number | null = null;
  private activeMusicOscs: OscillatorNode[] = [];
  private activeMusicGains: GainNode[] = [];
  private filterNode: BiquadFilterNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;

  // Chord index tracking for 4-bar Millionaire progression
  private currentChordIndex: number = 0;

  constructor() {
    // Lazy audio context init on user gesture
  }

  private initContext() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.masterVolume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  public unlock() {
    this.initContext();
  }

  private notifyAudioChange() {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("qqsm-audio-change", {
          detail: {
            isMuted: this.isMuted,
            masterVolume: this.masterVolume,
            musicVolume: this.musicVolume,
            sfxVolume: this.sfxVolume,
            isMusicPlaying: this.isMusicPlaying,
          },
        })
      );
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    this.initContext();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(
        muted ? 0 : this.masterVolume,
        this.ctx.currentTime
      );
    }
    this.notifyAudioChange();
  }

  public setVolume(vol: number) {
    const safeVol = isNaN(vol) ? 0.85 : Math.max(0, Math.min(1, vol));
    this.masterVolume = safeVol;
    try {
      localStorage.setItem("qqsm_master_vol", String(this.masterVolume));
    } catch {}

    this.initContext();
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
    }
    this.notifyAudioChange();
  }

  public setMusicVolume(vol: number) {
    const safeVol = isNaN(vol) ? 0.6 : Math.max(0, Math.min(1, vol));
    this.musicVolume = safeVol;
    try {
      localStorage.setItem("qqsm_music_vol", String(this.musicVolume));
    } catch {}

    this.initContext();
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
    }
    this.notifyAudioChange();
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public setSfxVolume(vol: number) {
    const safeVol = isNaN(vol) ? 0.75 : Math.max(0, Math.min(1, vol));
    this.sfxVolume = safeVol;
    try {
      localStorage.setItem("qqsm_sfx_vol", String(this.sfxVolume));
    } catch {}

    this.initContext();
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
    }
    this.notifyAudioChange();
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public getVolume(): number {
    return this.masterVolume;
  }

  public getIsMusicPlaying(): boolean {
    return this.isMusicPlaying;
  }

  /**
   * Play a brief 6-second preview of suspense music so user can calibrate volume
   */
  public previewSuspenseMusic(durationMs: number = 6000) {
    if (this.previewTimeout) {
      clearTimeout(this.previewTimeout);
      this.previewTimeout = null;
    }
    this.startSuspenseMusic(2);
    this.previewTimeout = window.setTimeout(() => {
      this.stopSuspenseMusic();
      this.previewTimeout = null;
    }, durationMs);
  }

  // =========================================================================
  // QUIÉN QUIERE SER MILLONARIO - SUSPENSE BACKGROUND MUSIC ENGINE
  // =========================================================================

  /**
   * Starts the authentic "Quién Quiere Ser Millonario" question thinking bed.
   * Modulates harmonic tension, filter resonance, and heartbeat frequency based on question level.
   */
  public startSuspenseMusic(level: number = 1) {
    this.initContext();
    if (!this.ctx || !this.musicGain) return;

    this.currentLevel = level;
    this.stopSuspenseMusic();
    this.isMusicPlaying = true;
    this.currentChordIndex = 0;
    this.notifyAudioChange();

    const now = this.ctx.currentTime;

    // 1. Resonant Master Lowpass Filter with gentle breathing LFO
    this.filterNode = this.ctx.createBiquadFilter();
    this.filterNode.type = "lowpass";

    // Filter frequency opens up as levels rise for sharper tension
    // Level 1-2: 480 Hz (dark, subterranean)
    // Level 3-4: 850 Hz (growing focus)
    // Level 5-6: 1600 Hz (bright, high-stakes edge)
    const baseCutoff = level <= 2 ? 480 : level <= 4 ? 850 : 1600;
    this.filterNode.frequency.setValueAtTime(baseCutoff, now);
    this.filterNode.Q.setValueAtTime(level >= 5 ? 4.5 : 3.0, now);

    // Subtle LFO sweep for Millionaire synth breathing
    this.lfoOsc = this.ctx.createOscillator();
    this.lfoGain = this.ctx.createGain();
    this.lfoOsc.type = "sine";
    this.lfoOsc.frequency.setValueAtTime(0.22, now); // ~4.5 second slow sweep
    this.lfoGain.gain.setValueAtTime(level <= 2 ? 60 : 180, now);
    this.lfoOsc.connect(this.lfoGain);
    this.lfoGain.connect(this.filterNode.frequency);
    this.lfoOsc.start(now);

    this.filterNode.connect(this.musicGain);

    // 2. Play the first chord of the Millionaire progression immediately
    this.playMillionaireChord(this.currentChordIndex, level);

    // 3. Schedule 4-bar chord progression rotation (each chord holds ~3.2 seconds)
    const chordDurationMs = 3200;
    this.chordIntervalTimer = window.setInterval(() => {
      if (this.isMusicPlaying && !this.isMuted) {
        this.currentChordIndex = (this.currentChordIndex + 1) % 4;
        this.playMillionaireChord(this.currentChordIndex, this.currentLevel);
      }
    }, chordDurationMs);

    // 4. Start Heartbeat pulse (Downbeat thump)
    this.startHeartbeatLoop(level);

    // 5. Start Millionaire Tension Clock Metronome (every 1000ms subtle metallic tick)
    this.startClockPulseLoop();
  }

  public updateMusicIntensity(level: number) {
    this.currentLevel = level;
    if (this.isMusicPlaying) {
      this.startSuspenseMusic(level);
    }
  }

  /**
   * Keith Strachan's Iconic 4-Chord Millionaire Progression:
   * 0: D minor (D2, A2, D3, F3, A3)
   * 1: Bb/D (D2, Bb2, D3, F3, Bb3)
   * 2: Dm9 / Gm/D (D2, G2, D3, E3, A3)
   * 3: C# diminished / D (D2, C#3, G3, Bb3, E4) -> Dramatic unsolved tritone tension!
   */
  private playMillionaireChord(chordIndex: number, level: number) {
    if (!this.ctx || !this.filterNode || !this.isMusicPlaying) return;

    const now = this.ctx.currentTime;
    const fadeTime = 0.6;
    const duration = 3.6;

    // Frequencies for the 4 Millionaire chord shapes
    const chords: number[][] = [
      [73.42, 110.0, 146.83, 174.61, 220.0], // Dm (D2, A2, D3, F3, A3)
      [73.42, 116.54, 146.83, 174.61, 233.08], // Bb/D (D2, Bb2, D3, F3, Bb3)
      [73.42, 98.0, 146.83, 164.81, 220.0], // Dm9 (D2, G2, D3, E3, A3)
      [73.42, 138.59, 196.0, 233.08, 329.63], // C#dim/D (D2, C#3, G3, Bb3, E4) - Dissonant peak!
    ];

    // If level >= 5, add high octave tension pedal tone (A4 / C#5)
    let freqs = [...chords[chordIndex]];
    if (level >= 5) {
      freqs.push(440.0); // A4 high string
      if (chordIndex === 3) {
        freqs.push(554.37); // C#5 high tritone tension
      }
    }

    // Shared gain node for this chord with envelope
    const chordGain = this.ctx.createGain();
    chordGain.gain.setValueAtTime(0.001, now);
    chordGain.gain.linearRampToValueAtTime(0.18, now + fadeTime);
    chordGain.gain.setValueAtTime(0.18, now + duration - fadeTime);
    chordGain.gain.linearRampToValueAtTime(0.001, now + duration);

    chordGain.connect(this.filterNode);
    this.activeMusicGains.push(chordGain);

    freqs.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      // Mix of sawtooth and triangle for lush cinematic string tone
      osc.type = idx === 0 ? "sine" : idx % 2 === 0 ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(freq, now);

      // Micro detuning for rich Millionaire orchestra warmth
      const detuneCents = (idx - 2) * 5;
      osc.detune.setValueAtTime(detuneCents, now);

      osc.connect(chordGain);
      osc.start(now);
      osc.stop(now + duration);
      this.activeMusicOscs.push(osc);
    });

    // Sub-bass 808 drone under the root note
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(36.71, now); // D1 Sub (36.7Hz)
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(level >= 5 ? 0.28 : 0.2, now + 0.4);
    subGain.gain.setValueAtTime(level >= 5 ? 0.28 : 0.2, now + duration - 0.5);
    subGain.gain.linearRampToValueAtTime(0.001, now + duration);

    subOsc.connect(subGain);
    subGain.connect(this.musicGain!);
    subOsc.start(now);
    subOsc.stop(now + duration);
    this.activeMusicOscs.push(subOsc);
  }

  /**
   * Heartbeat Pulse: The classic "thump... thump" heart monitor effect.
   * Speeds up and deepens as levels advance.
   */
  private startHeartbeatLoop(level: number) {
    if (this.heartbeatTimer) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }

    // BPM timing:
    // Level 1-2: 54 bpm (~1110ms)
    // Level 3-4: 68 bpm (~880ms)
    // Level 5-6: 84 bpm (~714ms)
    const intervalMs = level <= 2 ? 1110 : level <= 4 ? 880 : 714;

    this.heartbeatTimer = window.setInterval(() => {
      if (this.isMusicPlaying && !this.isMuted) {
        this.playHeartbeatThump(level);
      }
    }, intervalMs);
  }

  private playHeartbeatThump(level: number) {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    const playThump = (time: number, freq: number, gainVal: number) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(100, time);

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, time);
      osc.frequency.exponentialRampToValueAtTime(32, time + 0.15);

      gain.gain.setValueAtTime(gainVal, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain!);

      osc.start(time);
      osc.stop(time + 0.2);
    };

    const intensity = level <= 2 ? 0.35 : level <= 4 ? 0.55 : 0.85;
    // Lub-Dub pulse (double beat heartbeat)
    playThump(now, 68, 0.42 * intensity);
    playThump(now + 0.13, 52, 0.26 * intensity);
  }

  /**
   * Tension Clock Pulse: Delicate crystalline tick every 1000ms.
   * Matches the Millionaire question timer tension.
   */
  private startClockPulseLoop() {
    if (this.clockTickTimer) {
      window.clearInterval(this.clockTickTimer);
      this.clockTickTimer = null;
    }

    this.clockTickTimer = window.setInterval(() => {
      if (this.isMusicPlaying && !this.isMuted && this.ctx && this.musicGain) {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1400, now);
        filter.Q.setValueAtTime(8, now);

        osc.type = "triangle";
        osc.frequency.setValueAtTime(1420, now);
        osc.frequency.exponentialRampToValueAtTime(700, now + 0.04);

        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);

        osc.start(now);
        osc.stop(now + 0.06);
      }
    }, 1000);
  }

  public stopSuspenseMusic() {
    if (this.chordIntervalTimer) {
      window.clearInterval(this.chordIntervalTimer);
      this.chordIntervalTimer = null;
    }
    if (this.heartbeatTimer) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.clockTickTimer) {
      window.clearInterval(this.clockTickTimer);
      this.clockTickTimer = null;
    }

    if (this.lfoOsc) {
      try {
        this.lfoOsc.stop();
        this.lfoOsc.disconnect();
      } catch {}
      this.lfoOsc = null;
    }

    this.activeMusicGains.forEach((g) => {
      try {
        if (this.ctx) {
          g.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.3);
        }
      } catch {}
    });

    setTimeout(() => {
      this.activeMusicOscs.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {}
      });
      this.activeMusicOscs = [];
      this.activeMusicGains = [];
    }, 350);

    this.isMusicPlaying = false;
    this.notifyAudioChange();
  }

  // =========================================================================
  // QUIÉN QUIERE SER MILLONARIO - SOUND EFFECTS & STINGERS
  // =========================================================================

  /**
   * Question Stinger Cue ("Let's Play" / "Pregunta en Pantalla")
   * The famous Millionaire downward pitch slide and gong swell.
   */
  public playQuestionIntro(level: number = 1) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;

    // 1. Dramatic bass slide drop
    const bassOsc = this.ctx.createOscillator();
    const bassGain = this.ctx.createGain();
    bassOsc.type = "sawtooth";
    bassOsc.frequency.setValueAtTime(220, now);
    bassOsc.frequency.exponentialRampToValueAtTime(55, now + 0.8);

    bassGain.gain.setValueAtTime(0.01, now);
    bassGain.gain.linearRampToValueAtTime(0.35, now + 0.08);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

    bassOsc.connect(bassGain);
    bassGain.connect(this.sfxGain);
    bassOsc.start(now);
    bassOsc.stop(now + 1.3);

    // 2. High metallic shimmer chord (D minor tension strike)
    const shimmerNotes = [587.33, 698.46, 880.0, 1174.66]; // D5, F5, A5, D6
    shimmerNotes.forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + i * 0.03);

      gain.gain.setValueAtTime(0.001, now + i * 0.03);
      gain.gain.linearRampToValueAtTime(0.18, now + i * 0.03 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.03 + 0.9);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + i * 0.03);
      osc.stop(now + i * 0.03 + 0.95);
    });
  }

  /**
   * Final Answer / Lock-in Stinger ("Última Palabra / Respuesta Fijada")
   * The legendary deep strike and dramatic suspense drop.
   */
  public playLockIn() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;

    // Sub-bass heavy drop
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(110, now);
    subOsc.frequency.exponentialRampToValueAtTime(38, now + 0.9);

    subGain.gain.setValueAtTime(0.5, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);

    subOsc.connect(subGain);
    subGain.connect(this.sfxGain);
    subOsc.start(now);
    subOsc.stop(now + 1.2);

    // Dramatic minor third strike (A3 + C4 + Eb4 tritone dissonance)
    const notes = [220, 261.63, 311.13];
    notes.forEach((freq) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.9);
    });
  }

  /**
   * Correct Answer Millionaire Cue
   * The brilliant ascending major 7th triumph burst that confirms a correct answer!
   */
  public playCorrect(level: number = 1) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;

    // Triumphant ascending arpeggio (C Major 9: C4, E4, G4, B4, D5, G5, C6)
    const notes = [261.63, 329.63, 392.0, 493.88, 587.33, 783.99, 1046.5];

    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = idx >= 4 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);

      gain.gain.setValueAtTime(0.001, now + idx * 0.055);
      gain.gain.linearRampToValueAtTime(0.26, now + idx * 0.055 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.9);

      osc.connect(gain);
      gain.connect(this.sfxGain!);

      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.95);
    });

    // Sustained brass triumph chord
    const chord = [261.63, 392.0, 523.25];
    chord.forEach((freq) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, now + 0.35);

      gain.gain.setValueAtTime(0.001, now + 0.35);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.42);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + 0.35);
      osc.stop(now + 1.7);
    });
  }

  /**
   * Wrong Answer Millionaire Cue
   * The heavy descending minor brass clash and low sub crash.
   */
  public playWrong() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;

    // Heavy descending dissonant clash (E3 / Eb3 / D3 down to low bottom)
    const pairs = [
      { start: 164.81, end: 55.0 }, // E3 down to A1
      { start: 155.56, end: 51.91 }, // Eb3 clash down to Ab1
      { start: 220.0, end: 73.42 }, // A3 down to D2
    ];

    pairs.forEach(({ start, end }) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(start, now);
      osc.frequency.exponentialRampToValueAtTime(end, now + 1.4);

      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);

      osc.connect(gain);
      gain.connect(this.sfxGain!);

      osc.start(now);
      osc.stop(now + 1.6);
    });

    // Dark gong rumble
    const gong = this.ctx.createOscillator();
    const gongGain = this.ctx.createGain();
    gong.type = "triangle";
    gong.frequency.setValueAtTime(82.41, now);
    gong.frequency.exponentialRampToValueAtTime(32.7, now + 1.8);
    gongGain.gain.setValueAtTime(0.4, now);
    gongGain.gain.exponentialRampToValueAtTime(0.001, now + 2.0);

    gong.connect(gongGain);
    gongGain.connect(this.sfxGain);
    gong.start(now);
    gong.stop(now + 2.1);
  }

  /**
   * Grand Victory Millionaire Fanfare
   * The triumphant Keith Strachan Million-Dollar grand finale fanfare!
   */
  public playVictoryGrandFanfare() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;

    // Millionaire Victory Fanfare Motif
    const fanfareNotes = [
      { f: 523.25, t: 0.0, d: 0.2 }, // C5
      { f: 659.25, t: 0.18, d: 0.2 }, // E5
      { f: 783.99, t: 0.36, d: 0.25 }, // G5
      { f: 1046.5, t: 0.58, d: 0.35 }, // C6
      { f: 1174.66, t: 0.92, d: 0.25 }, // D6
      { f: 1318.51, t: 1.15, d: 0.35 }, // E6
      { f: 1567.98, t: 1.5, d: 0.4 }, // G6
      { f: 2093.0, t: 1.9, d: 1.8 }, // C7 Grand sustain!
    ];

    fanfareNotes.forEach(({ f, t, d }) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now + t);

      gain.gain.setValueAtTime(0.001, now + t);
      gain.gain.linearRampToValueAtTime(0.32, now + t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + t + d);

      osc.connect(gain);
      gain.connect(this.sfxGain!);

      osc.start(now + t);
      osc.stop(now + t + d + 0.1);
    });

    // Sub-bass celebratory impact
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(65.41, now);
    subG.gain.setValueAtTime(0.45, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 2.5);

    sub.connect(subG);
    subG.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 2.6);
  }

  // --- GENERAL INTERACTIVE SOUNDS ---

  public playOptionSelect() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.07);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playTimerTick(isUrgent: boolean = false) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = isUrgent ? "sawtooth" : "triangle";
    osc.frequency.setValueAtTime(isUrgent ? 920 : 480, now);
    osc.frequency.exponentialRampToValueAtTime(isUrgent ? 460 : 240, now + 0.04);

    gain.gain.setValueAtTime(isUrgent ? 0.25 : 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playWheelTick(pitchMultiplier: number = 1.0) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(520 * pitchMultiplier, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.035);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playWheelWin() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880, 1108.73];

    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);

      gain.gain.setValueAtTime(0.001, now + idx * 0.08);
      gain.gain.linearRampToValueAtTime(0.28, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.4);

      osc.connect(gain);
      gain.connect(this.sfxGain!);

      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.45);
    });
  }

  public playWheelPowerSpin() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(750, now + 0.35);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.5);
  }
}

export const soundEngine = new SoundEngine();
