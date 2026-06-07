import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const framesDir = path.join(root, "artifacts", "demo-frames");
await mkdir(framesDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

try {
  await page.goto("http://127.0.0.1:4173", { waitUntil: "networkidle" });
  await page.screenshot({ path: path.join(framesDir, "frame-01.png") });

  await page.getByRole("button", { name: /Restaurant Ordering/i }).click();
  await page.locator("#manualInput").fill("I want order pasta and a glass of water please.");
  await page.locator("#sendButton").click();
  await page.screenshot({ path: path.join(framesDir, "frame-02.png") });

  await page.getByRole("button", { name: /Business Meeting/i }).click();
  await page.locator("#manualInput").fill("I think we can finish the launch plan this Friday.");
  await page.locator("#sendButton").click();
  await page.getByRole("button", { name: "生成本次总结" }).click();
  await page.screenshot({ path: path.join(framesDir, "frame-03.png") });

  await page.locator("#correctionMode").selectOption("instant");
  await page.screenshot({ path: path.join(framesDir, "frame-04.png") });
} finally {
  await browser.close();
}
