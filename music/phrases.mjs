// Each row is a 2/4 bar, written in sixteenths. "-" ties, "." rests.
// The elf gets two steps per quarter in Sugar Plum, one in Trepak.
export const plum = {
  stepsPerQuarter: 2,
  tune: [
    '. . G5 E5 G5 - F#5 -',
    'D#5 - E5 - D5 D5 D5 -',
    'C#5 C#5 C#5 - C5 C5 C5 -',
    'B4 E5 C5 E5 B4 . . .',
  ],
  chords: 'Em Em B7 E7 A7 Am Em Em',
  bass: 'E2 E2 B1 E2 A1 A1 E2 E2',
}
export const trepak = {
  stepsPerQuarter: 1,
  tune: [
    'G5 - G5 F#5 G5 - G5 .',
    'E5 - D5 - C5 - E5 -',
    'D5 - D5 C#5 D5 - D5 .',
    'B4 - A4 - G4 - B4 D5',
    'A4 - A4 D5 G4 - G4 D5',
    'F#4 - F#4 D5 A4 - A4 D5',
    'B4 - B4 D5 A4 - A4 D5',
    'A4 C5 B4 A4 G4 - - -',
  ],
  chords: 'G G C C G G G G Am7 C D D7 G D D7 G',
  bass: 'G1 D2 C2 E2 G1 D2 B1 G1 A1 C2 D2 F#2 G2 D2 D2 G1',
}
export const harmony = {
  Em: 'G3 B3 E4', B7: 'F#3 A3 D#4', E7: 'G#3 B3 D4',
  A7: 'G3 A3 C#4', Am: 'E3 A3 C4', Am7: 'G3 C4 E4',
  G: 'G3 B3 D4', C: 'G3 C4 E4', D: 'A3 D4 F#4', D7: 'A3 C4 F#4',
}
