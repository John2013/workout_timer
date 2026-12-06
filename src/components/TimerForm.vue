<script setup>
import { ref } from 'vue'
import { LIMITS } from '../lib/config.js'

const props = defineProps({
  config: { type: Object, required: true },
  errors: { type: Object, default: () => ({}) },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:config', 'save'])

const FIELDS = [
  { key: 'workSeconds', label: 'Подход', unit: 'сек', min: LIMITS.minSeconds, max: LIMITS.maxSeconds },
  { key: 'restSeconds', label: 'Отдых', unit: 'сек', min: LIMITS.minSeconds, max: LIMITS.maxSeconds },
  { key: 'rounds', label: 'Повторения', unit: 'раз', min: LIMITS.minRounds, max: LIMITS.maxRounds },
]

const name = ref('')
const nameError = ref('')

function updateField(key, event) {
  emit('update:config', { ...props.config, [key]: event.target.value })
}

function save() {
  const trimmed = name.value.trim()
  if (!trimmed) {
    nameError.value = 'Введите название таймера'
    return
  }
  nameError.value = ''
  emit('save', { name: trimmed, config: props.config })
}

function clearNameError() {
  nameError.value = ''
}
</script>

<template>
  <section class="panel form" aria-labelledby="timer-form-title">
    <h2 id="timer-form-title" class="panel__title">Параметры цикла</h2>

    <div class="form__fields">
      <div v-for="field in FIELDS" :key="field.key" class="field">
        <label class="field__label" :for="`field-${field.key}`">
          {{ field.label }}
        </label>
        <div class="field__control">
          <input
            :id="`field-${field.key}`"
            class="field__input"
            :class="{ 'field__input--invalid': errors[field.key] }"
            :value="config[field.key]"
            :disabled="disabled"
            type="number"
            :min="field.min"
            :max="field.max"
            step="1"
            autocomplete="off"
            :aria-invalid="Boolean(errors[field.key])"
            :aria-describedby="errors[field.key] ? `error-${field.key}` : undefined"
            @input="updateField(field.key, $event)"
          />
          <span class="field__unit">{{ field.unit }}</span>
        </div>
        <p v-if="errors[field.key]" :id="`error-${field.key}`" class="field__error">
          {{ errors[field.key] }}
        </p>
      </div>
    </div>

    <div class="form__save">
      <label class="field__label" for="preset-name">Название для сохранения</label>
      <div class="form__save-row">
        <input
          id="preset-name"
          v-model="name"
          class="field__input field__input--name"
          :class="{ 'field__input--invalid': nameError }"
          :disabled="disabled"
          type="text"
          autocomplete="off"
          placeholder="Например, утренняя зарядка"
          maxlength="60"
          :aria-invalid="Boolean(nameError)"
          :aria-describedby="nameError ? 'preset-name-error' : undefined"
          @input="clearNameError"
          @keyup.enter="save"
        />
        <button type="button" class="btn btn--ghost" :disabled="disabled" @click="save">
          Сохранить
        </button>
      </div>
      <p v-if="nameError" id="preset-name-error" class="field__error">{{ nameError }}</p>
    </div>
  </section>
</template>
