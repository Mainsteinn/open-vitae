import { emptyCV, uid, type CV, type CvLang } from "./types";

/**
 * Reads a CV from a PDF (for example a LinkedIn profile export) or a Word
 * file, entirely in the browser, and makes a best guess at its structure.
 * The user always checks the result.
 */

const COLUMN_BREAK = "\f";

interface Line {
  text: string;
  size: number;
}

/* ---------------- text extraction ---------------- */

async function pdfLines(file: File): Promise<Line[]> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const out: Line[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const width = page.getViewport({ scale: 1 }).width;
    const tc = await page.getTextContent();
    type Item = { x: number; y: number; w: number; s: number; t: string };
    const items: Item[] = [];
    for (const it of tc.items) {
      if (!("str" in it) || !it.str.trim()) continue;
      const [a, , , d, x, y] = it.transform as number[];
      items.push({ x, y, w: it.width, s: Math.hypot(a, d) / Math.SQRT2 || Math.abs(d), t: it.str });
    }
    // Two-column layouts (LinkedIn has a sidebar): find a vertical gutter that
    // no text run crosses, and read the left column first.
    let gutter = 0;
    let bestScore = 0;
    for (let T = width * 0.15; T < width * 0.6; T += 2) {
      if (items.some((c) => c.x < T - 1 && c.x + c.w > T + 1)) continue;
      const l = items.filter((c) => c.x + c.w <= T).length;
      const score = Math.min(l, items.length - l);
      if (score > bestScore) [gutter, bestScore] = [T, score];
    }
    const columns = bestScore >= 4 ? [items.filter((c) => c.x + c.w <= gutter), items.filter((c) => c.x + c.w > gutter)] : [items];

    // Group each column into lines: same baseline; a wide gap becomes a tab
    // (for example between a job title and its right-aligned dates).
    type Chunk = { x: number; y: number; end: number; s: number; t: string };
    const ordered: Chunk[] = [];
    for (const col of columns) {
      col.sort((p, q) => q.y - p.y || p.x - q.x);
      const chunks: Chunk[] = [];
      for (const it of col) {
        const c = chunks.find((c) => Math.abs(c.y - it.y) < it.s * 0.4 && it.x >= c.x);
        if (c) {
          const gap = it.x - c.end;
          c.t += (gap > it.s * 2 ? "\t" : gap > it.s * 0.15 && !c.t.endsWith(" ") ? " " : "") + it.t;
          c.end = it.x + it.w;
          c.s = Math.max(c.s, it.s);
        } else chunks.push({ x: it.x, y: it.y, end: it.x + it.w, s: it.s, t: it.t });
      }
      ordered.push(...chunks);
      if (columns.length > 1) ordered.push({ x: 0, y: 0, end: 0, s: 0, t: COLUMN_BREAK });
    }
    for (const c of ordered) out.push(c.t === COLUMN_BREAK ? { text: COLUMN_BREAK, size: 0 } : { text: c.t.replace(/[ \u00a0]+/g, " ").replace(/\s*\t\s*/g, "\t").trim(), size: Math.round(c.s * 10) / 10 });
  }
  return out.filter((l) => l.text && !/^page \d+ of \d+$/i.test(l.text) && !/^sayfa \d+/i.test(l.text));
}

async function docxLines(file: File): Promise<Line[]> {
  const mammoth = (await import("mammoth/mammoth.browser.js")).default as {
    extractRawText(o: { arrayBuffer: ArrayBuffer }): Promise<{ value: string }>;
  };
  const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return value
    .split(/\n+/)
    .map((t) => t.replace(/[ \u00a0]+/g, " ").replace(/\s*\t\s*/g, "\t").trim())
    .filter(Boolean)
    .map((text) => ({ text, size: 0 }));
}

/* ---------------- structure guessing ---------------- */

