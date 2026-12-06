import { describe, expect, it } from 'vitest'
import { LIMITS, validateConfig } from './config.js'

describe('validateConfig', () => {
  it('accepts valid integer values', () => {
    const result = validateConfig({ workSeconds: '40', restSeconds: '20', rounds: '5' })

    expect(result.valid).toBe(true)
    expect(result.errors).toEqual({})
    expect(result.value).toEqual({ workSeconds: 40, restSeconds: 20, rounds: 5 })
  })

  it('accepts numeric values as well as strings', () => {
    const result = validateConfig({ workSeconds: 40, restSeconds: 20, rounds: 5 })

    expect(result.valid).toBe(true)
    expect(result.value).toEqual({ workSeconds: 40, restSeconds: 20, rounds: 5 })
  })

  it('rejects empty values', () => {
    const result = validateConfig({ workSeconds: '', restSeconds: '   ', rounds: undefined })

    expect(result.valid).toBe(false)
    expect(Object.keys(result.errors).sort()).toEqual(['restSeconds', 'rounds', 'workSeconds'])
  })

  it('rejects fractional values', () => {
    const result = validateConfig({ workSeconds: '40.5', restSeconds: '20', rounds: '2' })

    expect(result.valid).toBe(false)
    expect(result.errors.workSeconds).toMatch(/целое число/)
  })

  it('rejects non-numeric values', () => {
    const result = validateConfig({ workSeconds: 'abc', restSeconds: '20', rounds: '2' })

    expect(result.valid).toBe(false)
    expect(result.errors.workSeconds).toBeDefined()
  })

  it('rejects zero and negative values', () => {
    const result = validateConfig({ workSeconds: '0', restSeconds: '-5', rounds: '0' })

    expect(result.valid).toBe(false)
    expect(Object.keys(result.errors).sort()).toEqual(['restSeconds', 'rounds', 'workSeconds'])
  })

  it('rejects values above the allowed limits', () => {
    const result = validateConfig({
      workSeconds: String(LIMITS.maxSeconds + 1),
      restSeconds: '20',
      rounds: String(LIMITS.maxRounds + 1),
    })

    expect(result.valid).toBe(false)
    expect(result.errors.workSeconds).toMatch(/допустимо/)
    expect(result.errors.rounds).toMatch(/допустимо/)
  })
})
