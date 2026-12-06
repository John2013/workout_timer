<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import TimerForm from './components/TimerForm.vue'
import TimerDisplay from './components/TimerDisplay.vue'
import PresetList from './components/PresetList.vue'
import { useWorkoutTimer } from './composables/useWorkoutTimer.js'
import { usePresets } from './composables/usePresets.js'
import { resumeAudio } from './audio/cues.js'
import { validateConfig } from './lib/config.js'

const { status, phase, round, totalRounds, remainingSeconds, isRunning, start, stop } =
  useWorkoutTimer()
const { presets, save, remove } = usePresets()

const config = ref({ workSeconds: '40', restSeconds: '20', rounds: '5' })
const validation = computed(() => validateConfig(config.value))

const message = ref('')
const messageTone = ref('info')

const isPresetsOpen = ref(false)
const drawerToggle = ref(null)
const drawerClose = ref(null)

const phaseClass = computed(() => {
  if (status.value === 'running') {
    if (phase.value === 'prepare') {
      return 'app--prepare'
    }
    return phase.value === 'work' ? 'app--work' : 'app--rest'
  }
  if (status.value === 'finished') {
    return 'app--finished'
  }
  return 'app--idle'
})

function setMessage(text, tone = 'info') {
  message.value = text
  messageTone.value = tone
}

function updateConfig(nextConfig) {
  config.value = nextConfig
}

function startTimer() {
  if (!validation.value.valid) {
    setMessage('Исправьте параметры перед запуском', 'error')
    return
  }
  message.value = ''
  resumeAudio()
  start(config.value)
}

function stopTimer() {
  message.value = ''
  stop()
}

function togglePresets() {
  isPresetsOpen.value = !isPresetsOpen.value
}

function closePresets() {
  isPresetsOpen.value = false
}

function onKeydown(event) {
  if (event.key === 'Escape' && isPresetsOpen.value) {
    closePresets()
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))

watch(isPresetsOpen, async (open) => {
  await nextTick()
  if (open) {
    drawerClose.value?.focus()
  } else {
    drawerToggle.value?.focus()
  }
})

function applyPreset(preset) {
  if (isRunning.value) {
    return
  }
  config.value = {
    workSeconds: String(preset.workSeconds),
    restSeconds: String(preset.restSeconds),
    rounds: String(preset.rounds),
  }
  isPresetsOpen.value = false
  setMessage(`Загружен таймер «${preset.name}»`)
}

function removePreset(id) {
  remove(id)
}

function handleSave({ name, config: rawConfig }) {
  if (!validation.value.valid) {
    setMessage('Исправьте параметры перед сохранением', 'error')
    return
  }

  const result = save({ name, config: rawConfig })

  if (result.ok) {
    setMessage(`Сохранено: «${result.record.name}»`)
    return
  }

  if (result.error === 'NAME_EXISTS') {
    const confirmed = window.confirm(
      `Таймер «${result.existing.name}» уже существует. Перезаписать его?`,
    )
    if (!confirmed) {
      setMessage('Сохранение отменено')
      return
    }

    const overwritten = save({ name, config: rawConfig, overwrite: true })
    if (overwritten.ok) {
      setMessage(`Обновлено: «${overwritten.record.name}»`)
    } else {
      setMessage('Не удалось сохранить таймер', 'error')
    }
    return
  }

  if (result.error === 'EMPTY_NAME') {
    setMessage('Введите название таймера', 'error')
  } else {
    setMessage('Не удалось сохранить: проверьте параметры', 'error')
  }
}
</script>

<template>
  <main class="app" :class="phaseClass">
    <header class="app__header">
      <h1>Таймер тренировки</h1>
      <span class="app__hint">Подход · отдых · повторы</span>
      <button
        ref="drawerToggle"
        type="button"
        class="drawer-toggle"
        aria-controls="presets-panel"
        :aria-expanded="isPresetsOpen"
        @click="togglePresets"
      >
        Сохранённые
        <span class="drawer-toggle__count">{{ presets.length }}</span>
      </button>
    </header>

    <TimerDisplay
      :status="status"
      :phase="phase"
      :round="round"
      :total-rounds="totalRounds"
      :remaining-seconds="remainingSeconds"
    />

    <div class="actions">
      <button
        v-if="!isRunning"
        type="button"
        class="btn btn--primary"
        :disabled="!validation.valid"
        @click="startTimer"
      >
        {{ status === 'finished' ? 'Запустить снова' : 'Запуск' }}
      </button>
      <button v-else type="button" class="btn btn--danger" @click="stopTimer">Остановить</button>

      <button v-if="status === 'finished'" type="button" class="btn btn--ghost" @click="stopTimer">
        Сбросить
      </button>

      <p class="actions__message" :class="`actions__message--${messageTone}`" aria-live="polite">
        {{ message }}
      </p>
    </div>

    <div class="layout">
      <TimerForm
        :config="config"
        :errors="validation.errors"
        :disabled="isRunning"
        @update:config="updateConfig"
        @save="handleSave"
      />
    </div>
  </main>

  <div v-if="isPresetsOpen" class="drawer-backdrop" @click="closePresets"></div>

  <aside
    id="presets-panel"
    class="drawer"
    :class="{ 'drawer--open': isPresetsOpen }"
    :aria-hidden="!isPresetsOpen"
    :inert="!isPresetsOpen"
    aria-labelledby="presets-title"
  >
    <header class="drawer__header">
      <h2 id="presets-title" class="drawer__title">Сохранённые таймеры</h2>
      <button ref="drawerClose" type="button" class="btn btn--ghost drawer__close" @click="closePresets">
        Закрыть
      </button>
    </header>
    <div class="drawer__body">
      <PresetList
        :presets="presets"
        :disabled="isRunning"
        @select="applyPreset"
        @remove="removePreset"
      />
    </div>
  </aside>
</template>
