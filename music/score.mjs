import { stockingVariations, shippingVariations } from './full.mjs'
import { roundTiming } from './timing.mjs'
import { plum, trepak } from './phrases.mjs'
import { arrange, choir, desk } from './ensemble.mjs'

function stocking(d, ending) {
  const { hit, run } = d
  arrange(d, plum, 'tiptoe', ['celesta', 'celesta', 'celesta', 'celesta'], ending)
  run('chimes', 'harp', 0, .167, 'E3 B3 E4 G4 B4 E5', .14, .93, -.34)
  hit('brass', 'bassoon', 0, 'E3', .159, .35)
  run('brass', 'clarinet', 3.5, .25, 'B3 C4 B3 . F#4 D#4', .134, .2, -.24)
  choir(hit, 4, [54, 57, 63], 1.74, .088)
  choir(hit, 6, [56, 59, 62], 1.72, .088)
  run('chimes', 'flute', 7.25, .25, 'E5 D5 C#5 . . . E5 A5', .096, .27, .33)
  hit('strings', 'violin', 8, 'E5', .143, 1.71, -.4)
  hit('strings', 'violin', 10, 'A4', .157, 1.49, -.32)
  run('brass', 'oboe', 10.5, .5, 'E4 A4 C5 B4', .118, .42, -.27)
  run('arcade', 'glock', 12, .5, 'B5 . C6 . B5', .089, .65, .25)
  if (!ending) return
  // Bassoon tumbles down in the answer to the celesta.
  run('brass', 'bassoon', 14.25, .25, 'G3 F#3 E3 D#3 E3', .209, .23, -.22)
  hit('backing', 'celesta', 15, 76, .19, .73)
  run('chimes', 'harp', 14.75, .125, 'E4 G4 B4 E5 B5', .149, .66, -.23)
}

function shipping(d) {
  const { hit, run } = d
  const turn = {
    ...trepak,
    tune: [...trepak.tune.slice(0, -1), 'A4 - G4 - A4 D5 E5 F#5'],
    chords: 'G G C C G G G G Am7 C D D7 G D G D',
    bass: 'G1 D2 C2 E2 G1 D2 B1 G1 A1 C2 D2 F#2 G2 D2 D2 D2',
  }
  arrange(d, turn, 'rush', ['trumpet', 'violin', 'clarinet', 'flute', 'oboe', 'violin', 'trumpet', 'clarinet'])
  arrange(d.shift(16), trepak, 'rush', ['violin', 'trumpet', 'violin', 'clarinet', 'flute', 'oboe', 'clarinet', 'trumpet'], true)
  for (const at of [0, 16, 31]) {
    hit('backing', 'cymbal', at, 60, .171, 1, -.18)
    hit('chimes', 'jingle', at, 63, .161, 1, .27)
    hit('brass', 'horn', at, 67, .126, at === 31 ? 1.12 : .51)
    hit('strings', 'timpani', at, 43, .217, 1.8, .12)
  }
  run('brass', 'bassoon', 1.5, .25, 'D3 G3 C4 E4 G4 E4 C4 G3', .163, .19, -.35)
  run('chimes', 'piccolo', 5.5, .25, 'D6 B5 . . G5 A5 B5 D6', .086, .17, .42)
  run('brass', 'trombone', 8.5, .5, 'C4 . A3 . D4 . B3 G3', .133, .24, .26)
  run('arcade', 'harp', 11.5, .25, 'D4 F#4 B4 D5 G5 B5 F#5 D5', .137, .71, -.31)
  run('strings', 'timpani', 14.5, .25, 'D3 D3 G2 D3 G2 D3', .158, .4, .17)
  choir(hit, 16, [55, 59, 62], 1.78, .098, 'ah')
  choir(hit, 18, [55, 60, 64], 1.76, .093, 'ah')
  choir(hit, 20, [55, 59, 62], 3.69, .096, 'ah')
  choir(hit, 24, [55, 60, 64], 1.77, .101, 'ah')
  choir(hit, 26, [54, 57, 62], 1.73, .105, 'ah')
  run('chimes', 'flute', 16.25, .5, 'D5 . B4 . C5 . G5 . B4 . D5 . G5 . D5 .', .106, .36, .4)
  run('strings', 'violin', 23.5, .25, 'B4 D5 E5 . A5 G5 E5 . F#5 . A5 G5 F#5 . D5 .', .143, .29, -.43)
  run('brass', 'trumpet', 28, .5, 'G4 B4 F#4 A4', .128, .31, .2)
  choir(hit, 31, [55, 59, 62], 1.13, .123, 'ah')
  run('chimes', 'glock', 31.12, .125, 'D5 G5 B5 D6 G6', .125, 1, .31)
}

function knocks(events, offsets) {
  const { hit: cue } = desk(events, 0, 1)
  for (const [i, at] of offsets.entries()) {
    cue('backing', 'block', at, 79 + i * 2, .39)
    cue('backing', 'kick', at, 64, .25)
    cue('backing', 'celesta', at, [74, 78, 81][i], .13, .09)
  }
}

function crossing(events, t) {
  const { hit: cue } = desk(events, t.warning / 1000, 1)
  // Two harnesses approach from the left, with loose rebounds between strides.
  for (const [i, at] of [.054, .474, .673, 1.035, 1.22, 1.522, 1.66].entries()) {
    const strength = .097 + i * .04
    const pan = -.67 + i * .2
    cue('backing', 'jingle', at, 53 + i % 3 * 3, strength, 1, pan)
    cue('backing', 'jingle', at + .067, 61 + i % 4, .53 * strength, 1, pan + .16)
    cue('backing', 'block', at + .022, 58 - i % 3 * 3, .61 * strength, 1, pan)
  }
  cue('backing', 'rush', .716, 60, .154)
  const herald = desk(events, t.warning / 1000, 1)
  herald.run('backing', 'horn', .45, .297, 'D4 G4 . B4 A4', .131, .211, -.28)
  herald.hit('backing', 'horn', 1.638, 'D4', .112, .23, .22)
  knocks(events, t.countIn.map(ms => ms / 1000))
}

export function score(length = 'short', tempi) {
  const timing = roundTiming(length, tempi)
  const events = []
  knocks(events, [-3, -2, -1].map(i => i * 60 / timing.stocking.bpm))
  const first = desk(events, 0, 60 / timing.stocking.bpm)
  const second = desk(events, timing.shipping.start / 1000, 60 / timing.shipping.bpm)
  stocking(first, length === 'short')
  crossing(events, timing)
  shipping(second)
  const parts = ['backing', 'chimes', 'brass']
  if (length === 'full') {
    stockingVariations(first)
    shippingVariations(second)
    parts.push('strings', 'arcade')
    // With its own gift the little synth has to carry a duet by itself.
    for (const e of events) {
      if (e.part === 'arcade' && e.voice === 'chip') {
        e.volume *= 2.19
        e.gate *= 1.15
      }
    }
  } else {
    for (const e of events) {
      if (e.part === 'strings') e.part = 'brass'
      if (e.part === 'arcade') e.part = 'chimes'
    }
  }
  return { timing, parts, events: events.sort((a, b) => a.time - b.time), duration: timing.shipping.end / 1000 + 1.2 }
}
