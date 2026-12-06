import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createWorkoutTimer } from './useWorkoutTimer.js'

const TICK_MS = 200

function setup() {
  let clock = 0
  const cues = { work: vi.fn(), rest: vi.fn(), cycle: vi.fn() }
  const timer = createWorkoutTimer({ now: () => clock, cues, tickMs: TICK_MS })

  function advance(ms) {
    let elapsed = 0
    while (elapsed < ms) {
      const step = Math.min(TICK_MS, ms - elapsed)
      clock += step
      elapsed += step
      vi.advanceTimersByTime(step)
    }
  }

  // Simulates the browser sleeping with no ticks, then a single delayed tick.
  function jump(ms) {
    clock += ms
    vi.advanceTimersByTime(TICK_MS)
  }

  return { timer, cues, advance, jump, clock: () => clock }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('useWorkoutTimer', () => {
  it('runs work and rest phases in order and finishes the cycle', () => {
    const { timer, cues, advance } = setup()

    expect(timer.start({ workSeconds: 40, restSeconds: 20, rounds: 3 })).toBe(true)
    expect(timer.status.value).toBe('running')
    expect(timer.phase.value).toBe('prepare')
    expect(timer.round.value).toBe(1)
    expect(timer.totalRounds.value).toBe(3)
    expect(timer.remainingSeconds.value).toBe(3)

    advance(3_000)
    expect(timer.phase.value).toBe('work')
    expect(timer.remainingSeconds.value).toBe(40)
    expect(cues.work).not.toHaveBeenCalled()

    advance(39_000)
    expect(timer.phase.value).toBe('work')
    expect(timer.remainingSeconds.value).toBe(1)

    advance(1_000)
    expect(timer.phase.value).toBe('rest')
    expect(timer.remainingSeconds.value).toBe(20)
    expect(cues.work).toHaveBeenCalledTimes(1)

    advance(20_000)
    expect(timer.phase.value).toBe('work')
    expect(timer.round.value).toBe(2)
    expect(timer.remainingSeconds.value).toBe(40)
    expect(cues.rest).toHaveBeenCalledTimes(1)

    advance(60_000)
    expect(timer.phase.value).toBe('work')
    expect(timer.round.value).toBe(3)

    advance(40_000)
    expect(timer.status.value).toBe('finished')
    expect(timer.remainingSeconds.value).toBe(0)
    expect(cues.work).toHaveBeenCalledTimes(2)
    expect(cues.rest).toHaveBeenCalledTimes(2)
    expect(cues.cycle).toHaveBeenCalledTimes(1)
  })

  it('starts every cycle with a three second preparation phase', () => {
    const { timer, cues, advance } = setup()

    timer.start({ workSeconds: 40, restSeconds: 20, rounds: 3 })

    expect(timer.phase.value).toBe('prepare')
    expect(timer.remainingSeconds.value).toBe(3)
    expect(timer.round.value).toBe(1)

    advance(2_000)
    expect(timer.phase.value).toBe('prepare')
    expect(timer.remainingSeconds.value).toBe(1)

    advance(1_000)
    expect(timer.phase.value).toBe('work')
    expect(timer.remainingSeconds.value).toBe(40)
    expect(cues.work).not.toHaveBeenCalled()
    expect(cues.rest).not.toHaveBeenCalled()
    expect(cues.cycle).not.toHaveBeenCalled()
  })

  it('cancels the preparation phase when stopped', () => {
    const { timer, cues, advance } = setup()

    timer.start({ workSeconds: 40, restSeconds: 20, rounds: 3 })
    advance(1_000)
    timer.stop()

    expect(timer.status.value).toBe('idle')
    expect(timer.phase.value).toBeNull()

    advance(10_000)
    expect(timer.status.value).toBe('idle')
    expect(cues.work).not.toHaveBeenCalled()
    expect(cues.rest).not.toHaveBeenCalled()
    expect(cues.cycle).not.toHaveBeenCalled()
  })

  it('finishes after a single round without a rest phase', () => {
    const { timer, cues, advance } = setup()

    timer.start({ workSeconds: 10, restSeconds: 20, rounds: 1 })
    advance(13_000)

    expect(timer.status.value).toBe('finished')
    expect(timer.phase.value).toBe('finished')
    expect(cues.work).not.toHaveBeenCalled()
    expect(cues.rest).not.toHaveBeenCalled()
    expect(cues.cycle).toHaveBeenCalledTimes(1)
  })

  it('does not start a second parallel cycle', () => {
    const { timer, advance } = setup()

    timer.start({ workSeconds: 40, restSeconds: 20, rounds: 3 })
    advance(5_000)

    expect(timer.start({ workSeconds: 5, restSeconds: 5, rounds: 1 })).toBe(false)
    expect(timer.status.value).toBe('running')
    expect(timer.totalRounds.value).toBe(3)
    expect(timer.round.value).toBe(1)
  })

  it('stops the countdown and silences later cues', () => {
    const { timer, cues, advance } = setup()

    timer.start({ workSeconds: 40, restSeconds: 20, rounds: 3 })
    advance(10_000)
    timer.stop()

    expect(timer.status.value).toBe('idle')
    expect(timer.phase.value).toBeNull()
    expect(timer.remainingSeconds.value).toBe(0)

    advance(120_000)
    expect(cues.work).not.toHaveBeenCalled()
    expect(cues.rest).not.toHaveBeenCalled()
    expect(cues.cycle).not.toHaveBeenCalled()
  })

  it('does not play cues for phases missed while the tab slept', () => {
    const { timer, cues, jump } = setup()

    timer.start({ workSeconds: 40, restSeconds: 20, rounds: 3 })
    jump(100_000)

    expect(timer.status.value).toBe('running')
    expect(timer.phase.value).toBe('work')
    expect(timer.round.value).toBe(2)
    expect(timer.remainingSeconds.value).toBe(3)
    expect(cues.work).not.toHaveBeenCalled()
    expect(cues.rest).toHaveBeenCalledTimes(1)
    expect(cues.cycle).not.toHaveBeenCalled()
  })

  it('finishes the cycle when the whole timer elapsed in the background', () => {
    const { timer, cues, jump } = setup()

    timer.start({ workSeconds: 40, restSeconds: 20, rounds: 3 })
    jump(200_000)

    expect(timer.status.value).toBe('finished')
    expect(cues.work).not.toHaveBeenCalled()
    expect(cues.rest).not.toHaveBeenCalled()
    expect(cues.cycle).toHaveBeenCalledTimes(1)
  })

  it('rejects invalid configuration', () => {
    const { timer } = setup()

    expect(timer.start({ workSeconds: 0, restSeconds: 20, rounds: 3 })).toBe(false)
    expect(timer.status.value).toBe('idle')
  })
})
