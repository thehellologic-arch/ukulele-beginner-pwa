/* ==========================================================================
   Ukulele Saathi — Domain Data (Tuning, Chords, 7-Day Lessons, Strums, Songs)
   Standard Re-Entrant Tuning: G4 - C4 - E4 - A4
   ========================================================================== */

window.UKE_DATA = {
  strings: [
    { index: 0, name: 'G', fullName: 'G4', stringNumber: '4th (Top)', freq: 392.00, mnemonic: 'Good' },
    { index: 1, name: 'C', fullName: 'C4', stringNumber: '3rd',       freq: 261.63, mnemonic: 'Cats' },
    { index: 2, name: 'E', fullName: 'E4', stringNumber: '2nd',       freq: 329.63, mnemonic: 'Eat'  },
    { index: 3, name: 'A', fullName: 'A4', stringNumber: '1st (Bottom)', freq: 440.00, mnemonic: 'Apples' }
  ],

  chords: {
    C: {
      id: 'C',
      name: 'C Major',
      group: 'starter',
      difficulty: 'Level 1 · 1 Finger',
      frets: [0, 0, 0, 3],
      fingers: [0, 0, 0, 3],
      notes: ['G', 'C', 'E', 'C'],
      fingerGuide: [
        { finger: 3, text: 'Ring finger (3) — A string (sabse neeche), Fret 3' }
      ],
      tip: 'Sabse aasan ukulele chord! Sirf apni Ring finger (3) ko bottom A string ke 3rd fret par rakho. Baaki 3 strings open bajengi.'
    },
    Am: {
      id: 'Am',
      name: 'A Minor',
      group: 'starter',
      difficulty: 'Level 1 · 1 Finger',
      frets: [2, 0, 0, 0],
      fingers: [2, 0, 0, 0],
      notes: ['A', 'C', 'E', 'A'],
      fingerGuide: [
        { finger: 2, text: 'Middle finger (2) — G string (sabse upar), Fret 2' }
      ],
      tip: 'Sirf 1 finger! Middle finger (2) ko top G string ke 2nd fret par curve karke rakho, taaki neeche ki C string touch na ho.'
    },
    F: {
      id: 'F',
      name: 'F Major',
      group: 'starter',
      difficulty: 'Level 1 · 2 Fingers',
      frets: [2, 0, 1, 0],
      fingers: [2, 0, 1, 0],
      notes: ['A', 'C', 'F', 'A'],
      fingerGuide: [
        { finger: 1, text: 'Index finger (1) — E string, Fret 1' },
        { finger: 2, text: 'Middle finger (2) — G string, Fret 2' }
      ],
      tip: 'Am chord pakdo aur bas Index finger (1) ko E string ke 1st fret par rakh do — ban gaya F Major! Am ↔ F switch sabse smooth hota hai.'
    },
    G: {
      id: 'G',
      name: 'G Major',
      group: 'starter',
      difficulty: 'Level 2 · 3 Fingers',
      frets: [0, 2, 3, 2],
      fingers: [0, 1, 3, 2],
      notes: ['G', 'D', 'G', 'B'],
      fingerGuide: [
        { finger: 1, text: 'Index finger (1) — C string, Fret 2' },
        { finger: 2, text: 'Middle finger (2) — A string, Fret 2' },
        { finger: 3, text: 'Ring finger (3) — E string, Fret 3' }
      ],
      tip: 'Ye chhota triangle shape hai! Pehle C chord se practice karo: Ring finger (3) ko sirf 1 string upar (E string) slide karo, phir Index aur Middle rakho.'
    },
    Em: {
      id: 'Em',
      name: 'E Minor',
      group: 'next',
      difficulty: 'Level 2 · 3 Fingers',
      frets: [0, 4, 3, 2],
      fingers: [0, 3, 2, 1],
      notes: ['G', 'E', 'G', 'B'],
      fingerGuide: [
        { finger: 1, text: 'Index finger (1) — A string, Fret 2' },
        { finger: 2, text: 'Middle finger (2) — E string, Fret 3' },
        { finger: 3, text: 'Ring finger (3) — C string, Fret 4' }
      ],
      tip: 'Seedhi (staircase) jaisa shape — 2, 3, 4 frets par ek-ek karke fingers rakho. Bahut saare soulful Hindi songs mein use hota hai!'
    },
    Dm: {
      id: 'Dm',
      name: 'D Minor',
      group: 'next',
      difficulty: 'Level 2 · 3 Fingers',
      frets: [2, 2, 1, 0],
      fingers: [2, 3, 1, 0],
      notes: ['A', 'D', 'F', 'A'],
      fingerGuide: [
        { finger: 1, text: 'Index finger (1) — E string, Fret 1' },
        { finger: 2, text: 'Middle finger (2) — G string, Fret 2' },
        { finger: 3, text: 'Ring finger (3) — C string, Fret 2' }
      ],
      tip: 'F chord pakdo aur bas Ring finger (3) ko Middle finger ke theek neeche (C string, Fret 2) rakh do. Instant emotional minor sound!'
    },
    D: {
      id: 'D',
      name: 'D Major',
      group: 'next',
      difficulty: 'Level 2 · 3 Fingers',
      frets: [2, 2, 2, 0],
      fingers: [1, 2, 3, 0],
      notes: ['A', 'D', 'F#', 'A'],
      fingerGuide: [
        { finger: 1, text: 'Index finger (1) — G string, Fret 2' },
        { finger: 2, text: 'Middle finger (2) — C string, Fret 2' },
        { finger: 3, text: 'Ring finger (3) — E string, Fret 2' }
      ],
      tip: 'Teeno fingers ko Fret 2 par line mein rakho aur bottom A string ko khula (open) chhod do. Thoda wrist angle tilt karne se fingers easily fit hoti hain.'
    },
    A: {
      id: 'A',
      name: 'A Major',
      group: 'next',
      difficulty: 'Level 1 · 2 Fingers',
      frets: [2, 1, 0, 0],
      fingers: [2, 1, 0, 0],
      notes: ['A', 'C#', 'E', 'A'],
      fingerGuide: [
        { finger: 1, text: 'Index finger (1) — C string, Fret 1' },
        { finger: 2, text: 'Middle finger (2) — G string, Fret 2' }
      ],
      tip: 'Am chord pakdo aur Index finger (1) ko C string ke 1st fret par add kar do. Bright aur happy sound!'
    },
    G7: {
      id: 'G7',
      name: 'G7 (Dominant 7th)',
      group: 'bonus',
      difficulty: 'Level 2 · 3 Fingers',
      frets: [0, 2, 1, 2],
      fingers: [0, 2, 1, 3],
      notes: ['G', 'D', 'F', 'B'],
      fingerGuide: [
        { finger: 1, text: 'Index finger (1) — E string, Fret 1' },
        { finger: 2, text: 'Middle finger (2) — C string, Fret 2' },
        { finger: 3, text: 'Ring finger (3) — A string, Fret 2' }
      ],
      tip: 'G chord ka ulta triangle! Kayi beginners ko G7, normal G se zyada easy lagta hai — aur F se G7 switch bahut smooth hota hai.'
    },
    C7: {
      id: 'C7',
      name: 'C7 (Bluesy 7th)',
      group: 'bonus',
      difficulty: 'Level 1 · 1 Finger',
      frets: [0, 0, 0, 1],
      fingers: [0, 0, 0, 1],
      notes: ['G', 'C', 'E', 'Bb'],
      fingerGuide: [
        { finger: 1, text: 'Index finger (1) — A string, Fret 1' }
      ],
      tip: 'Sirf 1 finger — Index finger (1) ko bottom A string ke 1st fret par rakho. Blues aur Happy Birthday transitions mein maza aa jaata hai!'
    },
    E7: {
      id: 'E7',
      name: 'E7 (Vintage Feel)',
      group: 'bonus',
      difficulty: 'Level 2 · 3 Fingers',
      frets: [1, 2, 0, 2],
      fingers: [1, 2, 0, 3],
      notes: ['G#', 'D', 'E', 'B'],
      fingerGuide: [
        { finger: 1, text: 'Index finger (1) — G string, Fret 1' },
        { finger: 2, text: 'Middle finger (2) — C string, Fret 2' },
        { finger: 3, text: 'Ring finger (3) — A string, Fret 2' }
      ],
      tip: 'Normal E major tough hota hai, par E7 bahut easy hai! E string ko open rehne do.'
    },
    Bm: {
      id: 'Bm',
      name: 'B Minor (First Barre)',
      group: 'bonus',
      difficulty: 'Level 3 · Barre',
      frets: [4, 2, 2, 2],
      fingers: [3, 1, 1, 1],
      notes: ['B', 'D', 'F#', 'B'],
      fingerGuide: [
        { finger: 1, text: 'Index finger (1) — Fret 2 par C, E, A strings ko ek saath press karo' },
        { finger: 3, text: 'Ring finger (3) — G string, Fret 4' }
      ],
      tip: 'Aapka pehla mini-barre chord! Thumb ko neck ke peeche center mein rakho taaki Index finger ko clean pressure mile.'
    }
  },

  lessons: [
    {
      day: 1,
      title: 'Meet & Tune Your Ukulele',
      subtitle: 'Hold posture + G-C-E-A strings',
      duration: '8 min',
      focusChord: null,
      actionTab: 'tuner',
      actionLabel: 'Open Live Tuner',
      summary: 'Aaj koi chord nahi — sabse pehle ukulele ko sahi pakadna aur G-C-E-A tune karna seekhte hain. Tuned ukulele bajane mein turant achha lagta hai!',
      steps: [
        'Ukulele ko apne chest ke paas right forearm se gently hug karo (neck thoda upar angled rahe).',
        'Top string (aapki taraf) 4th string hai: G. Neeche jaate hue: G → C → E → A ("Good Cats Eat Apples").',
        'Tuner tab mein jaakar har string ko tune karo — jab meter green ho jaye, tab aage badho.',
        'Right hand ke thumb (angoothe) ya index finger ke soft edge se 4 baar gentle down-strum karo.'
      ],
      challenge: 'Har string ko 1-by-1 tune karo aur open strings par 4 smooth down-strums bajao.'
    },
    {
      day: 2,
      title: 'Your First Chord: C Major',
      subtitle: 'Sirf 1 finger se real music!',
      duration: '10 min',
      focusChord: 'C',
      actionTab: 'chords',
      actionLabel: 'Practice C Chord',
      summary: 'Congratulations! Aaj aap apna pehla real chord bajaoge — C Major. Iske liye sirf ek ungli (Ring finger) chahiye.',
      steps: [
        'Left hand ki Ring finger (3) ko sabse neeche wali A string ke 3rd fret par press karo.',
        'Fret wire ke theek peeche (thoda right side) press karo, beech mein ya wire ke upar nahi — isse buzzing nahi hoti.',
        'Chords tab mein har string ko alag-alag bajakar compare karo: saari 4 strings crystal clear bajni chahiye.',
        'Gino: 1 – 2 – 3 – 4, har count par ek clean Down-strum karo.'
      ],
      challenge: 'C chord pakad kar 4 baar bina buzz ke clean down-strums bajao.'
    },
    {
      day: 3,
      title: 'Add Am & First Switch',
      subtitle: 'C ↔ Am smooth transition',
      duration: '10 min',
      focusChord: 'Am',
      actionTab: 'chords',
      actionLabel: 'Try C ↔ Am Switch',
      summary: 'Ab doosra 1-finger chord seekhte hain — A Minor (Am). C happy sound karta hai aur Am emotional — dono milkar music banate hain!',
      steps: [
        'Middle finger (2) ko sabse upar wali G string ke 2nd fret par curve karke rakho.',
        'Check karo ki aapki finger neeche wali C string ko touch na kare.',
        '4 down-strums C par bajao, phir 4 down-strums Am par. Dheere karo par beat mat roko!',
        'Switch Trainer mein 60 seconds mein kam se kam 15 clean C ↔ Am switches try karo.'
      ],
      challenge: '60-second Switch Trainer mein C ↔ Am par 15+ clean switches score karo.'
    },
    {
      day: 4,
      title: 'F Major & 3-Chord Magic',
      subtitle: 'Am se sirf 1 finger add karo!',
      duration: '12 min',
      focusChord: 'F',
      actionTab: 'chords',
      actionLabel: 'Practice F Chord',
      summary: 'F Major sunne mein mushkil lagta hai, par trick simple hai: Am chord pakdo aur bas Index finger (1) ko E string ke 1st fret par rakh do!',
      steps: [
        'Pehle Am pakdo (Middle finger, G string Fret 2).',
        'Ab Index finger (1) ko E string (neeche se 2nd) ke 1st fret par rakho.',
        'Middle finger ko hilaaye bina sirf Index finger uthao-rakho: Am → F → Am → F.',
        'Ab 3-chord mini loop bajao: C (4 beats) → Am (4 beats) → F (4 beats) → C (4 beats).'
      ],
      challenge: 'C → Am → F → C loop ko 3 baar continuously bina ruke bajao.'
    },
    {
      day: 5,
      title: 'The Magic Island Strum',
      subtitle: 'D – D U – U D U groove',
      duration: '12 min',
      focusChord: 'C',
      actionTab: 'strum',
      actionLabel: 'Open Strum Lab',
      summary: 'Ye ukulele ka sabse famous strumming pattern hai — "Island Strum"! Is ek rhythm se duniya ke 70% acoustic aur Bollywood songs baj jaate hain.',
      steps: [
        'Right hand ki wrist ko loose rakho (hath ko gate kholne ya haath se paani jhadne jaisa move karo).',
        'Pattern bolo: "Down … Down-Up … Up-Down-Up" (D – D U – U D U).',
        'Strum Lab mein 62 BPM (Slow) par C chord pakad kar sirf right hand groove set karo.',
        'Jab easy lagne lage, tab speed 82 BPM par lao aur C → Am → F loop chalao.'
      ],
      challenge: 'Strum Lab mein 75+ BPM par Island Strum ko 4 bars continuously bajao.'
    },
    {
      day: 6,
      title: 'G Major & The 4-Chord Loop',
      subtitle: 'C – G – Am – F (100+ Songs!)',
      duration: '15 min',
      focusChord: 'G',
      actionTab: 'chords',
      actionLabel: 'Master G Chord',
      summary: 'Aaj aapka sabse bada milestone hai: G Major! Jaise hi C, G, Am, F aa gaye, aap literally 100 se zyada popular gaane baja sakte ho.',
      steps: [
        'Triangle shape banao: Index (C string Fret 2), Middle (A string Fret 2), Ring (E string Fret 3).',
        'C se G jaate waqt Ring finger ko lift mat karo — bas A string Fret 3 se E string Fret 3 par shift karo!',
        'Har string alag-alag pluck karke check karo ki sab saaf baj rahi hain.',
        'Ab iconic 4-chord progression bajao: C → G → Am → F (har chord par 4 beats).'
      ],
      challenge: 'C → G → Am → F progression ko slow tempo par 2 baar clean bajao.'
    },
    {
      day: 7,
      title: 'Play Your First Full Songs!',
      subtitle: 'Play-Along Songbook Jam',
      duration: '15 min',
      focusChord: 'C',
      actionTab: 'songs',
      actionLabel: 'Open Play-Along Songs',
      summary: 'Aaj celebration ka din hai! Songs tab mein jao, apna favourite beginner gaana chuno, aur live Play-Along ke saath poora gaana bajao!',
      steps: [
        'Warm-up ke liye "Twinkle Twinkle" ya "Happy Birthday" slow speed (75 BPM) par bajao.',
        'Phir "4-Chord Bollywood Acoustic Jam" (C – G – Am – F) ko Island Strum ke saath try karo.',
        'Yaad rakho: agar chord change mein 1 beat miss ho jaye, toh right hand ko mat roko — agle bar par wapas catch kar lo!',
        'Custom 4-Chord Jammer mein apna khud ka progression banao aur enjoy karo.'
      ],
      challenge: 'Songs tab mein kisi bhi 1 gaane ko shuru se end tak Play-Along ke saath complete karo!'
    }
  ],

  strumPatterns: [
    {
      id: 'basic-down',
      name: 'Basic Downbeat',
      notation: 'D – D – D – D –',
      beats: ['1', '&', '2', '&', '3', '&', '4', '&'],
      steps: ['D', '-', 'D', '-', 'D', '-', 'D', '-'],
      defaultBpm: 78,
      description: 'Day 1–3 ke liye perfect. Har main beat (1, 2, 3, 4) par ek smooth Down strum.',
      tip: 'Apne right hand ko "&" counts par hawa mein upar lao taaki aapka tempo steady rahe.'
    },
    {
      id: 'steady-du',
      name: 'Steady Down-Up',
      notation: 'D U D U D U D U',
      beats: ['1', '&', '2', '&', '3', '&', '4', '&'],
      steps: ['D', 'U', 'D', 'U', 'D', 'U', 'D', 'U'],
      defaultBpm: 76,
      description: 'Up-strum comfortable banane ke liye best warm-up exercise.',
      tip: 'Up-strum mein sirf neeche ki 2-3 strings ko halke se brush karo — saari 4 strings ko zor se kheenchne ki zaroorat nahi.'
    },
    {
      id: 'island',
      name: 'The Island Strum',
      notation: 'D – D U – U D U',
      beats: ['1', '&', '2', '&', '3', '&', '4', '&'],
      steps: ['D', '-', 'D', 'U', '-', 'U', 'D', 'U'],
      defaultBpm: 84,
      description: 'Ukulele ka #1 world-famous strumming pattern — pop, indie aur Bollywood acoustic ke liye gold standard.',
      tip: 'Beat "3" par haath neeche jayega par strings ko touch NAHI karega (ghost strum) — wahi se magic groove aata hai!'
    },
    {
      id: 'bollywood',
      name: 'Bollywood Romantic',
      notation: 'D – U D U – U D',
      beats: ['1', '&', '2', '&', '3', '&', '4', '&'],
      steps: ['D', '-', 'U', 'D', 'U', '-', 'U', 'D'],
      defaultBpm: 80,
      description: 'Soft romantic Hindi acoustic gaano ke liye bouncy, flowing 4/4 rhythm.',
      tip: 'Pehla Down thoda warm aur gehra bajao, aur baaki Up-Downs ko halke haath se flow hone do.'
    },
    {
      id: 'waltz',
      name: 'Soft Waltz (3/4)',
      notation: 'D – D U D U',
      beats: ['1', '&', '2', '&', '3', '&'],
      steps: ['D', '-', 'D', 'U', 'D', 'U'],
      defaultBpm: 86,
      description: 'Happy Birthday aur classic 3-beat sway songs ke liye graceful rhythm.',
      tip: '1 – 2 – 3 gino, aur beat 1 par thoda zyada weight do (ONE-two-three, ONE-two-three).'
    },
    {
      id: 'chuck',
      name: 'Pop Chuck Groove',
      notation: 'D – X U – U X U',
      beats: ['1', '&', '2', '&', '3', '&', '4', '&'],
      steps: ['D', '-', 'X', 'U', '-', 'U', 'X', 'U'],
      defaultBpm: 88,
      description: 'Percussive "Chuck" (X) mute add karke ukulele mein drum-jaisa crisp groove lao!',
      tip: '"X" par strum karte hi palm (hatheli) ke side se strings ko turant mute kar do — "chk!" jaisi crisp awaaz aani chahiye.'
    }
  ],

  songs: [
    {
      id: 'twinkle',
      title: 'Twinkle Twinkle Little Star',
      level: 'Day 2 · 3 Chords',
      chordsUsed: ['C', 'F', 'G'],
      patternId: 'basic-down',
      defaultBpm: 82,
      tip: 'Sabse pehla song! Sirf Down-strums use karo (har box mein 4 strums). Pehle slow 72 BPM par try karo.',
      bars: [
        { chord: 'C', lyric: 'Twinkle, twinkle,' },
        { chord: 'C', lyric: 'little star,' },
        { chord: 'F', lyric: 'How I wonder' },
        { chord: 'C', lyric: 'what you are.' },
        { chord: 'F', lyric: 'Up above the' },
        { chord: 'C', lyric: 'world so high,' },
        { chord: 'G', lyric: 'Like a diamond' },
        { chord: 'C', lyric: 'in the sky.' },
        { chord: 'C', lyric: 'Twinkle, twinkle,' },
        { chord: 'C', lyric: 'little star,' },
        { chord: 'F', lyric: 'How I wonder' },
        { chord: 'C', lyric: 'what you are.' }
      ]
    },
    {
      id: 'happy-birthday',
      title: 'Happy Birthday to You',
      level: 'Day 3 · 3 Chords',
      chordsUsed: ['C', 'G', 'F'],
      patternId: 'waltz',
      defaultBpm: 88,
      tip: 'Ye 3/4 Waltz beat mein hai (1-2-3 count). Kisi ke bhi birthday par ukulele nikaal kar bajane ke liye ready ho jao!',
      bars: [
        { chord: 'C', lyric: 'Happy Birthday to' },
        { chord: 'G', lyric: 'you...' },
        { chord: 'G', lyric: 'Happy Birthday to' },
        { chord: 'C', lyric: 'you...' },
        { chord: 'C', lyric: 'Happy Birthday dear' },
        { chord: 'F', lyric: 'friend...' },
        { chord: 'C', lyric: 'Happy Birthday' },
        { chord: 'G', lyric: 'to' },
        { chord: 'C', lyric: 'you!' }
      ]
    },
    {
      id: 'sunshine',
      title: 'You Are My Sunshine',
      level: 'Day 4 · 3 Chords',
      chordsUsed: ['C', 'F', 'G'],
      patternId: 'island',
      defaultBpm: 84,
      tip: 'Classic feel-good ukulele sing-along! C se F switch 4 beats ke baad smoothly aata hai.',
      bars: [
        { chord: 'C', lyric: 'You are my sunshine,' },
        { chord: 'C', lyric: 'my only sunshine,' },
        { chord: 'F', lyric: 'You make me happy' },
        { chord: 'C', lyric: 'when skies are gray.' },
        { chord: 'F', lyric: "You'll never know, dear," },
        { chord: 'C', lyric: 'how much I love you,' },
        { chord: 'C', lyric: "Please don't take my" },
        { chord: 'G', lyric: 'sunshine' },
        { chord: 'C', lyric: 'away.' }
      ]
    },
    {
      id: 'bollywood-4chord',
      title: '4-Chord Bollywood Acoustic Jam',
      level: 'Day 6 · 4 Chords',
      chordsUsed: ['C', 'G', 'Am', 'F'],
      patternId: 'island',
      defaultBpm: 84,
      tip: 'Ye world-famous C – G – Am – F loop hai! Is ek progression par aap "Pani Da Rang", "Give Me Some Sunshine", "Raabta" aur darjano Hindi acoustic mashups hum kar sakte ho.',
      bars: [
        { chord: 'C',  lyric: 'Bar 1 · Intro groove (C)' },
        { chord: 'G',  lyric: 'Bar 2 · Smooth lift (G)' },
        { chord: 'Am', lyric: 'Bar 3 · Soulful turn (Am)' },
        { chord: 'F',  lyric: 'Bar 4 · Warm resolve (F)' },
        { chord: 'C',  lyric: 'Verse · Hum along (C)' },
        { chord: 'G',  lyric: 'Verse · Keep wrist loose (G)' },
        { chord: 'Am', lyric: 'Verse · Hold steady (Am)' },
        { chord: 'F',  lyric: 'Verse · Land clean (F)' }
      ]
    },
    {
      id: 'island-groove',
      title: 'Island Breeze 3-Chord Jam',
      level: 'Day 5 · 3 Chords',
      chordsUsed: ['Am', 'G', 'C'],
      patternId: 'island',
      defaultBpm: 92,
      tip: 'Upbeat campfire vibe (Riptide style)! Am → G → C → C (C ko do bars hold karo). Bahut fun aur energetic lagta hai!',
      bars: [
        { chord: 'Am', lyric: '1 · Bright start (Am)' },
        { chord: 'G',  lyric: '2 · Quick lift (G)' },
        { chord: 'C',  lyric: '3 · Open ring (C)' },
        { chord: 'C',  lyric: '4 · Hold the groove (C)' },
        { chord: 'Am', lyric: '5 · Repeat flow (Am)' },
        { chord: 'G',  lyric: '6 · Smooth triangle (G)' },
        { chord: 'C',  lyric: '7 · Big bright C' },
        { chord: 'C',  lyric: '8 · Finish strong (C)' }
      ]
    },
    {
      id: 'campfire-folk',
      title: 'Campfire Evening Groove',
      level: 'Next Level · 4 Chords',
      chordsUsed: ['G', 'Em', 'C', 'D'],
      patternId: 'bollywood',
      defaultBpm: 80,
      tip: 'Jab G, Em, C, D comfortable ho jayein, ye progression sunset campfire aur unplugged Hindi/indie jamming ke liye zabardast hai!',
      bars: [
        { chord: 'G',  lyric: '1 · Warm home chord (G)' },
        { chord: 'Em', lyric: '2 · Staircase minor (Em)' },
        { chord: 'C',  lyric: '3 · Easy 1-finger rest (C)' },
        { chord: 'D',  lyric: '4 · Bright tension (D)' },
        { chord: 'G',  lyric: '5 · Back home (G)' },
        { chord: 'Em', lyric: '6 · Flowing groove (Em)' },
        { chord: 'C',  lyric: '7 · Steady strum (C)' },
        { chord: 'D',  lyric: '8 · Turnaround (D)' }
      ]
    }
  ]
};
