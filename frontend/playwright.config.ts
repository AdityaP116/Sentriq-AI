import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  use: {
    baseURL: "http://127.0.0.1:3110",
    channel: "msedge",
    headless: true,
  },
  webServer: {
    command: "node node_modules/next/dist/bin/next start -p 3110 -H 127.0.0.1",
    port: 3110,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
