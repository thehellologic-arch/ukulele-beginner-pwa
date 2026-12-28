/* ==========================================================================
   Ukulele Saathi — Application Logic & Interactive UI
   ========================================================================== */

(function () {
  const STORAGE_KEY = 'ukulele_saathi_state_v1';
  const DATA = window.UKE_DATA;
  const AUDIO = window.ukeAudio;

  // Persistent state
  const defaultState = {
    completedDays: [],
    masteredChords: [],
    switchBests: {},
    leftHanded: false
  };

  let state = loadState();

  // Ephemeral UI state
  let activeTab = 'coach';
  let selectedDay = 1;
  let activeChordGroup = 'starter';
  let activeChordId = 'C';
  let chordSubView = 'explore';
  let playSubView = 'strum';

  // Tuner state
  let selectedTunerString = 0;
  let autoRepeatTimer = null;
  let isAutoRepeat = false;

  // Switch trainer state
  let trainerTimer = null;
  let trainerBeatTimer = null;
  let trainerSecondsLeft = 60;
  let trainerSwitches = 0;
  let trainerActiveSide = 'A';
  let trainerRunning = false;

  // Strum lab state
  let activeStrumId = 'island';
  let strumTimer = null;
  let strumStepIdx = 0;
  let strumBarIdx = 0;
  let strumClickOn = true;
  let isStrumming = false;

  // Songbook state
  let activeSongId = 'twinkle';
  let songTimer = null;
  let songStepIdx = 0;
  let songBarIdx = 0;
  let isSongPlaying = false;

  // Custom 4-chord jammer state
  let jammerChords = ['C', 'G', 'Am', 'F'];
  let jammerTimer = null;
  let jammerBarIdx = 0;
  let jammerStepIdx = 0;
  let isJamming = false;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultState };
      const parsed = JSON.parse(raw);
      return {
        completedDays: Array.isArray(parsed.completedDays) ? parsed.completedDays : [],
        masteredChords: Array.isArray(parsed.masteredChords) ? parsed.masteredChords : [],
        switchBests: parsed.switchBests && typeof parsed.switchBests === 'object' ? parsed.switchBests : {},
        leftHanded: Boolean(parsed.leftHanded)
      };
    } catch (_) {
      return { ...defaultState };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
    updateGlobalProgressUI();
  }

  // ==================== SVG CHORD DIAGRAM RENDERER ====================
  function renderChordSvg(chordId, options = {}) {
    const chord = DATA.chords[chordId];
    if (!chord) return '';
    const interactive = Boolean(options.interactive);
    const compact = Boolean(options.compact);

    const w = compact ? 150 : 220;
    const h = compact ? 174 : 250;
    const padX = compact ? 24 : 36;
    const topY = compact ? 34 : 46;
    const boardW = w - padX * 2;
    const fretCount = 4;
    const fretH = compact ? 28 : 42;
    const boardH = fretCount * fretH;
    const stringGap = boardW / 3;

    // Determine fret window (if any fret > 4, shift baseFret)
    const nonZeroFrets = chord.frets.filter((f) => f > 0);
    const maxFret = nonZeroFrets.length ? Math.max(...nonZeroFrets) : 0;
    const baseFret = maxFret > 4 ? Math.min(...nonZeroFrets) : 1;

    // Left-handed mirrors strings horizontally (A-E-C-G instead of G-C-E-A)
    const displayIndices = state.leftHanded ? [3, 2, 1, 0] : [0, 1, 2, 3];

    let svg = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${chord.name} ukulele chord diagram">`;

    // Rosewood fretboard surface
    svg += `<rect x="${padX - 8}" y="${topY}" width="${boardW + 16}" height="${boardH + 6}" rx="8" fill="#3B251B"/>`;

    // Nut or baseFret indicator
    if (baseFret === 1) {
      svg += `<rect x="${padX - 8}" y="${topY - 4}" width="${boardW + 16}" height="7" rx="3" fill="#EFE4D4"/>`;
    } else {
      svg += `<text x="${padX - 14}" y="${topY + fretH * 0.62}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="${compact ? 11 : 13}" font-weight="600" fill="#5F4B3E">${baseFret}fr</text>`;
    }

    // Horizontal brass fret wires
    for (let f = 1; f <= fretCount; f++) {
      const y = topY + f * fretH;
      svg += `<line x1="${padX - 6}" y1="${y}" x2="${padX + boardW + 6}" y2="${y}" stroke="#C9A66B" stroke-width="${compact ? 1.6 : 2.1}" opacity="0.85"/>`;
    }

    // Fret inlay dot on fret 3 (if visible)
    if (baseFret <= 3 && baseFret + fretCount - 1 >= 3) {
      const dotY = topY + (3 - baseFret + 0.5) * fretH;
      svg += `<circle cx="${w / 2}" cy="${dotY}" r="${compact ? 3 : 4.5}" fill="#E8DAC8" opacity="0.22"/>`;
    }

    // Strings, open markers, finger dots, and string labels
    displayIndices.forEach((origIdx, posIdx) => {
      const x = padX + posIdx * stringGap;
      const str = DATA.strings[origIdx];
      const fret = chord.frets[origIdx];
      const finger = chord.fingers[origIdx];

      const openMarkerY = topY - (compact ? 12 : 16);
      const labelY = topY + boardH + (compact ? 20 : 28);

      const groupOpen = interactive
        ? `<g class="svg-string-hit" data-pluck-chord="${chordId}" data-string-index="${origIdx}" data-fret="${fret}" tabindex="0" role="button" aria-label="Pluck ${str.name} string fret ${fret}">`
        : '<g>';

      svg += groupOpen;
      if (interactive) {
        svg += `<rect x="${x - stringGap / 2}" y="${topY - 24}" width="${stringGap}" height="${boardH + 54}" fill="transparent"/>`;
      }

      // String wire
      const thickness = origIdx === 1 ? (compact ? 2.2 : 2.8) : (compact ? 1.5 : 2.0);
      svg += `<line class="svg-string-line" x1="${x}" y1="${topY}" x2="${x}" y2="${topY + boardH + 4}" stroke="#F5EFE6" stroke-width="${thickness}"/>`;

      // Open (O) or Muted (X) marker above nut
      if (fret === 0) {
        svg += `<circle cx="${x}" cy="${openMarkerY}" r="${compact ? 4.5 : 6}" fill="none" stroke="#2D6A57" stroke-width="${compact ? 1.8 : 2.2}"/>`;
      } else if (fret < 0) {
        const s = compact ? 4 : 5;
        svg += `<line x1="${x - s}" y1="${openMarkerY - s}" x2="${x + s}" y2="${openMarkerY + s}" stroke="#867162" stroke-width="2"/>`;
        svg += `<line x1="${x + s}" y1="${openMarkerY - s}" x2="${x - s}" y2="${openMarkerY + s}" stroke="#867162" stroke-width="2"/>`;
      }

      // Finger press circle
      if (fret > 0) {
        const relFret = fret - baseFret + 1;
        const cy = topY + (relFret - 0.5) * fretH;
        const r = compact ? 9.5 : 13.5;
        svg += `<circle cx="${x}" cy="${cy}" r="${r}" fill="#C85A32" stroke="#FAF6F0" stroke-width="${compact ? 1.8 : 2.2}"/>`;
        if (finger > 0) {
          svg += `<text x="${x}" y="${cy + (compact ? 3.5 : 4.5)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${compact ? 10 : 12.5}" font-weight="700" fill="#FFFFFF">${finger}</text>`;
        }
      }

      // Bottom string letter label
      svg += `<text x="${x}" y="${labelY}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="${compact ? 11.5 : 13.5}" font-weight="700" fill="#5F4B3E">${str.name}</text>`;
      svg += '</g>';
    });

    svg += '</svg>';
    return svg;
  }

  window.renderUkeChordSvg = renderChordSvg;

  function bindInteractiveSvgStrings(container) {
    container.querySelectorAll('.svg-string-hit').forEach((el) => {
      const trigger = () => {
        const idx = Number(el.dataset.stringIndex);
        const fret = Number(el.dataset.fret);
        AUDIO.pluckString(idx, fret, 0, 0.48);
        const line = el.querySelector('.svg-string-line');
        if (line) {
          line.setAttribute('stroke', '#F4A261');
          setTimeout(() => line.setAttribute('stroke', '#F5EFE6'), 260);
        }
      };
      el.addEventListener('click', trigger);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          trigger();
        }
      });
    });
  }

  // ==================== STOP ALL ACTIVE AUDIO LOOPS ====================
  function stopAllLoops() {
    stopAutoRepeat();
    if (AUDIO.isListening) stopMicUI();
    if (isStrumming) stopStrumLoop();
    if (isSongPlaying) stopSongPlayback();
    if (isJamming) stopJammer();
    if (trainerRunning) stopTrainerDrill();
    if (window.ukeCoach && window.ukeCoach.isCameraOn) {
      window.ukeCoach.stopCameraAndAudio();
    }
  }

  // ==================== NAVIGATION ====================
  function switchTab(tabName) {
    if (activeTab !== tabName) {
      stopAllLoops();
    }
    activeTab = tabName;

    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('is-active', panel.id === `panel-${tabName}`);
    });
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.tab === tabName);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setPlaySubView(mode) {
    playSubView = mode;
    if (mode !== 'strum' && isStrumming) stopStrumLoop();
    if (mode !== 'songs') {
      if (isSongPlaying) stopSongPlayback();
      if (isJamming) stopJammer();
    }
    document.getElementById('playStrumView').classList.toggle('is-hidden', mode !== 'strum');
    document.getElementById('playSongsView').classList.toggle('is-hidden', mode !== 'songs');
    document.querySelectorAll('[data-play-mode]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.playMode === mode);
    });
  }

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('[data-play-mode]').forEach((btn) => {
    btn.addEventListener('click', () => setPlaySubView(btn.dataset.playMode));
  });

  // Left-Handed Toggle
  const leftHandedToggle = document.getElementById('leftHandedToggle');
  const handedLabel = document.getElementById('handedLabel');

  function syncHandedUI() {
    leftHandedToggle.setAttribute('aria-pressed', String(state.leftHanded));
    handedLabel.textContent = state.leftHanded ? 'Left-Hand' : 'Right-Hand';
    renderActiveChordStage();
    renderTrainerDiagrams();
    renderSongLiveChords();
    if (window.ukeCoach) window.ukeCoach.renderDrillPrompt();
  }

  leftHandedToggle.addEventListener('click', () => {
    state.leftHanded = !state.leftHanded;
    saveState();
    syncHandedUI();
  });

  // Global Progress UI
  function updateGlobalProgressUI() {
    const doneCount = state.completedDays.length;
    const masteredCount = state.masteredChords.length;

    document.getElementById('headerDaysCount').textContent = `${doneCount}/7`;
    document.getElementById('roadmapProgressText').textContent = `${doneCount} of 7 days completed`;
    document.getElementById('masteredChordsSummary').textContent = `${masteredCount} chords mastered`;
    document.getElementById('roadmapProgressFill').style.width = `${Math.round((doneCount / 7) * 100)}%`;

    // Update hero CTA to next incomplete day
    const nextDay = DATA.lessons.find((l) => !state.completedDays.includes(l.day)) || DATA.lessons[6];
    const heroBtn = document.getElementById('heroStartLessonBtn');
    heroBtn.textContent = doneCount === 7 ? 'Review Day 7 Songs' : `Continue Day ${nextDay.day}`;
    heroBtn.dataset.jumpDay = String(nextDay.day);
  }

  // ==================== TAB 1: 7-DAY PATH ====================
  function renderHeroStrings() {
    const rack = document.getElementById('heroStringsRack');
    rack.innerHTML = DATA.strings
      .map(
        (s) => `
        <button type="button" class="string-row-btn" data-string-idx="${s.index}">
          <span class="string-badge">${s.name}</span>
          <span class="string-wire" aria-hidden="true"></span>
          <span class="string-freq">${s.freq.toFixed(0)} Hz</span>
        </button>`
      )
      .join('');

    rack.querySelectorAll('.string-row-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.stringIdx);
        AUDIO.pluckString(idx, 0, 0, 0.5);
        btn.classList.remove('is-plucked');
        void btn.offsetWidth;
        btn.classList.add('is-plucked');
      });
    });
  }

  function renderDayRoadmap() {
    const grid = document.getElementById('dayGrid');
    grid.innerHTML = DATA.lessons
      .map((l) => {
        const isDone = state.completedDays.includes(l.day);
        const isSel = l.day === selectedDay;
        return `
          <button type="button" class="day-card ${isSel ? 'is-selected' : ''} ${isDone ? 'is-done' : ''}" data-day="${l.day}">
            <div class="day-card-head">
              <span class="day-card-num">DAY ${l.day}</span>
              <span class="day-card-status">${isDone ? '✓ Done' : l.duration}</span>
            </div>
            <h4>${l.title}</h4>
            <p>${l.subtitle}</p>
          </button>`;
      })
      .join('');

    grid.querySelectorAll('.day-card').forEach((card) => {
      card.addEventListener('click', () => {
        selectedDay = Number(card.dataset.day);
        renderDayRoadmap();
        renderLessonSpotlight();
      });
    });
  }

  function renderLessonSpotlight() {
    const lesson = DATA.lessons.find((l) => l.day === selectedDay) || DATA.lessons[0];
    const isDone = state.completedDays.includes(lesson.day);
    const wrap = document.getElementById('lessonSpotlight');

    wrap.innerHTML = `
      <div class="spotlight-top">
        <div>
          <span class="spotlight-day-tag">Day ${lesson.day} · ${lesson.duration}</span>
          <h3>${lesson.title}</h3>
        </div>
        <button type="button" class="btn btn-outline-sage ${isDone ? 'is-mastered' : ''}" id="toggleDayDoneBtn">
          ${isDone ? '✓ Day Completed' : 'Mark Day Done'}
        </button>
      </div>
      <div class="spotlight-grid">
        <div>
          <p class="lead">${lesson.summary}</p>
          <ol class="spotlight-steps">
            ${lesson.steps.map((s) => `<li>${s}</li>`).join('')}
          </ol>
          <div class="spotlight-actions">
            <button type="button" class="btn btn-primary" id="lessonActionBtn">${lesson.actionLabel}</button>
            <button type="button" class="btn btn-secondary" id="lessonCoachBtn">Practice in Live Coach</button>
            ${lesson.focusChord ? `<button type="button" class="btn btn-ghost" id="lessonHearChordBtn">Hear ${lesson.focusChord}</button>` : ''}
          </div>
        </div>
        <div class="spotlight-practice-box">
          <h4>Today's Mini Goal</h4>
          <p>${lesson.challenge}</p>
          ${lesson.focusChord ? `<div id="spotlightChordMini" class="mini-svg-slot">${renderChordSvg(lesson.focusChord, { compact: true, interactive: true })}</div>` : ''}
        </div>
      </div>
    `;

    const miniSlot = wrap.querySelector('#spotlightChordMini');
    if (miniSlot) bindInteractiveSvgStrings(miniSlot);

    wrap.querySelector('#toggleDayDoneBtn').addEventListener('click', () => {
      if (state.completedDays.includes(lesson.day)) {
        state.completedDays = state.completedDays.filter((d) => d !== lesson.day);
      } else {
        state.completedDays = [...state.completedDays, lesson.day].sort((a, b) => a - b);
      }
      saveState();
      renderDayRoadmap();
      renderLessonSpotlight();
    });

    wrap.querySelector('#lessonActionBtn').addEventListener('click', () => {
      if (lesson.focusChord && lesson.actionTab === 'chords') {
        activeChordId = lesson.focusChord;
        activeChordGroup = DATA.chords[lesson.focusChord].group;
        if (lesson.day === 3) {
          setChordSubView('trainer');
          setTrainerPair('C', 'Am');
        } else {
          setChordSubView('explore');
          renderChordLibrary();
        }
      }
      if (lesson.actionTab === 'strum') {
        selectStrumPattern('island');
        setPlaySubView('strum');
        switchTab('play');
        return;
      }
      if (lesson.actionTab === 'songs') {
        setPlaySubView('songs');
        switchTab('play');
        return;
      }
      switchTab(lesson.actionTab);
    });

    wrap.querySelector('#lessonCoachBtn').addEventListener('click', () => {
      const drillMap = { 2: 'c-clean', 3: 'c-am-switch', 4: 'c-am-f', 6: 'magic-4' };
      if (window.ukeCoach) {
        window.ukeCoach.selectDrill(drillMap[lesson.day] || 'free');
      }
      switchTab('coach');
    });

    const hearBtn = wrap.querySelector('#lessonHearChordBtn');
    if (hearBtn && lesson.focusChord) {
      hearBtn.addEventListener('click', () => AUDIO.strumChord(lesson.focusChord, 'D', 1.0));
    }
  }

  document.getElementById('heroStartLessonBtn').addEventListener('click', (e) => {
    const day = Number(e.currentTarget.dataset.jumpDay || 1);
    selectedDay = day;
    renderDayRoadmap();
    renderLessonSpotlight();
    document.getElementById('lessonSpotlight').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  document.getElementById('heroOpenCoachBtn').addEventListener('click', () => switchTab('coach'));

  // ==================== TAB 2: TUNER ====================
  function renderTunerStrings() {
    const grid = document.getElementById('tunerStringsGrid');
    grid.innerHTML = DATA.strings
      .map(
        (s) => `
        <button type="button" class="tuner-peg-btn ${s.index === selectedTunerString ? 'is-active' : ''}" data-tuner-str="${s.index}">
          <span class="peg-note">${s.name}</span>
          <span class="peg-desc">${s.stringNumber} · "${s.mnemonic}"</span>
          <span class="peg-hz">${s.freq.toFixed(2)} Hz (${s.fullName})</span>
        </button>`
      )
      .join('');

    grid.querySelectorAll('.tuner-peg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedTunerString = Number(btn.dataset.tunerStr);
        playTunerReference(selectedTunerString);
        renderTunerStrings();
        if (isAutoRepeat) startAutoRepeat();
      });
    });
  }

  function playTunerReference(idx) {
    const str = DATA.strings[idx];
    AUDIO.pluckString(idx, 0, 0, 0.56);
    if (!AUDIO.isListening) {
      document.getElementById('tunerDetectedNote').textContent = str.fullName;
      document.getElementById('tunerDetectedNote').classList.remove('is-in-tune');
      document.getElementById('tunerFreqReadout').textContent = `${str.freq.toFixed(1)} Hz`;
      document.getElementById('tunerGuidance').textContent = `Reference tone: ${str.stringNumber} string (${str.name})`;
      document.getElementById('tunerGuidance').classList.remove('is-in-tune');
      document.getElementById('tunerNeedle').style.left = '50%';
      document.getElementById('tunerNeedle').classList.remove('is-in-tune');
    }
  }

  function startAutoRepeat() {
    stopAutoRepeat();
    isAutoRepeat = true;
    const btn = document.getElementById('autoRepeatToggle');
    btn.setAttribute('aria-pressed', 'true');
    btn.textContent = 'Auto-Repeat: On';
    autoRepeatTimer = setInterval(() => {
      playTunerReference(selectedTunerString);
    }, 2200);
  }

  function stopAutoRepeat() {
    if (autoRepeatTimer) {
      clearInterval(autoRepeatTimer);
      autoRepeatTimer = null;
    }
    isAutoRepeat = false;
    const btn = document.getElementById('autoRepeatToggle');
    if (btn) {
      btn.setAttribute('aria-pressed', 'false');
      btn.textContent = 'Auto-Repeat: Off';
    }
  }

  document.getElementById('autoRepeatToggle').addEventListener('click', () => {
    if (isAutoRepeat) {
      stopAutoRepeat();
    } else {
      playTunerReference(selectedTunerString);
      startAutoRepeat();
    }
  });

  document.getElementById('playAllStringsBtn').addEventListener('click', () => {
    DATA.strings.forEach((s, i) => {
      setTimeout(() => {
        selectedTunerString = i;
        playTunerReference(i);
        renderTunerStrings();
      }, i * 520);
    });
  });

  // Live Mic Tuner Toggle
  const micToggleBtn = document.getElementById('micToggleBtn');
  const tunerModeBadge = document.getElementById('tunerModeBadge');

  function stopMicUI() {
    AUDIO.stopMicTuner();
    micToggleBtn.textContent = 'Start Live Mic Tuner';
    tunerModeBadge.textContent = 'Reference Mode';
    tunerModeBadge.classList.remove('is-live');
    document.getElementById('tunerGuidance').textContent = 'Tap a string below or turn on Live Mic';
    document.getElementById('tunerGuidance').classList.remove('is-in-tune');
    document.getElementById('tunerDetectedNote').classList.remove('is-in-tune');
    document.getElementById('tunerNeedle').classList.remove('is-in-tune');
    document.querySelectorAll('.tuner-peg-btn').forEach((b) => b.classList.remove('is-in-tune'));
  }

  function handleLivePitch(freq) {
    const noteEl = document.getElementById('tunerDetectedNote');
    const freqEl = document.getElementById('tunerFreqReadout');
    const guideEl = document.getElementById('tunerGuidance');
    const needleEl = document.getElementById('tunerNeedle');

    if (!freq) {
      guideEl.textContent = 'Listening... Ek string ko saaf pluck karo';
      guideEl.classList.remove('is-in-tune');
      noteEl.classList.remove('is-in-tune');
      needleEl.classList.remove('is-in-tune');
      return;
    }

    // Find closest of the 4 standard ukulele strings
    let closest = DATA.strings[0];
    let minCentsAbs = Infinity;
    let closestCents = 0;

    DATA.strings.forEach((s) => {
      const cents = 1200 * Math.log2(freq / s.freq);
      if (Math.abs(cents) < minCentsAbs) {
        minCentsAbs = Math.abs(cents);
        closestCents = cents;
        closest = s;
      }
    });

    selectedTunerString = closest.index;
    const clampedCents = Math.max(-50, Math.min(50, closestCents));
    const pct = 50 + clampedCents; // -50 => 0%, +50 => 100%
    const inTune = Math.abs(closestCents) <= 7;

    noteEl.textContent = closest.fullName;
    freqEl.textContent = `${freq.toFixed(1)} Hz (${closestCents >= 0 ? '+' : ''}${Math.round(closestCents)}¢)`;
    needleEl.style.left = `${pct}%`;

    noteEl.classList.toggle('is-in-tune', inTune);
    guideEl.classList.toggle('is-in-tune', inTune);
    needleEl.classList.toggle('is-in-tune', inTune);

    if (inTune) {
      guideEl.textContent = `Perfect! ${closest.name} string In Tune ✓`;
    } else if (closestCents < 0) {
      guideEl.textContent = `${closest.name} string thodi loose hai — Tune Up ↑`;
    } else {
      guideEl.textContent = `${closest.name} string thodi tight hai — Tune Down ↓`;
    }

    document.querySelectorAll('.tuner-peg-btn').forEach((b) => {
      const idx = Number(b.dataset.tunerStr);
      b.classList.toggle('is-active', idx === closest.index && !inTune);
      b.classList.toggle('is-in-tune', idx === closest.index && inTune);
    });
  }

  micToggleBtn.addEventListener('click', async () => {
    if (AUDIO.isListening) {
      stopMicUI();
      return;
    }
    stopAutoRepeat();
    micToggleBtn.textContent = 'Connecting Mic...';
    const ok = await AUDIO.startMicTuner(handleLivePitch, (errMsg) => {
      document.getElementById('tunerTip').innerHTML = `<strong>Mic Note:</strong> ${errMsg}`;
      stopMicUI();
    });
    if (ok) {
      micToggleBtn.textContent = 'Stop Live Mic';
      tunerModeBadge.textContent = 'Live Mic Active';
      tunerModeBadge.classList.add('is-live');
      document.getElementById('tunerGuidance').textContent = 'Listening... Apne ukulele ki ek string pluck karo';
    }
  });

  // ==================== TAB 3: CHORD LIBRARY & SWITCH TRAINER ====================
  function setChordSubView(mode) {
    chordSubView = mode;
    document.getElementById('chordExploreView').classList.toggle('is-hidden', mode !== 'explore');
    document.getElementById('chordTrainerView').classList.toggle('is-hidden', mode !== 'trainer');
    document.querySelectorAll('[data-chord-mode]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.chordMode === mode);
    });
    if (mode !== 'trainer' && trainerRunning) stopTrainerDrill();
  }

  document.querySelectorAll('[data-chord-mode]').forEach((btn) => {
    btn.addEventListener('click', () => setChordSubView(btn.dataset.chordMode));
  });

  document.querySelectorAll('#chordGroupFilters .filter-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      activeChordGroup = pill.dataset.group;
      document.querySelectorAll('#chordGroupFilters .filter-pill').forEach((p) => {
        p.classList.toggle('is-active', p === pill);
      });
      const list = getFilteredChords();
      if (!list.some((c) => c.id === activeChordId) && list.length) {
        activeChordId = list[0].id;
      }
      renderChordLibrary();
    });
  });

  function getFilteredChords() {
    const all = Object.values(DATA.chords);
    if (activeChordGroup === 'all') return all;
    return all.filter((c) => c.group === activeChordGroup);
  }

  function renderChordLibrary() {
    document.querySelectorAll('#chordGroupFilters .filter-pill').forEach((p) => {
      p.classList.toggle('is-active', p.dataset.group === activeChordGroup);
    });

    const grid = document.getElementById('chordSelectorGrid');
    const chords = getFilteredChords();

    grid.innerHTML = chords
      .map((c) => {
        const isMastered = state.masteredChords.includes(c.id);
        return `
          <button type="button" class="chord-chip ${c.id === activeChordId ? 'is-active' : ''}" data-chord-id="${c.id}">
            <div class="chord-chip-top">
              <span class="chord-chip-symbol">${c.id}</span>
              ${isMastered ? '<span class="chord-chip-check" title="Mastered">✓</span>' : ''}
            </div>
            <span class="chord-chip-sub">${c.name}</span>
          </button>`;
      })
      .join('');

    grid.querySelectorAll('.chord-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeChordId = btn.dataset.chordId;
        renderChordLibrary();
        AUDIO.strumChord(activeChordId, 'D', 1.0);
      });
    });

    renderActiveChordStage();
  }

  function renderActiveChordStage() {
    const chord = DATA.chords[activeChordId];
    if (!chord) return;

    document.getElementById('activeChordName').textContent = chord.name;
    document.getElementById('activeChordDifficulty').textContent = chord.difficulty;
    document.getElementById('activeChordNotes').textContent = `Notes: ${chord.notes.join(' · ')}`;
    document.getElementById('activeChordTip').textContent = chord.tip;

    const fingerUl = document.getElementById('activeChordFingers');
    fingerUl.innerHTML = chord.fingerGuide
      .map((f) => `<li><span class="finger-dot-badge">${f.finger}</span><span>${f.text}</span></li>`)
      .join('');

    const svgWrap = document.getElementById('activeChordSvgWrap');
    svgWrap.innerHTML = renderChordSvg(chord.id, { interactive: true });
    bindInteractiveSvgStrings(svgWrap);

    const masterBtn = document.getElementById('toggleMasteredBtn');
    const isMastered = state.masteredChords.includes(chord.id);
    masterBtn.classList.toggle('is-mastered', isMastered);
    masterBtn.textContent = isMastered ? '✓ Mastered' : 'Mark Mastered';
  }

  document.getElementById('strumActiveChordBtn').addEventListener('click', () => {
    AUDIO.strumChord(activeChordId, 'D', 1.05);
  });

  document.getElementById('arpeggioActiveChordBtn').addEventListener('click', () => {
    AUDIO.arpeggioChord(activeChordId);
  });

  document.getElementById('toggleMasteredBtn').addEventListener('click', () => {
    if (state.masteredChords.includes(activeChordId)) {
      state.masteredChords = state.masteredChords.filter((id) => id !== activeChordId);
    } else {
      state.masteredChords = [...state.masteredChords, activeChordId];
    }
    saveState();
    renderChordLibrary();
  });

  // 60-Second Switch Trainer
  const trainerChordASel = document.getElementById('trainerChordA');
  const trainerChordBSel = document.getElementById('trainerChordB');
  const trainerPairPreset = document.getElementById('trainerPairPreset');

  function initTrainerSelects() {
    const opts = Object.keys(DATA.chords)
      .map((id) => `<option value="${id}">${id} (${DATA.chords[id].name})</option>`)
      .join('');
    trainerChordASel.innerHTML = opts;
    trainerChordBSel.innerHTML = opts;
    trainerChordASel.value = 'C';
    trainerChordBSel.value = 'Am';
    renderTrainerDiagrams();
  }

  function setTrainerPair(a, b) {
    trainerChordASel.value = a;
    trainerChordBSel.value = b;
    renderTrainerDiagrams();
  }

  function getTrainerPairKey() {
    return [trainerChordASel.value, trainerChordBSel.value].sort().join('_');
  }

  function renderTrainerDiagrams() {
    const a = trainerChordASel.value || 'C';
    const b = trainerChordBSel.value || 'Am';
    document.getElementById('trainerNameA').textContent = a;
    document.getElementById('trainerNameB').textContent = b;
    document.getElementById('trainerSvgA').innerHTML = renderChordSvg(a, { compact: true });
    document.getElementById('trainerSvgB').innerHTML = renderChordSvg(b, { compact: true });

    const best = state.switchBests[getTrainerPairKey()];
    document.getElementById('trainerBestBadge').textContent = best ? `Best: ${best} switches` : 'Best: — switches';
  }

  trainerPairPreset.addEventListener('change', () => {
    const [a, b] = trainerPairPreset.value.split('|');
    setTrainerPair(a, b);
  });
  trainerChordASel.addEventListener('change', renderTrainerDiagrams);
  trainerChordBSel.addEventListener('change', renderTrainerDiagrams);

  document.getElementById('trainerBpm').addEventListener('input', (e) => {
    document.getElementById('trainerBpmVal').textContent = e.target.value;
    if (trainerRunning) restartTrainerBeat();
  });

  document.getElementById('trainerHearA').addEventListener('click', () => AUDIO.strumChord(trainerChordASel.value, 'D'));
  document.getElementById('trainerHearB').addEventListener('click', () => AUDIO.strumChord(trainerChordBSel.value, 'D'));

  function restartTrainerBeat() {
    if (trainerBeatTimer) clearInterval(trainerBeatTimer);
    const bpm = Number(document.getElementById('trainerBpm').value);
    const beatMs = (60 / bpm) * 1000;
    let beatCount = 0;

    trainerBeatTimer = setInterval(() => {
      const isBarStart = beatCount % 4 === 0;
      AUDIO.playClick(isBarStart);
      if (isBarStart) {
        trainerActiveSide = trainerActiveSide === 'A' ? 'B' : 'A';
        document.getElementById('trainerBoxA').classList.toggle('is-highlighted', trainerActiveSide === 'A');
        document.getElementById('trainerBoxB').classList.toggle('is-highlighted', trainerActiveSide === 'B');
        const chordToPlay = trainerActiveSide === 'A' ? trainerChordASel.value : trainerChordBSel.value;
        AUDIO.strumChord(chordToPlay, 'D', 0.65);
      }
      beatCount++;
    }, beatMs);
  }

  function stopTrainerDrill() {
    trainerRunning = false;
    if (trainerTimer) clearInterval(trainerTimer);
    if (trainerBeatTimer) clearInterval(trainerBeatTimer);
    trainerTimer = null;
    trainerBeatTimer = null;
    document.getElementById('trainerStartBtn').textContent = 'Start 60s Drill';
  }

  document.getElementById('trainerStartBtn').addEventListener('click', () => {
    if (trainerRunning) {
      stopTrainerDrill();
      return;
    }
    if (trainerSecondsLeft <= 0) {
      trainerSecondsLeft = 60;
      trainerSwitches = 0;
      document.getElementById('trainerCountVal').textContent = '0';
    }
    trainerRunning = true;
    document.getElementById('trainerStartBtn').textContent = 'Pause Drill';
    document.getElementById('trainerTimerDisplay').textContent = `${trainerSecondsLeft}s`;
    AUDIO.strumChord(trainerChordASel.value, 'D', 0.8);
    restartTrainerBeat();

    trainerTimer = setInterval(() => {
      trainerSecondsLeft--;
      document.getElementById('trainerTimerDisplay').textContent = `${trainerSecondsLeft}s`;
      if (trainerSecondsLeft <= 0) {
        stopTrainerDrill();
        const key = getTrainerPairKey();
        const prev = state.switchBests[key] || 0;
        if (trainerSwitches > prev) {
          state.switchBests[key] = trainerSwitches;
          saveState();
        }
        renderTrainerDiagrams();
        document.getElementById('trainerTimerDisplay').textContent = 'Done!';
      }
    }, 1000);
  });

  document.getElementById('trainerCountBtn').addEventListener('click', () => {
    trainerSwitches++;
    document.getElementById('trainerCountVal').textContent = String(trainerSwitches);
    trainerActiveSide = trainerActiveSide === 'A' ? 'B' : 'A';
    document.getElementById('trainerBoxA').classList.toggle('is-highlighted', trainerActiveSide === 'A');
    document.getElementById('trainerBoxB').classList.toggle('is-highlighted', trainerActiveSide === 'B');
    const c = trainerActiveSide === 'A' ? trainerChordASel.value : trainerChordBSel.value;
    AUDIO.strumChord(c, 'D', 0.85);
  });

  document.getElementById('trainerResetBtn').addEventListener('click', () => {
    stopTrainerDrill();
    trainerSecondsLeft = 60;
    trainerSwitches = 0;
    document.getElementById('trainerTimerDisplay').textContent = '60s';
    document.getElementById('trainerCountVal').textContent = '0';
  });

  // ==================== TAB 4: STRUM LAB ====================
  function renderStrumPicker() {
    const picker = document.getElementById('strumPatternPicker');
    picker.innerHTML = DATA.strumPatterns
      .map(
        (p) => `
        <button type="button" class="pattern-btn ${p.id === activeStrumId ? 'is-active' : ''}" data-pattern-id="${p.id}">
          <strong>${p.name}</strong>
          <span>${p.notation}</span>
        </button>`
      )
      .join('');

    picker.querySelectorAll('.pattern-btn').forEach((btn) => {
      btn.addEventListener('click', () => selectStrumPattern(btn.dataset.patternId));
    });
  }

  function selectStrumPattern(id) {
    const wasPlaying = isStrumming;
    if (wasPlaying) stopStrumLoop();
    activeStrumId = id;
    const pat = DATA.strumPatterns.find((p) => p.id === id) || DATA.strumPatterns[0];

    document.getElementById('strumActiveTitle').textContent = pat.name;
    document.getElementById('strumActiveDesc').textContent = pat.description;
    document.getElementById('strumCoachingTip').textContent = pat.tip;
    document.getElementById('strumBpmSlider').value = String(pat.defaultBpm);
    document.getElementById('strumBpmValue').textContent = String(pat.defaultBpm);

    renderStrumPicker();
    renderStrumBeats();
    if (wasPlaying) startStrumLoop();
  }

  function renderStrumBeats() {
    const pat = DATA.strumPatterns.find((p) => p.id === activeStrumId);
    const grid = document.getElementById('strumBeatGrid');
    grid.classList.toggle('is-waltz', pat.steps.length === 6);

    grid.innerHTML = pat.steps
      .map((step, i) => {
        const arrow = step === 'D' ? '↓' : step === 'U' ? '↑' : step === 'X' ? '✕' : '·';
        const label = step === 'D' ? 'Down' : step === 'U' ? 'Up' : step === 'X' ? 'Chuck' : 'Air';
        const cls =
          step === 'D' ? 'is-down' : step === 'U' ? 'is-up' : step === 'X' ? 'is-chuck' : 'is-ghost';
        return `
          <div class="beat-slot ${cls}" data-slot="${i}">
            <span class="beat-count">${pat.beats[i]}</span>
            <span class="beat-arrow">${arrow}</span>
            <span class="beat-type">${label}</span>
          </div>`;
      })
      .join('');
  }

  function startStrumLoop() {
    stopStrumLoop();
    const pat = DATA.strumPatterns.find((p) => p.id === activeStrumId);
    const prog = document.getElementById('strumProgressionSelect').value.split(',');
    const bpm = Number(document.getElementById('strumBpmSlider').value);
    const eighthMs = (60 / bpm / 2) * 1000;

    isStrumming = true;
    strumStepIdx = 0;
    strumBarIdx = 0;
    document.getElementById('strumPlayBtn').textContent = 'Stop Pattern';

    const tick = () => {
      const currentChord = prog[strumBarIdx % prog.length];
      document.getElementById('strumCurrentChordLabel').textContent = currentChord;

      const slots = document.querySelectorAll('#strumBeatGrid .beat-slot');
      slots.forEach((el, idx) => el.classList.toggle('is-current', idx === strumStepIdx));

      const step = pat.steps[strumStepIdx];
      if (strumClickOn && strumStepIdx % 2 === 0) {
        AUDIO.playClick(strumStepIdx === 0);
      }
      if (step === 'D' || step === 'U' || step === 'X') {
        AUDIO.strumChord(currentChord, step, 0.95);
      }

      strumStepIdx++;
      if (strumStepIdx >= pat.steps.length) {
        strumStepIdx = 0;
        strumBarIdx++;
      }
    };

    tick();
    strumTimer = setInterval(tick, eighthMs);
  }

  function stopStrumLoop() {
    isStrumming = false;
    if (strumTimer) {
      clearInterval(strumTimer);
      strumTimer = null;
    }
    document.getElementById('strumPlayBtn').textContent = 'Play Pattern';
    document.querySelectorAll('#strumBeatGrid .beat-slot').forEach((el) => el.classList.remove('is-current'));
  }

  document.getElementById('strumPlayBtn').addEventListener('click', () => {
    if (isStrumming) stopStrumLoop();
    else startStrumLoop();
  });

  document.getElementById('strumClickToggle').addEventListener('click', (e) => {
    strumClickOn = !strumClickOn;
    e.currentTarget.setAttribute('aria-pressed', String(strumClickOn));
    e.currentTarget.textContent = strumClickOn ? 'Click: On' : 'Click: Off';
  });

  document.getElementById('strumBpmSlider').addEventListener('input', (e) => {
    document.getElementById('strumBpmValue').textContent = e.target.value;
    if (isStrumming) startStrumLoop();
  });

  document.getElementById('strumProgressionSelect').addEventListener('change', () => {
    const first = document.getElementById('strumProgressionSelect').value.split(',')[0];
    document.getElementById('strumCurrentChordLabel').textContent = first;
    if (isStrumming) startStrumLoop();
  });

  document.querySelectorAll('.bpm-presets .mini-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bpm = btn.dataset.bpm;
      document.getElementById('strumBpmSlider').value = bpm;
      document.getElementById('strumBpmValue').textContent = bpm;
      if (isStrumming) startStrumLoop();
    });
  });

  // ==================== TAB 5: SONGS & CUSTOM JAMMER ====================
  function renderSongList() {
    const col = document.getElementById('songListCol');
    col.innerHTML = DATA.songs
      .map(
        (s) => `
        <button type="button" class="song-item-btn ${s.id === activeSongId ? 'is-active' : ''}" data-song-id="${s.id}">
          <strong>${s.title}</strong>
          <span class="song-item-meta">${s.level}</span>
          <span class="song-item-chords">${s.chordsUsed.join(' · ')}</span>
        </button>`
      )
      .join('');

    col.querySelectorAll('.song-item-btn').forEach((btn) => {
      btn.addEventListener('click', () => selectSong(btn.dataset.songId));
    });
  }

  function selectSong(id) {
    stopSongPlayback();
    activeSongId = id;
    songBarIdx = 0;
    songStepIdx = 0;

    const song = DATA.songs.find((s) => s.id === id) || DATA.songs[0];
    const pat = DATA.strumPatterns.find((p) => p.id === song.patternId) || DATA.strumPatterns[0];

    document.getElementById('songTitle').textContent = song.title;
    document.getElementById('songLevelBadge').textContent = song.level;
    document.getElementById('songMetaLine').textContent = `Strum: ${pat.name} (${pat.notation})`;
    document.getElementById('songBpmSlider').value = String(song.defaultBpm);
    document.getElementById('songBpmVal').textContent = String(song.defaultBpm);
    document.getElementById('songCoachTip').textContent = song.tip;

    renderSongList();
    renderSongChart();
    renderSongLiveChords();
  }

  function renderSongChart() {
    const song = DATA.songs.find((s) => s.id === activeSongId);
    const chart = document.getElementById('songChart');
    chart.innerHTML = song.bars
      .map(
        (bar, idx) => `
        <button type="button" class="song-bar-cell ${idx === songBarIdx ? 'is-playing' : ''}" data-bar-idx="${idx}">
          <span class="bar-chord-pill">${bar.chord}</span>
          <span class="bar-lyric">${bar.lyric}</span>
        </button>`
      )
      .join('');

    chart.querySelectorAll('.song-bar-cell').forEach((cell) => {
      cell.addEventListener('click', () => {
        songBarIdx = Number(cell.dataset.barIdx);
        songStepIdx = 0;
        const bar = song.bars[songBarIdx];
        AUDIO.strumChord(bar.chord, 'D', 0.95);
        highlightSongBar();
        renderSongLiveChords();
      });
    });
  }

  function highlightSongBar() {
    document.querySelectorAll('#songChart .song-bar-cell').forEach((cell, idx) => {
      cell.classList.toggle('is-playing', idx === songBarIdx);
    });
  }

  function renderSongLiveChords() {
    const song = DATA.songs.find((s) => s.id === activeSongId);
    if (!song) return;
    const nowBar = song.bars[songBarIdx % song.bars.length];
    const nextBar = song.bars[(songBarIdx + 1) % song.bars.length];

    document.getElementById('songNowChordName').textContent = nowBar.chord;
    document.getElementById('songNextChordName').textContent = nextBar.chord;
    document.getElementById('songNowChordSvg').innerHTML = renderChordSvg(nowBar.chord, { compact: true });
    document.getElementById('songNextChordSvg').innerHTML = renderChordSvg(nextBar.chord, { compact: true });
  }

  function startSongPlayback() {
    stopJammer();
    stopSongPlayback();
    const song = DATA.songs.find((s) => s.id === activeSongId);
    const pat = DATA.strumPatterns.find((p) => p.id === song.patternId) || DATA.strumPatterns[0];
    const bpm = Number(document.getElementById('songBpmSlider').value);
    const eighthMs = (60 / bpm / 2) * 1000;

    isSongPlaying = true;
    document.getElementById('songPlayBtn').textContent = 'Pause';

    const tick = () => {
      const bar = song.bars[songBarIdx];
      if (songStepIdx === 0) {
        highlightSongBar();
        renderSongLiveChords();
      }
      if (songStepIdx % 2 === 0) {
        AUDIO.playClick(songStepIdx === 0);
      }
      const step = pat.steps[songStepIdx];
      if (step === 'D' || step === 'U' || step === 'X') {
        AUDIO.strumChord(bar.chord, step, 0.92);
      }

      songStepIdx++;
      if (songStepIdx >= pat.steps.length) {
        songStepIdx = 0;
        songBarIdx = (songBarIdx + 1) % song.bars.length;
      }
    };

    tick();
    songTimer = setInterval(tick, eighthMs);
  }

  function stopSongPlayback() {
    isSongPlaying = false;
    if (songTimer) {
      clearInterval(songTimer);
      songTimer = null;
    }
    document.getElementById('songPlayBtn').textContent = 'Play Along';
  }

  document.getElementById('songPlayBtn').addEventListener('click', () => {
    if (isSongPlaying) stopSongPlayback();
    else startSongPlayback();
  });

  document.getElementById('songStopBtn').addEventListener('click', () => {
    stopSongPlayback();
    songBarIdx = 0;
    songStepIdx = 0;
    highlightSongBar();
    renderSongLiveChords();
  });

  document.getElementById('songBpmSlider').addEventListener('input', (e) => {
    document.getElementById('songBpmVal').textContent = e.target.value;
    if (isSongPlaying) startSongPlayback();
  });

  // Custom 4-Chord Jammer
  function renderJammerSlots() {
    const wrap = document.getElementById('jammerSlots');
    const chordKeys = Object.keys(DATA.chords);

    wrap.innerHTML = jammerChords
      .map(
        (c, i) => `
        <div class="jammer-slot ${isJamming && jammerBarIdx % 4 === i ? 'is-playing' : ''}" data-jam-slot="${i}">
          <label for="jamSelect${i}">Bar ${i + 1}</label>
          <select id="jamSelect${i}" class="select-input" data-jam-idx="${i}">
            ${chordKeys.map((k) => `<option value="${k}" ${k === c ? 'selected' : ''}>${k}</option>`).join('')}
          </select>
        </div>`
      )
      .join('');

    wrap.querySelectorAll('select').forEach((sel) => {
      sel.addEventListener('change', (e) => {
        const idx = Number(e.target.dataset.jamIdx);
        jammerChords[idx] = e.target.value;
        AUDIO.strumChord(e.target.value, 'D', 0.9);
      });
    });
  }

  function startJammer() {
    stopSongPlayback();
    stopJammer();
    const island = DATA.strumPatterns.find((p) => p.id === 'island');
    const eighthMs = (60 / 84 / 2) * 1000;

    isJamming = true;
    jammerBarIdx = 0;
    jammerStepIdx = 0;
    document.getElementById('jammerPlayBtn').textContent = 'Stop Jam';

    const tick = () => {
      const slotIndex = jammerBarIdx % 4;
      const chord = jammerChords[slotIndex];
      document.querySelectorAll('.jammer-slot').forEach((el, i) => {
        el.classList.toggle('is-playing', i === slotIndex);
      });

      const step = island.steps[jammerStepIdx];
      if (step === 'D' || step === 'U') {
        AUDIO.strumChord(chord, step, 0.92);
      }

      jammerStepIdx++;
      if (jammerStepIdx >= island.steps.length) {
        jammerStepIdx = 0;
        jammerBarIdx++;
      }
    };

    tick();
    jammerTimer = setInterval(tick, eighthMs);
  }

  function stopJammer() {
    isJamming = false;
    if (jammerTimer) {
      clearInterval(jammerTimer);
      jammerTimer = null;
    }
    document.getElementById('jammerPlayBtn').textContent = 'Jam Loop';
    document.querySelectorAll('.jammer-slot').forEach((el) => el.classList.remove('is-playing'));
  }

  document.getElementById('jammerPlayBtn').addEventListener('click', () => {
    if (isJamming) stopJammer();
    else startJammer();
  });

  // Reset Progress
  document.getElementById('resetProgressBtn').addEventListener('click', () => {
    if (window.confirm('Reset all completed days, mastered chords, and trainer bests?')) {
      state = { ...defaultState };
      saveState();
      renderDayRoadmap();
      renderLessonSpotlight();
      renderChordLibrary();
      renderTrainerDiagrams();
    }
  });

  // Register Service Worker for offline PWA
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // ==================== BOOTSTRAP ====================
  renderHeroStrings();
  renderDayRoadmap();
  renderLessonSpotlight();
  renderTunerStrings();
  renderChordLibrary();
  initTrainerSelects();
  selectStrumPattern('island');
  selectSong('twinkle');
  renderJammerSlots();
  if (window.ukeCoach) window.ukeCoach.initUI();
  syncHandedUI();
  updateGlobalProgressUI();
})();
