import { describe, expect, it, vi } from 'vitest'
import { playCue, resumeAudio } from './cues.js'

function createFakeContext() {
  const frequencies = []

  return {
    state: 'running',
    currentTime: 0,
    destination: { id: 'destination' },
    frequencies,
    resume: vi.fn(),
    createGain() {
      const gain = {
        connect: vi.fn((target) => target),
        gain: {
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
        },
      }
      return gain
    },
    createOscillator() {
      const oscillator = {
        type: 'sine',
        connect: vi.fn((target) => target),
        start: vi.fn(),
        stop: vi.fn(),
        frequency: {
          setValueAtTime: vi.fn((value) => {
            frequencies.push(value)
          }),
        },
      }
      return oscillator
    },
  }
}

describe('playCue', () => {
  it('is safe without an AudioContext', () => {
    expect(() => playCue('work')).not.toThrow()
    expect(playCue('work')).toBe(false)
    expect(resumeAudio()).toBe(false)
  })

  it('plays a single tone for the end of a work phase', () => {
    const context = createFakeContext()

    expect(playCue('work', context)).toBe(true)
    expect(context.frequencies).toEqual([880])
  })

  it('plays two tones for the end of a rest phase', () => {
    const context = createFakeContext()

    playCue('rest', context)
    expect(context.frequencies).toEqual([440, 440])
  })

  it('plays three ascending tones when the cycle completes', () => {
    const context = createFakeContext()

    playCue('cycle', context)
    expect(context.frequencies).toEqual([523.25, 659.25, 783.99])
  })

  it('ignores unknown cue names', () => {
    const context = createFakeContext()

    expect(playCue('unknown', context)).toBe(false)
    expect(context.frequencies).toEqual([])
  })
})
