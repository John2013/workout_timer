<script setup>
import { computed } from 'vue'

const props = defineProps({
  status: { type: String, default: 'idle' },
  phase: { type: String, default: null },
  round: { type: Number, default: 0 },
  totalRounds: { type: Number, default: 0 },
  remainingSeconds: { type: Number, default: 0 },
})

const phaseLabel = computed(() => {
  if (props.status === 'idle') {
    return 'Готов к старту'
  }
  if (props.phase === 'prepare') {
    return 'Подготовка'
  }
  if (props.phase === 'work') {
    return 'Подход'
  }
  if (props.phase === 'rest') {
    return 'Отдых'
  }
  return 'Цикл завершён'
})

const roundLabel = computed(() => {
  if (props.totalRounds < 1) {
    return ''
  }
  const current = Math.min(Math.max(props.round, 1), props.totalRounds)
  return `Подход ${current} из ${props.totalRounds}`
})

const timeText = computed(() => formatTime(props.remainingSeconds))
const showTimer = computed(() => props.status !== 'idle')

function formatTime(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(safe / 60)
  const seconds = String(safe % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}
</script>

<template>
  <section class="display">
    <p class="display__phase">{{ phaseLabel }}</p>
    <p v-if="roundLabel" class="display__round">{{ roundLabel }}</p>
    <p v-if="showTimer" class="display__time">{{ timeText }}</p>
    <p v-else class="display__prompt">Задайте параметры и нажмите «Запуск»</p>
  </section>
</template>
