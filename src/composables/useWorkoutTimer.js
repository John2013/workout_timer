import { computed, readonly, ref } from 'vue'
import { playCue } from '../audio/cues.js'
import { validateConfig } from '../lib/config.js'

const defaultCues = {
  work: () => playCue('work'),
  rest: () => playCue('rest'),
  cycle: () => playCue('cycle'),
}

export const PREPARE_SECONDS = 3

/**
 * Timer state machine driven by an absolute phase deadline.
 * Recomputing the remaining time from the deadline keeps the countdown
 * accurate when the browser throttles timers in a background tab.
 */
export function createWorkoutTimer(options = {}) {
  const { now = Date.now, cues = defaultCues, tickMs = 200 } = options

  const status = ref('idle')
  const phase = ref(null)
  const round = ref(0)
  const totalRounds = ref(0)
  const remainingSeconds = ref(0)
  const config = ref(null)

  let phaseEndsAt = 0
  let workMs = 0
  let restMs = 0
  const prepareMs = PREPARE_SECONDS * 1000
  let intervalId = null

  const isRunning = computed(() => status.value === 'running')
  const isFinished = computed(() => status.value === 'finished')

  function clearTicker() {
    if (intervalId !== null) {
      clearInterval(intervalId)
      intervalId = null
    }
  }

  function updateRemaining() {
    remainingSeconds.value = Math.max(0, Math.ceil((phaseEndsAt - now()) / 1000))
  }

  function finishCycle() {
    status.value = 'finished'
    phase.value = 'finished'
    remainingSeconds.value = 0
    clearTicker()
  }

  /**
   * Moves through every phase whose deadline has passed. Only the final
   * transition plays a cue, so a long stall in a background tab does not
   * replay sounds for phases the user never saw.
   */
  function advance() {
    let cue = null

    while (status.value === 'running' && now() >= phaseEndsAt) {
      if (phase.value === 'prepare') {
        phase.value = 'work'
        phaseEndsAt += workMs
        cue = null
      } else if (phase.value === 'work') {
        if (round.value >= totalRounds.value) {
          cue = 'cycle'
          finishCycle()
          break
        }
        phase.value = 'rest'
        phaseEndsAt += restMs
        cue = 'work'
      } else {
        phase.value = 'work'
        round.value += 1
        phaseEndsAt += workMs
        cue = 'rest'
      }
    }

    if (cue) {
      cues[cue]?.()
    }
  }

  function tick() {
    if (status.value !== 'running') {
      return
    }

    advance()

    if (status.value === 'running') {
      updateRemaining()
    }
  }

  function start(nextConfig) {
    if (status.value === 'running') {
      return false
    }

    const { valid, value } = validateConfig(nextConfig)
    if (!valid) {
      return false
    }

    clearTicker()
    config.value = { ...value }
    totalRounds.value = value.rounds
    workMs = value.workSeconds * 1000
    restMs = value.restSeconds * 1000
    round.value = 1
    phase.value = 'prepare'
    status.value = 'running'
    phaseEndsAt = now() + prepareMs
    updateRemaining()
    intervalId = setInterval(tick, tickMs)

    return true
  }

  function stop() {
    clearTicker()
    status.value = 'idle'
    phase.value = null
    round.value = 0
    remainingSeconds.value = 0
    phaseEndsAt = 0
  }

  return {
    status: readonly(status),
    phase: readonly(phase),
    round: readonly(round),
    totalRounds: readonly(totalRounds),
    remainingSeconds: readonly(remainingSeconds),
    config: readonly(config),
    isRunning,
    isFinished,
    start,
    stop,
  }
}

let sharedTimer = null

export function useWorkoutTimer() {
  if (!sharedTimer) {
    sharedTimer = createWorkoutTimer()
  }
  return sharedTimer
}
