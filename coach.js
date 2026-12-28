/* ==========================================================================
   Ukulele Saathi — Split-Screen Live Fingerstyle Coach Engine
   - Wait-for-Pluck Real-Time Single-Note Listener (hears every string!)
   - Rhythm Flow Mode + Interactive Demo Playback
   - Live Mirrored Camera + Ukulele Silhouette + Hand Motion Observer
   - MediaRecorder Video+Audio Self-Recording & Real Fingerstyle Coach Report
   ========================================================================== */

(function () {
  const HISTORY_KEY = 'ukulele_saathi_fingerstyle_history_v1';
  const DATA = window.UKE_DATA;
  const AUDIO = window.ukeAudio;

  class FingerstyleCoach {
    constructor() {
      this.activeDrillIdx = 0;
      this.practiceMode = 'wait'; // 'wait' | 'flow'
      this.currentStepIdx = 0;
      this.hitSteps = new Set();

      // Media & Live Listening
      this.stream = null;
      this.hasVideo = false;
      this.isListening = false;
      this.isRecording = false;
      this.isDemoPlaying = false;
      this.voiceOn = false;
      this.guideVisible = true;
      this.guideFlipped = false;
      this.highBoost = true;

      // MediaRecorder
      this.mediaRecorder = null;
      this.recordedChunks = [];
      this.recordedBlobUrl = null;
      this.recordedMime = 'video/webm';

      // Loops & Timers
      this.rafId = null;
      this.visionTimer = null;
      this.flowTimer = null;
      this.demoTimer = null;
      this.recClockTimer = null;
      this.recSeconds = 0;

      // Debounce for note advancement
      this.lastMatchAt = 0;
      this.lastMatchedMidi = null;
      this.lastCueAt = 0;
      this.lastSpokenAt = 0;

      // Vision canvas (96x54 ultra-lightweight)
      this.vCanvas = document.createElement('canvas');
      this.vCanvas.width = 96;
      this.vCanvas.height = 54;
      this.vCtx = this.vCanvas.getContext('2d', { willReadFrequently: true });
      this.prevLuma = null;

      this.history = this.loadHistory();
      this.resetTelemetry();
    }

    resetTelemetry() {
      this.stats = {
        totalPlucksHeard: 0,
        matchedSteps: 0,
        missedSteps: 0,
        claritySamples: [],
        driftCents: [],
        pluckTimes: [],
        missedStrings: { G: 0, C: 0, E: 0, A: 0 },
        detectedNotes: {},
        brightSamples: [],
        rightHandMotion: [],
        leftHandMotion: [],
        roundsCompleted: 0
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

    saveHistory(entry) {
      this.history.unshift(entry);
      if (this.history.length > 12) this.history = this.history.slice(0, 12);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(this.history));
      } catch (_) {}
      if (window.renderHistoryModal) window.renderHistoryModal();
    }

    getDrill() {
      return DATA.drills[this.activeDrillIdx] || DATA.drills[0];
    }

    getCurrentStep() {
      const drill = this.getDrill();
      return drill.steps[this.currentStepIdx % drill.steps.length];
    }

    // ==================== RENDER 4-STRING UKULELE TAB ====================
    renderTab() {
      const drill = this.getDrill();
      const track = document.getElementById('tabScrollTrack');

      // Standard ukulele TAB rows top-to-bottom: A (3), E (2), C (1), G (0)
      const rowStrings = [3, 2, 1, 0];

      track.innerHTML = drill.steps
        .map((step, colIdx) => {
          const prevChord = colIdx > 0 ? drill.steps[colIdx - 1].chord : null;
          const isChordStart = colIdx === 0 || step.chord !== prevChord;
          const isCurrent = colIdx === this.currentStepIdx;
          const isHit = this.hitSteps.has(colIdx);

          const linesHtml = rowStrings
            .map((strIdx) => {
              const note = step.notes.find((n) => n.string === strIdx);
              if (!note) return '<div class="tab-cell"></div>';
              return `
                <div class="tab-cell">
                  <span class="tab-note-dot finger-${note.finger}" title="${DATA.strings[strIdx].name} string fret ${note.fret} (${note.finger})">
                    ${note.fret}
                  </span>
                </div>`;
            })
            .join('');

          return `
            <div class="tab-col ${isChordStart ? 'is-chord-start' : ''} ${isCurrent ? 'is-current' : ''} ${isHit ? 'is-hit' : ''}" data-step-idx="${colIdx}">
              <div class="tab-col-lines">${linesHtml}</div>
              <div class="tab-col-foot">${isChordStart ? `<strong>${step.chord}</strong>` : step.fingerLabel}</div>
            </div>`;
        })
        .join('');

      track.querySelectorAll('.tab-col').forEach((col) => {
        col.addEventListener('click', () => {
          const idx = Number(col.dataset.stepIdx);
          AUDIO.unlockSync();
          this.currentStepIdx = idx;
          AUDIO.playTabStep(drill.steps[idx], 0.52);
          this.updateTabHighlight(true);
        });
      });

      this.updateTabHighlight(false);
    }

    updateTabHighlight(scrollIntoView = true) {
      const drill = this.getDrill();
      const step = this.getCurrentStep();

      document.getElementById('tabHoldChord').textContent = step.chord;
      document.getElementById('tabPatternTitle').textContent = drill.title;
      document.getElementById('stepProgressPill').textContent = `${this.hitSteps.size} / ${drill.steps.length}`;

      // Exact clear Hinglish instruction for the current pluck
      if (step.isPinch) {
        const names = step.notes.map((n) => `${DATA.strings[n.string].name}(${n.finger})`).join(' + ');
        document.getElementById('tabTargetPrompt').textContent = `Hold ${step.chord} · Pinch ${names} ek saath!`;
      } else {
        const n = step.notes[0];
        const s = DATA.strings[n.string];
        document.getElementById('tabTargetPrompt').textContent = `Hold ${step.chord} · ${s.fingerName} → ${s.name} string (Fret ${n.fret} · ${n.noteName})`;
      }

      const cols = document.querySelectorAll('#tabScrollTrack .tab-col');
      cols.forEach((col, i) => {
        col.classList.toggle('is-current', i === this.currentStepIdx);
        col.classList.toggle('is-hit', this.hitSteps.has(i));
      });

      if (scrollIntoView && cols[this.currentStepIdx]) {
        cols[this.currentStepIdx].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }

    // ==================== PLAY INTERACTIVE DEMO ====================
    toggleDemo() {
      AUDIO.unlockSync();
      if (this.isDemoPlaying) {
        this.stopDemo();
        return;
      }
      this.stopFlowMode();
      this.isDemoPlaying = true;
      document.getElementById('playDemoBtn').textContent = '■ Stop';

      const drill = this.getDrill();
      const stepMs = (60 / drill.bpm / 2) * 1000;
      let idx = 0;

      const tick = () => {
        if (!this.isDemoPlaying) return;
        this.currentStepIdx = idx;
        this.updateTabHighlight(true);
        AUDIO.playTabStep(drill.steps[idx], 0.5);
        idx++;
        if (idx >= drill.steps.length) {
          this.stopDemo();
          this.currentStepIdx = 0;
          this.updateTabHighlight(true);
          this.setWhisper('Ab aapki baari! Same pattern apne ukulele par pluck karo.', 'info');
        }
      };

      tick();
      this.demoTimer = setInterval(tick, stepMs);
    }

    stopDemo() {
      this.isDemoPlaying = false;
      if (this.demoTimer) {
        clearInterval(this.demoTimer);
        this.demoTimer = null;
      }
      document.getElementById('playDemoBtn').textContent = '▶ Demo';
    }

    // ==================== START CAMERA + HIGH-SENSITIVITY MIC ====================
    async startMedia(withVideo = true) {
      // CRITICAL: Unlock AudioContext SYNCHRONOUSLY before awaiting getUserMedia!
      AUDIO.unlockSync();
      AUDIO.setSensitivity(this.highBoost ? 3.8 : 2.2);

      if (this.isListening) {
        this.stopMedia();
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        this.setWhisper('Browser mein Mic/Camera support nahi mila — Chrome ya Safari HTTPS par open karein.', 'warn');
        return false;
      }

      try {
        const constraints = {
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false
          },
          video: withVideo
            ? { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 540 } }
            : false
        };

        this.stream = await navigator.mediaDevices.getUserMedia(constraints);
        this.hasVideo = withVideo && this.stream.getVideoTracks().length > 0;

        if (this.hasVideo) {
          const videoEl = document.getElementById('coachVideo');
          videoEl.srcObject = this.stream;
          await videoEl.play().catch(() => {});
        }

        // Attach boosted mic analyser
        AUDIO.attachMicStream(this.stream);
        this.isListening = true;
        this.prevLuma = null;

        this.updateMediaUI();
        this.startLiveLoops();

        const drill = this.getDrill();
        this.setWhisper(
          this.hasVideo
            ? `Live Coach ON! ${drill.coachIntro}`
            : `Mic Listening ON! Apna ukulele pluck karo — har note upar live dikhega.`,
          'good'
        );

        if (this.practiceMode === 'flow') {
          this.startFlowMode();
        }
        return true;
      } catch (err) {
        // Fallback: if camera failed, try mic-only automatically!
        if (withVideo) {
          this.setWhisper('Camera access nahi mila — Mic-only mode try kar raha hoon...', 'warn');
          return this.startMedia(false);
        }
        this.setWhisper('Microphone permission allow karein (browser address bar ke lock icon mein) aur dobara tap karein.', 'warn');
        return false;
      }
    }

    stopMedia() {
      if (this.isRecording) this.stopRecording(false);
      this.stopDemo();
      this.stopFlowMode();
      this.stopLiveLoops();
      AUDIO.detachMicStream();

      if (this.stream) {
        this.stream.getTracks().forEach((t) => t.stop());
        this.stream = null;
      }
      const videoEl = document.getElementById('coachVideo');
      if (videoEl) videoEl.srcObject = null;

      this.hasVideo = false;
      this.isListening = false;
      this.updateMediaUI();
      this.setWhisper('Camera & Mic band kar diye. Dobara shuru karne ke liye Start dabao.', 'info');
    }

    // ==================== RECORDING & REAL COACH SESSION ====================
    async toggleRecording() {
      AUDIO.unlockSync();
      if (this.isRecording) {
        this.stopRecording(true);
        return;
      }

      if (!this.isListening) {
        const ok = await this.startMedia(true);
        if (!ok) return;
      }

      this.stopDemo();
      this.resetTelemetry();
      this.currentStepIdx = 0;
      this.hitSteps.clear();
      this.renderTab();
      this.recSeconds = 0;

      // Setup MediaRecorder
      this.recordedChunks = [];
      if (this.recordedBlobUrl) {
        URL.revokeObjectURL(this.recordedBlobUrl);
        this.recordedBlobUrl = null;
      }

      if (typeof MediaRecorder !== 'undefined' && this.stream) {
        const mimes = this.hasVideo
          ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']
          : ['audio/webm', 'audio/mp4'];
        const chosen = mimes.find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
        this.recordedMime = chosen || (this.hasVideo ? 'video/webm' : 'audio/webm');
        try {
          this.mediaRecorder = chosen
            ? new MediaRecorder(this.stream, { mimeType: chosen })
            : new MediaRecorder(this.stream);
          this.mediaRecorder.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) this.recordedChunks.push(e.data);
          };
          this.mediaRecorder.start(500);
        } catch (_) {
          this.mediaRecorder = null;
        }
      }

      this.isRecording = true;
      this.updateMediaUI();
      this.setWhisper(`● Recording & Coaching LIVE! ${this.getDrill().shortTitle} — har pluck clean bajao.`, 'good');
      this.speak(`Shuru karo! ${this.getCurrentStep().chord} chord pakdo aur pluck karo.`);

      if (this.recClockTimer) clearInterval(this.recClockTimer);
      this.recClockTimer = setInterval(() => {
        this.recSeconds++;
        const m = String(Math.floor(this.recSeconds / 60)).padStart(2, '0');
        const s = String(this.recSeconds % 60).padStart(2, '0');
        document.getElementById('recTimerText').textContent = `${m}:${s}`;
      }, 1000);

      if (this.practiceMode === 'flow') {
        this.startFlowMode();
      }
    }

    stopRecording(showReport = true) {
      if (!this.isRecording) return;
      this.isRecording = false;
      this.stopFlowMode();

      if (this.recClockTimer) {
        clearInterval(this.recClockTimer);
        this.recClockTimer = null;
      }

      const finish = () => {
        this.updateMediaUI();
        if (showReport) this.openCoachReport();
      };

      if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
        this.mediaRecorder.onstop = () => {
          if (this.recordedChunks.length > 0) {
            const blob = new Blob(this.recordedChunks, { type: this.recordedMime });
            this.recordedBlobUrl = URL.createObjectURL(blob);
          }
          finish();
        };
        try {
          this.mediaRecorder.stop();
        } catch (_) {
          finish();
        }
      } else {
        finish();
      }
    }

    // ==================== LIVE AUDIO + VISION LOOPS ====================
    startLiveLoops() {
      this.stopLiveLoops();

      const audioLoop = () => {
        if (!this.isListening) return;
        const frame = AUDIO.readLiveFrame();
        if (frame) this.processAudioFrame(frame);
        this.rafId = requestAnimationFrame(audioLoop);
      };
      this.rafId = requestAnimationFrame(audioLoop);

      if (this.hasVideo) {
        this.visionTimer = setInterval(() => this.processVideoFrame(), 140);
      }
    }

    stopLiveLoops() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (this.visionTimer) {
        clearInterval(this.visionTimer);
        this.visionTimer = null;
      }
    }

    processAudioFrame(frame) {
      // 1. Always update live visual level meter so user sees mic is 100% alive!
      document.getElementById('earLevelFill').style.width = `${frame.levelPct}%`;

      const heardPill = document.getElementById('earHeardPill');
      const camNoteText = document.getElementById('camNoteText');

      if (!frame.isActive) {
        heardPill.classList.remove('is-match');
        return;
      }

      if (frame.noteName) {
        const text = `${frame.noteName} · ${Math.round(frame.freq)}Hz`;
        heardPill.textContent = text;
        camNoteText.textContent = `Heard: ${frame.noteName}`;
      } else {
        heardPill.textContent = 'Plucking…';
      }

      // Record raw pluck telemetry
      const now = performance.now();
      if (frame.isPluckOnset && this.isRecording) {
        this.stats.totalPlucksHeard++;
        this.stats.pluckTimes.push(now);
      }

      if (!frame.noteName || this.isDemoPlaying) return;

      if (this.isRecording) {
        this.stats.claritySamples.push(frame.clarity);
        if (Math.abs(frame.cents) <= 48) this.stats.driftCents.push(frame.cents);
        this.stats.detectedNotes[frame.noteName] = (this.stats.detectedNotes[frame.noteName] || 0) + 1;
      }

      // 2. Match against current TAB step!
      const step = this.getCurrentStep();
      const matched = step.notes.some((target) => {
        // Exact MIDI match OR same pitch class (handles high-G / low-G / overtone!) within +-48 cents
        const exactMidi = Math.abs(frame.midi - target.midi) === 0;
        const samePitchClass = frame.pc === target.pc && Math.abs(frame.cents) <= 48;
        return exactMidi || samePitchClass;
      });

      if (matched) {
        // Prevent same ringing string from advancing twice in <220ms unless a fresh pluck onset occurred
        const cooldown = frame.isPluckOnset ? 150 : 280;
        const sameAsLast = this.lastMatchedMidi === frame.midi && !frame.isPluckOnset;
        if (now - this.lastMatchAt < cooldown || (sameAsLast && now - this.lastMatchAt < 460)) {
          return;
        }

        this.lastMatchAt = now;
        this.lastMatchedMidi = frame.midi;
        heardPill.classList.add('is-match');
        heardPill.textContent = `✓ ${frame.noteName}`;

        if (!this.hitSteps.has(this.currentStepIdx)) {
          this.hitSteps.add(this.currentStepIdx);
          if (this.isRecording) this.stats.matchedSteps++;
        }

        if (this.practiceMode === 'wait') {
          this.advanceWaitStep(frame);
        } else {
          this.updateTabHighlight(false);
        }
      } else if (now - this.lastCueAt > 2600 && frame.isPluckOnset) {
        // Helpful, specific fingerstyle coaching nudge when user plucks a different string!
        this.lastCueAt = now;
        const target = step.notes[0];
        const targetStr = DATA.strings[target.string];
        this.setWhisper(
          `Abhi ${frame.noteName} suna — Target hai ${targetStr.name} string Fret ${target.fret} (${target.noteName}) with ${targetStr.fingerName}!`,
          'warn'
        );
      }
    }

    advanceWaitStep(frame) {
      const drill = this.getDrill();
      const nextIdx = this.currentStepIdx + 1;

      if (nextIdx >= drill.steps.length) {
        this.stats.roundsCompleted++;
        this.currentStepIdx = 0;
        this.hitSteps.clear();
        this.renderTab();
        this.setWhisper('Shabaash!! Poora fingerstyle round clean complete! Next round shuru karo ✓', 'good');
        this.speak('Shabaash! Poora round clean bajaya!');
      } else {
        this.currentStepIdx = nextIdx;
        this.updateTabHighlight(true);
        const nextStep = this.getCurrentStep();
        const nextNote = nextStep.notes[0];
        const s = DATA.strings[nextNote.string];
        this.setWhisper(
          `Clean ${frame.noteName} ✓  Next: ${nextStep.isPinch ? `Pinch ${nextStep.fingerLabel}` : `${s.fingerName} → ${s.name} string (Fret ${nextNote.fret})`}`,
          'good'
        );
      }
    }

    // Rhythm Flow Mode (steady beat stepping while listening & grading)
    startFlowMode() {
      this.stopFlowMode();
      if (!this.isListening) return;
      const drill = this.getDrill();
      const stepMs = (60 / drill.bpm / 2) * 1000;

      this.flowTimer = setInterval(() => {
        if (!this.isListening || this.practiceMode !== 'flow') return;
        const prevIdx = this.currentStepIdx;
        if (this.isRecording && !this.hitSteps.has(prevIdx)) {
          this.stats.missedSteps++;
          const strName = DATA.strings[drill.steps[prevIdx].notes[0].string].name;
          this.stats.missedStrings[strName] = (this.stats.missedStrings[strName] || 0) + 1;
        }

        AUDIO.playClick(prevIdx % 4 === 0);
        this.currentStepIdx = (prevIdx + 1) % drill.steps.length;
        if (this.currentStepIdx === 0) {
          this.hitSteps.clear();
          this.stats.roundsCompleted++;
        }
        this.updateTabHighlight(true);
      }, stepMs);
    }

    stopFlowMode() {
      if (this.flowTimer) {
        clearInterval(this.flowTimer);
        this.flowTimer = null;
      }
    }

    processVideoFrame() {
      const videoEl = document.getElementById('coachVideo');
      if (!videoEl || videoEl.readyState < 2) return;
      const w = this.vCanvas.width;
      const h = this.vCanvas.height;
      this.vCtx.drawImage(videoEl, 0, 0, w, h);
      const data = this.vCtx.getImageData(0, 0, w, h).data;

      let lumaSum = 0;
      let leftDiff = 0;
      let rightDiff = 0;
      const halfW = w / 2;
      const total = w * h;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          lumaSum += lum;
          if (this.prevLuma) {
            const d = Math.abs(lum - this.prevLuma[y * w + x]);
            if (x < halfW) leftDiff += d;
            else rightDiff += d;
          }
        }
      }

      if (!this.prevLuma) this.prevLuma = new Float32Array(total);
      for (let p = 0; p < total; p++) {
        const i = p * 4;
        this.prevLuma[p] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      }

      if (this.isRecording) {
        this.stats.brightSamples.push(lumaSum / total);
        this.stats.leftHandMotion.push(leftDiff / (total / 2));
        this.stats.rightHandMotion.push(rightDiff / (total / 2));
      }
    }

    // ==================== REAL POST-SESSION COACH REPORT ====================
    openCoachReport() {
      const drill = this.getDrill();
      const s = this.stats;

      const totalEvaluated = Math.max(1, s.matchedSteps + s.missedSteps);
      const accuracyScore = s.matchedSteps > 0
        ? Math.min(100, Math.round((s.matchedSteps / totalEvaluated) * 100))
        : (s.totalPlucksHeard > 0 ? 45 : 0);

      const clarityScore = s.claritySamples.length
        ? Math.min(100, Math.round(s.claritySamples.reduce((a, b) => a + b, 0) / s.claritySamples.length))
        : 0;

      // Rhythm consistency from pluck intervals
      let rhythmScore = 0;
      let estBpm = 0;
      if (s.pluckTimes.length >= 3) {
        const dts = [];
        for (let i = 1; i < s.pluckTimes.length; i++) {
          const dt = s.pluckTimes[i] - s.pluckTimes[i - 1];
          if (dt >= 160 && dt <= 2200) dts.push(dt);
        }
        if (dts.length >= 2) {
          const mean = dts.reduce((a, b) => a + b, 0) / dts.length;
          const vari = dts.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / dts.length;
          const cv = Math.sqrt(vari) / mean;
          estBpm = Math.round(30000 / mean); // 8th-note pluck pace -> BPM
          rhythmScore = Math.max(38, Math.min(100, Math.round(100 - cv * 110)));
        }
      } else if (s.matchedSteps > 0) {
        rhythmScore = 62;
      }

      const avgBright = s.brightSamples.length
        ? s.brightSamples.reduce((a, b) => a + b, 0) / s.brightSamples.length
        : 95;
      const avgMotion = s.rightHandMotion.length
        ? s.rightHandMotion.reduce((a, b) => a + b, 0) / s.rightHandMotion.length
        : 6;
      let postureScore = 78;
      if (avgBright < 45) postureScore -= 16;
      else if (avgBright >= 70) postureScore += 10;
      if (avgMotion >= 2.2 && avgMotion <= 22) postureScore += 10;
      postureScore = Math.max(45, Math.min(100, Math.round(postureScore)));

      const heardAnything = s.matchedSteps > 0 || s.totalPlucksHeard > 0;
      const overall = heardAnything
        ? Math.round(accuracyScore * 0.38 + clarityScore * 0.24 + rhythmScore * 0.22 + postureScore * 0.16)
        : 0;

      const avgDrift = s.driftCents.length
        ? s.driftCents.reduce((a, b) => a + b, 0) / s.driftCents.length
        : 0;

      // Personalized Hinglish Fingerstyle Coach Advice
      const advice = [];

      if (!heardAnything) {
        advice.push({
          type: 'warn',
          title: 'Ukulele ki awaaz mic tak nahi pahunchi',
          text: 'Upar "Boost: Max" on karo, phone ko ukulele se ~1.5–2 feet par rakho, aur strings ko thoda saaf pluck karo.'
        });
      } else {
        if (accuracyScore >= 80) {
          advice.push({
            type: 'good',
            title: `Super Clean Plucking (${s.matchedSteps} notes matched ✓)`,
            text: `Aapki right-hand finger independence zabardast chal rahi hai! Ab agla drill try karo ya Rhythm Flow mode mein speed badhao.`
          });
        } else {
          const weakEntry = Object.entries(s.missedStrings).sort((a, b) => b[1] - a[1])[0];
          const weakStrHint = weakEntry && weakEntry[1] > 0
            ? `Sabse zyada miss ${weakEntry[0]} string par hua — us finger ko bina dekhe feel karne ki 1-minute slow practice karo.`
            : 'Pehle "Wait-for-Pluck" mode mein bina jaldi kiye har ek string ko saaf bajakar muscle memory lock karo.';
          advice.push({ type: 'warn', title: 'Right-Hand String Accuracy Improve Karo', text: weakStrHint });
        }

        if (clarityScore < 60) {
          advice.push({
            type: 'warn',
            title: 'String Buzz / Muting kam karo',
            text: 'Fingerstyle mein har ek string akeli bajti hai, isliye left-hand fingers ko poora arch (curve) karke fret wire ke paas press karo taaki bagal ki string mute na ho.'
          });
        } else {
          advice.push({
            type: 'good',
            title: `Crisp Nylon Tone (${clarityScore}% clarity ✓)`,
            text: 'Har plucked note saaf ring kar raha hai — aapka fingertip pressure aur right-hand plucking angle sahi hai!'
          });
        }

        if (Math.abs(avgDrift) > 18) {
          advice.push({
            type: 'warn',
            title: `Ukulele Tuning thodi ${avgDrift < 0 ? 'Flat' : 'Sharp'} thi (${Math.round(avgDrift)}¢)`,
            text: 'Top bar se "Tuner" kholkar 30 seconds mein G-C-E-A exact green kar lo — fingerstyle notes aur sweet sunayi denge.'
          });
        }

        if (this.hasVideo && avgBright < 48) {
          advice.push({
            type: 'info',
            title: 'Camera Positioning Tip',
            text: 'Light thodi kam thi — ukulele silhouette overlay ke saath neck ko ~25° upar rakho taaki replay mein aap apni dono hands clearly check kar sako.'
          });
        }
      }

      // Render Report Modal
      document.getElementById('reportTitle').textContent = `${drill.shortTitle} · ${this.recSeconds}s`;
      document.getElementById('reportOverallScore').textContent = `${overall}/100`;
      document.getElementById('kpiAccuracy').textContent = `${accuracyScore}%`;
      document.getElementById('kpiClarity').textContent = `${clarityScore}%`;
      document.getElementById('kpiRhythm').textContent = `${rhythmScore}%`;
      document.getElementById('kpiPosture').textContent = `${postureScore}%`;

      const topNotes = Object.entries(s.detectedNotes)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([n]) => n);
      document.getElementById('reportSummaryLine').textContent =
        `Matched: ${s.matchedSteps} plucks · Heard notes: ${topNotes.length ? topNotes.join(', ') : 'None'}${estBpm ? ` · Pace ~${estBpm} BPM` : ''}`;

      document.getElementById('reportAdviceList').innerHTML = advice
        .map((a) => `<div class="advice-item is-${a.type}"><strong>${a.title}</strong><p>${a.text}</p></div>`)
        .join('');

      const replayWrap = document.getElementById('reportReplayWrap');
      const replayVid = document.getElementById('reportReplayVideo');
      const dlBtn = document.getElementById('downloadVideoBtn');

      if (this.recordedBlobUrl && this.hasVideo) {
        replayWrap.classList.remove('is-hidden');
        replayVid.src = this.recordedBlobUrl;
        dlBtn.href = this.recordedBlobUrl;
        dlBtn.download = `ukulele-fingerstyle-${new Date().toISOString().slice(0, 10)}.webm`;
        dlBtn.classList.remove('is-hidden');
      } else {
        replayWrap.classList.add('is-hidden');
        dlBtn.classList.add('is-hidden');
      }

      document.getElementById('reportModal').classList.remove('is-hidden');

      this.saveHistory({
        date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
        drill: drill.shortTitle,
        seconds: this.recSeconds,
        score: overall,
        matched: s.matchedSteps
      });
    }

    // ==================== UI STATE & HELPERS ====================
    setWhisper(text, tone = 'info') {
      const el = document.getElementById('coachWhisperText');
      if (!el) return;
      el.textContent = text;
      el.className = `coach-whisper-text is-${tone}`;
    }

    speak(text) {
      if (!this.voiceOn || !('speechSynthesis' in window)) return;
      const now = performance.now();
      if (now - this.lastSpokenAt < 3200) return;
      this.lastSpokenAt = now;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'en-IN';
        u.rate = 1.03;
        window.speechSynthesis.speak(u);
      } catch (_) {}
    }

    updateMediaUI() {
      const overlay = document.getElementById('camStartOverlay');
      const bottomCtrls = document.getElementById('camBottomControls');
      const earDot = document.getElementById('earStatusDot');
      const earPill = document.getElementById('earHeardPill');
      const recBadge = document.getElementById('recLiveBadge');
      const noteBadge = document.getElementById('camNoteBadge');
      const recBtn = document.getElementById('recordCoachBtn');

      overlay.classList.toggle('is-hidden', this.isListening);
      if (bottomCtrls) bottomCtrls.classList.toggle('is-hidden', !this.isListening);
      earDot.classList.toggle('is-live', this.isListening);
      if (!this.isListening) {
        earPill.textContent = 'Mic Off';
        earPill.classList.remove('is-match');
        document.getElementById('earLevelFill').style.width = '0%';
      } else {
        earPill.textContent = 'Listening…';
      }

      recBadge.classList.toggle('is-hidden', !this.isRecording);
      noteBadge.classList.toggle('is-hidden', !this.isListening);

      recBtn.textContent = this.isRecording ? '■ Stop & Get Coach Report' : '● Record & Coach';
      recBtn.classList.toggle('is-recording', this.isRecording);
    }

    selectDrill(idx) {
      this.stopDemo();
      this.stopFlowMode();
      this.activeDrillIdx = idx;
      this.currentStepIdx = 0;
      this.hitSteps.clear();
      this.renderTab();
      const drill = this.getDrill();
      this.setWhisper(drill.coachIntro, 'info');
      if (this.isListening && this.practiceMode === 'flow') {
        this.startFlowMode();
      }
    }

    init() {
      const sel = document.getElementById('drillSelect');
      sel.innerHTML = DATA.drills
        .map((d, i) => `<option value="${i}">${d.shortTitle}</option>`)
        .join('');
      sel.addEventListener('change', (e) => this.selectDrill(Number(e.target.value)));

      document.getElementById('playDemoBtn').addEventListener('click', () => this.toggleDemo());
      document.getElementById('restartStepsBtn').addEventListener('click', () => {
        this.currentStepIdx = 0;
        this.hitSteps.clear();
        this.renderTab();
      });

      // Wait-for-Pluck vs Rhythm Flow toggle
      document.querySelectorAll('[data-practice-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.practiceMode = btn.dataset.practiceMode;
          document.querySelectorAll('[data-practice-mode]').forEach((b) => {
            b.classList.toggle('is-active', b === btn);
          });
          if (this.practiceMode === 'flow' && this.isListening) {
            this.startFlowMode();
            this.setWhisper('Rhythm Flow ON! Beat ke saath steady fingerstyle bajao.', 'info');
          } else {
            this.stopFlowMode();
            this.setWhisper('Wait-for-Pluck ON! Har highlight note ko saaf pluck karo — app sun kar aage badhega.', 'info');
          }
        });
      });

      // Mic Boost Sensitivity Toggle
      document.getElementById('micBoostBtn').addEventListener('click', (e) => {
        this.highBoost = !this.highBoost;
        AUDIO.setSensitivity(this.highBoost ? 4.4 : 2.4);
        e.currentTarget.textContent = this.highBoost ? 'Boost: Max' : 'Boost: Normal';
      });

      // Camera & Mic Start/Stop/Record
      document.getElementById('startCamMicBtn').addEventListener('click', () => this.startMedia(true));
      document.getElementById('startMicOnlyBtn').addEventListener('click', () => this.startMedia(false));
      document.getElementById('recordCoachBtn').addEventListener('click', () => this.toggleRecording());
      document.getElementById('stopCamBtn').addEventListener('click', () => this.stopMedia());

      // Ukulele Positioning Overlay Controls
      document.getElementById('flipGuideBtn').addEventListener('click', () => {
        this.guideFlipped = !this.guideFlipped;
        document.getElementById('ukuleleGuideSvg').classList.toggle('is-flipped', this.guideFlipped);
      });

      document.getElementById('toggleGuideBtn').addEventListener('click', (e) => {
        this.guideVisible = !this.guideVisible;
        document.getElementById('ukuleleGuideSvg').classList.toggle('is-hidden', !this.guideVisible);
        e.currentTarget.classList.toggle('is-on', this.guideVisible);
      });

      document.getElementById('voiceCoachBtn').addEventListener('click', (e) => {
        this.voiceOn = !this.voiceOn;
        e.currentTarget.classList.toggle('is-on', this.voiceOn);
        if (this.voiceOn) this.speak('Voice coach on ho gaya hai.');
      });

      document.getElementById('closeReportBtn').addEventListener('click', () => {
        document.getElementById('reportModal').classList.add('is-hidden');
        this.currentStepIdx = 0;
        this.hitSteps.clear();
        this.renderTab();
      });

      // Tap active "HOLD C" button to jump straight to that chord diagram in the Guide drawer
      document.getElementById('activeChordPopBtn').addEventListener('click', () => {
        const chordId = this.getCurrentStep().chord;
        if (window.openChordInGuide) window.openChordInGuide(chordId);
      });

      this.renderTab();
      this.updateMediaUI();
    }
  }

  window.fingerstyleCoach = new FingerstyleCoach();
})();
