import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { inApp } from "./native";
import "./styles.css";
import "./cv.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// The Android app serves every file from the APK itself, so it needs no offline cache.
if ("serviceWorker" in navigator && import.meta.env.PROD && !inApp) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
