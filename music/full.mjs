import { arrange, choir } from './ensemble.mjs'
import { plum, trepak } from './phrases.mjs'
import { reply, snow, clockwork, rumble, chase, flight, rise, turns, fireworks } from './variations.mjs'

// Each movement opens with the corresponding short-round theme. All entrances
// below count from the downbeat of that movement, in playable steps.
export function stockingVariations(d) {
  const { hit, run, shift } = d
  arrange(shift(16), reply, 'tiptoe', ['clarinet', 'celesta', 'flute', 'celesta'])
  run('chimes', 'glock', 16, .5, 'B5 . . . . . . D#6 E6 . . .', .103, .63, .39)
  run('brass', 'bassoon', 19.25, .25, 'F#3 G3 F#3 E3 . . E3 . . B2 D3 E3 G3', .157, .32, -.34)
  run('strings', 'violin', 24, 2, 'A4 C5 B4', .135, 1.93, -.36)
  run('arcade', 'chip', 30.25, .25, 'B3 D#4 F#4 A4 B4 D#5 F#5', .105, .23, .35)

  // Let the tune float across the steps in groups of three, three and two.
  arrange(shift(32), snow, 'snow', ['violin', 'violin', 'flute', 'flute'])
  choir(hit, 32, [55, 59, 64], 3.59, .123)
  choir(hit, 36, [55, 59, 62], 3.64, .116)
  choir(hit, 40, [55, 60, 64], 3.57, .127)
  choir(hit, 44, [54, 57, 62], 3.53, .119)
  run('chimes', 'celesta', 32.5, .5, 'B5 . E6 . . B5 G5 . D5 . G5 . B5 G5 . .', .146, .81, .27)
  run('chimes', 'glock', 40, 1.5, 'E6 C6 G5 F#5 A5 D6', .097, 1.24, .49)
  run('brass', 'horn', 34, 2, 'E4 D4 B3 C4 E4 D4', .159, 1.7, -.34)
  run('backing', 'harp', 46.5, .25, 'D4 F#4 A4 C5 D5 F#5', .151, .58, -.3)

  // The little chromatic clock winds up against a very low wind section.
  arrange(shift(48), clockwork, 'tiptoe', ['celesta', 'bassoon', 'celesta', 'oboe'])
  run('brass', 'tuba', 48, .5, 'G2 . D3 . E3 . B2 .', .165, .39, .22)
  run('arcade', 'chip', 50.75, .25, 'G5 G5 . G5 . . . F#5 . . . A5', .121, .19, -.46)
  run('strings', 'pizz', 53.5, .5, 'A3 D4 F#4 A4 D5', .171, .46, .42)
  run('chimes', 'harp', 55.5, .125, 'D4 F#4 A4 D5 E5 G5 B5 E6', .132, .72, -.31)
  run('brass', 'clarinet', 57, .5, 'G4 A4 A#4 B4 C5 C#5 D#5', .122, .36, -.33)
  run('strings', 'timpani', 62, .5, 'B2 . B2 B2', .166, .57, .27)
  hit('backing', 'rush', 62, 60, .103)

  arrange(shift(64), plum, 'soar', ['violin', 'violin', 'oboe', 'celesta'])
  hit('backing', 'cymbal', 64, 60, .132, 1, -.32)
  run('chimes', 'piccolo', 65, .5, 'B5 G5 B5 . A5 . F#5 . G5 . B5 . . .', .087, .34, .35)
  run('brass', 'horn', 68, 2, 'B3 B3 A3 E4 G4 B3', .127, 1.76, -.28)
  run('arcade', 'chip', 78.25, .25, 'B4 G4 E4 B3 G3 E3 .', .134, .21, -.25)

  const close = {
    ...reply, tune: [...reply.tune.slice(0, 3), 'D#5 F#5 E5 D#5 E5 - . .'],
    chords: 'Em B7 Am Em D Am B7 Em', bass: 'E2 B1 A1 G1 F#1 A1 B1 E2',
  }
  arrange(shift(80), close, 'tiptoe', ['celesta', 'celesta', 'flute', 'celesta'], true)
  run('brass', 'bassoon', 80, 1, 'E3 B3 . F#3 A3 . G3 B3 . D4 C4 A3 F#3 B2 E3', .171, .43, -.34)
  run('strings', 'violin', 86, 2, 'B4 A4 C5 B4', .149, 1.65, -.42)
  run('arcade', 'glock', 91.5, .5, 'A5 B5 . F#5 . E5', .098, .89, .34)
  choir(hit, 94, [55, 59, 64], 1.37, .119)
  run('chimes', 'harp', 94, .125, 'E4 B4 E5 G5 B5 E6', .156, .81, -.27)
}

function flourish({ hit }, at, key) {
  hit('backing', 'cymbal', at, 60, .153, 1, -.23)
  hit('strings', 'timpani', at, key, .206, 1.43, .27)
  hit('chimes', 'jingle', at, 62, .162, 1, .39)
}

