export const LIMITS = Object.freeze({
  minSeconds: 1,
  maxSeconds: 3600,
  minRounds: 1,
  maxRounds: 99,
})

const FIELD_RULES = {
  workSeconds: { label: 'Длительность подхода', min: LIMITS.minSeconds, max: LIMITS.maxSeconds },
  restSeconds: { label: 'Длительность отдыха', min: LIMITS.minSeconds, max: LIMITS.maxSeconds },
  rounds: { label: 'Количество повторений', min: LIMITS.minRounds, max: LIMITS.maxRounds },
}

function parseInteger(raw) {
  if (raw === '' || raw === null || raw === undefined) {
    return null
  }

  const parsed = Number(raw)
  return Number.isInteger(parsed) ? parsed : null
}

/**
 * Validates a raw timer configuration coming from form inputs.
 * Returns normalized numeric values alongside per-field error messages.
 */
export function validateConfig(input) {
  const errors = {}
  const value = {}

  for (const [field, rule] of Object.entries(FIELD_RULES)) {
    const parsed = parseInteger(input?.[field])

    if (parsed === null) {
      errors[field] = `${rule.label}: введите целое число`
      continue
    }

    if (parsed < rule.min || parsed > rule.max) {
      errors[field] = `${rule.label}: допустимо от ${rule.min} до ${rule.max}`
      continue
    }

    value[field] = parsed
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value,
  }
}
