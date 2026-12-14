/**
 * The Android app runs this same page from files inside the APK and has no internet
 * permission. It gives the page a small bridge (window.OpenVitaeApp) for the two things a
 * WebView cannot do by itself: save a file to Downloads and open the share sheet.
 */
interface Bridge {
  saveFile(name: string, mime: string, base64: string): boolean;
  share(text: string): void;
}

const bridge = (window as unknown as { OpenVitaeApp?: Bridge }).OpenVitaeApp;

export const inApp = !!bridge;

/** Share links always point at the public site, so they open anywhere. */
export const PUBLIC_URL = "https://open-vitae.pages.dev/";

/** The signed APK of the latest GitHub release, under a name that never changes. */
export const APK_URL = "https://github.com/Mainsteinn/open-vitae/releases/latest/download/open-vitae.apk";

function toBase64(bytes: Uint8Array) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export async function saveBlob(blob: Blob, filename: string) {
  if (bridge) {
    const ok = bridge.saveFile(filename, blob.type || "application/octet-stream", toBase64(new Uint8Array(await blob.arrayBuffer())));
    if (!ok) throw new Error("save failed");
    return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** Opens the share sheet in the app; returns false on the web. */
export function shareNative(text: string) {
  if (!bridge) return false;
  bridge.share(text);
  return true;
}
