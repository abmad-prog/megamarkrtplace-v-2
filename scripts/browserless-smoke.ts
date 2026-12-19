/**
 * Smoke workflow: runs the project's only Playwright workflow against a
 * Browserless managed browser instead of a local Chromium.
 *
 *   bun run browserless:smoke
 *
 * Requires BROWSERLESS_TOKEN in the environment (.env.local locally).
 */
import { chromium } from "playwright-core";

const BROWSERLESS_ENDPOINT = "wss://production-sfo.browserless.io";
const TARGET_URL = "https://example.com/";

function readToken(): string {
  const token = process.env["BROWSERLESS_TOKEN"];
  if (token === undefined || token.trim() === "") {
    throw new Error(
      "BROWSERLESS_TOKEN is not set. Add it to .env.local (see README) and run again.",
    );
  }
  return token;
}

async function main(): Promise<void> {
  const token = readToken();
  const browser = await chromium.connectOverCDP(
    `${BROWSERLESS_ENDPOINT}?token=${encodeURIComponent(token)}`,
  );

  try {
    const context = browser.contexts()[0];
    if (context === undefined) {
      throw new Error("Browserless returned no browser context.");
    }

    const page = await context.newPage();
    await page.goto(TARGET_URL, { waitUntil: "domcontentloaded" });
    const title = await page.title();
    process.stdout.write(`Browserless answered: ${TARGET_URL} -> "${title}"\n`);
  } finally {
    await browser.close();
  }
}

await main();
