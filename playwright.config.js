import { defineConfig } from '@playwright/test';

/**
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  testDir: './tests',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  
  /* Reporter to use. Generates an HTML report but won't auto-open it every time */
  reporter: [['list'], ['html', { open: 'never' }]],
  
  /* Shared settings for all the projects below. */
  use: {
    /* Collect trace when retrying the failed test. */
    trace: 'on-first-retry',
  },

  /* * NOTE: The 'projects' array (Chromium, Firefox, WebKit) has been REMOVED.
   * Electron tests launch their own custom Chromium binary via the _electron module,
   * so standard browser projects will just cause tests to fail or run duplicate web tests.
   */
});