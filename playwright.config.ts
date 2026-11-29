import { defineConfig } from '@playwright/test';

// Two ways a reader sees the site: served over HTTP (GitHub Pages / local server)
// and opened straight from disk (file://). Tests pick URLs per project.
export default defineConfig({
  testDir: 'tests',
  reporter: 'line',
  projects: [
    { name: 'unit', testDir: 'tests/unit' },
    { name: 'http', testIgnore: /unit\//, use: { baseURL: 'http://localhost:4321', browserName: 'chromium' } },
    { name: 'file', testMatch: /offline\.spec\.ts/, use: { browserName: 'chromium' } },
  ],
  webServer: {
    command: 'python3 -m http.server 4321 --directory _site',
    url: 'http://localhost:4321',
    reuseExistingServer: !process.env.CI,
  },
});
