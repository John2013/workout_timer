import { readonly, ref } from 'vue'
import { validateConfig } from '../lib/config.js'

export const PRESETS_STORAGE_KEY = 'workout-timer.presets.v1'

function resolveStorage() {
  try {
    return typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null
  } catch {
    return null
  }
}

function createId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID()
  }
  return `preset-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function foldName(name) {
  return name.trim().toLocaleLowerCase()
}

function normalizeRecord(raw) {
  const name = typeof raw?.name === 'string' ? raw.name.trim() : ''
  const { valid, value } = validateConfig(raw)

  if (!name || !valid) {
    return null
  }

  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : createId(),
    name,
    workSeconds: value.workSeconds,
    restSeconds: value.restSeconds,
    rounds: value.rounds,
    updatedAt: Number.isFinite(raw.updatedAt) ? raw.updatedAt : 0,
  }
}

function sortPresets(list) {
  return [...list].sort((a, b) => b.updatedAt - a.updatedAt || a.name.localeCompare(b.name))
}

export function createPresetsStore(storage = resolveStorage()) {
  const presets = ref([])

  function persist() {
    if (!storage) {
      return false
    }
    try {
      storage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(presets.value))
      return true
    } catch {
      return false
    }
  }

  function load() {
    if (!storage) {
      presets.value = []
      return presets.value
    }

    try {
      const raw = storage.getItem(PRESETS_STORAGE_KEY)
      if (!raw) {
        presets.value = []
        return presets.value
      }

      const parsed = JSON.parse(raw)
      const records = Array.isArray(parsed)
        ? parsed.map(normalizeRecord).filter((record) => record !== null)
        : []

      presets.value = sortPresets(records)
    } catch {
      presets.value = []
    }

    return presets.value
  }

  function findByName(name) {
    if (typeof name !== 'string' || !name.trim()) {
      return undefined
    }
    const folded = foldName(name)
    return presets.value.find((preset) => foldName(preset.name) === folded)
  }

  function save({ name, config, overwrite = false } = {}) {
    const trimmedName = typeof name === 'string' ? name.trim() : ''
    if (!trimmedName) {
      return { ok: false, error: 'EMPTY_NAME' }
    }

    const { valid, value } = validateConfig(config)
    if (!valid) {
      return { ok: false, error: 'INVALID_CONFIG' }
    }

    const existing = findByName(trimmedName)
    if (existing && !overwrite) {
      return { ok: false, error: 'NAME_EXISTS', existing }
    }

    const record = {
      id: existing?.id ?? createId(),
      name: trimmedName,
      workSeconds: value.workSeconds,
      restSeconds: value.restSeconds,
      rounds: value.rounds,
      updatedAt: Date.now(),
    }

    presets.value = existing
      ? sortPresets(presets.value.map((preset) => (preset.id === existing.id ? record : preset)))
      : sortPresets([record, ...presets.value])

    persist()

    return { ok: true, record, overwritten: Boolean(existing) }
  }

  function remove(id) {
    const next = presets.value.filter((preset) => preset.id !== id)
    if (next.length === presets.value.length) {
      return false
    }
    presets.value = next
    persist()
    return true
  }

  load()

  return {
    presets: readonly(presets),
    load,
    save,
    remove,
    findByName,
  }
}

let sharedStore = null

export function usePresets() {
  if (!sharedStore) {
    sharedStore = createPresetsStore()
  }
  return sharedStore
}
