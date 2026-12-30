import base from './.oxlintrc.json' with { type: 'json' };
import typed from './.oxlint-type-aware.json' with { type: 'json' };
import { lintPolicy } from './eslint.config.mjs';
import { oxlintPolicy } from './infrastructure/checks/lint-rule-ownership.mjs';
import { testHonestyOverrides } from './infrastructure/checks/test-honesty/policy.mjs';

const publicSiteOverrides = [
  {
    files: ['apps/site/src/**/*.{js,ts,astro}'],
    env: { browser: true },
    globals: { Astro: 'readonly' },
  },
  {
    // The site's packages aren't installed where this runs, so Astro's types
    // are missing here. `astro check` has them and checks this file.
    files: ['apps/site/src/content.config.ts'],
    rules: {
      'typescript/no-unsafe-assignment': 'off',
      'typescript/no-unsafe-call': 'off',
    },
  },
];

const config = {
  extends: [{ ...base, extends: [typed] }],
  options: base.options,
  jsPlugins: [
    {
      name: 'legacy',
      specifier: './infrastructure/checks/oxlint-legacy-rules.mjs',
    },
    { name: 'vitest-js', specifier: '@vitest/eslint-plugin' },
    {
      name: 'test-honesty',
      specifier: './infrastructure/checks/test-honesty/plugin.mjs',
    },
  ],
  overrides: [
    ...oxlintPolicy(lintPolicy),
    ...testHonestyOverrides(''),
    ...publicSiteOverrides,
  ],
};

export default config;
