// Copies the template fonts from npm packages into public/fonts.
// The same TTF files are used by the browser preview, the PDF export and
// (by metric-compatible name) the Word export, so all three lay out alike.
import { copyFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const out = "public/fonts";
mkdirSync(out, { recursive: true });
const families = {
  carlito: "Carlito", // metric-compatible with Calibri
  caladea: "Caladea", // metric-compatible with Cambria
  arimo: "Arimo", // metric-compatible with Arial
};
const styles = ["400Regular", "400Regular_Italic", "700Bold", "700Bold_Italic"];
for (const [pkg, name] of Object.entries(families)) {
  for (const s of styles) {
    const src = join("node_modules/@expo-google-fonts", pkg, s, `${name}_${s}.ttf`);
    if (!existsSync(src)) throw new Error(`missing font ${src}`);
    copyFileSync(src, join(out, `${name}-${s}.ttf`));
  }
  copyFileSync(join("node_modules/@expo-google-fonts", pkg, "LICENSE_FONT"), join(out, `${name}-OFL.txt`));
}
console.log("fonts copied");
