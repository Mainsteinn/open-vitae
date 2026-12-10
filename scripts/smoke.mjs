// Smoke test: loads the sample CV in every template and exports PDF and Word.
// Usage: start `npx vite preview --port 4173`, then `node scripts/smoke.mjs [outdir]`.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { mkdirSync } from "node:fs";

const out = process.argv[2] || "/tmp/ovtest";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.goto("http://localhost:4173/");
await page.getByRole("button", { name: "Load sample" }).click();
await page.getByRole("button", { name: /Design/ }).click();
for (const t of ["Classic", "Modern", "ATS Minimal"]) {
  await page.getByRole("radio", { name: new RegExp(t) }).click();
  await page.waitForTimeout(600);
  const info = await page.locator(".viewer-bar").innerText();
  console.log(t, "|", info.replace(/\n/g, " "));
  await page.screenshot({ path: `${out}/${t.split(" ")[0].toLowerCase()}.png` });
  for (const [btn, ext] of [["Download PDF", "pdf"], ["Download Word (.docx)", "docx"]]) {
    const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 30000 }), page.getByRole("button", { name: btn }).click()]);
    await dl.saveAs(`${out}/${t.split(" ")[0].toLowerCase()}.${ext}`);
  }
}
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "no page errors");
await browser.close();
