import nextVitals from 'eslint-config-next/core-web-vitals';

const config = [
  ...nextVitals,
  {
    rules: {
      'no-console': 'warn',
      'no-unused-vars': 'warn',
      '@next/next/no-img-element': 'off',
    },
    ignores: ['node_modules/**', '.next/**', 'out/**'],
  },
];

export default config;