export function shippingVariations(d) {
  const { hit, run, shift } = d
  // The same figure gets passed up from the cellar to the roof.
  arrange(shift(32), rumble, 'stomp', ['cello', 'cello', 'bassoon', 'bassoon', 'cello', 'cello', 'bassoon', 'bassoon'])
  run('brass', 'trombone', 32, .5, 'B3 . B3 A3 G3 . D3 . A3 . A3 G3 F#3 . B2 .', .127, .39, .31)
  run('chimes', 'flute', 34.25, .25, 'D5 G5 B5 D6 . B5 G5 .', .12, .23, -.35)
  run('chimes', 'flute', 38.25, .25, 'D#5 F#5 A5 B5 . A5 F#5 .', .12, .23, -.35)
  run('strings', 'timpani', 44, .5, 'E3 . E3 E3 B2 B2 E3 .', .177, .39, .22)
  run('arcade', 'chip', 47, .25, 'E4 F#4 G4 A4', .133, .19, -.33)

  arrange(shift(48), chase, 'rush', ['clarinet', 'clarinet', 'oboe', 'oboe', 'violin', 'violin', 'trumpet', 'trumpet'])
  run('brass', 'bassoon', 48.5, .5, 'B3 B3 A3 G3 . D3 . A3 A3 A3 G3 F#3 . B2', .151, .42, .28)
  run('chimes', 'piccolo', 54, .5, 'F#5 . A5 B5 . G5 B5 D6 E6 . C6 .', .101, .34, .4)
  run('strings', 'violin', 59.75, .25, 'C5 D5 . D5 E5 F#5 . F#5 G5 A5 G5 F#5 E5 D5', .135, .24, -.39)
  run('backing', 'snare', 63, .25, 'C4 D4 E4 F#4', .129, .29, .19)

  // Long legato arches and an answering music box over the same 150 steps.
  flourish(d, 64, 43)
  arrange(shift(64), flight, 'soar', ['violin', 'violin', 'horn', 'horn', 'violin', 'violin', 'violin', 'violin'])
  run('brass', 'horn', 64, 2, 'B3 G3 E4 D4 G4 E4 D4 A3', .151, 1.77, -.31)
  run('chimes', 'glock', 64, .5, 'D6 . . G5 . . E5 . . A5 . . F#5 . . A5', .097, 1.11, .36)
  run('arcade', 'chip', 77.5, .25, 'B4 D5 . A4 D5 . F#5 A5 D6 .', .107, .21, -.26)

  arrange(shift(80), rise, 'snow', ['celesta', 'celesta', 'harp', 'harp', 'flute', 'flute', 'violin', 'violin'])
  run('chimes', 'glock', 80.5, 1, 'B5 G5 E5 C5 D5 B4 A4 D5 B4 E5 G5 C6 A5 D6', .115, 1.22, .39)
  run('strings', 'cello', 81, 2, 'E3 E3 G3 F#3 G3 C4 D4', .143, 1.67, -.32)
  run('brass', 'oboe', 83.5, .5, 'E5 D5 . B4 . A4 . F#4 . E4 . B4 . C5 . G4', .128, .4, .28)
  run('strings', 'timpani', 92, .5, 'D3 . D3 . D3 D3 D3 D3', .179, .38, .31)
  hit('backing', 'rush', 93.5, 60, .139)

  flourish(d, 96, 43)
  arrange(shift(96), trepak, 'stomp', ['chip', 'chip', 'violin', 'violin', 'chip', 'chip', 'trumpet', 'trumpet'])
  run('brass', 'trumpet', 96, .5, 'D5 . B4 . G4 . E4 G4 D4 . G4 . B4 . G4 .', .141, .29, -.38)
  run('arcade', 'glock', 103.5, .5, 'D6 C6 . G5 . F#5 . A5 . B5 . A5 . F#5 . G5', .107, .71, .31)
  run('chimes', 'piccolo', 110, .25, 'A5 C6 B5 A5 G5 . D5 .', .119, .23, .38)
  arrange(shift(112), turns, 'rush', ['clarinet', 'flute', 'clarinet', 'flute', 'violin', 'violin', 'violin', 'trumpet'])
  run('brass', 'bassoon', 112, .5, 'E3 . . G#3 A3 . D3 . E3 . . . E3 . G3 B3', .171, .37, -.33)
  run('strings', 'violin', 120, .5, 'B4 G4 B4 G4 B4 G4 C5 E5 D5 . G5 . E5 . C5 .', .14, .42, .46)
  run('arcade', 'harp', 126, .25, 'E6 C6 G5 E5 C5 G4 E4 C4', .151, .81, -.41)

  // The fairy steals the tune for a moment. The kick never changes speed.
  arrange(shift(128), plum, 'snow', ['celesta', 'celesta', 'celesta', 'celesta'])
  run('brass', 'clarinet', 131, 1, 'B3 . F#4 E4 D4 C#4 . C4 . B3 . G3', .148, .69, -.31)
  run('chimes', 'glock', 129, .5, 'G6 E6 G6 . F#6 . D#6 . E6 . D6 . . .', .089, .68, .36)
  run('strings', 'pizz', 136, .5, 'A3 D4 C#4 E4 A3 E4 C4 E4 G3 B3 C4 G4 B3', .151, .38, -.39)
  run('arcade', 'chip', 141.75, .25, 'E5 B4 . G4 . E4 B3 G3', .12, .19, .23)
  arrange(shift(144), reply, 'tiptoe', ['bassoon', 'clarinet', 'flute', 'oboe'])
  run('strings', 'violin', 145, 2, 'E4 F#4 A4 B4 A4 C5 B4', .143, 1.71, -.36)
  run('brass', 'horn', 148, 2, 'C4 B3 A3 E4 D#4 B3', .154, 1.51, -.25)
  run('chimes', 'piccolo', 158.25, .25, 'B4 D#5 F#5 A5 B5 A5 F#5', .118, .27, .35)

  flourish(d, 160, 40)
  arrange(shift(160), chase, 'rush', ['horn', 'horn', 'trumpet', 'trumpet', 'oboe', 'oboe', 'flute', 'flute'])
  run('brass', 'trombone', 160, 1, 'B3 A3 G3 D3 A3 G3 F#3 B2 E3 G3 A3 C4 D4 . A3 .', .137, .66, -.35)
  run('arcade', 'chip', 168.25, .5, 'G4 B4 E5 G5 A5 E5 C5 A4 F#4 A4 D5 F#5 A5 . D6 .', .122, .31, .37)
  choir(hit, 172, [54, 57, 62], 3.83, .116, 'ah')
  arrange(shift(176), flight, 'soar', ['trumpet', 'trumpet', 'violin', 'violin', 'horn', 'horn', 'trumpet', 'trumpet'])
  run('strings', 'violin', 176, 1, 'B4 G4 C5 G4 E4 A4 F#4 A4 G4 B4 C5 E5 B4 D5 F#5 A5', .154, .9, -.43)
  run('chimes', 'flute', 183.5, .5, 'A5 G5 . E5 G5 C6 . G5 E5 D5 . G5 B5 A5 . F#5 .', .109, .46, .32)
  run('backing', 'snare', 190.5, .25, 'D4 D4 E4 F#4 G4 A4', .125, .39, .22)

  // A last stampede, then the violin figures from the end of the dance.
  flourish(d, 192, 43)
  arrange(shift(192), trepak, 'rush', ['violin', 'violin', 'trumpet', 'trumpet', 'clarinet', 'oboe', 'violin', 'violin'])
  run('brass', 'horn', 192, 2, 'G4 E4 D4 B3 C4 A3 G3 D4', .167, 1.69, -.33)
  run('strings', 'cello', 192.5, .5, 'G3 . B3 C4 . G3 E3 D3 . D4 B3 G3 . B3 D4', .162, .34, .38)
  run('arcade', 'glock', 200, 1, 'E5 G5 F#5 A5 B5 A5 F#5 G5', .112, .76, .37)
  run('chimes', 'piccolo', 206, .25, 'A5 C6 B5 A5 G5 D5 G5 B5', .11, .19, -.39)
  arrange(shift(208), fireworks, 'rush', ['violin', 'violin', 'violin', 'violin', 'trumpet', 'trumpet', 'violin', 'trumpet'], true)
  run('brass', 'trumpet', 208.5, 1, 'C5 E5 D5 C5 B4 A4 B4 C5 D5 B4 C5 D5 G5 A5', .117, .37, .27)
  run('strings', 'timpani', 212, .5, 'E3 . D3 . G2 . C3 . G2 . G2 G2 C3 C3 D3 D3 G2 . D3 D3', .169, .41, -.26)
  run('chimes', 'flute', 216, .5, 'B4 D5 G5 B5 C6 G5 A5 D6 B5 G5 F#5 A5', .134, .4, .37)
  run('arcade', 'chip', 219, .25, 'D5 F#5 A5 D6 B5 G5 D5 B4 A4 D5 F#5 A5', .141, .21, -.31)
  choir(hit, 216, [55, 59, 62], 1.89, .116, 'ah')
  choir(hit, 218, [55, 60, 64], .91, .123, 'ah')
  choir(hit, 219, [54, 57, 62], .91, .13, 'ah')
  choir(hit, 220, [55, 59, 62], .91, .134, 'ah')
  choir(hit, 221, [54, 57, 62], .91, .13, 'ah')
  choir(hit, 222, [55, 59, 62], 2.22, .131, 'ah')
  flourish(d, 223, 43)
  hit('strings', 'violin', 223, 'G5', .174, 1.32, -.37)
  hit('brass', 'horn', 223, 'G4', .16, 1.36, .29)
  run('chimes', 'glock', 223, .125, 'G5 B5 D6 G6', .159, 1.45, .31)
  run('arcade', 'harp', 223, .1, 'G3 D4 G4 B4 D5 G5 B5 D6', .157, 1.25, -.34)
}
