/* ==========================================================================
   Ukulele Saathi — Modals (High-Sensitivity Tuner, T-I-M-R Guide, Chords, History)
   ========================================================================== */

(function () {
  const DATA = window.UKE_DATA;
  const AUDIO = window.ukeAudio;

  let activeGuideChord = 'C';
  let tunerStream = null;
  let tunerRaf = null;
  let isTunerListening = false;

  // ==================== COMPACT SVG CHORD RENDERER ====================
  function renderChordSvg(chordId) {
    const chord = DATA.chords[chordId];
    if (!chord) return '';
    const w = 160;
    const h = 186;
    const padX = 26;
    const topY = 34;
    const boardW = w - padX * 2;
    const fretCount = 4;
    const fretH = 30;
    const boardH = fretCount * fretH;
    const gap = boardW / 3;

    let svg = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${chord.name} diagram">`;
    svg += `<rect x="${padX - 8}" y="${topY}" width="${boardW + 16}" height="${boardH + 6}" rx="8" fill="#3B251B"/>`;
    svg += `<rect x="${padX - 8}" y="${topY - 4}" width="${boardW + 16}" height="6" rx="3" fill="#EFE4D4"/>`;

    for (let f = 1; f <= fretCount; f++) {
      const y = topY + f * fretH;
      svg += `<line x1="${padX - 6}" y1="${y}" x2="${padX + boardW + 6}" y2="${y}" stroke="#C9A66B" stroke-width="1.8" opacity="0.85"/>`;
    }

    DATA.strings.forEach((str, i) => {
      const x = padX + i * gap;
      const fret = chord.frets[i];
      const finger = chord.fingers[i];

      svg += `<line x1="${x}" y1="${topY}" x2="${x}" y2="${topY + boardH + 4}" stroke="#F5EFE6" stroke-width="${i === 1 ? 2.4 : 1.7}"/>`;
      if (fret === 0) {
        svg += `<circle cx="${x}" cy="${topY - 12}" r="5" fill="none" stroke="#2D6A57" stroke-width="2"/>`;
      }
      if (fret > 0) {
        const cy = topY + (fret - 0.5) * fretH;
        svg += `<circle cx="${x}" cy="${cy}" r="10.5" fill="#C85A32" stroke="#FAF6F0" stroke-width="1.8"/>`;
        if (finger > 0) {
          svg += `<text x="${x}" y="${cy + 3.8}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" fill="#FFFFFF">${finger}</text>`;
        }
      }
      svg += `<text x="${x}" y="${topY + boardH + 22}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="700" fill="#5E4A3E">${str.name}</text>`;
    });

    svg += '</svg>';
    return svg;
  }

  window.renderCompactChordSvg = renderChordSvg;

  // ==================== MODAL HELPERS ====================
  function openModal(id) {
    document.getElementById(id).classList.remove('is-hidden');
  }

  function closeModal(id) {
    document.getElementById(id).classList.add('is-hidden');
    if (id === 'tunerModal') stopTunerMic();
  }

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });

  document.querySelectorAll('.drawer-backdrop').forEach((bd) => {
    bd.addEventListener('click', (e) => {
      if (e.target === bd) closeModal(bd.id);
    });
  });

  // ==================== TUNER MODAL (HIGH-SENSITIVITY SYNC UNLOCK) ====================
  function renderTunerStrings() {
    const row = document.getElementById('tunerStringsRow');
    row.innerHTML = DATA.strings
      .map(
        (s) => `
        <button type="button" class="tuner-str-btn" data-tuner-idx="${s.index}">
          <strong>${s.name}</strong>
          <span>${s.shortPos} · ${s.freq.toFixed(0)}Hz</span>
        </button>`
      )
      .join('');

    row.querySelectorAll('.tuner-str-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.tunerIdx);
        const s = DATA.strings[idx];
        AUDIO.unlockSync();
        AUDIO.pluckString(idx, 0, 0, 0.56);
        if (!isTunerListening) {
          document.getElementById('tunerNoteXl').textContent = s.fullName;
          document.getElementById('tunerHzMono').textContent = `${s.freq.toFixed(2)} Hz Reference`;
          document.getElementById('tunerStatusMsg').textContent = `${s.posLabel}`;
          document.getElementById('tunerNeedle').style.left = '50%';
        }
        row.querySelectorAll('.tuner-str-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      });
    });
  }

  async function startTunerMic() {
    AUDIO.unlockSync();
    // Pause main coach stream while tuning so mic isn't contended
    if (window.fingerstyleCoach && window.fingerstyleCoach.isListening) {
      window.fingerstyleCoach.stopMedia();
    }

    try {
      tunerStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
      });
      AUDIO.setSensitivity(4.0);
      AUDIO.attachMicStream(tunerStream);
      isTunerListening = true;
      document.getElementById('tunerMicBtn').textContent = 'Stop Live Mic';
      document.getElementById('tunerStatusMsg').textContent = 'Listening… Ek string saaf pluck karo!';

      const loop = () => {
        if (!isTunerListening) return;
        const frame = AUDIO.readLiveFrame();
        if (frame && frame.freq && frame.closestString) {
          const s = frame.closestString;
          const cents = frame.stringCents;
          const clamped = Math.max(-50, Math.min(50, cents));
          const inTune = Math.abs(cents) <= 7;

          const noteEl = document.getElementById('tunerNoteXl');
          const needle = document.getElementById('tunerNeedle');
          noteEl.textContent = s.fullName;
          noteEl.classList.toggle('is-in-tune', inTune);
          needle.style.left = `${50 + clamped}%`;
          needle.classList.toggle('is-in-tune', inTune);

          document.getElementById('tunerHzMono').textContent = `${frame.freq.toFixed(1)} Hz (${cents >= 0 ? '+' : ''}${Math.round(cents)}¢)`;
          document.getElementById('tunerStatusMsg').textContent = inTune
            ? `Perfect! ${s.name} string In Tune ✓`
            : cents < 0
              ? `${s.name} string Flat hai — Peg dheere Tight karo ↑`
              : `${s.name} string Sharp hai — Peg dheere Loose karo ↓`;

          document.querySelectorAll('.tuner-str-btn').forEach((b) => {
            const idx = Number(b.dataset.tunerIdx);
            b.classList.toggle('is-active', idx === s.index && !inTune);
            b.classList.toggle('is-in-tune', idx === s.index && inTune);
          });
        }
        tunerRaf = requestAnimationFrame(loop);
      };
      tunerRaf = requestAnimationFrame(loop);
    } catch (_) {
      document.getElementById('tunerStatusMsg').textContent = 'Mic permission nahi mili — neeche strings tap karke tune karo.';
      stopTunerMic();
    }
  }

  function stopTunerMic() {
    isTunerListening = false;
    if (tunerRaf) {
      cancelAnimationFrame(tunerRaf);
      tunerRaf = null;
    }
    AUDIO.detachMicStream();
    if (tunerStream) {
      tunerStream.getTracks().forEach((t) => t.stop());
      tunerStream = null;
    }
    const btn = document.getElementById('tunerMicBtn');
    if (btn) btn.textContent = 'Start Live Mic Tuner';
  }

  document.getElementById('openTunerBtn').addEventListener('click', () => openModal('tunerModal'));
  document.getElementById('tunerMicBtn').addEventListener('click', () => {
    if (isTunerListening) stopTunerMic();
    else startTunerMic();
  });
  document.getElementById('tunerPlayAllBtn').addEventListener('click', () => {
    AUDIO.unlockSync();
    DATA.strings.forEach((_, i) => setTimeout(() => AUDIO.pluckString(i, 0, 0, 0.54), i * 480));
  });

  // ==================== FINGERSTYLE GUIDE & CHORDS MODAL ====================
  function renderGuideChords() {
    const row = document.getElementById('guideChordPills');
    row.innerHTML = Object.keys(DATA.chords)
      .map(
        (id) => `
        <button type="button" class="chord-ref-pill ${id === activeGuideChord ? 'is-active' : ''}" data-guide-chord="${id}">
          ${id}
        </button>`
      )
      .join('');

    row.querySelectorAll('[data-guide-chord]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeGuideChord = btn.dataset.guideChord;
        AUDIO.unlockSync();
        AUDIO.strumChord(activeGuideChord, 'D', 0.95);
        renderGuideChords();
      });
    });

    const chord = DATA.chords[activeGuideChord];
    document.getElementById('guideChordTitle').textContent = `${chord.id} — ${chord.name}`;
    document.getElementById('guideChordTip').textContent = chord.tip;
    document.getElementById('guideChordSvg').innerHTML = renderChordSvg(chord.id);
  }

  window.openChordInGuide = (chordId) => {
    if (DATA.chords[chordId]) activeGuideChord = chordId;
    renderGuideChords();
    openModal('guideModal');
  };

  document.getElementById('openGuideBtn').addEventListener('click', () => {
    renderGuideChords();
    openModal('guideModal');
  });

  document.getElementById('guideHearChordBtn').addEventListener('click', () => {
    AUDIO.unlockSync();
    AUDIO.strumChord(activeGuideChord, 'D', 1.0);
  });

  // ==================== HISTORY MODAL ====================
  function renderHistoryModal() {
    const list = document.getElementById('historyList');
    const items = window.fingerstyleCoach ? window.fingerstyleCoach.history : [];
    if (!items.length) {
      list.innerHTML = '<p style="font-size:0.86rem;color:#846E60;">Abhi koi session record nahi hua. Split-screen mein "● Record & Coach" dabakar apna pehla fingerstyle session record karo!</p>';
      return;
    }
    list.innerHTML = items
      .map(
        (h) => `
        <div class="history-row">
          <div>
            <strong>${h.drill}</strong>
            <span>${h.date} · ${h.seconds}s · ${h.matched} plucks matched</span>
          </div>
          <span class="history-score">${h.score}/100</span>
        </div>`
      )
      .join('');
  }
  window.renderHistoryModal = renderHistoryModal;

  document.getElementById('openHistoryBtn').addEventListener('click', () => {
    renderHistoryModal();
    openModal('historyModal');
  });

  // Service worker registration
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // Bootstrap everything
  renderTunerStrings();
  renderGuideChords();
  if (window.fingerstyleCoach) window.fingerstyleCoach.init();
  renderHistoryModal();
})();
