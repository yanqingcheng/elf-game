import { roundTiming } from './timing.mjs'

import { plum, trepak, harmony } from './phrases.mjs'

const names = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
function midi(note) {
  const [, name, sharp, octave] = /^([A-G])(#?)([0-8])$/.exec(note)
  return 12 * (Number(octave) + 1) + names[name] + sharp.length
}

function melody(cells, play) {
  const notes = cells.split(' ')
  if (notes.length !== 8) throw Error('Expected four steps: ' + cells)
  for (let i = 0; i < 8; i++) {
    if (notes[i] === '.' || notes[i] === '-') continue
    let n = 1
    while (notes[i + n] === '-') n++
    play(i / 2, midi(notes[i]), n / 2)
  }
}

function pen(events, start, beat) {
  return (part, voice, at, key, volume, gate = 1, pan = 0) => {
    events.push({ part, voice, time: start + at * beat, key, volume, gate: gate * beat, pan })
  }
}

function steps(hit, i, shipping, end) {
  const drum = (voice, at, gain, pan = 0, key = 60) => hit('backing', voice, i + at, key, gain, 1, pan)
  drum('kick', 0, (shipping ? .46 : .414) * (i % 4 ? .88 : 1))
  drum('block', 0, i % 2 ? .082 : .115, 0, i % 4 ? 74 : 79)
  if (i % 2) drum('snare', 0, shipping ? .29 : .205)
  if (end) return
  drum('hat', .5, shipping ? .121 : .081, .22, 58)
  if (shipping || i % 4 === 2) drum('hat', .75, .058, -.26, 65)
  if (i % 8 === 6) drum('snare', .75, .078, -.24, 66)
  if (i % 8 === 7) {
    drum('block', .5, .15, -.2, 81)
    drum('block', .75, .11, .22, 86)
  }
  if (i % 4 === 0 || i % 4 === 3) hit('chimes', 'jingle', i + .48, 60, .095, 1, -.32)
}

// A little duet always travels with the player. Chords and answers belong
// to the gifts. The pulse keeps walking even through the rests in the tune.
function section(hit, phrase, shipping) {
  const roots = phrase.bass.split(' ').map(midi)
  const changes = phrase.chords.split(' ').map(name => harmony[name].split(' ').map(midi))
  const beats = phrase.tune.length * 4
  for (let i = 0; i < beats; i++) {
    const bar = i % 4
    const end = i >= beats - 2
    const chord = changes[i >> 1]
    const bass = roots[i >> 1]
    steps(hit, i, shipping, end)
    const hop = bar === 1 || bar === 3
    if (!hop || !end) {
      hit('backing', 'bass', i, bass + (hop ? 12 : 0), hop ? .174 : .286, end ? 1.62 : hop ? .38 : .62)
      hit('backing', 'pizz', i, bass + 12, hop ? .11 : .153, .39)
    }
    if (!end && bar === 3) hit('backing', 'bass', i + .68, roots[(i >> 1) + 1] - 1, .15, .24)
    if (end && hop) continue

    const strong = end || (i % 8 === 0 && shipping)
    if (strong || hop || bar === 2) {
      const at = strong ? i : i + (hop ? .018 : .52)
      chord.forEach((key, j) => {
        const pan = (j - 1) * .39
        hit('brass', shipping ? 'brass' : 'pizz', at + j * .009, key, strong ? .132 : .092,
          end ? 1.62 : hop ? .28 : .19, pan)
      })
    }
    if (!hop) {
      chord.forEach((key, j) => {
        hit('strings', 'strings', i + j * .018, key, .065, end ? 1.74 : shipping ? 1.25 : .77, (j - 1) * .56)
      })
    } else {
      hit('strings', 'pizz', i + .52, chord[2], .14, .31, .43)
      hit('strings', 'pizz', i + .76, chord[1], .09, .17, .39)
    }
    if (end) continue
    if (bar === 0 || bar === 3) {
      const twirl = bar === 3 ? [2, 1, 0] : [0, 1, 2]
      twirl.forEach((j, k) => {
        hit('arcade', 'chip', i + .26 + k / 4, chord[j] + 12, .083 + k * .012, .17, (j - 1) * .52)
      })
    } else hit('arcade', 'chip', i + .51, chord[1] + 12, .086, .29, -.33)
  }
  phrase.tune.forEach((bar, b) => melody(bar, (at, key, length) => {
    const t = 4 * b + at
    const stress = length > .5 ? 1 : at === 0 ? .96 : .83
    if (shipping) {
      hit('backing', 'reed', t, key, .19 * stress, length * .74)
      hit('strings', 'strings', t + .014, key - 12, .16 * stress, length * .84, .21)
      hit('chimes', 'celesta', t + .008, key + (at % 1 ? 0 : 12), .124 * stress, length * .8, .27)
    } else {
      hit('backing', 'celesta', t, key, .27 * stress, length)
      hit('chimes', 'celesta', t + .012, key + 12, .149 * stress, length * .83, .18)
      hit('chimes', 'pizz', t, key - 12, .164 * stress, length * .63, -.33)
    }
  }))
}

function stocking(hit) {
  section(hit, plum, false)
  // Bass clarinet tumbles down in the answer to the celesta.
  for (const [i, key] of [55, 54, 52, 51, 52].entries()) {
    hit('brass', 'reed', 14.25 + i / 4, key, .204, i === 4 ? .59 : .19, -.22)
  }
  hit('backing', 'celesta', 15, 76, .19, .73)
  for (const [i, key] of [64, 67, 71, 76, 83].entries()) {
    hit('chimes', 'celesta', 14.75 + i / 8, key, .111, .53, i * .28 - .56)
  }
}

function shipping(hit) {
  section(hit, trepak, true)
  for (const at of [0, 16, 30]) {
    hit('backing', 'wash', at, 60, .174, 1, -.18)
    hit('chimes', 'jingle', at, 63, .161, 1, .27)
    hit('brass', 'brass', at, 67, .149, at === 30 ? 1.62 : .35)
  }
  for (const [i, key] of [50, 55, 60, 64, 67, 64, 60, 55].entries()) {
    hit('brass', 'reed', 3.5 + i * .25, key, .151, .24, -.35)
  }
  for (const [i, key] of [74, 79, 83, 86, 91].entries()) {
    hit('chimes', 'celesta', 30.48 + i / 8, key, .137, 1, i * .24 - .44)
  }
}

function knocks(events, offsets) {
  const cue = pen(events, 0, 1)
  for (const [i, at] of offsets.entries()) {
    cue('backing', 'block', at, 79 + i * 2, .39)
    cue('backing', 'kick', at, 64, .25)
    cue('backing', 'celesta', at, [74, 78, 81][i], .13, .09)
  }
}

function crossing(events, t) {
  const cue = pen(events, t.warning / 1000, 1)
  for (let i = 0; i < 7; i++) {
    cue('backing', 'jingle', .12 + i * .255, 53 + i % 3 * 3, .091 + i * .047, 1, -.68 + i * .21)
  }
  cue('backing', 'rush', .75, 60, .27)
  knocks(events, t.countIn.map(ms => ms / 1000))
}

export function score(length = 'short', tempi) {
  if (length !== 'short') throw new RangeError('Only the short arrangement is scored so far')
  const timing = roundTiming(length, tempi)
  const events = []
  knocks(events, [-3, -2, -1].map(i => i * 60 / timing.stocking.bpm))
  stocking(pen(events, 0, 60 / timing.stocking.bpm))
  crossing(events, timing)
  shipping(pen(events, timing.shipping.start / 1000, 60 / timing.shipping.bpm))
  const parts = ['backing', 'chimes', 'brass']
  for (const e of events) {
    if (e.part === 'strings') e.part = 'brass'
    if (e.part === 'arcade') e.part = 'chimes'
  }
  return { timing, parts, events: events.sort((a, b) => a.time - b.time), duration: timing.shipping.end / 1000 + 1.2 }
}
