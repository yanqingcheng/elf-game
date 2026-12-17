import { estimate } from '../time.mjs'

// Space the probes out on slow links. Fast replies can trigger the next one
// immediately. Keep the same twelve samples and three-fastest estimator.
export function clockSync(send) {
  const pending = new Map(), samples = []
  let serial = 0, timer
  function probe() {
    clearTimeout(timer)
    if (pending.size >= 4 || samples.length + pending.size >= 12) return
    pending.set(++serial, performance.now())
    send(serial)
    timer = setTimeout(probe, 16)
  }
  function cancel() {
    clearTimeout(timer)
    pending.clear()
    samples.length = 0
  }
  function start() {
    if (pending.size) return
    samples.length = 0
    probe()
  }
  function reply({ echo, now }) {
    const sent = pending.get(echo)
    if (sent === undefined) return
    const end = performance.now()
    pending.delete(echo)
    samples.push({ rtt:end-sent, offset:now-(end+sent)/2 })
    if (samples.length === 12) return estimate(samples)
    probe()
  }
  return { start, reply, cancel }
}
