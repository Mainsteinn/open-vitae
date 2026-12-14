// Copies the built website (dist/) into the Android app, which serves it from inside the APK.
import { cpSync, existsSync, rmSync } from "node:fs";
import { basename } from "node:path";

const out = "android/app/src/main/assets/www";
if (!existsSync("dist/index.html")) throw new Error("Run npm run build first");
rmSync(out, { recursive: true, force: true });
// Web-only files: server headers and the offline cache the app does not need.
const skip = new Set(["_headers", "sw.js"]);
cpSync("dist", out, { recursive: true, filter: (p) => !skip.has(basename(p)) });
console.log(`Copied dist/ to ${out}`);