const HEADS: Record<string, string[]> = {
  summary: ["summary", "about", "about me", "profile", "professional summary", "objective", "özet", "hakkımda", "profil", "kariyer hedefi", "özgeçmiş özeti"],
  experience: [
    "experience",
    "work experience",
    "professional experience",
    "employment",
    "employment history",
    "work history",
    "deneyim",
    "iş deneyimi",
    "iş deneyimleri",
    "iş tecrübesi",
    "tecrübe",
    "profesyonel deneyim",
  ],
  education: ["education", "eğitim", "eğitim bilgileri", "öğrenim"],
  skills: ["skills", "top skills", "technical skills", "core competencies", "competencies", "yetenekler", "beceriler", "yetkinlikler", "teknik beceriler", "öne çıkan yetenekler"],
  languages: ["languages", "diller", "yabancı dil", "yabancı diller"],
  certifications: ["certifications", "licenses & certifications", "licenses and certifications", "certificates", "sertifikalar", "sertifikalar ve lisanslar"],
  projects: ["projects", "projeler"],
  contact: ["contact", "iletişim", "iletişim bilgileri"],
  other: ["honors-awards", "honors & awards", "awards", "publications", "volunteer experience", "ödüller", "yayınlar", "gönüllülük", "referanslar", "references", "interests", "ilgi alanları", "hobiler"],
};

/** Lower-case that works for both "EXPERIENCE" and "İŞ DENEYİMİ". */
const lowerEN = (s: string) => s.toLowerCase().replace(/\u0307/g, "");
const lowerTR = (s: string) => s.toLocaleLowerCase("tr");

function headingOf(text: string): string | null {
  const raw = text.replace(/[:：]$/, "").trim();
  if (raw.length > 40) return null;
  const forms = [lowerEN(raw), lowerTR(raw)];
  for (const [k, list] of Object.entries(HEADS)) if (forms.some((f) => list.includes(f))) return k;
  return null;
}

const MONTHS: Record<string, number> = {};
[
  ["january", "jan", "ocak", "oca"],
  ["february", "feb", "şubat", "şub"],
  ["march", "mar", "mart"],
  ["april", "apr", "nisan", "nis"],
  ["may", "mayıs"],
  ["june", "jun", "haziran", "haz"],
  ["july", "jul", "temmuz", "tem"],
  ["august", "aug", "ağustos", "ağu"],
  ["september", "sep", "sept", "eylül", "eyl"],
  ["october", "oct", "ekim", "eki"],
  ["november", "nov", "kasım", "kas"],
  ["december", "dec", "aralık", "ara"],
].forEach((names, i) => names.forEach((n) => (MONTHS[n] = i + 1)));

const MONTH_RE = Object.keys(MONTHS)
  .sort((a, b) => b.length - a.length)
  .join("|");
const DATE = `(?:(?:${MONTH_RE})\\.?\\s+\\d{4}|\\d{1,2}[./]\\d{4}|\\d{4})`;
const NOW = "present|current|now|today|halen|günümüz|devam ediyor|hâlâ|şimdi";
const RANGE = new RegExp(`(${DATE})\\s*(?:[-–—]|to|until|\\s-\\s)\\s*(${DATE}|${NOW})`, "iu");

function toMonth(s: string): string {
  const t = lowerEN(s).replace(/\./g, " ").trim();
  let m = /^(\p{L}+)\s+(\d{4})$/u.exec(t);
  if (m && !MONTHS[m[1]]) m = /^(\p{L}+)\s+(\d{4})$/u.exec(lowerTR(s).replace(/\./g, " ").trim());
  if (m && MONTHS[m[1]]) return `${m[2]}-${String(MONTHS[m[1]]).padStart(2, "0")}`;
  m = /^(\d{1,2})[ /](\d{4})$/.exec(t.replace(/\s+/, " "));
  if (m) return `${m[2]}-${m[1].padStart(2, "0")}`;
  m = /^(\d{4})$/.exec(t);
  return m ? m[1] : s.trim();
}

function parseRange(text: string) {
  const m = RANGE.exec(text);
  if (!m) return null;
  const current = new RegExp(`^(${NOW})$`, "iu").test(m[2].trim());
  return {
    start: toMonth(m[1]),
    end: current ? "" : toMonth(m[2]),
    current,
    rest: (text.slice(0, m.index) + text.slice(m.index + m[0].length))
      .replace(/\(\s*\d+\s*(years?|yrs?|months?|mos?|yıl|ay)[^)]*\)/giu, "")
      .replace(/[·|,(]\s*$/, "")
      .replace(/^\s*[·|,)]/, "")
      .trim(),
  };
}

const BULLET = /^[•·▪●◦\-–*]\s*/;
const isBulletish = (t: string) => BULLET.test(t) || t.length > 90 || /[.!]$/.test(t);

interface Entry {
  head: string[];
  start: string;
  end: string;
  current: boolean;
  body: string[];
}

