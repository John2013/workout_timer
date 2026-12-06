<script setup>
defineProps({
  presets: { type: Array, default: () => [] },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['select', 'remove'])

function describe(preset) {
  return `${preset.workSeconds} с подход · ${preset.restSeconds} с отдых · ${preset.rounds} повтор.`
}
</script>

<template>
  <section class="panel presets" aria-labelledby="presets-title">
    <h2 id="presets-title" class="panel__title">Сохранённые таймеры</h2>

    <p v-if="!presets.length" class="presets__empty">Пока ничего не сохранено</p>

    <ul v-else class="presets__list">
      <li v-for="preset in presets" :key="preset.id" class="presets__item">
        <button
          type="button"
          class="presets__load"
          :disabled="disabled"
          @click="emit('select', preset)"
        >
          <span class="presets__name">{{ preset.name }}</span>
          <span class="presets__meta">{{ describe(preset) }}</span>
        </button>
        <button
          type="button"
          class="presets__remove"
          :aria-label="`Удалить таймер ${preset.name}`"
          @click="emit('remove', preset.id)"
        >
          Удалить
        </button>
      </li>
    </ul>
  </section>
</template>
