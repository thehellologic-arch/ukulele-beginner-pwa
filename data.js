/* ==========================================================================
   Ukulele Saathi — Fingerstyle Practice Data & Chord Reference
   Standard Re-Entrant Tuning: G4 (392Hz), C4 (261.63Hz), E4 (329.63Hz), A4 (440Hz)
   Tailored for players who already know C, D, E, F, G and want Fingerstyle!
   ========================================================================== */

(function () {
  const STRINGS = [
    { index: 0, name: 'G', fullName: 'G4', stringNumber: '4th (Top)',    freq: 392.00, finger: 'T', fingerName: 'Thumb (T)',  color: '#D48A29' },
    { index: 1, name: 'C', fullName: 'C4', stringNumber: '3rd',          freq: 261.63, finger: 'I', fingerName: 'Index (I)',  color: '#C85A32' },
    { index: 2, name: 'E', fullName: 'E4', stringNumber: '2nd',          freq: 329.63, finger: 'M', fingerName: 'Middle (M)', color: '#2D6A57' },
    { index: 3, name: 'A', fullName: 'A4', stringNumber: '1st (Bottom)', freq: 440.00, finger: 'R', fingerName: 'Ring (R)',   color: '#6C4A38' }
  ];

  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const STRING_MIDI = [67, 60, 64, 69]; // G4=67, C4=60, E4=64, A4=69

  function stepNote(stringIdx, fret) {
    const midi = STRING_MIDI[stringIdx] + fret;
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const name = NOTE_NAMES[midi % 12] + (Math.floor(midi / 12) - 1);
    return {
      string: stringIdx,
      fret,
      midi,
      pc: midi % 12,
      freq: Number(freq.toFixed(2)),
      noteName: name,
      finger: STRINGS[stringIdx].finger
    };
  }

  // Helper to generate arpeggio steps over a chord progression
  // pattern entries: number (stringIdx 0..3) OR array [strA, strB] for a pinch
  function buildPatternSteps(chordsMap, progression, pattern) {
    const steps = [];
    progression.forEach((chordId) => {
      const frets = chordsMap[chordId].frets;
      pattern.forEach((slot) => {
        if (Array.isArray(slot)) {
          const notes = slot.map((sIdx) => stepNote(sIdx, frets[sIdx]));
          steps.push({
            chord: chordId,
            isPinch: true,
            notes,
            fingerLabel: notes.map((n) => n.finger).join('+'),
            label: notes.map((n) => `${STRINGS[n.string].name}${n.fret}`).join('+')
          });
        } else {
          const n = stepNote(slot, frets[slot]);
          steps.push({
            chord: chordId,
            isPinch: false,
            notes: [n],
            fingerLabel: n.finger,
            label: `${STRINGS[n.string].name}${n.fret}`
          });
        }
      });
    });
    return steps;
  }

  const CHORDS = {
    C:  { id: 'C',  name: 'C Major',  frets: [0, 0, 0, 3], fingers: [0, 0, 0, 3], tip: 'Ring (3) on A string Fret 3. Sabse clean fingerstyle home chord.' },
    D:  { id: 'D',  name: 'D Major',  frets: [2, 2, 2, 0], fingers: [1, 2, 3, 0], tip: 'Fret 2 par G, C, E strings press karo, A string open — bright ringing arpeggio!' },
    E:  { id: 'E',  name: 'E Major',  frets: [1, 4, 0, 2], fingers: [1, 4, 0, 2], tip: 'Fingerstyle-friendly E voicing (1-4-0-2) ya E7 (1-2-0-2) use karo — E string open ring karegi!' },
    F:  { id: 'F',  name: 'F Major',  frets: [2, 0, 1, 0], fingers: [2, 0, 1, 0], tip: 'Index (1) E-1, Middle (2) G-2. C aur A strings open ring karti hain.' },
    G:  { id: 'G',  name: 'G Major',  frets: [0, 2, 3, 2], fingers: [0, 1, 3, 2], tip: 'Triangle shape (0-2-3-2). Fingerstyle mein G string open bass ki tarah khilti hai.' },
    Am: { id: 'Am', name: 'A Minor',  frets: [2, 0, 0, 0], fingers: [2, 0, 0, 0], tip: 'Sirf Middle (2) G-2 par — 3 open strings se dreamy emotional sound.' },
    Em: { id: 'Em', name: 'E Minor',  frets: [0, 4, 3, 2], fingers: [0, 3, 2, 1], tip: 'Staircase 0-4-3-2 — arpeggios mein bahut classy Bollywood acoustic feel deta hai.' },
    Dm: { id: 'Dm', name: 'D Minor',  frets: [2, 2, 1, 0], fingers: [2, 3, 1, 0], tip: 'F chord + Ring finger C-2 par. Romantic minor ballads ke liye best.' },
    A:  { id: 'A',  name: 'A Major',  frets: [2, 1, 0, 0], fingers: [2, 1, 0, 0], tip: 'Index C-1, Middle G-2. D aur E ke saath mast chalta hai.' }
  };

  // Direct Fingerstyle Drills tailored for players who already know C, D, E, F, G!
  const DRILLS = [
    {
      id: 'home-roll',
      level: 'Step 1 · Right-Hand Foundation',
      title: '4-Finger Roll: T → I → M → R',
      shortTitle: '1. 4-Finger Roll (C–F–G–C)',
      chords: ['C', 'F', 'G', 'C'],
      bpm: 72,
      patternLabel: 'G(T) → C(I) → E(M) → A(R)',
      coachIntro: 'Right hand ki 4 fingers ko 4 strings par fix karo: Thumb=G, Index=C, Middle=E, Ring=A. Ek-ek karke saaf pluck karo!',
      tip: 'Left hand se bas C, F, G pakad ke rakho — poora focus right hand ki T-I-M-R muscle memory par rakho.',
      steps: buildPatternSteps(CHORDS, ['C', 'F', 'G', 'C'], [0, 1, 2, 3])
    },
    {
      id: 'romantic-wave',
      level: 'Step 2 · Ballad Arpeggio',
      title: 'Romantic Wave: G–C–E–A–E–C',
      shortTitle: '2. Romantic Wave (C–G–F–C)',
      chords: ['C', 'G', 'F', 'C'],
      bpm: 78,
      patternLabel: 'T → I → M → R → M → I',
      coachIntro: 'Ye classic Bollywood & romantic acoustic intro pattern hai! Upar se neeche jao aur wapas aao: G-C-E-A-E-C.',
      tip: 'Har note ko barabar gap par pluck karo — jaldbaazi mat karo, strings ko poora ring hone do.',
      steps: buildPatternSteps(CHORDS, ['C', 'G', 'F', 'C'], [0, 1, 2, 3, 2, 1])
    },
    {
      id: 'pinch-pluck',
      level: 'Step 3 · Bass + Melody Together',
      title: 'Pinch & Pluck: (G+A) → C → E → C',
      shortTitle: '3. Pinch & Pluck (C–F–G–C)',
      chords: ['C', 'F', 'G', 'C'],
      bpm: 76,
      patternLabel: 'Pinch(T+R) → I → M → I',
      coachIntro: 'Asli fingerstyle yahan se shuru hota hai! Beat 1 par Thumb (G) aur Ring (A) ko ek saath pinch karo, phir C-E-C bajao.',
      tip: 'Pinch karte waqt Thumb neeche aur Ring finger upar halke se chalti hai — dono strings ek hi second par bajni chahiye.',
      steps: buildPatternSteps(CHORDS, ['C', 'F', 'G', 'C'], [[0, 3], 1, 2, 1, [0, 3], 1, 2, 1])
    },
    {
      id: 'travis-pick',
      level: 'Step 4 · Fingerstyle Groove',
      title: 'Travis Picking Bounce (D–G–C–G)',
      shortTitle: '4. Travis Picking (D–G–C–G)',
      chords: ['D', 'G', 'C', 'G'],
      bpm: 82,
      patternLabel: 'T(G) → M(E) → I(C) → R(A)',
      coachIntro: 'Alternating bounce groove! G ke baad seedha E, phir C aur A — isse ek akela ukulele full band jaisa sound karta hai!',
      tip: 'D, G, C chords aapko aate hi hain — ab bas T-M-I-R alternating order ko aankh band karke flow mein lao.',
      steps: buildPatternSteps(CHORDS, ['D', 'G', 'C', 'G'], [0, 2, 1, 3, 0, 2, 1, 3])
    },
    {
      id: 'bollywood-soul',
      level: 'Step 5 · Bollywood Fingerstyle',
      title: 'Soulful 8-Note Picking (C–G–Am–F)',
      shortTitle: '5. Bollywood Soul (C–G–Am–F)',
      chords: ['C', 'G', 'Am', 'F'],
      bpm: 84,
      patternLabel: 'T → I → M → I → R → M → I → M',
      coachIntro: 'Unplugged Hindi songs (Raabta / Pani Da / Tum Hi Ho feel) wala iconic 8-note fingerstyle pattern!',
      tip: 'Aapki kalai (wrist) halka sa hawa mein float kare — ukulele body par palm mat chipkao, warna strings mute hongi.',
      steps: buildPatternSteps(CHORDS, ['C', 'G', 'Am', 'F'], [0, 1, 2, 1, 3, 2, 1, 2])
    },
    {
      id: 'melody-hbd',
      level: 'Step 6 · Chord + Melody Piece',
      title: 'Happy Birthday — Solo Fingerstyle',
      shortTitle: '6. Happy Birthday Melody TAB',
      chords: ['C', 'G', 'F'],
      bpm: 74,
      patternLabel: 'Play Real Tune + Chords Together!',
      coachIntro: 'Ab sirf chord nahi — real MELODY pluck karo! Har number us string ka fret hai. Wait-for-Pluck mode mein 5 minute mein aa jayega!',
      tip: 'Open strings aur frets 1–3 par simple single-note melody hai — har note ke bajte hi app automatically aage badhega!',
      steps: [
        // "Hap-py Birth-day to you" (G4-G4-A4-G4-C5-B4)
        { chord: 'C', isPinch: false, notes: [stepNote(0, 0)], fingerLabel: 'T', label: 'Hap-' },
        { chord: 'C', isPinch: false, notes: [stepNote(0, 0)], fingerLabel: 'T', label: '-py' },
        { chord: 'C', isPinch: false, notes: [stepNote(3, 0)], fingerLabel: 'R', label: 'Birth-' },
        { chord: 'C', isPinch: false, notes: [stepNote(0, 0)], fingerLabel: 'T', label: '-day' },
        { chord: 'C', isPinch: false, notes: [stepNote(3, 3)], fingerLabel: 'R', label: 'to' },
        { chord: 'G', isPinch: false, notes: [stepNote(3, 2)], fingerLabel: 'R', label: 'you!' },
        // "Hap-py Birth-day to you" (G4-G4-A4-G4-D5-C5)
        { chord: 'G', isPinch: false, notes: [stepNote(0, 0)], fingerLabel: 'T', label: 'Hap-' },
        { chord: 'G', isPinch: false, notes: [stepNote(0, 0)], fingerLabel: 'T', label: '-py' },
        { chord: 'G', isPinch: false, notes: [stepNote(3, 0)], fingerLabel: 'R', label: 'Birth-' },
        { chord: 'G', isPinch: false, notes: [stepNote(0, 0)], fingerLabel: 'T', label: '-day' },
        { chord: 'G', isPinch: false, notes: [stepNote(3, 5)], fingerLabel: 'R', label: 'to' },
        { chord: 'C', isPinch: false, notes: [stepNote(3, 3)], fingerLabel: 'R', label: 'you!' },
        // "Hap-py Birth-day dear friend" (G4-G4-G5->E5->C5->B4->A4) simplified in 1st pos:
        { chord: 'C', isPinch: false, notes: [stepNote(1, 0)], fingerLabel: 'I', label: 'Hap-' },
        { chord: 'C', isPinch: false, notes: [stepNote(2, 0)], fingerLabel: 'M', label: '-py' },
        { chord: 'F', isPinch: false, notes: [stepNote(2, 1)], fingerLabel: 'M', label: 'dear' },
        { chord: 'C', isPinch: false, notes: [stepNote(3, 3)], fingerLabel: 'R', label: 'friend!' }
      ]
    },
    {
      id: 'd-e-f-g-climb',
      level: 'Step 7 · C–D–E–F–G Mastery',
      title: 'Your 5 Chords Fingerstyle (C–D–E–F–G)',
      shortTitle: '7. C–D–E–F–G Fingerstyle Flow',
      chords: ['C', 'D', 'E', 'F', 'G'],
      bpm: 78,
      patternLabel: 'T(G) → I(C) → M(E) → R(A) on all 5',
      coachIntro: 'Jo 5 chords aapko aati hain (C, D, E, F, G) — un sabhi par clean arpeggio picking aur smooth transition practice karo!',
      tip: 'E chord ke liye 1-4-0-2 ya easy E7 (1-2-0-2) use karo taaki E string open ring kare.',
      steps: buildPatternSteps(CHORDS, ['C', 'D', 'E', 'F', 'G'], [0, 1, 2, 3])
    }
  ];

  window.UKE_DATA = {
    strings: STRINGS,
    noteNames: NOTE_NAMES,
    chords: CHORDS,
    drills: DRILLS,
    stepNote
  };
})();
