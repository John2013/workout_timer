import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  // Relative asset URLs let the build work from any GitHub Pages subpath.
  base: './',
  plugins: [vue()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
  },
})
