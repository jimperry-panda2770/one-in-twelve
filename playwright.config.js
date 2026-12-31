'use strict';
// Real-browser tests, in Chromium: the engine inside Chrome and Edge, and the only one our apps support.
// Run with: npm run test:browser
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'tests/browser',
  testMatch: '*.spec.js',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0, // a test that only passes sometimes is a problem to fix, not to hide
  timeout: 45_000,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }], ['github']] : [['list']],
  use: { trace: 'retain-on-failure', locale: 'en-US', timezoneId: 'America/New_York' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } } // a phone's size, with touch
  ]
});
