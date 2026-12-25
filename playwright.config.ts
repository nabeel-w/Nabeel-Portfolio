import { defineConfig, devices } from "@playwright/test";

const port = 3210;
// Any Chromium browser will do: CHROME_PATH="/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" pnpm test:e2e
const browser = process.env.CHROME_PATH ? { launchOptions: { executablePath: process.env.CHROME_PATH } } : { channel: "chrome" };

/** Runs against the production build: `pnpm build` first, then `pnpm test:e2e`. Uses an installed browser, nothing is downloaded. */
export default defineConfig({
  testDir: "e2e",
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  projects: [
    { name: "computer", use: { ...devices["Desktop Chrome"], ...browser } },
    { name: "phone", use: { ...devices["Pixel 7"], ...browser } },
  ],
  webServer: { command: `pnpm start -p ${port}`, port, reuseExistingServer: false },
});
