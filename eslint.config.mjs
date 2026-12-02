// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt({
  ignores: [
    '.output/**',
    '.nuxt/**',
    '.aws-sam/**',
    'coverage/**',
    'playwright-report/**',
    'test-results/**',
    'infrastructure/**',
    'docs/**',
    'extensions/**',
    'deferred/**',
  ],
})
