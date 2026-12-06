import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPresetsStore, PRESETS_STORAGE_KEY } from './usePresets.js'

function createMemoryStorage(initial = null) {
  const data = new Map()
  if (initial !== null) {
    data.set(PRESETS_STORAGE_KEY, initial)
  }

  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => {
      data.set(key, String(value))
    },
    removeItem: (key) => {
      data.delete(key)
    },
    raw: () => (data.has(PRESETS_STORAGE_KEY) ? data.get(PRESETS_STORAGE_KEY) : null),
  }
}

const VALID_CONFIG = { workSeconds: 40, restSeconds: 20, rounds: 5 }

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-01-01T09:00:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('usePresets', () => {
  it('starts with an empty list when storage has no data', () => {
    const store = createPresetsStore(createMemoryStorage())

    expect(store.presets.value).toEqual([])
  })

  it('saves a preset under its name and persists it', () => {
    const storage = createMemoryStorage()
    const store = createPresetsStore(storage)

    const result = store.save({ name: 'Утренняя зарядка', config: VALID_CONFIG })

    expect(result.ok).toBe(true)
    expect(result.record).toMatchObject({ name: 'Утренняя зарядка', ...VALID_CONFIG })
    expect(result.record.id).toBeTruthy()
    expect(store.presets.value).toHaveLength(1)
    expect(JSON.parse(storage.raw())).toHaveLength(1)
  })

  it('keeps presets between sessions on the same storage', () => {
    const storage = createMemoryStorage()
    createPresetsStore(storage).save({ name: 'Спринт', config: VALID_CONFIG })

    const reloaded = createPresetsStore(storage)

    expect(reloaded.presets.value).toHaveLength(1)
    expect(reloaded.presets.value[0]).toMatchObject({ name: 'Спринт', ...VALID_CONFIG })
  })

  it('treats names case-insensitively and asks for overwrite', () => {
    const store = createPresetsStore(createMemoryStorage())
    const first = store.save({ name: 'Утро', config: VALID_CONFIG })

    const duplicate = store.save({ name: '  утро ', config: { workSeconds: 10, restSeconds: 5, rounds: 1 } })

    expect(duplicate.ok).toBe(false)
    expect(duplicate.error).toBe('NAME_EXISTS')
    expect(duplicate.existing.id).toBe(first.record.id)
    expect(store.presets.value).toHaveLength(1)
    expect(store.presets.value[0].workSeconds).toBe(40)
  })

  it('overwrites an existing preset without adding a record', () => {
    const store = createPresetsStore(createMemoryStorage())
    const first = store.save({ name: 'Утро', config: VALID_CONFIG })

    const overwritten = store.save({
      name: 'УТРО',
      config: { workSeconds: 10, restSeconds: 5, rounds: 2 },
      overwrite: true,
    })

    expect(overwritten.ok).toBe(true)
    expect(overwritten.overwritten).toBe(true)
    expect(store.presets.value).toHaveLength(1)
    expect(store.presets.value[0]).toMatchObject({
      id: first.record.id,
      name: 'УТРО',
      workSeconds: 10,
      restSeconds: 5,
      rounds: 2,
    })
  })

  it('rejects empty names and invalid configurations', () => {
    const store = createPresetsStore(createMemoryStorage())

    expect(store.save({ name: '   ', config: VALID_CONFIG })).toEqual({ ok: false, error: 'EMPTY_NAME' })

    const invalid = store.save({ name: 'Плохой', config: { workSeconds: 0, restSeconds: 20, rounds: 5 } })
    expect(invalid).toEqual({ ok: false, error: 'INVALID_CONFIG' })
    expect(store.presets.value).toHaveLength(0)
  })

  it('sorts presets by the last update', () => {
    const store = createPresetsStore(createMemoryStorage())

    store.save({ name: 'Первый', config: VALID_CONFIG })
    vi.setSystemTime(new Date('2026-01-01T10:00:00Z'))
    store.save({ name: 'Второй', config: VALID_CONFIG })

    expect(store.presets.value.map((preset) => preset.name)).toEqual(['Второй', 'Первый'])
  })

  it('removes a preset and persists the removal', () => {
    const storage = createMemoryStorage()
    const store = createPresetsStore(storage)
    const { record } = store.save({ name: 'Удалить меня', config: VALID_CONFIG })

    expect(store.remove(record.id)).toBe(true)
    expect(store.presets.value).toEqual([])
    expect(JSON.parse(storage.raw())).toEqual([])
    expect(store.remove('missing-id')).toBe(false)
  })

  it('survives corrupted storage content', () => {
    const store = createPresetsStore(createMemoryStorage('{not json'))

    expect(store.presets.value).toEqual([])
    expect(store.save({ name: 'После сбоя', config: VALID_CONFIG }).ok).toBe(true)
  })

  it('drops records with an invalid shape or config', () => {
    const storage = createMemoryStorage(
      JSON.stringify([
        { id: 'ok', name: 'Хороший', ...VALID_CONFIG, updatedAt: 1 },
        { id: 'bad', name: 'Плохой', workSeconds: 0, restSeconds: 20, rounds: 5, updatedAt: 2 },
        { id: 'nameless', name: '  ', ...VALID_CONFIG, updatedAt: 3 },
        'nonsense',
      ]),
    )

    const store = createPresetsStore(storage)

    expect(store.presets.value.map((preset) => preset.name)).toEqual(['Хороший'])
  })

  it('works in memory when storage is unavailable', () => {
    const store = createPresetsStore(null)

    expect(store.save({ name: 'Без хранилища', config: VALID_CONFIG }).ok).toBe(true)
    expect(store.presets.value).toHaveLength(1)
    expect(store.remove(store.presets.value[0].id)).toBe(true)
    expect(store.presets.value).toEqual([])
  })
})