/** Splits a section into entries around its date ranges. */
function entries(lines: string[]): Entry[] {
  const dateIdx = lines.map((l, i) => (parseRange(l) ? i : -1)).filter((i) => i >= 0);
  const out: Entry[] = [];
  const headStart: number[] = dateIdx.map((d, k) => {
    const prevBodyStart = k === 0 ? 0 : dateIdx[k - 1] + 1;
    let s = d;
    while (s > prevBodyStart && d - s < 2 && !isBulletish(lines[s - 1])) s--;
    return s;
  });
  dateIdx.forEach((d, k) => {
    const r = parseRange(lines[d])!;
    const head = lines.slice(headStart[k], d);
    if (r.rest) head.push(r.rest);
    const bodyEnd = k + 1 < dateIdx.length ? headStart[k + 1] : lines.length;
    out.push({ head, start: r.start, end: r.end, current: r.current, body: lines.slice(d + 1, bodyEnd) });
  });
  return out;
}

const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const PHONE = /(\+?\d[\d\s().-]{7,}\d)/;
const LINKEDIN = /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[\w%-]+/i;
const URL_RE = /(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+\.[a-z]{2,}(?:\/[\w./%-]*)?/i;

export function structure(all: Line[], lang: CvLang): CV {
  const cv = emptyCV();
  cv.settings.lang = lang;
  const text = all.map((l) => l.text).join("\n");
  cv.personal.email = EMAIL.exec(text)?.[0] ?? "";
  cv.personal.linkedin = LINKEDIN.exec(text)?.[0].replace(/^https?:\/\/(www\.)?/, "") ?? "";
  const phoneLine = all.find((l) => PHONE.test(l.text) && !RANGE.test(l.text) && l.text.replace(/\D/g, "").length >= 9);
  cv.personal.phone = phoneLine ? PHONE.exec(phoneLine.text)![1].trim() : "";

  // Split into sections.
  const sections: Record<string, string[]> = { top: [] };
  let cur = "top";
  for (const l of all) {
    if (l.text === COLUMN_BREAK) {
      cur = "top";
      continue;
    }
    const h = headingOf(l.text);
    if (h) {
      cur = h === "other" ? `other:${l.text.replace(/[:：]$/, "")}` : h;
      sections[cur] ??= [];
      continue;
    }
    (sections[cur] ??= []).push(l.text);
  }

  // Name: the largest text near the top, or the first name-like line.
  const nameLike = (t: string) => /^[\p{Lu}][\p{L}'.-]+(\s+[\p{L}'.-]+){1,3}$/u.test(t) && !EMAIL.test(t) && !headingOf(t);
  const sized = all.filter((l) => l.size > 0 && nameLike(l.text));
  const name = sized.length ? sized.reduce((a, b) => (b.size > a.size ? b : a)) : all.find((l) => nameLike(l.text));
  cv.personal.fullName = name?.text ?? "";
  if (name) {
    const i = all.indexOf(name);
    const next = all[i + 1]?.text ?? "";
    if (next && next.length < 90 && !EMAIL.test(next) && !PHONE.test(next) && !headingOf(next)) cv.personal.title = next;
    const loc = all.slice(i + 1, i + 5).find((l) => /^[\p{L} .'-]+,\s*[\p{L} .'-]+$/u.test(l.text) && l.text !== cv.personal.title);
    if (loc) cv.personal.location = loc.text;
  }
  const site = [...(sections.contact ?? []), ...sections.top]
    .flatMap((t) => t.split(/\s+[·|•]\s+|\s+/))
    .filter((w) => !w.includes("@") && !/linkedin/i.test(w))
    .map((w) => URL_RE.exec(w)?.[0])
    .find((u) => u && /\.[a-z]{2,}/i.test(u) && !/^\d/.test(u));
  if (site) cv.personal.website = site.replace(/^https?:\/\/(www\.)?/, "");

  const clean = (t: string) => t.replace(BULLET, "").trim();
  cv.summary = (sections.summary ?? []).join(" ").replace(/\s+/g, " ").trim();

  cv.experience = entries(sections.experience ?? []).map((e) => {
    let role = "";
    let company = "";
    if (e.head.length >= 2) {
      // LinkedIn order: company, then title.
      company = e.head[0];
      role = e.head[1];
    } else if (e.head.length === 1) {
      const m = /^(.+?)\s+(?:at|@|-|–|—|,|\|)\s+(.+)$/.exec(e.head[0]);
      if (m) [role, company] = [m[1], m[2]];
      else role = e.head[0];
    }
    let body = e.body;
    let location = "";
    // "Role  date" on one line, then "Company  Place" on the next.
    if (e.head.length === 1 && body[0] && !BULLET.test(body[0]) && body[0].length < 80 && !/[.!]$/.test(body[0]) && (body.length === 1 || BULLET.test(body[1]) || body[0].includes("\t"))) {
      const [co, pl] = body[0].split("\t");
      role = e.head[0].split("\t")[0];
      company = co;
      location = pl ?? "";
      body = body.slice(1);
    }
    if (!location && body[0] && body[0].length < 50 && !isBulletish(body[0]) && /,|türkiye|turkey|germany|remote|uzaktan/i.test(body[0])) {
      location = body[0];
      body = body.slice(1);
    }
    return { id: uid(), role, company, location, start: e.start, end: e.end, current: e.current, bullets: mergeBullets(body).join("\n") };
  });

  cv.education = entries(sections.education ?? []).map((e) => {
    if (e.head.length === 1 && e.body[0] && !BULLET.test(e.body[0]) && e.body[0].length < 80 && !/[.!]$/.test(e.body[0])) {
      const [school, place] = e.body[0].split("\t");
      return { id: uid(), degree: e.head[0].split("\t")[0], school, location: place ?? "", start: e.start, end: e.end, details: mergeBullets(e.body.slice(1)).join("\n") };
    }
    return {
      id: uid(),
      school: e.head[0] ?? "",
      degree: e.head.slice(1).join(", ").replace(/\(\s*\)/g, "").replace(/^[·,\s]+|[·,\s]+$/g, ""),
      location: "",
      start: e.start,
      end: e.end,
      details: mergeBullets(e.body).join("\n"),
    };
  });
  // Education entries without dates (school + degree lines only).
  if (!cv.education.length && sections.education?.length) {
    const l = sections.education;
    for (let i = 0; i < l.length; i += 2) cv.education.push({ id: uid(), school: l[i], degree: l[i + 1] ?? "", location: "", start: "", end: "", details: "" });
  }

  const loose: string[] = [];
  for (const t of sections.skills ?? []) {
    const m = /^([^:]{2,40}):\s*(.+)$/.exec(clean(t));
    const list = (m ? m[2] : clean(t)).split(/\s*[,;•·|\t]\s*/).filter((x) => x && x.length < 50);
    if (m) cv.skills.push({ id: uid(), name: m[1], items: list.join(", ") });
    else loose.push(...list);
  }
  if (loose.length) cv.skills.push({ id: uid(), name: "", items: loose.join(", ") });

  cv.languages = (sections.languages ?? []).map((t) => {
    const m = /^(.+?)\s*[(:\-–]\s*([^)]+)\)?$/.exec(clean(t));
    return { id: uid(), name: m ? m[1] : clean(t), level: m ? m[2] : "" };
  });
  cv.certifications = (sections.certifications ?? []).map((t) => ({ id: uid(), name: clean(t), issuer: "", date: "" }));
  cv.projects = (sections.projects ?? []).filter((t) => !isBulletish(t)).map((t) => ({ id: uid(), name: clean(t), link: "", date: "", bullets: "" }));
  cv.custom = Object.entries(sections)
    .filter(([k, v]) => k.startsWith("other:") && v.length)
    .map(([k, v]) => ({ id: uid(), title: k.slice(6), entries: [{ id: uid(), title: "", subtitle: "", date: "", bullets: mergeBullets(v).join("\n") }] }));
  return JSON.parse(JSON.stringify(cv).replace(/\\t/g, " ")) as CV;
}

/** Joins wrapped lines back into bullet points. */
function mergeBullets(lines: string[]): string[] {
  const out: string[] = [];
  for (const raw of lines) {
    const isNew = BULLET.test(raw) || !out.length || /[.!:;]$/.test(out[out.length - 1]);
    const t = raw.replace(BULLET, "").trim();
    if (!t) continue;
    if (isNew) out.push(t);
    else out[out.length - 1] += ` ${t}`;
  }
  return out;
}

export async function importFile(file: File, lang: CvLang): Promise<CV> {
  const name = file.name.toLowerCase();
  const lines = name.endsWith(".pdf") || file.type === "application/pdf" ? await pdfLines(file) : await docxLines(file);
  if (!lines.length) throw new Error("empty");
  const detected: CvLang = /[ğışçöü]/i.test(lines.map((l) => l.text).join(" ")) ? "tr" : lang;
  return structure(lines, detected);
}
