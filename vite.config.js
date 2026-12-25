import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // GitHub Pages: https://<owner>.github.io/MonsterCards/
  base: '/MonsterCards/',
  plugins: [react()],
  test: { include: ['tests/unit/**/*.test.js'] },
});
