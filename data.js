/* ==========================================================================
   Ukulele Saathi — Soprano Fingerstyle Data (Kala 21" Soprano Ready!)
   Standard Re-Entrant Tuning: G4 (392Hz), C4 (261.63Hz), E4 (329.63Hz), A4 (440Hz)
   Supports both 3-Finger Soprano Easy (T, T, I, M) and 4-Finger (T, I, M, R)
   ========================================================================== */

(function () {
  // Ordered TOP-TO-BOTTOM exactly as you look down at your Soprano Ukulele!
  const STRINGS = [
    {
      index: 0,
      name: 'G',
      fullName: 'G4',
      posLabel: '1st from Top (Sabse Upar)',
      shortPos: 'Top',
      freq: 392.00,
      finger4: { code: 'T', label: 'Thumb (अंगूठा)', color: '#D48A29' },
      finger3: { code: 'T', label: 'Thumb (अंगूठा)', color: '#D48A29' }
    },
    {
      index: 1,
      name: 'C',
      fullName: 'C4',
      posLabel: '2nd from Top (Sabse Moti)',
      shortPos: '2nd',
      freq: 261.63,
      finger4: { code: 'I', label: 'Index (पहली उंगली)', color: '#C85A32' },
      finger3: { code: 'T', label: 'Thumb (अंगूठा)', color: '#D48A29' }
    },
    {
      index: 2,
      name: 'E',
      fullName: 'E4',
      posLabel: '3rd from Top',
      shortPos: '3rd',
      freq: 329.63,
      finger4: { code: 'M', label: 'Middle (बीच की उंगली)', color: '#2D6A57' },
      finger3: { code: 'I', label: 'Index (पहली उंगली)', color: '#C85A32' }
    },
    {
      index: 3,
      name: 'A',
      fullName: 'A4',
      posLabel: 'Bottom String (Sabse Neeche)',
      shortPos: 'Bottom',
      freq: 440.00,
      finger4: { code: 'R', label: 'Ring (रिंग फिंगर)', color: '#6C4A38' },
      finger3: { code: 'M', label: 'Middle (बीच की उंगली)', color: '#2D6A57' }
    }
  ];

  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const STRING_MIDI = [67, 60, 64, 69]; // G4, C4, E4, A4

  function getFingerInfo(stringIdx, style = '3finger') {
    const s = STRINGS[stringIdx];
    return style === '4finger' ? s.finger4 : s.finger3;
  }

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
      noteName: name
    };
  }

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
            shortLabel: notes.map((n) => STRINGS[n.string].name).join('+')
          });
        } else {
          const n = stepNote(slot, frets[slot]);
          steps.push({
            chord: chordId,
            isPinch: false,
            notes: [n],
            shortLabel: STRINGS[n.string].name
          });
        }
      });
    });
    return steps;
  }

  const CHORDS = {
    C:  { id: 'C',  name: 'C Major',  frets: [0, 0, 0, 3], fingers: [0, 0, 0, 3], tip: 'Bottom A string Fret 3 par Ring finger rakho — Soprano par sabse clean arpeggio!' },
    D:  { id: 'D',  name: 'D Major',  frets: [2, 2, 2, 0], fingers: [1, 2, 3, 0], tip: 'Fret 2 par upar ki 3 strings (G, C, E) press karo, Bottom A open.' },
    E:  { id: 'E',  name: 'E Major (Easy E7)', frets: [1, 2, 0, 2], fingers: [1, 2, 0, 3], tip: '21" Soprano par ye E voicing (1-2-0-2) bina hand cramp ke super clean bajti hai!' },
    F:  { id: 'F',  name: 'F Major',  frets: [2, 0, 1, 0], fingers: [2, 0, 1, 0], tip: 'Top G Fret 2 + E Fret 1. C aur Bottom A open ring karti hain.' },
    G:  { id: 'G',  name: 'G Major',  frets: [0, 2, 3, 2], fingers: [0, 1, 3, 2], tip: 'Classic triangle (0-2-3-2). Top G open bajti hai — fingerstyle mein bahut sweet!' },
    Am: { id: 'Am', name: 'A Minor',  frets: [2, 0, 0, 0], fingers: [2, 0, 0, 0], tip: 'Sirf Top G string Fret 2 — neeche ki 3 strings open ring karengi.' },
    Em: { id: 'Em', name: 'E Minor',  frets: [0, 4, 3, 2], fingers: [0, 3, 2, 1], tip: 'Staircase 0-4-3-2 — soulful Bollywood unplugged feel.' },
    Dm: { id: 'Dm', name: 'D Minor',  frets: [2, 2, 1, 0], fingers: [2, 3, 1, 0], tip: 'F chord + Ring finger C Fret 2 par.' },
    A:  { id: 'A',  name: 'A Major',  frets: [2, 1, 0, 0], fingers: [2, 1, 0, 0], tip: 'Top G Fret 2 + C Fret 1.' }
  };

  // 7 Direct Fingerstyle Drills tailored for 21" Soprano + players who already know C, D, E, F, G
  const DRILLS = [
    {
      id: 'home-roll',
      title: '1. Simple Roll (G → C → E → A)',
      shortTitle: '1. Simple Roll (C–F–G–C)',
      chords: ['C', 'F', 'G', 'C'],
      bpm: 72,
      coachIntro: 'Sabse pehla fingerstyle step! Left hand se chord pakdo, aur Right hand se upar se neeche ek-ek string bajao: G → C → E → A.',
      steps: buildPatternSteps(CHORDS, ['C', 'F', 'G', 'C'], [0, 1, 2, 3])
    },
    {
      id: 'romantic-wave',
      title: '2. Romantic Wave (Upar se Neeche, Wapas Upar)',
      shortTitle: '2. Romantic Wave (C–G–F–C)',
      chords: ['C', 'G', 'F', 'C'],
      bpm: 78,
      coachIntro: 'Dreamy Bollywood ballad intro! Upar se neeche jao aur wapas upar aao: G → C → E → A → E → C.',
      steps: buildPatternSteps(CHORDS, ['C', 'G', 'F', 'C'], [0, 1, 2, 3, 2, 1])
    },
    {
      id: 'pinch-pluck',
      title: '3. Pinch & Pluck (Top G + Bottom A ek saath!)',
      shortTitle: '3. Pinch & Pluck (C–F–G–C)',
      chords: ['C', 'F', 'G', 'C'],
      bpm: 74,
      coachIntro: 'Real fingerstyle ka magic! Pehle Top G aur Bottom A ko EK SAATH pinch karo, phir C → E → C bajao.',
      steps: buildPatternSteps(CHORDS, ['C', 'F', 'G', 'C'], [[0, 3], 1, 2, 1, [0, 3], 1, 2, 1])
    },
    {
      id: 'travis-pick',
      title: '4. Travis Bounce (G → E → C → A)',
      shortTitle: '4. Travis Picking (D–G–C–G)',
      chords: ['D', 'G', 'C', 'G'],
      bpm: 80,
      coachIntro: 'Alternating bounce pattern! D, G, C chords par G → E → C → A bajao — akela Soprano full song jaisa lagega!',
      steps: buildPatternSteps(CHORDS, ['D', 'G', 'C', 'G'], [0, 2, 1, 3, 0, 2, 1, 3])
    },
    {
      id: 'bollywood-soul',
      title: '5. Bollywood Unplugged (C–G–Am–F)',
      shortTitle: '5. Bollywood Soul (C–G–Am–F)',
      chords: ['C', 'G', 'Am', 'F'],
      bpm: 82,
      coachIntro: 'Hindi romantic unplugged picking pattern (G → C → E → C → A → E → C → E) — har popular 4-chord gaane par fit hota hai!',
      steps: buildPatternSteps(CHORDS, ['C', 'G', 'Am', 'F'], [0, 1, 2, 1, 3, 2, 1, 2])
    },
    {
      id: 'melody-hbd',
      title: '6. Happy Birthday — Solo Melody Pluck',
      shortTitle: '6. Happy Birthday Melody',
      chords: ['C', 'G', 'F'],
      bpm: 72,
      coachIntro: 'Sirf chord nahi — real Happy Birthday tune pluck karo! Note: Fret 5 aapke Kala Soprano ka pehla white dot hai!',
      steps: [
        { chord: 'C', isPinch: false, notes: [stepNote(0, 0)], shortLabel: 'Hap-' },
        { chord: 'C', isPinch: false, notes: [stepNote(0, 0)], shortLabel: '-py' },
        { chord: 'C', isPinch: false, notes: [stepNote(3, 0)], shortLabel: 'Birth-' },
        { chord: 'C', isPinch: false, notes: [stepNote(0, 0)], shortLabel: '-day' },
        { chord: 'C', isPinch: false, notes: [stepNote(3, 3)], shortLabel: 'to' },
        { chord: 'G', isPinch: false, notes: [stepNote(3, 2)], shortLabel: 'you!' },
        { chord: 'G', isPinch: false, notes: [stepNote(0, 0)], shortLabel: 'Hap-' },
        { chord: 'G', isPinch: false, notes: [stepNote(0, 0)], shortLabel: '-py' },
        { chord: 'G', isPinch: false, notes: [stepNote(3, 0)], shortLabel: 'Birth-' },
        { chord: 'G', isPinch: false, notes: [stepNote(0, 0)], shortLabel: '-day' },
        { chord: 'G', isPinch: false, notes: [stepNote(3, 5)], shortLabel: 'to(dot1)' },
        { chord: 'C', isPinch: false, notes: [stepNote(3, 3)], shortLabel: 'you!' },
        { chord: 'C', isPinch: false, notes: [stepNote(1, 0)], shortLabel: 'Hap-' },
        { chord: 'C', isPinch: false, notes: [stepNote(2, 0)], shortLabel: '-py' },
        { chord: 'F', isPinch: false, notes: [stepNote(2, 1)], shortLabel: 'dear' },
        { chord: 'C', isPinch: false, notes: [stepNote(3, 3)], shortLabel: 'friend!' }
      ]
    },
    {
      id: 'cdefg-flow',
      title: '7. Your 5 Chords Flow (C–D–E–F–G)',
      shortTitle: '7. C–D–E–F–G Fingerstyle',
      chords: ['C', 'D', 'E', 'F', 'G'],
      bpm: 76,
      coachIntro: 'Aapki aati hui saari 5 chords (C, D, E, F, G) par clean Soprano arpeggio picking practice karo!',
      steps: buildPatternSteps(CHORDS, ['C', 'D', 'E', 'F', 'G'], [0, 1, 2, 3])
    }
  ];

  window.UKE_DATA = {
    strings: STRINGS,
    noteNames: NOTE_NAMES,
    chords: CHORDS,
    drills: DRILLS,
    getFingerInfo,
    stepNote
  };
})();
