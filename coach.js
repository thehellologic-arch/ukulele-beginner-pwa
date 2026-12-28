/* ==========================================================================
   Ukulele Saathi — Split-Screen Live AI-Style Coach Engine (100% On-Device)
   - Real-time 12-Bin Chromagram Chord & Note Recognition
   - Spectral Tone Clarity / Fret Buzz Detector
   - Strum Onset & Rhythm Steadiness (BPM + Hesitation Gap) Tracker
   - On-Device Camera Framing, Lighting & Left/Right Hand Motion Observer
   - Split-Screen Self-Recording (MediaRecorder) + Post-Session Coach Report
   ========================================================================== */

(function () {
  const HISTORY_KEY = 'ukulele_saathi_coach_history_v1';
  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  // Ideal 12-tone pitch-class templates for beginner ukulele chords
  const CHORD_TEMPLATES = {
    C:  [1.0, 0, 0, 0, 0.85, 0, 0, 0.9, 0, 0, 0, 0],
    Am: [0.85, 0, 0, 0, 0.85, 0, 0, 0, 0, 1.0, 0, 0],
    F:  [0.85, 0, 0, 0, 0, 1.0, 0, 0, 0, 0.85, 0, 0],
    G:  [0, 0, 0.85, 0, 0, 0, 0, 1.0, 0, 0, 0, 0.85],
    Em: [0, 0, 0, 0, 1.0, 0, 0, 0.85, 0, 0, 0, 0.85],
    Dm: [0, 0, 1.0, 0, 0, 0.85, 0, 0, 0, 0.85, 0, 0],
    D:  [0, 0, 1.0, 0, 0, 0, 0.85, 0, 0, 0.85, 0, 0],
    A:  [0, 0.85, 0, 0, 0.85, 0, 0, 0, 0, 1.0, 0, 0],
    G7: [0, 0, 0.75, 0, 0, 0.75, 0, 1.0, 0, 0, 0, 0.75],
    C7: [1.0, 0, 0, 0, 0.75, 0, 0, 0.75, 0, 0, 0.75, 0],
    E7: [0, 0, 0.75, 0, 1.0, 0, 0, 0, 0.75, 0, 0, 0.75],
    Bm: [0, 0, 0.85, 0, 0, 0, 0.85, 0, 0, 0, 0, 1.0]
  };

  const COACH_DRILLS = {
    'free': {
      id: 'free',
      title: 'Free Ukulele Practice',
      subtitle: 'Kuch bhi bajao — Coach aapka chord, clarity, rhythm aur posture observe karega',
      chords: ['C', 'G', 'Am', 'F'],
      targetBpm: 80,
      freeMode: true,
      tip: 'Ukulele ko 25° angle par rakho, wrist relaxed rakho, aur apna favourite chord ya gaana bajao.'
    },
    'c-clean': {
      id: 'c-clean',
      title: 'Day 2 Drill: Clean C Major Ring',
      subtitle: 'Ring finger (3) A string Fret 3 par — bina buzz ke saaf down-strums',
      chords: ['C'],
      targetBpm: 72,
      freeMode: false,
      tip: 'Fret 3 ke metal wire ke theek peeche finger tip se press karo aur 4 steady down-strums bajao.'
    },
    'c-am-switch': {
      id: 'c-am-switch',
      title: 'Day 3 Drill: C ↔ Am Smooth Switch',
      subtitle: 'Har 4 beats par C aur Am ke beech bina ruke switch karo',
      chords: ['C', 'Am'],
      targetBpm: 74,
      freeMode: false,
      tip: 'Chord badalte waqt right hand ko mat roko — slow rakho par rhythm flow tootne mat do!'
    },
    'c-am-f': {
      id: 'c-am-f',
      title: 'Day 4 Drill: 3-Chord Magic (C → Am → F)',
      subtitle: 'Am se F jaate waqt sirf Index finger add karo!',
      chords: ['C', 'Am', 'F'],
      targetBpm: 78,
      freeMode: false,
      tip: 'Middle finger ko G string Fret 2 par anchored rakho jab Am se F par jao.'
    },
    'magic-4': {
      id: 'magic-4',
      title: 'Day 6 Drill: 4-Chord Bollywood Loop (C–G–Am–F)',
      subtitle: '100+ Hindi aur English songs wala iconic progression',
      chords: ['C', 'G', 'Am', 'F'],
      targetBpm: 82,
      freeMode: false,
      tip: 'C se G jaate waqt Ring finger ko E string Fret 3 par slide karo — triangle shape apne aap ban jayega!'
    }
  };

  class LiveUkuleleCoach {
    constructor() {
      this.stream = null;
      this.audioCtx = null;
      this.analyser = null;
      this.freqData = null;
      this.timeData = null;

      // MediaRecorder
      this.mediaRecorder = null;
      this.recordedChunks = [];
      this.recordedBlobUrl = null;
      this.recordedMime = 'video/webm';

      // Canvas for lightweight visual posture/motion tracking
      this.visionCanvas = document.createElement('canvas');
      this.visionCanvas.width = 96;
      this.visionCanvas.height = 54;
      this.visionCtx = this.visionCanvas.getContext('2d', { willReadFrequently: true });
      this.prevFrame = null;

      // State
      this.isCameraOn = false;
      this.isRecording = false;
      this.voiceCoachOn = false;
      this.showOverlay = true;
      this.activeDrillId = 'magic-4';
      this.drillChordIdx = 0;
      this.drillBeatTimer = null;
      this.rafId = null;
      this.visionInterval = null;
      this.sessionClockTimer = null;
      this.sessionSeconds = 0;

      // Live Telemetry Accumulators
      this.resetTelemetry();
      this.lastSpokenAt = 0;
      this.lastCueAt = 0;
      this.prevRms = 0;
      this.lastOnsetTime = 0;

      this.history = this.loadHistory();
    }

    resetTelemetry() {
      this.stats = {
        totalActiveFrames: 0,
        targetMatchFrames: 0,
        claritySamples: [],
        pitchDriftCents: [],
        strumTimestamps: [],
        detectedChordsCount: {},
        brightSamples: [],
        leftMotionSamples: [],
        rightMotionSamples: [],
        syncedMotionStrums: 0,
        maxPauseSec: 0,
        lastActiveAudioTime: 0,
        lowClarityEvents: 0
      };
    }

    loadHistory() {
      try {
        const raw = localStorage.getItem(HISTORY_KEY);
        return raw ? JSON.parse(raw) : [];
      } catch (_) {
        return [];
      }
    }

    saveHistoryEntry(entry) {
      this.history.unshift(entry);
      if (this.history.length > 10) this.history = this.history.slice(0, 10);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(this.history));
      } catch (_) {}
    }

    getActiveDrill() {
      return COACH_DRILLS[this.activeDrillId] || COACH_DRILLS['magic-4'];
    }

    getCurrentTargetChord() {
      const drill = this.getActiveDrill();
      return drill.chords[this.drillChordIdx % drill.chords.length];
    }

    // ==================== CAMERA & MIC START / STOP ====================
    async startCameraAndAudio() {
      if (this.isCameraOn) return true;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        this.setLiveBanner('Camera/Mic is not supported in this browser. Chrome/Safari par HTTPS link kholein.', 'warn');
        return false;
      }

      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 720 },
            height: { ideal: 540 }
          },
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false
          }
        });

        const videoEl = document.getElementById('coachVideo');
        videoEl.srcObject = this.stream;
        await videoEl.play().catch(() => {});

        // Setup Web Audio Analyser on the mic track
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.audioCtx = new AudioCtx();
        if (this.audioCtx.state === 'suspended') {
          await this.audioCtx.resume();
        }
        const source = this.audioCtx.createMediaStreamSource(this.stream);
        this.analyser = this.audioCtx.createAnalyser();
        this.analyser.fftSize = 8192;
        this.analyser.smoothingTimeConstant = 0.72;
        source.connect(this.analyser);

        this.freqData = new Float32Array(this.analyser.frequencyBinCount);
        this.timeData = new Float32Array(this.analyser.fftSize);

        this.isCameraOn = true;
        this.prevFrame = null;
        this.startAnalysisLoops();
        return true;
      } catch (err) {
        this.setLiveBanner(
          'Camera ya Mic permission nahi mili. Browser settings mein Camera & Microphone allow karein aur dobara try karein.',
          'warn'
        );
        return false;
      }
    }

    stopCameraAndAudio() {
      if (this.isRecording) this.stopSession(false);
      this.stopAnalysisLoops();
      this.isCameraOn = false;

      if (this.stream) {
        this.stream.getTracks().forEach((t) => t.stop());
        this.stream = null;
      }
      const videoEl = document.getElementById('coachVideo');
      if (videoEl) videoEl.srcObject = null;

      if (this.audioCtx) {
        this.audioCtx.close().catch(() => {});
        this.audioCtx = null;
      }
      this.analyser = null;
      this.updateCameraButtonsUI();
    }

    // ==================== RECORDING & COACHING SESSION ====================
    async startSession() {
      const ok = await this.startCameraAndAudio();
      if (!ok) return;

      this.resetTelemetry();
      this.sessionSeconds = 0;
      this.drillChordIdx = 0;
      this.lastOnsetTime = 0;
      this.stats.lastActiveAudioTime = performance.now();

      // Hide previous report while recording
      document.getElementById('coachReportPanel').classList.add('is-hidden');
      document.getElementById('coachLivePanel').classList.remove('is-hidden');

      // Setup MediaRecorder if supported
      this.recordedChunks = [];
      if (this.recordedBlobUrl) {
        URL.revokeObjectURL(this.recordedBlobUrl);
        this.recordedBlobUrl = null;
      }

      if (typeof MediaRecorder !== 'undefined' && this.stream) {
        const candidates = [
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=vp8,opus',
          'video/webm',
          'video/mp4'
        ];
        const mime = candidates.find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
        this.recordedMime = mime || 'video/webm';
        try {
          this.mediaRecorder = mime
            ? new MediaRecorder(this.stream, { mimeType: mime })
            : new MediaRecorder(this.stream);
          this.mediaRecorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) this.recordedChunks.push(ev.data);
          };
          this.mediaRecorder.start(500);
        } catch (_) {
          this.mediaRecorder = null;
        }
      }

      this.isRecording = true;
      this.updateCameraButtonsUI();
      this.renderDrillPrompt();

      const drill = this.getActiveDrill();
      this.setLiveBanner(`Coach watching & listening! ${drill.title} — aaram se bajao, main observe kar raha hoon.`, 'good');
      this.speakCoach(`Shuru karo! ${drill.chords[0]} chord se start karo.`);

      // Session duration clock
      if (this.sessionClockTimer) clearInterval(this.sessionClockTimer);
      this.sessionClockTimer = setInterval(() => {
        this.sessionSeconds++;
        const mins = String(Math.floor(this.sessionSeconds / 60)).padStart(2, '0');
        const secs = String(this.sessionSeconds % 60).padStart(2, '0');
        document.getElementById('coachRecTimer').textContent = `${mins}:${secs}`;
      }, 1000);

      // Gentle chord-progression pacing cue for multi-chord drills
      if (this.drillBeatTimer) clearInterval(this.drillBeatTimer);
      if (drill.chords.length > 1) {
        const barMs = (60 / drill.targetBpm) * 4 * 1000;
        this.drillBeatTimer = setInterval(() => {
          this.drillChordIdx = (this.drillChordIdx + 1) % drill.chords.length;
          this.renderDrillPrompt();
        }, barMs);
      }
    }

    stopSession(showReport = true) {
      if (!this.isRecording) return;
      this.isRecording = false;

      if (this.sessionClockTimer) {
        clearInterval(this.sessionClockTimer);
        this.sessionClockTimer = null;
      }
      if (this.drillBeatTimer) {
        clearInterval(this.drillBeatTimer);
        this.drillBeatTimer = null;
      }

      const finalize = () => {
        this.updateCameraButtonsUI();
        if (showReport) {
          this.generateAndShowReport();
        }
      };

      if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
        this.mediaRecorder.onstop = () => {
          if (this.recordedChunks.length > 0) {
            const blob = new Blob(this.recordedChunks, { type: this.recordedMime });
            this.recordedBlobUrl = URL.createObjectURL(blob);
          }
          finalize();
        };
        try {
          this.mediaRecorder.stop();
        } catch (_) {
          finalize();
        }
      } else {
        finalize();
      }
    }

    // ==================== REAL-TIME AUDIO + VISION LOOPS ====================
    startAnalysisLoops() {
      this.stopAnalysisLoops();

      const audioTick = () => {
        if (!this.isCameraOn || !this.analyser) return;
        this.analyzeAudioFrame();
        this.rafId = requestAnimationFrame(audioTick);
      };
      this.rafId = requestAnimationFrame(audioTick);

      // Run visual posture/motion observer at ~8 fps (very battery-friendly)
      this.visionInterval = setInterval(() => {
        if (!this.isCameraOn) return;
        this.analyzeVideoFrame();
      }, 125);
    }

    stopAnalysisLoops() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (this.visionInterval) {
        clearInterval(this.visionInterval);
        this.visionInterval = null;
      }
    }

    analyzeAudioFrame() {
      this.analyser.getFloatTimeDomainData(this.timeData);
      this.analyser.getFloatFrequencyData(this.freqData);

      // 1. RMS loudness
      let sumSq = 0;
      for (let i = 0; i < this.timeData.length; i++) {
        sumSq += this.timeData[i] * this.timeData[i];
      }
      const rms = Math.sqrt(sumSq / this.timeData.length);
      const levelPct = Math.min(100, Math.round(rms * 520));
      const meterEl = document.getElementById('coachAudioLevel');
      if (meterEl) meterEl.style.width = `${levelPct}%`;

      const now = performance.now();

      // Detect strum onset (sharp positive jump in energy)
      const rmsDelta = rms - this.prevRms;
      this.prevRms = rms * 0.65 + this.prevRms * 0.35;

      if (rms > 0.028 && rmsDelta > 0.012 && now - this.lastOnsetTime > 190) {
        this.lastOnsetTime = now;
        this.pulseRhythmDot();
        if (this.isRecording) {
          this.stats.strumTimestamps.push(now);
          // Check if right-hand camera zone moved recently (audio-visual sync)
          const recentMotion = this.stats.rightMotionSamples.slice(-3);
          const avgRecent = recentMotion.length
            ? recentMotion.reduce((a, b) => a + b, 0) / recentMotion.length
            : 0;
          if (avgRecent > 5) this.stats.syncedMotionStrums++;
        }
      }

      // Silence / hesitation tracking during recording
      if (rms < 0.016) {
        if (this.isRecording && this.stats.lastActiveAudioTime > 0) {
          const gapSec = (now - this.stats.lastActiveAudioTime) / 1000;
          if (gapSec > this.stats.maxPauseSec) this.stats.maxPauseSec = gapSec;
          if (gapSec > 3.2 && now - this.lastCueAt > 4500) {
            this.lastCueAt = now;
            this.setLiveBanner('Ukulele bajate raho — slow rakho par rukna mat!', 'info');
          }
        }
        return;
      }

      if (this.isRecording) {
        this.stats.lastActiveAudioTime = now;
      }

      // 2. 12-Bin Chromagram Chord Detection (220 Hz - 1650 Hz)
      const sampleRate = this.audioCtx.sampleRate;
      const binHz = sampleRate / this.analyser.fftSize;
      const minBin = Math.max(1, Math.floor(215 / binHz));
      const maxBin = Math.min(this.freqData.length - 1, Math.ceil(1650 / binHz));

      const chroma = new Float32Array(12);
      const magnitudes = [];
      let peakMag = 0;

      for (let b = minBin; b <= maxBin; b++) {
        const db = this.freqData[b];
        if (db < -82) continue;
        const mag = Math.pow(10, (db + 90) / 22);
        magnitudes.push(mag);
        if (mag > peakMag) peakMag = mag;

        const freq = b * binHz;
        const midi = Math.round(12 * Math.log2(freq / 440) + 69);
        const pc = ((midi % 12) + 12) % 12;
        chroma[pc] += mag;
      }

      // Normalize chroma
      let chromaNorm = 0;
      for (let i = 0; i < 12; i++) chromaNorm += chroma[i] * chroma[i];
      chromaNorm = Math.sqrt(chromaNorm);
      if (chromaNorm < 0.001) return;

      // Spectral clarity (peak-to-average ratio — high for clean nylon resonance, low for buzzy/muted noise)
      const avgMag = magnitudes.length ? magnitudes.reduce((a, b) => a + b, 0) / magnitudes.length : 1;
      const clarityRatio = Math.min(100, Math.round(((peakMag / (avgMag + 0.0001)) - 2.2) * 14));
      const clampedClarity = Math.max(18, Math.min(100, clarityRatio));

      // Best matching chord via cosine similarity
      let bestChord = '—';
      let bestSim = 0;
      Object.keys(CHORD_TEMPLATES).forEach((chordId) => {
        const tpl = CHORD_TEMPLATES[chordId];
        let dot = 0;
        let tplNorm = 0;
        for (let i = 0; i < 12; i++) {
          dot += chroma[i] * tpl[i];
          tplNorm += tpl[i] * tpl[i];
        }
        const sim = dot / (chromaNorm * Math.sqrt(tplNorm));
        if (sim > bestSim) {
          bestSim = sim;
          bestChord = chordId;
        }
      });

      // Pitch drift check via autocorrelation (from audio.js)
      let driftCents = null;
      const pitchFreq = window.ukeAudio.detectPitch(this.timeData, sampleRate);
      if (pitchFreq && pitchFreq >= 220 && pitchFreq <= 540) {
        const midiFloat = 12 * Math.log2(pitchFreq / 440) + 69;
        const nearestMidi = Math.round(midiFloat);
        driftCents = (midiFloat - nearestMidi) * 100;
      }

      // Update Live HUD
      const detectedLabel = bestSim >= 0.62 ? bestChord : 'Listening…';
      const chordHud = document.getElementById('coachDetectedChord');
      if (chordHud) chordHud.textContent = detectedLabel;

      const clarityHud = document.getElementById('coachClarityVal');
      if (clarityHud) clarityHud.textContent = `${clampedClarity}%`;

      const tuningHud = document.getElementById('coachTuneStatus');
      if (tuningHud && driftCents !== null) {
        if (Math.abs(driftCents) <= 12) {
          tuningHud.textContent = 'In Tune ✓';
          tuningHud.className = 'hud-val is-good';
        } else if (driftCents < 0) {
          tuningHud.textContent = `Flat (${Math.round(driftCents)}¢)`;
          tuningHud.className = 'hud-val is-warn';
        } else {
          tuningHud.textContent = `Sharp (+${Math.round(driftCents)}¢)`;
          tuningHud.className = 'hud-val is-warn';
        }
      }

      // Accumulate telemetry when recording
      if (this.isRecording && bestSim >= 0.56) {
        this.stats.totalActiveFrames++;
        this.stats.claritySamples.push(clampedClarity);
        if (clampedClarity < 44) this.stats.lowClarityEvents++;
        if (driftCents !== null) this.stats.pitchDriftCents.push(driftCents);

        const drill = this.getActiveDrill();
        const targetChord = this.getCurrentTargetChord();
        if (bestSim >= 0.64) {
          this.stats.detectedChordsCount[bestChord] = (this.stats.detectedChordsCount[bestChord] || 0) + 1;
        }

        const isTargetMatch = drill.freeMode
          ? bestSim >= 0.66
          : (bestChord === targetChord && bestSim >= 0.62);

        if (isTargetMatch) {
          this.stats.targetMatchFrames++;
        }

        // Real-time coaching nudges (throttled to every ~3.5s)
        if (now - this.lastCueAt > 3600) {
          this.lastCueAt = now;
          if (clampedClarity < 42) {
            this.setLiveBanner('Thoda buzz ya mute sound aaya — fingertip se fret wire ke paas press karo.', 'warn');
            this.speakCoach('Fret ke paas saaf dabao, thoda buzz aa raha hai.');
          } else if (!drill.freeMode && bestChord === targetChord && bestSim >= 0.68) {
            this.setLiveBanner(`Zabardast! ${targetChord} chord bilkul clean baj raha hai ✓`, 'good');
            this.speakCoach(`Bahut badhiya! ${targetChord} bilkul clean hai.`);
          } else if (!drill.freeMode && bestSim >= 0.66 && bestChord !== targetChord) {
            this.setLiveBanner(`Abhi ${bestChord} sunayi diya — target chord ${targetChord} try karo.`, 'info');
          } else if (driftCents !== null && Math.abs(driftCents) > 22) {
            this.setLiveBanner('Ukulele thoda out-of-tune lag raha hai — session ke baad Tuner check kar lena.', 'warn');
          }
        }
      }
    }

    analyzeVideoFrame() {
      const videoEl = document.getElementById('coachVideo');
      if (!videoEl || videoEl.readyState < 2) return;

      const w = this.visionCanvas.width;
      const h = this.visionCanvas.height;
      this.visionCtx.drawImage(videoEl, 0, 0, w, h);
      const frame = this.visionCtx.getImageData(0, 0, w, h).data;

      let lumaSum = 0;
      let leftDiff = 0;
      let rightDiff = 0;
      const halfW = w / 2;
      const totalPx = w * h;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const luma = 0.299 * frame[i] + 0.587 * frame[i + 1] + 0.114 * frame[i + 2];
          lumaSum += luma;

          if (this.prevFrame) {
            const prevLuma = this.prevFrame[y * w + x];
            const diff = Math.abs(luma - prevLuma);
            if (x < halfW) leftDiff += diff;
            else rightDiff += diff;
          }
        }
      }

      // Store luma buffer for next frame diff
      if (!this.prevFrame) this.prevFrame = new Float32Array(totalPx);
      for (let p = 0; p < totalPx; p++) {
        const i = p * 4;
        this.prevFrame[p] = 0.299 * frame[i] + 0.587 * frame[i + 1] + 0.114 * frame[i + 2];
      }

      const avgBrightness = lumaSum / totalPx;
      const leftMotion = leftDiff / (totalPx / 2);
      const rightMotion = rightDiff / (totalPx / 2);

      // Update live posture/camera HUD
      const postureEl = document.getElementById('coachPostureStatus');
      if (postureEl) {
        if (avgBrightness < 42) {
          postureEl.textContent = 'Low Light';
          postureEl.className = 'hud-val is-warn';
        } else if (leftMotion > 3.5 || rightMotion > 3.5) {
          postureEl.textContent = 'Active Flow ✓';
          postureEl.className = 'hud-val is-good';
        } else {
          postureEl.textContent = 'Framed ✓';
          postureEl.className = 'hud-val';
        }
      }

      if (this.isRecording) {
        this.stats.brightSamples.push(avgBrightness);
        this.stats.leftMotionSamples.push(leftMotion);
        this.stats.rightMotionSamples.push(rightMotion);
      }
    }

    // ==================== POST-SESSION REAL COACH REPORT ====================
    generateAndShowReport() {
      const drill = this.getActiveDrill();
      const s = this.stats;

      // 1. Chord & Pitch Accuracy (0-100)
      let chordScore = 0;
      if (s.totalActiveFrames >= 6) {
        const matchRatio = s.targetMatchFrames / s.totalActiveFrames;
        chordScore = Math.min(100, Math.round(45 + matchRatio * 55));
      } else if (s.strumTimestamps.length > 0) {
        chordScore = 58;
      }

      // 2. Tone Clarity Score (0-100)
      const avgClarity = s.claritySamples.length
        ? Math.round(s.claritySamples.reduce((a, b) => a + b, 0) / s.claritySamples.length)
        : 0;
      const clarityScore = s.claritySamples.length ? Math.min(100, Math.max(30, avgClarity)) : 0;

      // 3. Rhythm Steadiness Score + Estimated BPM
      let rhythmScore = 0;
      let estBpm = 0;
      if (s.strumTimestamps.length >= 3) {
        const intervals = [];
        for (let i = 1; i < s.strumTimestamps.length; i++) {
          const dt = s.strumTimestamps[i] - s.strumTimestamps[i - 1];
          if (dt >= 220 && dt <= 2400) intervals.push(dt);
        }
        if (intervals.length >= 2) {
          const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
          const variance = intervals.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / intervals.length;
          const cv = Math.sqrt(variance) / mean; // 0 = metronome perfect, 0.5 = uneven
          estBpm = Math.round(60000 / mean);
          rhythmScore = Math.max(35, Math.min(100, Math.round(100 - cv * 115)));
        } else {
          rhythmScore = 55;
        }
      } else if (s.strumTimestamps.length > 0) {
        rhythmScore = 48;
      }

      // 4. Visual Posture & Hand Flow Score (0-100)
      const avgBright = s.brightSamples.length
        ? s.brightSamples.reduce((a, b) => a + b, 0) / s.brightSamples.length
        : 100;
      const avgMotion = s.rightMotionSamples.length
        ? (s.rightMotionSamples.reduce((a, b) => a + b, 0) + s.leftMotionSamples.reduce((a, b) => a + b, 0)) /
          (s.rightMotionSamples.length * 2)
        : 0;

      let postureScore = 76;
      if (avgBright < 45) postureScore -= 18;
      else if (avgBright >= 70) postureScore += 10;
      if (avgMotion >= 3.2 && avgMotion <= 24) postureScore += 12;
      else if (avgMotion < 1.5) postureScore -= 12;
      postureScore = Math.max(40, Math.min(100, Math.round(postureScore)));

      const playedAudio = s.totalActiveFrames >= 4 || s.strumTimestamps.length >= 2;
      const overallScore = playedAudio
        ? Math.round(chordScore * 0.34 + clarityScore * 0.26 + rhythmScore * 0.24 + postureScore * 0.16)
        : Math.round(postureScore * 0.4);

      // Tuning drift summary
      const avgDrift = s.pitchDriftCents.length
        ? s.pitchDriftCents.reduce((a, b) => a + b, 0) / s.pitchDriftCents.length
        : 0;

      // Top detected chords
      const topChords = Object.entries(s.detectedChordsCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([c]) => c);

      // Build Personalized Real-Coach Hinglish Suggestions
      const suggestions = [];

      if (!playedAudio) {
        suggestions.push({
          type: 'warn',
          title: 'Ukulele ki awaaz thodi kam sunayi di',
          text: 'Phone/laptop mic ke thoda paas baitho aur strings ko thoda confident strum karo taaki Coach har chord clearly analyze kar sake.'
        });
      } else {
        if (Math.abs(avgDrift) > 16) {
          suggestions.push({
            type: 'warn',
            title: `Tuning Check Needed (${avgDrift < 0 ? 'Thoda Flat' : 'Thoda Sharp'})`,
            text: `Aapke ukulele ka pitch average ${Math.round(avgDrift)} cents off tha. Next practice se pehle Tuner tab mein 30 seconds G-C-E-A tune kar lo — chord sound turant 2x sweet ho jayega!`
          });
        } else if (s.pitchDriftCents.length > 0) {
          suggestions.push({
            type: 'good',
            title: 'Tuning bilkul solid hai ✓',
            text: 'Aapke ukulele ki strings acche se tuned sunayi di — isi aadat ko har practice se pehle maintain rakho.'
          });
        }

        if (clarityScore < 62 || s.lowClarityEvents > Math.max(5, s.totalActiveFrames * 0.28)) {
          suggestions.push({
            type: 'warn',
            title: 'Fret Buzz / Muted Strings kam karo',
            text: 'Kuch strums mein strings halki mute ya buzz hui. Left-hand fingers ko thoda curve (arch) karke bilkul fingertip se fret wire ke theek peeche press karo.'
          });
        } else {
          suggestions.push({
            type: 'good',
            title: 'Clean Nylon Ring! ✓',
            text: `Tone clarity ${clarityScore}% rahi — aapki left-hand finger placement saaf aur buzzy-free baj rahi hai.`
          });
        }

        if (s.maxPauseSec > 2.4 && drill.chords.length > 1) {
          suggestions.push({
            type: 'warn',
            title: `Chord Change Pause (${s.maxPauseSec.toFixed(1)}s gap detect hua)`,
            text: 'Chord badalte waqt right hand ruk raha hai. Chords tab ke 60-Second Switch Trainer mein 60 BPM par practice karo — muscle memory 3 din mein smooth ho jayegi!'
          });
        } else if (rhythmScore >= 75) {
          suggestions.push({
            type: 'good',
            title: `Smooth Rhythm Flow (~${estBpm || drill.targetBpm} BPM) ✓`,
            text: 'Aapki strumming timing steady rahi! Ab Strum Lab mein Island Strum (D – D U – U D U) try karne ka sahi time hai.'
          });
        } else {
          suggestions.push({
            type: 'info',
            title: 'Tempo ko thoda aur steady banao',
            text: `Aapne ${s.strumTimestamps.length} strums kiye. Strum Lab mein Metronome Click ON karke 65–75 BPM par 2 minute play-along karne se timing lock ho jayegi.`
          });
        }

        if (!drill.freeMode && chordScore < 70) {
          suggestions.push({
            type: 'info',
            title: `Target Chords (${drill.chords.join(' → ')}) Focus`,
            text: topChords.length
              ? `Session mein zyada ${topChords.join(', ')} detect hua. Har chord ko Chords tab mein 1-by-1 pluck karke check karo ki saari 4 strings match karein.`
              : `Har chord ko dheere 4 baar bajakar uski sound yaad karo, phir switch karo.`
          });
        }
      }

      if (avgBright < 48) {
        suggestions.push({
          type: 'info',
          title: 'Camera Framing & Lighting Tip',
          text: 'Light thodi dim thi — saamne se thodi roshni aane do aur thoda peeche baitho taaki fretboard aur strumming wrist dono clearly observe ho sakein.'
        });
      }

      // Render Report UI
      document.getElementById('coachLivePanel').classList.add('is-hidden');
      document.getElementById('coachReportPanel').classList.remove('is-hidden');

      document.getElementById('reportOverallScore').textContent = `${overallScore}/100`;
      document.getElementById('reportDrillTitle').textContent = `${drill.title} · ${this.sessionSeconds}s session`;
      document.getElementById('reportChordScore').textContent = `${chordScore}%`;
      document.getElementById('reportClarityScore').textContent = `${clarityScore}%`;
      document.getElementById('reportRhythmScore').textContent = `${rhythmScore}%`;
      document.getElementById('reportPostureScore').textContent = `${postureScore}%`;

      document.getElementById('reportDetectedSummary').textContent = topChords.length
        ? `Detected Chords: ${topChords.join(' · ')}  |  Strums: ${s.strumTimestamps.length}${estBpm ? ` (~${estBpm} BPM)` : ''}`
        : `Strums detected: ${s.strumTimestamps.length} · Play closer to mic for full chord tracking`;

      document.getElementById('reportSuggestionsList').innerHTML = suggestions
        .map(
          (item) => `
          <div class="coach-tip-card is-${item.type}">
            <strong>${item.title}</strong>
            <p>${item.text}</p>
          </div>`
        )
        .join('');

      // Setup Recorded Video Playback & Download
      const replayWrap = document.getElementById('coachReplayWrap');
      const replayVideo = document.getElementById('coachReplayVideo');
      const downloadBtn = document.getElementById('coachDownloadBtn');

      if (this.recordedBlobUrl) {
        replayWrap.classList.remove('is-hidden');
        replayVideo.src = this.recordedBlobUrl;
        downloadBtn.href = this.recordedBlobUrl;
        downloadBtn.download = `ukulele-practice-${new Date().toISOString().slice(0, 10)}.webm`;
        downloadBtn.classList.remove('is-hidden');
      } else {
        replayWrap.classList.add('is-hidden');
        downloadBtn.classList.add('is-hidden');
      }

      // Save to history
      this.saveHistoryEntry({
        date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
        drill: drill.title,
        duration: this.sessionSeconds,
        score: overallScore,
        strums: s.strumTimestamps.length,
        topChords: topChords.slice(0, 3)
      });
      this.renderHistory();

      // Voice summary
      if (overallScore >= 80) {
        this.speakCoach(`Shabaash! Aapka coach score ${overallScore} aaya. Bahut clean practice thi!`);
      } else if (playedAudio) {
        this.speakCoach(`Badhiya koshish! Coach score ${overallScore}. Suggestions padh kar agla round aur clean bajao.`);
      }
    }

    // ==================== UI HELPERS ====================
    pulseRhythmDot() {
      const dot = document.getElementById('coachRhythmPulse');
      if (!dot) return;
      dot.classList.remove('is-beat');
      void dot.offsetWidth;
      dot.classList.add('is-beat');
    }

    setLiveBanner(text, tone = 'info') {
      const el = document.getElementById('coachLiveBanner');
      if (!el) return;
      el.textContent = text;
      el.className = `coach-live-banner is-${tone}`;
    }

    speakCoach(text) {
      if (!this.voiceCoachOn || !('speechSynthesis' in window)) return;
      const now = performance.now();
      if (now - this.lastSpokenAt < 3500) return;
      this.lastSpokenAt = now;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'en-IN';
        u.rate = 1.02;
        window.speechSynthesis.speak(u);
      } catch (_) {}
    }

    renderDrillPrompt() {
      const drill = this.getActiveDrill();
      const targetChord = this.getCurrentTargetChord();

      document.getElementById('coachDrillSubtitle').textContent = drill.subtitle;
      document.getElementById('coachTargetChordName').textContent = drill.freeMode
        ? 'Free Jam'
        : targetChord;

      const seqWrap = document.getElementById('coachChordSequence');
      seqWrap.innerHTML = drill.chords
        .map(
          (c, i) => `
          <button type="button" class="coach-seq-pill ${!drill.freeMode && i === this.drillChordIdx ? 'is-active' : ''}" data-hear-chord="${c}">
            ${c}
          </button>`
        )
        .join('');

      seqWrap.querySelectorAll('[data-hear-chord]').forEach((btn) => {
        btn.addEventListener('click', () => {
          window.ukeAudio.strumChord(btn.dataset.hearChord, 'D', 0.9);
        });
      });

      const miniWrap = document.getElementById('coachTargetSvg');
      if (miniWrap && window.renderUkeChordSvg) {
        miniWrap.innerHTML = window.renderUkeChordSvg(targetChord, { compact: true });
      }
    }

    updateCameraButtonsUI() {
      const camBtn = document.getElementById('coachCamToggleBtn');
      const recBtn = document.getElementById('coachRecordBtn');
      const placeholder = document.getElementById('coachCamPlaceholder');
      const recBadge = document.getElementById('coachRecBadge');

      if (placeholder) placeholder.classList.toggle('is-hidden', this.isCameraOn);
      if (camBtn) camBtn.textContent = this.isCameraOn ? 'Camera Off' : 'Turn On Camera';
      if (recBtn) {
        recBtn.textContent = this.isRecording ? 'Stop & Get Coach Report' : 'Start Coach & Record';
        recBtn.classList.toggle('is-recording', this.isRecording);
      }
      if (recBadge) recBadge.classList.toggle('is-hidden', !this.isRecording);
    }

    renderHistory() {
      const list = document.getElementById('coachHistoryList');
      if (!list) return;
      if (!this.history.length) {
        list.innerHTML = '<p class="section-hint">Abhi koi recorded practice session nahi hai — upar "Start Coach & Record" dabakar apna pehla session record karo!</p>';
        return;
      }
      list.innerHTML = this.history
        .map(
          (h) => `
          <div class="history-row">
            <div>
              <strong>${h.drill}</strong>
              <span class="history-meta">${h.date} · ${h.duration}s · ${h.strums} strums${h.topChords.length ? ` · ${h.topChords.join(', ')}` : ''}</span>
            </div>
            <span class="history-score">${h.score}/100</span>
          </div>`
        )
        .join('');
    }

    selectDrill(drillId) {
      if (!COACH_DRILLS[drillId]) return;
      this.activeDrillId = drillId;
      this.drillChordIdx = 0;
      const sel = document.getElementById('coachDrillSelect');
      if (sel) sel.value = drillId;
      this.renderDrillPrompt();
    }

    initUI() {
      const drillSel = document.getElementById('coachDrillSelect');
      if (drillSel) {
        drillSel.innerHTML = Object.values(COACH_DRILLS)
          .map((d) => `<option value="${d.id}">${d.title}</option>`)
          .join('');
        drillSel.value = this.activeDrillId;
        drillSel.addEventListener('change', (e) => {
          this.selectDrill(e.target.value);
          this.setLiveBanner(this.getActiveDrill().tip, 'info');
        });
      }

      document.getElementById('coachCamToggleBtn').addEventListener('click', () => {
        if (this.isCameraOn) this.stopCameraAndAudio();
        else this.startCameraAndAudio().then(() => this.updateCameraButtonsUI());
      });

      document.getElementById('coachPlaceholderStartBtn').addEventListener('click', () => {
        this.startSession();
      });

      document.getElementById('coachRecordBtn').addEventListener('click', () => {
        if (this.isRecording) this.stopSession(true);
        else this.startSession();
      });

      document.getElementById('coachVoiceToggle').addEventListener('click', (e) => {
        this.voiceCoachOn = !this.voiceCoachOn;
        e.currentTarget.setAttribute('aria-pressed', String(this.voiceCoachOn));
        e.currentTarget.textContent = this.voiceCoachOn ? 'Voice Coach: On' : 'Voice Coach: Off';
        if (this.voiceCoachOn) this.speakCoach('Voice coach on ho gaya hai. Chalo practice shuru karte hain!');
      });

      document.getElementById('coachOverlayToggle').addEventListener('click', (e) => {
        this.showOverlay = !this.showOverlay;
        e.currentTarget.setAttribute('aria-pressed', String(this.showOverlay));
        document.getElementById('coachPostureOverlay').classList.toggle('is-hidden', !this.showOverlay);
      });

      document.getElementById('coachHearTargetBtn').addEventListener('click', () => {
        window.ukeAudio.strumChord(this.getCurrentTargetChord(), 'D', 1.0);
      });

      document.getElementById('coachPracticeAgainBtn').addEventListener('click', () => {
        document.getElementById('coachReportPanel').classList.add('is-hidden');
        document.getElementById('coachLivePanel').classList.remove('is-hidden');
      });

      this.renderDrillPrompt();
      this.updateCameraButtonsUI();
      this.renderHistory();
    }
  }

  window.ukeCoach = new LiveUkuleleCoach();
})();
