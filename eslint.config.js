import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

// Vitest injects these as globals (vitest config `globals: true`).
const vitestGlobals = {
  describe: 'readonly',
  it: 'readonly',
  test: 'readonly',
  expect: 'readonly',
  vi: 'readonly',
  beforeAll: 'readonly',
  afterAll: 'readonly',
  beforeEach: 'readonly',
  afterEach: 'readonly',
}

export default defineConfig([
  // `legacy-source` is throwaway old-repo code (gitignored) — not ours to lint.
  globalIgnores(['dist', 'legacy-source']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      // Charter §2 "small, single-responsibility units" — prevent the 1300-line-page
      // regrowth that made the old codebase unworkable. Tune thresholds deliberately.
      'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 80, skipBlankLines: true, skipComments: true }],
      complexity: ['error', 12],
      // Charter §4 "no any escape hatches".
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  // TWO LEAGUES, ONE SITE (DECISIONS 2026-12-22). The Empire dynasty league lives in src/empire and
  // scripts/empire; FFU is everything else. They look alike (standings, drafts, members) but their
  // rules and data are different, so neither side may reach into the other: a shared calculation
  // would quietly apply one league's rules to the other's games. Breaking this fails lint, and CI.
  {
    // FFU → Empire: only the section's two entry points (its routes, its menu).
    files: ['**/*.{ts,tsx}'],
    ignores: ['src/empire/**', 'scripts/empire/**'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          regex: '^(?!@/empire/(EmpireApp|nav)$).*(^|/)empire(/|$)',
          message: 'FFU code may not import the Empire section: only @/empire/EmpireApp (App.tsx) and @/empire/nav (nav.ts).',
        }],
      }],
    },
  },
  {
    // Empire → FFU: nothing. Empire imports @/empire/* and npm packages, never ffu-web's own code.
    files: ['src/empire/**/*.{ts,tsx}', 'scripts/empire/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          { regex: '^@/(?!empire/)', message: 'Empire code may not import FFU code: use @/empire/... only.' },
          { regex: '^\\.\\./', message: 'Use @/empire/... instead of ../ so an import can never climb out of the section.' },
        ],
      }],
    },
  },
  {
    // Tests use injected globals and are allowed to be longer / more nested.
    files: ['**/*.{test,spec}.{ts,tsx}', 'src/test/**/*.{ts,tsx}', 'src/empire/test/**/*.{ts,tsx}'],
    languageOptions: {
      globals: vitestGlobals,
    },
    rules: {
      'max-lines-per-function': 'off',
      'max-lines': 'off',
    },
  },
])
