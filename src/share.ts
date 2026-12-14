import type { CV } from "./types";
import { normalize } from "./store";
import { inApp, PUBLIC_URL } from "./native";

/**
 * Share links carry the CV inside the URL fragment (after #), compressed.
 * The fragment is never sent to the server, so nothing is stored anywhere.
 * The photo is left out to keep links short.
 */
const PREFIX = "#cv=";
export const MAX_LINK = 16000;

function b64url(bytes: Uint8Array) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function unb64url(s: string) {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Blob([data as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

export async function shareLink(cv: CV): Promise<string> {
  const slim: CV = { ...cv, personal: { ...cv.personal, photo: "" }, job: "" };
  const packed = await pipe(new TextEncoder().encode(JSON.stringify(slim)), new CompressionStream("deflate-raw"));
  const base = inApp ? PUBLIC_URL : `${location.origin}${location.pathname}`;
  return `${base}${PREFIX}${b64url(packed)}`;
}

export async function readShared(): Promise<CV | null> {
  if (!location.hash.startsWith(PREFIX)) return null;
  try {
    const raw = await pipe(unb64url(location.hash.slice(PREFIX.length)), new DecompressionStream("deflate-raw"));
    return normalize(JSON.parse(new TextDecoder().decode(raw)));
  } catch {
    return null;
  }
}

export function clearHash() {
  history.replaceState(null, "", location.pathname + location.search);
}
