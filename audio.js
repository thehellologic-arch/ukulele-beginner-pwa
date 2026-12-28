/* ==========================================================================
   Ukulele Saathi — High-Sensitivity Audio Engine (Synthesizer + Live Ear)
   Fixes mobile AudioContext unlock, adds GainNode boost for quiet nylon plucks,
   and uses HPS + Autocorrelation hybrid pitch detection for single-note TABs!
   ========================================================================== */

(function () {
  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  class UkeAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.bodyFilter = null;
      this.bufferCache = new Map();

      // Shared Live Mic Analysis chain (boosted for real acoustic ukulele!)
      this.micGainNode = null;
      this.micAnalyser = null;
      this.micSource = null;
      this.freqBuf = null;
      this.timeBuf = null;
      this.sensitivity = 3.2; // High gain boost for nylon strings 2-3 ft away
      this.noiseFloor = 0.004;
      this.ambientSamples = [];
      this.prevRms = 0;
      this.lastOnsetMs = 0;
      this.lastStableNote = null;
    }

    // MUST be called SYNCHRONOUSLY inside user click/tap BEFORE any await!
    unlockSync() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();

        this.bodyFilter = this.ctx.createBiquadFilter();
        this.bodyFilter.type = 'peaking';
        this.bodyFilter.frequency.value = 310;
        this.bodyFilter.Q.value = 1.1;
        this.bodyFilter.gain.value = 3.5;

        const warmthShelf = this.ctx.createBiquadFilter();
        warmthShelf.type = 'lowpass';
        warmthShelf.frequency.value = 4300;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.85;

        this.bodyFilter.connect(warmthShelf);
        warmthShelf.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setSensitivity(multiplier) {
      this.sensitivity = multiplier;
      if (this.micGainNode && this.ctx) {
        this.micGainNode.gain.setValueAtTime(multiplier, this.ctx.currentTime);
      }
    }

    // Attach a MediaStream (mic-only or camera+mic) to the boosted analyser
    attachMicStream(stream) {
      const ctx = this.unlockSync();
      this.detachMicStream();

      this.micSource = ctx.createMediaStreamSource(stream);

      // Gentle high-pass removes low room hum (<160 Hz) without touching ukulele C4 (261 Hz)
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 175;
      hp.Q.value = 0.7;

      // Boost quiet acoustic ukulele signal BEFORE analyser (never routed to speakers!)
      this.micGainNode = ctx.createGain();
      this.micGainNode.gain.value = this.sensitivity;

      this.micAnalyser = ctx.createAnalyser();
      this.micAnalyser.fftSize = 4096;
      this.micAnalyser.smoothingTimeConstant = 0.45;

      this.micSource.connect(hp);
      hp.connect(this.micGainNode);
      this.micGainNode.connect(this.micAnalyser);

      this.freqBuf = new Float32Array(this.micAnalyser.frequencyBinCount);
      this.timeBuf = new Float32Array(this.micAnalyser.fftSize);
      this.ambientSamples = [];
      this.noiseFloor = 0.004;
      this.prevRms = 0;
      return this.micAnalyser;
    }

    detachMicStream() {
      if (this.micSource) {
        try { this.micSource.disconnect(); } catch (_) {}
        this.micSource = null;
      }
      if (this.micGainNode) {
        try { this.micGainNode.disconnect(); } catch (_) {}
        this.micGainNode = null;
      }
      this.micAnalyser = null;
    }

    // ==================== LIVE UKULELE EAR (PITCH + NOTE + CLARITY + ONSET) ====================
    readLiveFrame() {
      if (!this.micAnalyser || !this.ctx) return null;

      this.micAnalyser.getFloatTimeDomainData(this.timeBuf);
      this.micAnalyser.getFloatFrequencyData(this.freqBuf);

      const size = this.timeBuf.length;
      let sumSq = 0;
      for (let i = 0; i < size; i++) {
        sumSq += this.timeBuf[i] * this.timeBuf[i];
      }
      const rms = Math.sqrt(sumSq / size);

      // Adaptive room noise floor during quiet moments
      if (this.ambientSamples.length < 15 && rms < 0.05) {
        this.ambientSamples.push(rms);
        const avg = this.ambientSamples.reduce((a, b) => a + b, 0) / this.ambientSamples.length;
        this.noiseFloor = Math.max(0.003, Math.min(0.025, avg * 1.65));
      }

      const now = performance.now();
      const rmsDelta = rms - this.prevRms;
      this.prevRms = rms * 0.62 + this.prevRms * 0.38;

      const isActive = rms > Math.max(0.0045, this.noiseFloor);
      const isPluckOnset = isActive && rmsDelta > Math.max(0.0035, this.noiseFloor * 0.6) && (now - this.lastOnsetMs > 140);
      if (isPluckOnset) {
        this.lastOnsetMs = now;
      }

      // Normalize level 0..100 for responsive visual meter
      const levelPct = Math.min(100, Math.round(Math.pow(Math.min(1, rms * 6.5), 0.72) * 100));

      if (!isActive) {
        return {
          rms,
          levelPct,
          isActive: false,
          isPluckOnset: false,
          freq: null,
          noteName: null,
          midi: null,
          pc: null,
          cents: 0,
          clarity: 0,
          closestString: null
        };
      }

      // Hybrid pitch detection: Autocorrelation first, FFT Harmonic Product Spectrum fallback!
      const sampleRate = this.ctx.sampleRate;
      const acResult = this.detectPitchAutocorr(this.timeBuf, sampleRate);
      let freq = acResult ? acResult.freq : null;
      let clarity = acResult ? Math.round(acResult.corr * 100) : 0;

      if (!freq) {
        const fftRes = this.detectPitchFFT(this.freqBuf, sampleRate, this.micAnalyser.fftSize);
        if (fftRes) {
          freq = fftRes.freq;
          clarity = fftRes.clarity;
        }
      }

      if (!freq || freq < 220 || freq > 1080) {
        return {
          rms,
          levelPct,
          isActive: true,
          isPluckOnset,
          freq: null,
          noteName: null,
          midi: null,
          pc: null,
          cents: 0,
          clarity: Math.max(15, clarity),
          closestString: null
        };
      }

      const midiFloat = 12 * Math.log2(freq / 440) + 69;
      const midi = Math.round(midiFloat);
      const cents = Math.round((midiFloat - midi) * 100);
      const pc = ((midi % 12) + 12) % 12;
      const octave = Math.floor(midi / 12) - 1;
      const noteName = `${NOTE_NAMES[pc]}${octave}`;

      // Closest open string (for Tuner)
      let closestString = window.UKE_DATA.strings[0];
      let minAbs = Infinity;
      let stringCents = 0;
      window.UKE_DATA.strings.forEach((s) => {
        const c = 1200 * Math.log2(freq / s.freq);
        if (Math.abs(c) < minAbs) {
          minAbs = Math.abs(c);
          stringCents = c;
          closestString = s;
        }
      });

      return {
        rms,
        levelPct,
        isActive: true,
        isPluckOnset,
        freq,
        noteName,
        midi,
        pc,
        cents,
        clarity: Math.min(100, Math.max(25, clarity)),
        closestString,
        stringCents
      };
    }

    // Normalized autocorrelation tuned specifically to ukulele range (235 Hz - 1020 Hz)
    detectPitchAutocorr(buf, sampleRate) {
      const size = buf.length;
      const minLag = Math.floor(sampleRate / 1040); // ~C6
      const maxLag = Math.floor(sampleRate / 230);  // ~A#3 (just below C4=261Hz)
      const windowSize = Math.min(2048, size - maxLag);

      let bestLag = -1;
      let bestCorr = 0;
      const corrs = new Float32Array(maxLag + 2);

      for (let lag = minLag; lag <= maxLag; lag++) {
        let sum = 0;
        let normA = 0;
        let normB = 0;
        for (let i = 0; i < windowSize; i += 2) {
          const a = buf[i];
          const b = buf[i + lag];
          sum += a * b;
          normA += a * a;
          normB += b * b;
        }
        const denom = Math.sqrt(normA * normB);
        const corr = denom > 1e-8 ? sum / denom : 0;
        corrs[lag] = corr;
        if (corr > bestCorr) {
          bestCorr = corr;
          bestLag = lag;
        }
      }

      // 0.52 catches real nylon ukulele plucks in normal rooms reliably
      if (bestCorr < 0.52 || bestLag <= minLag || bestLag >= maxLag) {
        return null;
      }

      // Prefer fundamental over sub-octave if half-lag has nearly equal correlation
      const halfLag = Math.round(bestLag / 2);
      if (halfLag >= minLag && corrs[halfLag] > bestCorr * 0.88) {
        bestLag = halfLag;
        bestCorr = corrs[halfLag];
      }

      // Parabolic interpolation
      const y1 = corrs[bestLag - 1];
      const y2 = corrs[bestLag];
      const y3 = corrs[bestLag + 1];
      const d = 2 * (2 * y2 - y1 - y3);
      const shift = d !== 0 ? (y3 - y1) / d : 0;
      const refinedLag = bestLag + Math.max(-0.5, Math.min(0.5, shift));

      return { freq: sampleRate / refinedLag, corr: bestCorr };
    }

    // FFT Harmonic Product Spectrum fallback (super reliable for soft plucks & chords!)
    detectPitchFFT(freqBuf, sampleRate, fftSize) {
      const binHz = sampleRate / fftSize;
      const minBin = Math.max(2, Math.floor(235 / binHz));
      const maxBin = Math.min(Math.floor(freqBuf.length / 3) - 1, Math.ceil(980 / binHz));

      let bestBin = -1;
      let bestScore = -Infinity;
      let sumLinear = 0;
      let count = 0;

      for (let b = minBin; b <= maxBin; b++) {
        const db1 = freqBuf[b];
        if (db1 < -86) continue;
        const m1 = Math.pow(10, (db1 + 100) / 20);
        const m2 = Math.pow(10, (freqBuf[b * 2] + 100) / 20);
        const m3 = Math.pow(10, (freqBuf[b * 3] + 100) / 20);
        sumLinear += m1;
        count++;

        // Weighted harmonic product favors genuine pitched string notes over flat noise
        const hps = m1 * (0.65 + 0.35 * Math.sqrt(m2)) * (0.8 + 0.2 * Math.cbrt(m3));
        if (hps > bestScore) {
          bestScore = hps;
          bestBin = b;
        }
      }

      if (bestBin < 0 || count === 0) return null;
      const peakDb = freqBuf[bestBin];
      if (peakDb < -64) return null;

      // Parabolic interpolation on dB peak
      const p1 = freqBuf[bestBin - 1];
      const p2 = freqBuf[bestBin];
      const p3 = freqBuf[bestBin + 1];
      const denom = (p1 - 2 * p2 + p3);
      const delta = denom !== 0 ? 0.5 * (p1 - p3) / denom : 0;
      const freq = (bestBin + Math.max(-0.5, Math.min(0.5, delta))) * binHz;

      const avgLinear = sumLinear / count;
      const peakLinear = Math.pow(10, (peakDb + 100) / 20);
      const snr = peakLinear / (avgLinear + 1e-6);
      if (snr < 2.1) return null;

      const clarity = Math.min(98, Math.max(35, Math.round(snr * 14)));
      return { freq, clarity };
    }

    // ==================== KARPLUS-STRONG NYLON UKULELE SYNTH ====================
    fretToFreq(stringIndex, fret) {
      const base = window.UKE_DATA.strings[stringIndex].freq;
      return base * Math.pow(2, fret / 12);
    }

    createPluckBuffer(freq, duration = 1.65, brightness = 0.47) {
      const key = `${freq.toFixed(1)}_${duration}_${brightness}`;
      if (this.bufferCache.has(key)) return this.bufferCache.get(key);

      const ctx = this.unlockSync();
      const sr = ctx.sampleRate;
      const len = Math.floor(sr * duration);
      const buffer = ctx.createBuffer(1, len, sr);
      const out = buffer.getChannelData(0);

      const period = Math.max(2, Math.round(sr / freq));
      const ring = new Float32Array(period);

      let prev = 0;
      for (let i = 0; i < period; i++) {
        const w = Math.random() * 2 - 1;
        prev = prev * 0.55 + w * 0.45;
        const env = Math.sin((Math.PI * i) / period);
        ring[i] = prev * (0.65 + 0.35 * env);
      }

      const decay = Math.min(0.9965, 0.990 + (freq / 900) * 0.004);
      let idx = 0;
      let smooth = 0;

      for (let i = 0; i < len; i++) {
        const cur = ring[idx];
        const nxt = ring[(idx + 1) % period];
        ring[idx] = (cur * brightness + nxt * (1 - brightness)) * decay;
        smooth = smooth * 0.18 + cur * 0.82;
        const fade = i > len - sr * 0.08 ? (len - i) / (sr * 0.08) : 1;
        out[i] = smooth * fade;
        idx = (idx + 1) % period;
      }

      if (this.bufferCache.size > 100) {
        this.bufferCache.delete(this.bufferCache.keys().next().value);
      }
      this.bufferCache.set(key, buffer);
      return buffer;
    }

    pluckFreq(freq, timeOffset = 0, gainVal = 0.46, brightness = 0.48) {
      const ctx = this.unlockSync();
      const now = ctx.currentTime + timeOffset;
      const src = ctx.createBufferSource();
      src.buffer = this.createPluckBuffer(freq, 1.65, brightness);

      const g = ctx.createGain();
      g.gain.setValueAtTime(gainVal, now);

      src.connect(g);
      g.connect(this.bodyFilter);
      src.start(now);
    }

    pluckString(stringIndex, fret = 0, timeOffset = 0, gainVal = 0.48) {
      if (fret < 0) return;
      this.pluckFreq(this.fretToFreq(stringIndex, fret), timeOffset, gainVal, 0.48);
    }

    playTabStep(step, gainVal = 0.48) {
      if (!step || !step.notes) return;
      step.notes.forEach((n, idx) => {
        this.pluckFreq(n.freq, idx * 0.012, step.isPinch ? gainVal * 0.78 : gainVal, 0.5);
      });
    }

    strumChord(chordId, direction = 'D', gainScale = 1.0) {
      const chord = window.UKE_DATA.chords[chordId];
      if (!chord) return;
      const order = direction === 'U' ? [3, 2, 1, 0] : [0, 1, 2, 3];
      order.forEach((strIdx, i) => {
        const fret = chord.frets[strIdx];
        if (fret >= 0) {
          this.pluckFreq(this.fretToFreq(strIdx, fret), i * 0.022, 0.34 * gainScale, 0.46);
        }
      });
    }

    playSuccessChime() {
      const ctx = this.unlockSync();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.08);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    playClick(accent = false) {
      const ctx = this.unlockSync();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(accent ? 1100 : 780, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.03);
      g.gain.setValueAtTime(accent ? 0.18 : 0.10, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.045);
    }
  }

  window.ukeAudio = new UkeAudioEngine();
})();
