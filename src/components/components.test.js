import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import App from '../App.vue'
import TimerDisplay from './TimerDisplay.vue'
import TimerForm from './TimerForm.vue'
import PresetList from './PresetList.vue'

function render(component, props = {}) {
  return renderToString(createSSRApp({ render: () => h(component, props) }))
}

describe('TimerDisplay', () => {
  it('shows the work phase, round number and large time in M:SS', async () => {
    const html = await render(TimerDisplay, {
      status: 'running',
      phase: 'work',
      round: 3,
      totalRounds: 5,
      remainingSeconds: 9,
    })

    expect(html).toContain('Подход')
    expect(html).toContain('Подход 3 из 5')
    expect(html).toContain('0:09')
  })

  it('shows the preparation phase before the first set', async () => {
    const html = await render(TimerDisplay, {
      status: 'running',
      phase: 'prepare',
      round: 1,
      totalRounds: 5,
      remainingSeconds: 3,
    })

    expect(html).toContain('Подготовка')
    expect(html).toContain('Подход 1 из 5')
    expect(html).toContain('0:03')
  })

  it('shows the rest phase', async () => {
    const html = await render(TimerDisplay, {
      status: 'running',
      phase: 'rest',
      round: 2,
      totalRounds: 3,
      remainingSeconds: 20,
    })

    expect(html).toContain('Отдых')
    expect(html).toContain('0:20')
  })

  it('shows the completion state', async () => {
    const html = await render(TimerDisplay, {
      status: 'finished',
      phase: 'finished',
      round: 3,
      totalRounds: 3,
      remainingSeconds: 0,
    })

    expect(html).toContain('Цикл завершён')
    expect(html).toContain('0:00')
  })

  it('shows a prompt while idle', async () => {
    const html = await render(TimerDisplay)

    expect(html).toContain('Готов к старту')
    expect(html).toContain('Задайте параметры')
  })
})

describe('TimerForm', () => {
  it('renders the three parameter fields', async () => {
    const html = await render(TimerForm, {
      config: { workSeconds: '40', restSeconds: '20', rounds: '5' },
    })

    expect(html).toContain('Подход')
    expect(html).toContain('Отдых')
    expect(html).toContain('Повторения')
    expect(html).toContain('value="40"')
    expect(html).toContain('value="20"')
    expect(html).toContain('value="5"')
    expect(html).toContain('type="number"')
    expect(html).toContain('min="1"')
    expect(html).toContain('step="1"')
  })

  it('renders validation errors and disables inputs', async () => {
    const html = await render(TimerForm, {
      config: { workSeconds: '0', restSeconds: '20', rounds: '5' },
      errors: { workSeconds: 'Длительность подхода: допустимо от 1 до 3600' },
      disabled: true,
    })

    expect(html).toContain('допустимо от 1 до 3600')
    expect(html).toContain('disabled')
    expect(html).toContain('aria-invalid="true"')
  })
})

describe('PresetList', () => {
  it('shows an empty state', async () => {
    const html = await render(PresetList, { presets: [] })

    expect(html).toContain('Пока ничего не сохранено')
  })

  it('lists a saved timer with its parameters', async () => {
    const html = await render(PresetList, {
      presets: [
        {
          id: 'p1',
          name: 'Утренняя зарядка',
          workSeconds: 40,
          restSeconds: 20,
          rounds: 5,
          updatedAt: 1,
        },
      ],
    })

    expect(html).toContain('Утренняя зарядка')
    expect(html).toContain('40 с подход')
    expect(html).toContain('20 с отдых')
    expect(html).toContain('5 повтор.')
  })
})

describe('App', () => {
  it('renders the idle screen with a start button', async () => {
    const html = await render(App)

    expect(html).toContain('app--idle')
    expect(html).toContain('Готов к старту')
    expect(html).toContain('Запуск')
    expect(html).toContain('Сохранённые таймеры')
  })

  it('renders the presets drawer closed by default', async () => {
    const html = await render(App)

    expect(html).toContain('id="presets-panel"')
    expect(html).toContain('aria-expanded="false"')
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('inert')
    expect(html).not.toContain('drawer--open')
  })
})
