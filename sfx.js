// Procedural Web Audio SFX & subtle per-room ambience sharing Voice's AudioContext.
export class StageAudio {
  constructor({ transparent = false, ambienceEnabled = true, sfxEnabled = true } = {}) {
    this.transparent = !!transparent;
    this.ambienceEnabled = !!ambienceEnabled && !this.transparent;
    this.sfxEnabled = !!sfxEnabled;
    this.volume = 0.75;
    this.muted = false;
    this.ducked = false;
    this.scene = 'library';
    this.paused = document.hidden;
    this.ctx = null;
    this.noise = null;
    this.master = null;
    this.sfxBus = null;
    this.ambientBus = null;
    this.ambientStop = null;
    this.lastSnapAt = 0;
  }

  attach(ctx) {
    if (!ctx || this.ctx === ctx) return;
    this.stopAmbience(true);
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.sfxBus = ctx.createGain();
    this.ambientBus = ctx.createGain();
    this.sfxBus.connect(this.master);
    this.ambientBus.connect(this.master);
    this.master.connect(ctx.destination);
    this.noise = this.#buildNoise(ctx, 2.0);
    this.#syncGains(true);
    this.#syncAmbience();
  }

  #buildNoise(ctx, seconds) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = white * 0.55 + last * 1.4;
    }
    return buf;
  }

  setVolume(value, muted) {
    this.volume = Math.max(0, Math.min(1, Number(value) || 0));
    this.muted = !!muted;
    this.#syncGains(false);
    this.#syncAmbience();
  }

  setDucking(active) {
    this.ducked = !!active;
    this.#syncGains(false);
  }

  setAmbienceEnabled(enabled) {
    this.ambienceEnabled = !!enabled && !this.transparent;
    this.#syncGains(false);
    this.#syncAmbience();
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = !!enabled;
    this.#syncGains(false);
  }

  setPaused(paused) {
    this.paused = !!paused;
    this.#syncGains(false);
    this.#syncAmbience();
  }

  setScene(scene) {
    if (!scene || this.scene === scene) return;
    this.scene = scene;
    this.#syncAmbience(true);
  }

  #syncGains(immediate) {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const masterVal = this.muted ? 0 : this.volume;
    const sfxVal = this.sfxEnabled ? 0.85 : 0;
    const ambBase = this.ambienceEnabled && !this.paused && !this.muted ? 0.19 : 0;
    const ambVal = ambBase * (this.ducked ? 0.35 : 1.0);
    if (immediate) {
      this.master.gain.setValueAtTime(masterVal, now);
      this.sfxBus.gain.setValueAtTime(sfxVal, now);
      this.ambientBus.gain.setValueAtTime(ambVal, now);
    } else {
      this.master.gain.setTargetAtTime(masterVal, now, 0.03);
      this.sfxBus.gain.setTargetAtTime(sfxVal, now, 0.03);
      this.ambientBus.gain.setTargetAtTime(ambVal, now, 0.14);
    }
  }

  stopAmbience(immediate = false) {
    if (this.ambientStop) {
      this.ambientStop(immediate);
      this.ambientStop = null;
    }
  }

  #syncAmbience(forceRestart = false) {
    const shouldRun = !!(this.ctx && this.ambienceEnabled && !this.paused && !this.muted);
    if (!shouldRun) {
      this.stopAmbience();
      return;
    }
    if (forceRestart || !this.ambientStop) {
      this.stopAmbience();
      this.ambientStop = this.#startSceneAmbience(this.scene);
    }
  }

  #startSceneAmbience(scene) {
    const ctx = this.ctx;
    if (!ctx || !this.noise) return () => {};
    let stopped = false;
    const now = ctx.currentTime;
    const bedGain = ctx.createGain();
    bedGain.gain.setValueAtTime(0.0001, now);
    bedGain.gain.linearRampToValueAtTime(scene === 'cabin' ? 0.42 : 0.28, now + 0.6);
    bedGain.connect(this.ambientBus);

    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    if (scene === 'cabin') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(240, now);
    } else if (scene === 'courtyard') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(380, now);
      filter.Q.setValueAtTime(0.65, now);
    } else if (scene === 'atelier') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(460, now);
      filter.Q.setValueAtTime(0.75, now);
    } else {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(340, now);
      filter.Q.setValueAtTime(0.85, now);
    }
    src.connect(filter).connect(bedGain);
    src.start(now);

    const timers = new Set();
    const later = (ms, fn) => {
      const id = setTimeout(() => {
        timers.delete(id);
        if (!stopped && this.ctx === ctx && ctx.state === 'running') fn();
      }, ms);
      timers.add(id);
    };

    if (scene === 'cabin') {
      const tickLoop = (tock = false) => {
        const t = ctx.currentTime;
        this.#tone(ctx, this.ambientBus, {
          type: 'triangle',
          freq: tock ? 980 : 1240,
          endFreq: tock ? 740 : 920,
          dur: 0.032,
          gain: 0.055,
          t,
        });
        later(1000, () => tickLoop(!tock));
      };
      later(700, () => tickLoop(false));

      const crackleLoop = () => {
        const t = ctx.currentTime;
        this.#burst(ctx, this.ambientBus, {
          freq: 1400 + Math.random() * 1400,
          q: 3.5,
          dur: 0.035 + Math.random() * 0.04,
          gain: 0.07 + Math.random() * 0.08,
          t,
        });
        later(420 + Math.random() * 980, crackleLoop);
      };
      later(500, crackleLoop);
    } else if (scene === 'library' || scene === 'atelier' || scene === 'courtyard') {
      const chimeNotes = scene === 'courtyard'
        ? [1046.5, 1318.51, 1567.98, 1760, 2093]
        : scene === 'library'
          ? [880, 987.77, 1174.66, 1318.51, 1567.98]
          : [783.99, 987.77, 1174.66, 1479.98];
      const chimeLoop = () => {
        const t = ctx.currentTime;
        const f = chimeNotes[Math.floor(Math.random() * chimeNotes.length)];
        this.#tone(ctx, this.ambientBus, {
          type: 'sine',
          freq: f,
          dur: scene === 'courtyard' ? 1.35 : 1.1,
          attack: 0.025,
          gain: scene === 'courtyard' ? 0.045 : 0.04,
          t,
        });
        later((scene === 'courtyard' ? 4200 : 5200) + Math.random() * 5200, chimeLoop);
      };
      later(2600 + Math.random() * 2500, chimeLoop);
      if (scene === 'courtyard') {
        const waterLoop = () => {
          const t = ctx.currentTime;
          this.#burst(ctx, this.ambientBus, {
            filterType: 'bandpass',
            freq: 260 + Math.random() * 140,
            endFreq: 420,
            q: 0.9,
            dur: 0.9,
            attack: 0.25,
            gain: 0.055,
            t,
          });
          later(2800 + Math.random() * 3400, waterLoop);
        };
        later(1400, waterLoop);
      }
    }

    return (immediate = false) => {
      if (stopped) return;
      stopped = true;
      for (const id of timers) clearTimeout(id);
      timers.clear();
      try {
        const t = ctx.currentTime;
        if (immediate) {
          src.stop();
          bedGain.disconnect();
        } else {
          bedGain.gain.setTargetAtTime(0.0001, t, 0.12);
          setTimeout(() => {
            try { src.stop(); } catch {}
            try { bedGain.disconnect(); } catch {}
          }, 420);
        }
      } catch {}
    };
  }

  #tone(ctx, dest, {
    type = 'sine',
    freq = 440,
    endFreq = null,
    dur = 0.2,
    attack = 0.008,
    gain = 0.2,
    t = ctx.currentTime,
  }) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq != null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(attack, dur * 0.4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  #burst(ctx, dest, {
    filterType = 'bandpass',
    freq = 1200,
    endFreq = null,
    q = 1.6,
    dur = 0.12,
    attack = 0.008,
    gain = 0.2,
    t = ctx.currentTime,
  }) {
    if (!this.noise) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.setValueAtTime(freq, t);
    if (endFreq != null) f.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
    f.Q.setValueAtTime(q, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(attack, dur * 0.4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(dest);
    src.start(t, Math.random() * 0.9);
    src.stop(t + dur + 0.02);
  }

  play(kind) {
    const ctx = this.ctx;
    if (!ctx || !this.sfxEnabled || this.muted) return;
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => {
        if (this.ctx === ctx && ctx.state === 'running') this.play(kind);
      }).catch(() => {});
      return;
    }
    if (ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const bus = this.sfxBus;

    if (kind === 'snap_hover') {
      if (performance.now() - this.lastSnapAt < 180) return;
      this.lastSnapAt = performance.now();
      this.#tone(ctx, bus, { type: 'triangle', freq: 520, endFreq: 740, dur: 0.055, gain: 0.12, t });
      return;
    }

    switch (kind) {
      case 'swing_creak':
        [0, .31].forEach((delay,i) => {
          this.#burst(ctx,bus,{filterType:'bandpass',freq:780,endFreq:420,q:3,attack:.04,dur:.29,gain:.085,t:t+delay});
          this.#tone(ctx,bus,{type:'triangle',freq:i?416:307,endFreq:i?276:463,attack:.06,dur:.23,gain:.061,t:t+delay});
        });
        break;
      case 'water_skip':
        for (let i=1;i<=3;i++) {
          const hit=t+.49*i;
          this.#burst(ctx,bus,{filterType:'highpass',freq:2100,dur:.17,attack:.006,gain:.11/i,t:hit});
          this.#tone(ctx,bus,{type:'sine',freq:450+110*i,endFreq:1320+240*i,dur:.134,gain:.13/i,t:hit});
        }
        break;
      case 'bell_tower':
        [196,392,466.16,587.33,784,1043,1568].forEach((freq,i) =>
          this.#tone(ctx,bus,{type:'sine',freq,dur:4.2-i*.47,attack:.009,gain:.132/(1+i*.49),t})
        );
        this.#burst(ctx,bus,{filterType:'bandpass',freq:1300,q:1.2,dur:.094,attack:.003,gain:.13,t});
        break;
      case 'firefly_chime':
        [1174.66,1567.98,1760,2349.32,2093,3135.96].forEach((freq,i) =>
          this.#tone(ctx,bus,{type:'sine',freq,attack:.026,dur:.7,gain:.058,t:t+i*.108})
        );
        break;
      case 'door_open':
        this.#burst(ctx,bus,{filterType:'lowpass',freq:820,endFreq:180,dur:.22,attack:.01,gain:.23,t});
        this.#tone(ctx,bus,{type:'triangle',freq:176,endFreq:91,dur:.48,attack:.08,gain:.1,t:t+.047});
        this.#burst(ctx,bus,{filterType:'bandpass',freq:950,endFreq:370,q:2.4,dur:.51,attack:.12,gain:.12,t:t+.06});
        break;
      case 'ui_click':
        this.#tone(ctx, bus, { type: 'sine', freq: 720, endFreq: 920, dur: 0.06, gain: 0.11, t });
        break;
      case 'portal_step':
        this.#burst(ctx, bus, { filterType: 'bandpass', freq: 530, endFreq: 1850,
          q: .82, attack: .18, dur: .62, gain: .15, t });
        [1046.5, 1567.98, 2093, 1318.51].forEach((freq, i) =>
          this.#tone(ctx, bus, { type: 'sine', freq, dur: .68, attack: .014,
            gain: .065 - i * .008, t: t + .09 + i * .067 })
        );
        break;
      case 'scene_switch':
        [523.25, 659.25, 783.99].forEach((f, i) =>
          this.#tone(ctx, bus, { type: 'sine', freq: f, dur: 0.34, gain: 0.11, t: t + i * 0.055 })
        );
        break;
      case 'avatar_pick':
        this.#tone(ctx, bus, { type: 'sine', freq: 587.33, endFreq: 783.99, dur: 0.09, gain: 0.13, t });
        break;
      case 'avatar_drop':
        this.#tone(ctx, bus, { type: 'sine', freq: 783.99, endFreq: 523.25, dur: 0.12, gain: 0.13, t });
        break;
      case 'poke_head':
        this.#tone(ctx, bus, { type: 'sine', freq: 660, endFreq: 880, dur: 0.14, gain: 0.16, t });
        break;
      case 'poke_cheek':
        this.#tone(ctx, bus, { type: 'triangle', freq: 420, endFreq: 680, dur: 0.11, gain: 0.18, t });
        this.#tone(ctx, bus, { type: 'sine', freq: 840, endFreq: 560, dur: 0.09, gain: 0.11, t: t + 0.04 });
        break;
      case 'poke_body':
        this.#tone(ctx, bus, { type: 'triangle', freq: 290, endFreq: 540, dur: 0.16, gain: 0.16, t });
        break;
      case 'pet':
        this.#burst(ctx, bus, { filterType: 'bandpass', freq: 1100, q: 1.1, dur: 0.18, attack: 0.04, gain: 0.12, t });
        [783.99, 1046.5].forEach((f, i) =>
          this.#tone(ctx, bus, { type: 'sine', freq: f, dur: 0.25, gain: 0.09, t: t + 0.04 + i * 0.07 })
        );
        break;
      case 'lift':
        [440, 554.37, 659.25, 880].forEach((f, i) =>
          this.#tone(ctx, bus, { type: 'sine', freq: f, dur: 0.15, gain: 0.11, t: t + i * 0.036 })
        );
        break;
      case 'shake':
        for (let i = 0; i < 4; i++) {
          this.#tone(ctx, bus, { type: 'triangle', freq: i % 2 ? 620 : 490, dur: 0.08, gain: 0.12, t: t + i * 0.065 });
        }
        break;
      case 'closeup':
        [659.25, 987.77].forEach((f, i) =>
          this.#tone(ctx, bus, { type: 'sine', freq: f, dur: 0.38, attack: 0.03, gain: 0.1, t: t + i * 0.06 })
        );
        break;
      case 'pose_sit':
        this.#burst(ctx, bus, { filterType: 'lowpass', freq: 280, dur: 0.14, gain: 0.24, t });
        this.#tone(ctx, bus, { type: 'triangle', freq: 240, endFreq: 165, dur: 0.15, gain: 0.15, t });
        this.#tone(ctx, bus, { type: 'sine', freq: 587.33, dur: 0.22, gain: 0.1, t: t + 0.05 });
        break;
      case 'pose_rest':
        this.#burst(ctx, bus, { filterType: 'lowpass', freq: 340, dur: 0.22, attack: 0.05, gain: 0.16, t });
        [659.25, 523.25].forEach((f, i) =>
          this.#tone(ctx, bus, { type: 'sine', freq: f, dur: 0.36, gain: 0.1, t: t + i * 0.12 })
        );
        break;
      case 'pose_lean':
        this.#burst(ctx, bus, { filterType: 'bandpass', freq: 700, q: 1.0, dur: 0.28, attack: 0.06, gain: 0.1, t });
        this.#tone(ctx, bus, { type: 'sine', freq: 783.99, dur: 0.42, attack: 0.02, gain: 0.1, t: t + 0.04 });
        break;
      case 'pose_fly':
        this.#burst(ctx,bus,{freq:570,endFreq:3200,q:.72,attack:.32,dur:1.45,gain:.075,t});
        [523.25,783.99,987.77,1318.51,1567.98,2093].forEach((freq,i) => {
          const at=t+i*.085;
          this.#tone(ctx,bus,{freq,attack:.012,dur:1.05,gain:.09/(1+i*.18),t:at});
          this.#tone(ctx,bus,{freq:freq*2.01,attack:.006,dur:.32,gain:.018,t:at});
        });
        break;
      case 'pose_gaze_up':
        [987.77, 1479.98, 1975.53].forEach((freq, i) =>
          this.#tone(ctx, bus, { type: 'sine', freq, dur: .78, attack: .024, gain: .07 / (1 + i * .55), t: t + i * .095 })
        );
        break;
      case 'pose_warm_up':
        this.#tone(ctx, bus, { type: 'sine', freq: 293.66, endFreq: 261.63, dur: .64, attack: .045, gain: .09, t });
        [.02, .09, .27].forEach((delay, i) =>
          this.#burst(ctx, bus, { freq: 950 + i * 320, endFreq: 350, dur: .068, attack: .003, gain: .086, t: t + delay })
        );
        break;
      case 'pose_sketch':
        this.#burst(ctx, bus, { freq: 2200, endFreq: 4700, q: .85, dur: .19, attack: .026, gain: .078, t });
        this.#burst(ctx, bus, { freq: 3900, endFreq: 1400, q: .9, dur: .14, attack: .012, gain: .065, t: t + .135 });
        break;
      case 'pose_stand':
        [523.25, 659.25, 783.99].forEach((f, i) =>
          this.#tone(ctx, bus, { type: 'sine', freq: f, dur: 0.18, gain: 0.11, t: t + i * 0.045 })
        );
        break;
      case 'lamp':
      case 'lantern':
        this.#tone(ctx, bus, { type: 'square', freq: 1850, endFreq: 680, dur: 0.028, gain: 0.09, t });
        this.#tone(ctx, bus, { type: 'sine', freq: 987.77, dur: 0.28, gain: 0.11, t: t + 0.02 });
        break;
      case 'sakura_window':
        this.#burst(ctx, bus, { filterType: 'bandpass', freq: 900, endFreq: 1600, q: 1.2, dur: 0.45, attack: 0.08, gain: 0.14, t });
        [1046.5, 1174.66, 1318.51, 1567.98].forEach((f, i) =>
          this.#tone(ctx, bus, { type: 'sine', freq: f, dur: 0.45, gain: 0.085, t: t + 0.05 + i * 0.07 })
        );
        break;
      case 'tea_book':
        this.#tone(ctx, bus, { type: 'sine', freq: 1920, dur: 0.16, gain: 0.11, t });
        this.#burst(ctx, bus, { filterType: 'bandpass', freq: 2400, q: 1.4, dur: 0.14, attack: 0.02, gain: 0.12, t: t + 0.04 });
        break;
      case 'fireplace':
        this.#burst(ctx, bus, { filterType: 'lowpass', freq: 380, dur: 0.38, attack: 0.03, gain: 0.24, t });
        for (let i = 0; i < 5; i++) {
          this.#burst(ctx, bus, { filterType: 'bandpass', freq: 1500 + Math.random() * 1400, q: 3.2, dur: 0.045, gain: 0.15, t: t + i * 0.065 });
        }
        break;
      case 'clock':
        [880, 1108.73].forEach((f, i) =>
          this.#tone(ctx, bus, { type: 'sine', freq: f, dur: 0.72, gain: 0.12, t: t + i * 0.14 })
        );
        this.#tone(ctx, bus, { type: 'triangle', freq: 1240, endFreq: 860, dur: 0.035, gain: 0.08, t });
        break;
      case 'candle_light':
        this.#burst(ctx, bus, { filterType: 'highpass', freq: 2200, dur: 0.09, gain: 0.14, t });
        this.#tone(ctx, bus, { type: 'sine', freq: 1174.66, dur: 0.26, gain: 0.1, t: t + 0.03 });
        break;
      case 'candle_blow':
        this.#burst(ctx, bus, { filterType: 'lowpass', freq: 950, endFreq: 380, dur: 0.28, attack: 0.03, gain: 0.2, t });
        break;
      case 'cocoa':
        this.#tone(ctx, bus, { type: 'sine', freq: 1640, dur: 0.18, gain: 0.12, t });
        this.#burst(ctx, bus, { filterType: 'bandpass', freq: 1800, q: 1.8, dur: 0.22, attack: 0.04, gain: 0.09, t: t + 0.04 });
        break;
      case 'string_lights':
        [1046.5, 1318.51, 1567.98].forEach((f, i) =>
          this.#tone(ctx, bus, { type: 'sine', freq: f, dur: 0.26, gain: 0.09, t: t + i * 0.05 })
        );
        break;
      case 'easel':
        this.#burst(ctx, bus, { filterType: 'bandpass', freq: 1500, q: 1.3, dur: 0.15, attack: 0.02, gain: 0.14, t });
        this.#tone(ctx, bus, { type: 'triangle', freq: 523.25, endFreq: 698.46, dur: 0.14, gain: 0.1, t: t + 0.04 });
        break;
      case 'brushes':
        for (let i = 0; i < 4; i++) {
          this.#tone(ctx, bus, { type: 'triangle', freq: 920 + i * 140, endFreq: 620, dur: 0.045, gain: 0.11, t: t + i * 0.042 });
        }
        break;
      case 'wind_chime':
        [1567.98, 2093, 2349.32, 2637.02].forEach((f, i) =>
          this.#tone(ctx, bus, { type: 'sine', freq: f, dur: 0.78, attack: 0.01, gain: 0.085, t: t + i * 0.065 })
        );
        this.#burst(ctx, bus, { filterType: 'bandpass', freq: 1800, q: 1.2, dur: 0.25, attack: 0.04, gain: 0.08, t });
        break;
      case 'star_wish':
        this.#burst(ctx, bus, { filterType: 'bandpass', freq: 1400, endFreq: 2800, q: 1.6, dur: 0.36, attack: 0.05, gain: 0.12, t });
        [1046.5, 1318.51, 1567.98, 2093].forEach((f, i) =>
          this.#tone(ctx, bus, { type: 'sine', freq: f, dur: 0.42, gain: 0.095, t: t + 0.03 + i * 0.06 })
        );
        break;
      default:
        this.#tone(ctx, bus, { type: 'sine', freq: 660, dur: 0.1, gain: 0.1, t });
    }
  }
}
