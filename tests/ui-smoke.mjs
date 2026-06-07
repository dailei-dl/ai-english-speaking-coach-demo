import { chromium } from "playwright";

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1366, height: 860 } });

try {
  await page.goto("http://127.0.0.1:4173", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Restaurant Ordering/i }).click();
  await page.locator("#manualInput").fill("I want order pasta and a glass of water please.");
  await page.locator("#sendButton").click();
  await page.getByRole("button", { name: "生成本次总结" }).click();

  await page.waitForSelector(".overall-score strong");
  const title = await page.locator("#scenarioTitle").innerText();
  const feedback = await page.locator("#feedbackList").innerText();
  const summary = await page.locator("#summaryPanel").innerText();
  const score = Number(await page.locator(".overall-score strong").innerText());

  if (title !== "Restaurant Ordering") throw new Error(`Unexpected title: ${title}`);
  if (!feedback.includes("I'd like to order")) throw new Error(`Missing correction feedback: ${feedback}`);
  if (!summary.includes("Overall") || !Number.isFinite(score)) throw new Error(`Invalid summary: ${summary}`);
} finally {
  await browser.close();
}
