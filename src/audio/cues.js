const CUES = {
  // Short single tone when a work phase ends.
  work: [{ frequency: 880, offset: 0, duration: 0.14 }],
  // Two low tones when a rest phase ends.
  rest: [
    { frequency: 440, offset: 0, duration: 0.1 },
    { frequency: 440, offset: 0.18, duration: 0.1 },
  ],
  // Three ascending tones when the whole cycle is complete.
  cycle: [
    { frequency: 523.25, offset: 0, duration: 0.12 },
    { frequency: 659.25, offset: 0.15, duration: 0.12 },
    { frequency: 783.99, offset: 0.3, duration: 0.2 },
  ],
}

const PEAK_GAIN = 0.22

let audioContext = null

function createAudioContext() {
  if (audioContext) {
    return audioContext
  }

  const Context =
    typeof globalThis.AudioContext !== 'undefined'
      ? globalThis.AudioContext
      : globalThis.webkitAudioContext

  if (!Context) {
    return null
  }

  try {
    audioContext = new Context()
  } catch {
    audioContext = null
  }

  return audioContext
}

/**
 * Creates and resumes the AudioContext. Call it from a user gesture
 * (the start button) so browsers allow playback.
 */
export function resumeAudio() {
  const context = createAudioContext()
  if (!context) {
    return false
  }

  try {
    if (context.state === 'suspended' && typeof context.resume === 'function') {
      const resumed = context.resume()
      if (resumed && typeof resumed.catch === 'function') {
        resumed.catch(() => {})
      }
    }
    return true
  } catch {
    return false
  }
}

function playNote(context, { frequency, offset, duration }) {
  const startAt = context.currentTime + offset
  const oscillator = context.createOscillator()
  const gain = context.createGain()

  oscillator.type = 'sine'
  oscillator.frequency.setValueAtTime(frequency, startAt)

  gain.gain.setValueAtTime(0, startAt)
  gain.gain.linearRampToValueAtTime(PEAK_GAIN, startAt + 0.01)
  gain.gain.setValueAtTime(PEAK_GAIN, startAt + Math.max(0.02, duration - 0.04))
  gain.gain.linearRampToValueAtTime(0, startAt + duration)

  oscillator.connect(gain)
  gain.connect(context.destination)

  oscillator.start(startAt)
  oscillator.stop(startAt + duration + 0.02)
}

/**
 * Plays one of the three short cues. Fails silently when Web Audio is
 * unavailable so the timer itself keeps working.
 */
export function playCue(kind, context = createAudioContext()) {
  const notes = CUES[kind]
  if (!notes || !context) {
    return false
  }

  try {
    if (context.state === 'suspended' && typeof context.resume === 'function') {
      const resumed = context.resume()
      if (resumed && typeof resumed.catch === 'function') {
        resumed.catch(() => {})
      }
    }

    for (const note of notes) {
      playNote(context, note)
    }
    return true
  } catch {
    return false
  }
}
