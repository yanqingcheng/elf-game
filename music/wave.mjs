export const rate = 32000
const tau = 2 * Math.PI
const wave = new Float32Array(16384)
for (let i = 0; i < wave.length; i++) wave[i] = Math.sin(tau * i / wave.length)
export const sin = turns => wave[(turns * 16384) & 16383]
export const fall = (t, seconds) => Math.exp(-t / seconds)
export const rise = (t, seconds) => 1 - fall(t, seconds)
export const hz = key => 440 * 2 ** ((key - 69) / 12)
