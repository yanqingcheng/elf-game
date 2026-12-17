// 16 elf steps per phrase. A bar is eight sixteenths, as in phrases.mjs.
// The answers come from the celesta, the low strings and the first violins.
// The two dances share the new long line that runs above the sleighs.
export const reply = {
  stepsPerQuarter: 2,
  tune: [
    '. . G4 E4 G4 - F#4 -',
    'C5 - B4 - G5 G5 G5 -',
    'F#5 F#5 F#5 - E5 E5 E5 -',
    'D#5 F#5 E5 F#5 D#5 . . .',
  ],
  chords: 'Em B7 Am Em D Am B7 B7',
  bass: 'E2 B1 A1 G1 F#1 A1 B1 B1',
}

export const snow = {
  stepsPerQuarter: 2,
  tune: [
    'E5 - - B4 - - G4 A4',
    'B4 - - G5 - - E5 D5',
    'C5 - - E5 - - G5 B5',
    'A5 - G5 - F#5 - D5 -',
  ],
  chords: 'Em Em G G C C D D7',
  bass: 'E2 B1 G1 B1 C2 E2 D2 D2',
}

export const clockwork = {
  stepsPerQuarter: 2,
  tune: [
    'B5 A#5 A5 G#5 G5 . . .',
    'D4 - F#4 - A4 - . .',
    '. . B4 C5 C#5 D5 D#5 E5',
    'G5 F#5 E5 D#5 B4 . . .',
  ],
  chords: 'G Em D D7 Em A7 B7 B7',
  bass: 'G1 B1 D2 F#2 E2 A1 B1 B1',
}

export const rumble = {
  stepsPerQuarter: 1,
  tune: [
    'B3 - B3 A#3 B3 - A3 -',
    'G3 - - - D3 - - -',
    'A3 - A3 G#3 A3 - G3 -',
    'F#3 - - - B2 - - -',
    'G3 - G3 F#3 G3 - B3 -',
    'C4 - B3 - A3 - C4 -',
    'B3 - A3 - G3 - E3 -',
    'F#3 A3 G3 F#3 E3 - - -',
  ],
  chords: 'Em Em G G Am Am B7 B7 Em Em Am Am Em Em B7 Em',
  bass: 'E2 B1 G1 B1 A1 E2 B1 D#2 E2 G1 A1 C2 E2 E2 B1 E2',
}

export const chase = {
  ...rumble,
  tune: [
    'B4 - B4 A#4 B4 - A4 -',
    'G4 - . . D4 - E4 F#4',
    'A4 - A4 G#4 A4 - G4 -',
    'F#4 - . . B3 - D#4 F#4',
    'G4 - G4 F#4 G4 A4 B4 D5',
    'E5 - . . C5 - A4 C5',
    'D5 - D5 C#5 D5 E5 F#5 G5',
    'A5 - - G5 F#5 - . .',
  ],
  chords: 'Em Em G G Am Am B7 B7 Em Em Am Am D D D D7',
  bass: 'E2 B1 G1 D2 A1 E2 B1 D#2 E2 B1 A1 C2 D2 D2 D2 D2',
}

export const flight = {
  stepsPerQuarter: 1,
  tune: [
    'G5 - - D5 - - B4 D5',
    'E5 - - - D5 - G4 -',
    'A4 - - C5 - - B4 A4',
    'F#4 - - - A4 - D5 -',
    'B4 - - G4 - - B4 D5',
    'E5 - - - G5 - E5 -',
    'D5 - - B4 - - A4 G4',
    'A4 - - - D5 - - -',
  ],
  chords: 'G G C C Am Am D D Em Em C C G G D D',
  bass: 'G1 D2 C2 E2 A1 C2 D2 F#2 E2 G2 C2 E2 G1 B1 D2 D2',
}

export const rise = {
  ...flight,
  tune: [
    'G4 - - E4 - - G4 B4',
    'C5 - - - E5 - D5 -',
    'B4 - - G4 - - B4 D5',
    'A4 - - - F#4 - A4 -',
    'B4 - - G4 - - E5 D5',
    'C5 - - - E5 - G5 -',
    'A5 - - F#5 - - E5 D5',
    'A5 - - - - - . .',
  ],
  chords: 'Em Em C C G G D D Em Em C C D D D D7',
  bass: 'E2 B1 C2 G1 B1 G1 D2 F#2 E2 B1 C2 E2 D2 A1 D2 D2',
}

export const turns = {
  stepsPerQuarter: 1,
  tune: [
    '. . G4 F#4 G4 - A#4 G#4',
    'C#5 - D5 C#5 D5 - . .',
    '. . G4 F#4 G4 - . .',
    '. . G4 F#4 G4 - B4 -',
    'D5 - B4 - D5 - B4 -',
    'D5 - B4 - E5 F#5 G5 A5',
    'B5 - B5 A#5 B5 - B5 .',
    'G5 - F#5 - E5 - G5 -',
  ],
  chords: 'Em E7 A7 D Em Em Em G G G G C G G C C',
  bass: 'E2 E2 A1 D2 E2 B1 E2 G1 G1 D2 B1 C2 G1 B1 C2 G1',
}

export const fireworks = {
  stepsPerQuarter: 1,
  tune: [
    'A4 - A4 D5 G4 - G4 C5',
    'F#4 - F#4 D5 A4 - A4 D5',
    'B4 - B4 E5 A4 - A4 D5',
    'G4 - G4 B4 C5 - C5 E5',
    'D5 - D5 G5 B4 - B4 D5',
    'E5 - E5 G5 F#5 - F#5 A5',
    'G5 - G5 B5 A5 - A5 F#5',
    'G5 - B5 - G5 - . .',
  ],
  chords: 'Am7 C D D7 Em D G C G G C D G D G G',
  bass: 'A1 C2 D2 F#2 E2 D2 G1 C2 G1 B1 C2 D2 G1 D2 G1 G1',
}
