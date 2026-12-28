/* ==========================================================================
   Ukulele Saathi — Real Acoustic Nylon-String Web Audio Engine + Mic Tuner
   Uses Karplus-Strong plucked string synthesis + Autocorrelation pitch tracker
   ========================================================================== */

(function () {
  class UkeAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.bodyFilter = null;
      this.bufferCache = new Map();

      // Mic tuner state
      this.micStream = null;
      this.micSource = null;
      this.analyser = null;
      this.micBuf = null;
      this.micRaf = null;
      this.isListening = false;
      this.smoothedFreq = null;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();

        // Warm wooden soprano ukulele body EQ
        this.bodyFilter = this.ctx.createBiquadFilter();
        this.bodyFilter.type = 'peaking';
        this.bodyFilter.frequency.value = 310;
        this.bodyFilter.Q.value = 1.1;
        this.bodyFilter.gain.value = 3.5;

        const warmthShelf = this.ctx.createBiquadFilter();
        warmthShelf.type = 'lowpass';
        warmthShelf.frequency.value = 4200;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.82;

        this.bodyFilter.connect(warmthShelf);
        warmthShelf.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return this.ctx;
    }

    fretToFreq(stringIndex, fret) {
      const base = window.UKE_DATA.strings[stringIndex].freq;
      return base * Math.pow(2, fret / 12);
    }

    // Generate a warm nylon-string Karplus-Strong plucked buffer
    createPluckBuffer(freq, duration = 1.9, brightness = 0.46) {
      const key = `${freq.toFixed(2)}_${duration}_${brightness}`;
      if (this.bufferCache.has(key)) {
        return this.bufferCache.get(key);
      }

      const ctx = this.ensureContext();
      const sampleRate = ctx.sampleRate;
      const length = Math.floor(sampleRate * duration);
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const out = buffer.getChannelData(0);

      const period = Math.max(2, Math.round(sampleRate / freq));
      const ring = new Float32Array(period);

      // Soft nylon pluck excitation (filtered pink-ish burst)
      let prevNoise = 0;
      for (let i = 0; i < period; i++) {
        const white = Math.random() * 2 - 1;
        prevNoise = prevNoise * 0.55 + white * 0.45;
        // Subtle pluck position shaping (removes harshness)
        const env = Math.sin((Math.PI * i) / period);
        ring[i] = prevNoise * (0.65 + 0.35 * env);
      }

      // Decay tuned for natural nylon sustain
      const decay = Math.min(0.9965, 0.990 + (freq / 900) * 0.004);
      let idx = 0;
      let prevSample = 0;

      for (let i = 0; i < length; i++) {
        const current = ring[idx];
        const next = ring[(idx + 1) % period];
        // Weighted average low-pass for warm nylon timbre
        const filtered = (current * brightness + next * (1 - brightness)) * decay;
        ring[idx] = filtered;
        // Gentle smoothing on output
        prevSample = prevSample * 0.18 + current * 0.82;
        // Fade out last 80ms cleanly
        let fade = 1;
        if (i > length - sampleRate * 0.08) {
          fade = (length - i) / (sampleRate * 0.08);
        }
        out[i] = prevSample * fade;
        idx = (idx + 1) % period;
      }

      if (this.bufferCache.size > 90) {
        const firstKey = this.bufferCache.keys().next().value;
        this.bufferCache.delete(firstKey);
      }
      this.bufferCache.set(key, buffer);
      return buffer;
    }

    pluckFreq(freq, timeOffset = 0, gainVal = 0.42, brightness = 0.46) {
      const ctx = this.ensureContext();
      const now = ctx.currentTime + timeOffset;
      const src = ctx.createBufferSource();
      src.buffer = this.createPluckBuffer(freq, 1.85, brightness);

      const g = ctx.createGain();
      g.gain.setValueAtTime(gainVal, now);

      src.connect(g);
      g.connect(this.bodyFilter);
      src.start(now);
    }

    pluckString(stringIndex, fret = 0, timeOffset = 0, gainVal = 0.45) {
      if (fret < 0) return;
      const freq = this.fretToFreq(stringIndex, fret);
      this.pluckFreq(freq, timeOffset, gainVal, 0.48);
    }

    strumChord(chordId, direction = 'D', gainScale = 1.0) {
      const chord = window.UKE_DATA.chords[chordId];
      if (!chord) return;

      if (direction === 'X') {
        this.playChuck(gainScale);
        return;
      }

      const order = direction === 'U' ? [3, 2, 1, 0] : [0, 1, 2, 3];
      const spread = direction === 'U' ? 0.017 : 0.023;
      const baseGain = (direction === 'U' ? 0.28 : 0.34) * gainScale;
      const brightness = direction === 'U' ? 0.54 : 0.44;

      order.forEach((strIdx, step) => {
        const fret = chord.frets[strIdx];
        if (fret >= 0) {
          const freq = this.fretToFreq(strIdx, fret);
          this.pluckFreq(freq, step * spread, baseGain, brightness);
        }
      });
    }

    arpeggioChord(chordId, onEachString) {
      const chord = window.UKE_DATA.chords[chordId];
      if (!chord) return;
      chord.frets.forEach((fret, idx) => {
        const delayMs = idx * 240;
        setTimeout(() => {
          this.pluckString(idx, fret, 0, 0.46);
          if (onEachString) onEachString(idx);
        }, delayMs);
      });
    }

    playChuck(gainScale = 1.0) {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * 0.065);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, 2.4);
        data[i] = (Math.random() * 2 - 1) * env * 0.7;
      }

      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1450;
      filter.Q.value = 1.3;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.42 * gainScale, now);

      src.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      src.start(now);
    }

    playClick(accent = false) {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(accent ? 1180 : 820, now);
      osc.frequency.exponentialRampToValueAtTime(accent ? 540 : 410, now + 0.035);

      g.gain.setValueAtTime(accent ? 0.22 : 0.13, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.05);
    }

    // ==================== LIVE MIC PITCH DETECTION ====================
    async startMicTuner(onPitch, onError) {
      if (this.isListening) return true;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (onError) onError('Microphone live tuner is not supported in this browser. Use Reference Tone mode below!');
        return false;
      }

      try {
        const ctx = this.ensureContext();
        this.micStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false
          }
        });

        this.micSource = ctx.createMediaStreamSource(this.micStream);
        this.analyser = ctx.createAnalyser();
        this.analyser.fftSize = 4096;
        this.micBuf = new Float32Array(this.analyser.fftSize);
        this.micSource.connect(this.analyser);

        this.isListening = true;
        this.smoothedFreq = null;

        const loop = () => {
          if (!this.isListening) return;
          this.analyser.getFloatTimeDomainData(this.micBuf);
          const freq = this.detectPitch(this.micBuf, ctx.sampleRate);

          if (freq && freq >= 180 && freq <= 560) {
            if (!this.smoothedFreq || Math.abs(freq - this.smoothedFreq) > 30) {
              this.smoothedFreq = freq;
            } else {
              this.smoothedFreq = this.smoothedFreq * 0.72 + freq * 0.28;
            }
            onPitch(this.smoothedFreq);
          } else {
            onPitch(null);
          }
          this.micRaf = requestAnimationFrame(loop);
        };
        loop();
        return true;
      } catch (err) {
        if (onError) {
          onError('Mic access nahi mila (ya permission deny hui). Koi baat nahi — neeche strings tap karke ear-tuning karo!');
        }
        return false;
      }
    }

    stopMicTuner() {
      this.isListening = false;
      if (this.micRaf) {
        cancelAnimationFrame(this.micRaf);
        this.micRaf = null;
      }
      if (this.micStream) {
        this.micStream.getTracks().forEach((t) => t.stop());
        this.micStream = null;
      }
      if (this.micSource) {
        try { this.micSource.disconnect(); } catch (_) {}
        this.micSource = null;
      }
      this.analyser = null;
      this.smoothedFreq = null;
    }

    // Normalized autocorrelation pitch detector tailored for ukulele fundamentals
    detectPitch(buf, sampleRate) {
      const size = buf.length;
      let rms = 0;
      for (let i = 0; i < size; i++) {
        rms += buf[i] * buf[i];
      }
      rms = Math.sqrt(rms / size);
      if (rms < 0.012) return null; // Too quiet

      const minLag = Math.floor(sampleRate / 580); // ~580 Hz max
      const maxLag = Math.floor(sampleRate / 180); // ~180 Hz min
      const windowSize = size - maxLag;

      let bestLag = -1;
      let bestCorr = 0;
      const corrs = new Float32Array(maxLag + 1);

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
        const corr = denom > 0 ? sum / denom : 0;
        corrs[lag] = corr;
        if (corr > bestCorr) {
          bestCorr = corr;
          bestLag = lag;
        }
      }

      if (bestCorr < 0.72 || bestLag <= minLag || bestLag >= maxLag) {
        return null;
      }

      // Parabolic interpolation around bestLag for sub-sample precision
      const y1 = corrs[bestLag - 1];
      const y2 = corrs[bestLag];
      const y3 = corrs[bestLag + 1];
      const denom = 2 * (2 * y2 - y1 - y3);
      const shift = denom !== 0 ? (y3 - y1) / denom : 0;
      const refinedLag = bestLag + Math.max(-0.5, Math.min(0.5, shift));
      return sampleRate / refinedLag;
    }
  }

  window.ukeAudio = new UkeAudioEngine();
})();
