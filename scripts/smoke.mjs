// Smoke test: loads the sample CV, exports every template as PDF and Word,
// exports a cover letter, re-imports an exported PDF and opens a share link.
// Usage: start `npx vite preview --port 4173`, then `node scripts/smoke.mjs [outdir]`.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");

const out = process.argv[2] || "/tmp/ovtest";
const base = process.env.BASE || "http://localhost:4173/";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true, locale: "en-US" });
await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("dialog", (d) => d.accept());

const more = async (name) => {
  await page.locator("summary", { hasText: "More" }).click();
  await page.getByRole("menuitem", { name }).click();
};
const save = async (btn, file) => {
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 30000 }), page.getByRole("button", { name: btn, exact: true }).click()]);
  await dl.saveAs(`${out}/${file}`);
};

await page.goto(base);
await page.getByRole("button", { name: "EN", exact: true }).click();
await more("Load sample");
await page.getByRole("button", { name: /Design/ }).click();
for (const t of ["Classic", "Modern", "ATS Minimal", "Academic", "Executive", "Europass style"]) {
  await page.getByRole("radio", { name: new RegExp(`^${t}`) }).click();
  await page.waitForTimeout(500);
  const info = await page.locator(".viewer-bar").innerText();
  const id = t.split(" ")[0].toLowerCase();
  console.log(t, "|", info.replace(/\n/g, " "));
  await page.screenshot({ path: `${out}/${id}.png` });
  await save("PDF", `${id}.pdf`);
  await save("Word", `${id}.docx`);
}

// Quality and job match
await page.getByRole("button", { name: /Check/ }).first().click();
await page.locator("textarea").first().fill("We are hiring a Senior Frontend Engineer with React, TypeScript and GraphQL experience. Kubernetes and GraphQL are a plus. Accessibility matters.");
await page.waitForTimeout(300);
console.log("check |", (await page.locator(".match-line").innerText()), "| score", await page.locator(".score").first().innerText());
await page.screenshot({ path: `${out}/check.png`, fullPage: false });

// Cover letter
await page.getByRole("tab", { name: "Cover letter" }).click();
await page.getByRole("button", { name: "Start from a draft" }).click();
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/letter.png` });
await save("PDF", "letter.pdf");
await save("Word", "letter.docx");
await page.getByRole("tab", { name: "CV", exact: true }).click();

// Share link round trip
await more("Share link");
await page.waitForTimeout(300);
const link = await page.evaluate(() => navigator.clipboard.readText());
console.log("share link length", link.length);
const p2 = await ctx.newPage();
p2.on("pageerror", (e) => errors.push("p2: " + e.message));
await p2.goto(link);
await p2.waitForTimeout(800);
console.log("shared banner:", await p2.locator(".banner").first().innerText().catch(() => "none"));
await p2.close();

// Import the exported classic PDF back
const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.locator("label", { hasText: "Import" }).click()]);
await chooser.setFiles(`${out}/classic.pdf`);
await page.waitForTimeout(2500);
console.log("import:", await page.locator(".banner, .alert").first().innerText().catch(() => "none"));
console.log("imported name:", await page.locator("#doc-pick option:checked").innerText());
await page.getByRole("button", { name: /Personal/ }).click();
await page.screenshot({ path: `${out}/imported.png` });

console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "no page errors");
await browser.close();
