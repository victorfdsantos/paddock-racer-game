import { defineConfig } from '@playwright/test';

const PORT = Number(process.env.QA_PORT || 4173);
const baseURL = `http://127.0.0.1:${PORT}`;

// Viewport de celular em paisagem (semelhante a iPhone 17 / Xiaomi).
// Populacao do service worker e feita pelo proprio jogo, se existir.
export default defineConfig({
  testDir: './specs',
  outputDir: './test-results',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 40_000,
  expect: { timeout: 8_000 },
  reporter: [
    ['list'],
    ['json', { outputFile: './test-results/resultado.json' }]
  ],
  use: {
    baseURL,
    browserName: 'chromium',
    headless: true,
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 1,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    colorScheme: 'dark',
    trace: 'off',
    video: 'off',
    screenshot: 'only-on-failure'
  },
  webServer: {
    command: 'node tools/static-server.mjs',
    url: `${baseURL}/__qa_health`,
    reuseExistingServer: true,
    timeout: 20_000
  }
});
