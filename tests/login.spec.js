// tests/login.spec.js
require('dotenv').config();
const { test, expect, _electron: electron } = require('@playwright/test');

test.describe.serial('TRACE Electron App Testing', () => {
  let electronApp;
  let window;

  // Before the tests run, launch the Electron app
  test.beforeAll(async () => {
    const launchEnv = { ...process.env };
    delete launchEnv.ELECTRON_RUN_AS_NODE;
    electronApp = await electron.launch({ args: ['main.js'], env: launchEnv }); // <-- Change to your main file if different
    
    // Wait for the first window (the UI) to load
    window = await electronApp.firstWindow();
  });

  // After the tests finish, close the app
  test.afterAll(async () => {
    if (electronApp) await electronApp.close();
  });

  test('App should launch successfully', async () => {
    // Check if the window is defined
    expect(window).toBeDefined();
    
    // Check the title of the window with auto-retrying expectation
    await expect(window).toHaveTitle('TRACE - Login'); 
  });

  test('User Login Flow', async () => {
    test.setTimeout(60000); // Increased timeout for demo delays

    // 1. Wait for the login fields to appear
    await window.waitForSelector('input[type="email"]');
    await new Promise(r => setTimeout(r, 1000)); // Demo delay
    
    // 2. Fill in the credentials from .env
    const testEmail = process.env.TEST_USER_EMAIL;
    const testPassword = process.env.TEST_USER_PASSWORD;
    expect(testEmail, 'TEST_USER_EMAIL must be set in .env').toBeTruthy();
    expect(testPassword, 'TEST_USER_PASSWORD must be set in .env').toBeTruthy();

    await window.locator('input[type="email"]').fill(testEmail);
    await window.locator('input[type="password"]').fill(testPassword);
    await new Promise(r => setTimeout(r, 1000)); // Demo delay
    
    // 3. Click the login button
    await window.locator('button:has-text("Login")').click();

    // 4. Verify successful redirection (e.g., waiting for the dashboard to load)
    const welcomeHeader = window.locator('#welcomeHeader');
    await expect(welcomeHeader).toBeVisible({ timeout: 15000 });
    await new Promise(r => setTimeout(r, 1500)); // Demo delay

    // Take a screenshot of the successful login
    await window.screenshot({ path: 'test-results/login-success.png' });
  });

  test('Practice Lab Base Code', async () => {
    test.setTimeout(60000);

    // 5. Navigate to Practice Lab (Free Coding Area)
    await window.locator('#nav-prac').click();
    await expect(window.locator('#view-practice')).toBeVisible();
    await new Promise(r => setTimeout(r, 1500)); // Demo delay

    // 6. Click the Run button to execute the default base code
    await window.locator('i[title="Run"]').click();

    // 7. Verify the output is shown in the terminal
    const terminal = window.locator('#term-practice');
    await expect(terminal).toContainText('Output', { timeout: 15000 });
    
    // Attach screenshot to HTML report as proof of success
    const executionScreenshot = await window.screenshot({ path: 'test-results/execution-success.png' });
    await test.info().attach('Code Execution Result', { body: executionScreenshot, contentType: 'image/png' });
    
    await new Promise(r => setTimeout(r, 3000)); // Demo delay to show the final output
  });
});