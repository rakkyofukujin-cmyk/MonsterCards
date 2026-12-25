import { defineConfig } from '@playwright/test';

const url = 'http://localhost:4173/MonsterCards/';

export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: { baseURL: url },
  projects: [
    { name: 'mobile-375', use: { viewport: { width: 375, height: 812 }, hasTouch: true } },
    { name: 'pc-1000', use: { viewport: { width: 1000, height: 800 } } },
  ],
  // 公開するものと同じビルド結果に対してテストする
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url,
    reuseExistingServer: false,
  },
});
