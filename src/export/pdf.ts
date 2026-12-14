import { saveBlob } from "../native";
import { jsPDF } from "jspdf";
import type { Paper } from "../types";
import { PAPER } from "../layout/density";

/**
 * Vector PDF export. It redraws the preview pages as they are laid out in the
 * browser: every line of text is placed where the browser put it, in the same
 * embedded font, so the PDF matches the preview and its text stays selectable
 * and searchable (important for applicant tracking systems).
 */

const FAMILIES = ["Carlito", "Caladea", "Arimo"];
const STYLES: Record<string, string> = {
  normal: "400Regular",
  italic: "400Regular_Italic",
  bold: "700Bold",
  bolditalic: "700Bold_Italic",
};

const fontCache = new Map<string, string>();

function toBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

async function registerFonts(doc: jsPDF) {
  await Promise.all(
    FAMILIES.flatMap((fam) =>
      Object.entries(STYLES).map(async ([style, file]) => {
        const name = `${fam}-${file}.ttf`;
        if (!fontCache.has(name)) {
          const res = await fetch(`/fonts/${name}`);
          if (!res.ok) throw new Error(`Font ${name} could not be loaded`);
          fontCache.set(name, toBase64(await res.arrayBuffer()));
        }
        doc.addFileToVFS(name, fontCache.get(name)!);
        doc.addFont(name, fam, style);
      }),
    ),
  );
}

function parseColor(c: string): [number, number, number, number] | null {
  const m = /rgba?\(([^)]+)\)/.exec(c);
  if (!m) return null;
  const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
  const a = p.length > 3 ? p[3] : 1;
  if (a === 0) return null;
  return [p[0], p[1], p[2], a];
}

const ascentCache = new Map<string, number>();
let ctx: CanvasRenderingContext2D | null = null;
function ascentRatio(fontCss: string): number {
  let v = ascentCache.get(fontCss);
  if (v === undefined) {
    ctx ??= document.createElement("canvas").getContext("2d");
    ctx!.font = fontCss;
    const m = ctx!.measureText("Hg");
    const asc = m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent;
    const desc = m.fontBoundingBoxDescent ?? m.actualBoundingBoxDescent;
    v = asc / (asc + desc);
    ascentCache.set(fontCss, v);
  }
  return v;
}

