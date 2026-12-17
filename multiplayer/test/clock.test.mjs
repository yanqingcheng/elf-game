import test from 'node:test'
import assert from 'node:assert/strict'
import { clockSync } from '../client/clock.mjs'

test('a slow link finishes all 12 probes during the breather without a burst', t => {
  t.mock.timers.enable({ apis:['Date','setTimeout'] })
  t.mock.method(performance, 'now', () => Date.now())
  const sent = [], results = []
  let inFlight = 0, peak = 0
  const sync = clockSync(echo => {
    peak = Math.max(peak, ++inFlight)
    const at = Date.now()
    sent.push(at)
    const delay = sent.length % 4 ? 300 : 270
    const offset = delay === 270 ? 1234 : 1254
    setTimeout(() => {
      inFlight--
      const pong = { echo, now:at + offset + delay / 2 }
      const result = sync.reply(pong)
      if (result) results.push(result)
      assert.equal(sync.reply(pong), undefined)
    }, delay)
  })
  sync.start()
  sync.start()
  for (let i = 0; i < 2000; i++) t.mock.timers.tick(1)
  assert.equal(sent.length, 12)
  assert.equal(new Set(sent).size, 12)
  assert.ok(peak > 1 && peak <= 4)
  assert.deepEqual(results, [{ offset:1234, rtt:270, uncertainty:135 }])
})

test('abandoned probes never send on a replacement socket or skew the next round', t => {
  t.mock.timers.enable({ apis:['setTimeout'] })
  const sent = []
  const sync = clockSync(echo => sent.push(echo))
  sync.start()
  sync.cancel()
  t.mock.timers.tick(500)
  assert.equal(sent.length, 1)
  sync.start()
  assert.equal(sync.reply({echo:sent[0], now:1}), undefined)
  assert.equal(sent.length, 2)
  for (let i=1; i<=12; i++) {
    const result = sync.reply({echo:sent[i], now:performance.now()})
    assert.equal(!!result, i===12)
  }
  t.mock.timers.tick(500)
  assert.equal(sent.length, 13)
})