function family(cs: CSSStyleDeclaration): string {
  const first = cs.fontFamily.split(",")[0].replace(/["']/g, "").trim();
  return FAMILIES.includes(first) ? first : "Arimo";
}

function fontStyle(cs: CSSStyleDeclaration): string {
  const bold = parseInt(cs.fontWeight, 10) >= 600;
  const italic = cs.fontStyle === "italic" || cs.fontStyle.startsWith("oblique");
  return bold && italic ? "bolditalic" : bold ? "bold" : italic ? "italic" : "normal";
}

function transformText(s: string, cs: CSSStyleDeclaration, lang: string): string {
  switch (cs.textTransform) {
    case "uppercase":
      return s.toLocaleUpperCase(lang);
    case "lowercase":
      return s.toLocaleLowerCase(lang);
    default:
      return s;
  }
}

export async function exportPdf(pages: HTMLElement[], paper: Paper, filename: string, author: string, title: string) {
  const P = PAPER[paper];
  const doc = new jsPDF({ unit: "pt", format: [P.ptW, P.ptH], compress: true });
  await registerFonts(doc);
  doc.setProperties({ title, author, creator: "Open Vitae" });
  doc.setLanguage((pages[0]?.getAttribute("lang") === "tr" ? "tr-TR" : "en-US") as Parameters<typeof doc.setLanguage>[0]);
  doc.setDisplayMode("fullwidth", "continuous");

  pages.forEach((page, idx) => {
    if (idx > 0) doc.addPage([P.ptW, P.ptH]);
    const pr = page.getBoundingClientRect();
    const f = P.ptW / pr.width; // screen px (after preview scaling) -> pt
    const k = P.ptW / P.w; // CSS px (before scaling) -> pt
    const X = (x: number) => (x - pr.left) * f;
    const Y = (y: number) => (y - pr.top) * f;
    const lang = page.getAttribute("lang") || "en";
    const range = document.createRange();

    const drawText = (node: Text) => {
      const el = node.parentElement!;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden") return;
      const color = parseColor(cs.color) ?? [0, 0, 0, 1];
      const fam = family(cs);
      const sty = fontStyle(cs);
      const sizePx = parseFloat(cs.fontSize);
      const ls = cs.letterSpacing === "normal" ? 0 : parseFloat(cs.letterSpacing) || 0;
      const asc = ascentRatio(`${cs.fontStyle} ${cs.fontWeight} ${sizePx}px "${fam}"`);
      const link = el.closest("a")?.getAttribute("href") ?? null;
      const data = node.data;

      type Line = { top: number; left: number; right: number; h: number; text: string };
      let line: Line | null = null;
      const flush = () => {
        if (!line) return;
        const text = line.text.replace(/\s+$/, "");
        if (text && line.top - pr.top < pr.height) {
          const baseline = line.top + line.h * asc;
          doc.setFont(fam, sty);
          doc.setFontSize(sizePx * k);
          doc.setTextColor(color[0], color[1], color[2]);
          doc.text(transformText(text, cs, lang), X(line.left), Y(baseline), { charSpace: ls * k });
          if (link) doc.link(X(line.left), Y(line.top), (line.right - line.left) * f, line.h * f, { url: link });
        }
        line = null;
      };
      for (let i = 0; i < data.length; i++) {
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const rects = range.getClientRects();
        if (!rects.length) continue;
        const r = rects[rects.length - 1];
        const ch = data[i];
        const space = /\s/.test(ch);
        if (line && Math.abs(r.top - line.top) > r.height / 2) flush();
        if (!line) {
          if (space || r.width === 0) continue;
          line = { top: r.top, left: r.left, right: r.right, h: r.height, text: "" };
        }
        line.text += space ? " " : ch;
        if (!space) line.right = r.right;
      }
      flush();
    };

    const walk = (el: Element) => {
      const cs = getComputedStyle(el);
      if (cs.display === "none") return;
      const r = el.getBoundingClientRect();
      if (r.top - pr.top >= pr.height) return;
      if (el !== page) {
        const bg = parseColor(cs.backgroundColor);
        if (bg && r.width > 0 && r.height > 0) {
          doc.setFillColor(bg[0], bg[1], bg[2]);
          const rad = parseFloat(cs.borderTopLeftRadius) || 0;
          if (rad > 0) doc.roundedRect(X(r.left), Y(r.top), r.width * f, r.height * f, rad * k, rad * k, "F");
          else doc.rect(X(r.left), Y(r.top), r.width * f, r.height * f, "F");
        }
        const sides = [
          ["Top", r.left, r.top, r.width, null],
          ["Bottom", r.left, null, r.width, null],
          ["Left", r.left, r.top, null, r.height],
          ["Right", null, r.top, null, r.height],
        ] as const;
        for (const [side] of sides) {
          const w = parseFloat(cs.getPropertyValue(`border-${side.toLowerCase()}-width`)) || 0;
          const st = cs.getPropertyValue(`border-${side.toLowerCase()}-style`);
          const col = parseColor(cs.getPropertyValue(`border-${side.toLowerCase()}-color`));
          if (!w || st === "none" || !col) continue;
          const s = pr.width / P.w; // preview scale
          const bw = w * s;
          doc.setFillColor(col[0], col[1], col[2]);
          if (side === "Top") doc.rect(X(r.left), Y(r.top), r.width * f, bw * f, "F");
          if (side === "Bottom") doc.rect(X(r.left), Y(r.bottom - bw), r.width * f, bw * f, "F");
          if (side === "Left") doc.rect(X(r.left), Y(r.top), bw * f, r.height * f, "F");
          if (side === "Right") doc.rect(X(r.right - bw), Y(r.top), bw * f, r.height * f, "F");
        }
        if (el instanceof HTMLImageElement && el.src.startsWith("data:image/")) {
          const fmt = el.src.startsWith("data:image/png") ? "PNG" : "JPEG";
          doc.addImage(el.src, fmt, X(r.left), Y(r.top), r.width * f, r.height * f);
        }
      }
      for (const child of Array.from(el.childNodes)) {
        if (child.nodeType === Node.TEXT_NODE) drawText(child as Text);
        else if (child.nodeType === Node.ELEMENT_NODE) walk(child as Element);
      }
    };
    walk(page);
  });

  await saveBlob(doc.output("blob"), filename);
}
