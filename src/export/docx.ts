import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  ImageRun,
  LevelFormat,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TabStopType,
  TextRun,
  VerticalAlign,
  WidthType,
  type ParagraphChild,
} from "docx";
import { sectionOrder, type CV, type TemplateId } from "../types";
import { HEADINGS, fmtMonth, fmtRange } from "../i18n";
import { LEVELS } from "../layout/density";
import { tint } from "../layout/Preview";
import { SIDE_SECTIONS, SIDEBAR_TEMPLATES, SEP, clean, contactItems, href, items, lines } from "../templates/blocks";

/**
 * Word export. Word lays out its own pages, so this builds a real, editable
 * document from the data: proper paragraphs, bullet lists and tab-aligned
 * dates. Fonts are the Office fonts the preview fonts are metric-compatible
 * with (Cambria / Calibri / Arial), so line breaks come out alike.
 */

const hex = (c: string) => c.replace("#", "").toUpperCase();
const TWIP_PER_MM = 1440 / 25.4;
const FONT: Record<TemplateId, string> = {
  classic: "Cambria",
  academic: "Cambria",
  modern: "Calibri",
  executive: "Calibri",
  ats: "Arial",
  europass: "Arial",
};
type HeadStyle = "two" | "ats" | "left";
const HEAD: Record<TemplateId, HeadStyle> = { classic: "two", modern: "two", executive: "two", ats: "ats", academic: "left", europass: "left" };

type RunOpts = Partial<{ bold: boolean; italics: boolean; color: string; size: number; caps: boolean; spacing: number }>;

function download(blob: Blob, filename: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export async function exportDocx(cv: CV, level: number, filename: string, kind: "cv" | "letter" = "cv") {
  const { template: tpl, lang: L, accent, paper } = cv.settings;
  const H = HEADINGS[L];
  const d = LEVELS[level];
  const font = FONT[tpl];
  const style = HEAD[tpl];
  const acc = tpl === "ats" ? "000000" : hex(accent);
  const body = Math.round(d.fs * 2); // half-points
  const sp = (px: number) => Math.round(px * d.g * 15); // CSS px -> twips
  const page = paper === "a4" ? { w: 11906, h: 16838 } : { w: 12240, h: 15840 };
  const margin = Math.round((tpl === "modern" ? 12 : 13) * d.m * TWIP_PER_MM);
  const contentW = page.w - 2 * margin;
  const sidebar = SIDEBAR_TEMPLATES.includes(tpl);
  const sideW = Math.round(contentW * 0.31);
  const mainW = sidebar ? contentW - sideW - 600 : contentW;
  const LC = Math.round(mainW * 0.21) + 200; // left date column
  const muted = tpl === "ats" ? "000000" : "4A4F5A";
  const p = cv.personal;

  const run = (text: string, o: RunOpts = {}) =>
    new TextRun({ text, font, size: o.size ?? body, bold: o.bold, italics: o.italics, color: o.color, allCaps: o.caps, characterSpacing: o.spacing });
  const link = (text: string, url: string, o: RunOpts = {}) => new ExternalHyperlink({ link: url, children: [run(text, o)] });
  const spacer = () => new Paragraph({ spacing: { after: sp(6) }, children: [] });
  const indentLeft = style === "left" ? { left: LC } : undefined;

  const sectionTitle = (text: string) => {
    const caps = { bold: true, color: acc, caps: true, size: Math.round(body * 1.05) };
    if (tpl === "executive")
      return new Paragraph({
        keepNext: true,
        spacing: { before: sp(10), after: sp(6) },
        border: { left: { style: BorderStyle.SINGLE, size: 24, color: acc, space: 6 } },
        children: [run(text, { ...caps, size: Math.round(body * 1.12) })],
      });
    if (tpl === "academic")
      return new Paragraph({ keepNext: true, spacing: { before: sp(12), after: sp(6) }, children: [run(text, { ...caps, size: Math.round(body * 0.98), spacing: 28 })] });
    return new Paragraph({
      keepNext: true,
      spacing: { before: sp(8), after: sp(6) },
      border: { bottom: { style: BorderStyle.SINGLE, size: tpl === "modern" ? 12 : 6, color: acc, space: 1 } },
      children: [run(text, { ...caps, spacing: tpl === "ats" || tpl === "europass" ? 0 : tpl === "modern" ? 25 : 19 })],
    });
  };

  const bullet = (text: string, last: boolean) =>
    new Paragraph({
      numbering: { reference: style === "left" ? "cv-bullets-left" : "cv-bullets", level: 0 },
      spacing: { before: sp(1.5), after: last ? sp(9) : 0 },
      children: [run(text)],
    });

  const para = (text: string, after = 5) => new Paragraph({ indent: indentLeft, spacing: { after: sp(after) }, children: [run(text)] });

  interface Head {
    primary: string;
    secondary: string;
    place: string;
    date: string;
    link?: string;
  }
  /** One entry: head line(s) and bullets. */
  const entry = (o: Head, bullets: string[], width: number): Paragraph[] => {
    const has = bullets.length > 0;
    const tabs = [{ type: TabStopType.RIGHT, position: width }];
    const out: Paragraph[] = [];
    if (style === "ats") {
      const left = [o.primary, o.secondary, o.place].filter(Boolean).join(" | ");
      out.push(
        new Paragraph({ keepNext: has, tabStops: tabs, spacing: { before: sp(2) }, children: [run(left, { bold: true }), ...(o.date ? [run(`\t${o.date}`)] : [])] }),
      );
    } else if (style === "left") {
      const sub = [o.primary ? o.secondary : "", o.place].filter(Boolean).join(", ");
      const kids: ParagraphChild[] = [
        run(o.date, { color: tpl === "europass" ? acc : muted, size: tpl === "europass" ? Math.round(body * 0.92) : body }),
        run("\t"),
        run(o.primary || o.secondary, { bold: true }),
      ];
      if (sub) kids.push(run(`, ${sub}`, { italics: tpl === "academic", color: muted }));
      if (o.link) kids.push(run(" · ", { color: muted }), link(o.link, href(o.link, "web"), { color: muted }));
      out.push(
        new Paragraph({
          keepNext: has,
          tabStops: [{ type: TabStopType.LEFT, position: LC }],
          indent: { left: LC, hanging: LC },
          spacing: { before: sp(2) },
          children: kids,
        }),
      );
    } else {
      const dateRun = o.date ? [run(`\t${o.date}`, tpl === "executive" ? { color: acc, bold: true } : { color: muted })] : [];
      out.push(new Paragraph({ keepNext: true, tabStops: tabs, spacing: { before: sp(2) }, children: [run(o.primary || o.secondary, { bold: true }), ...dateRun] }));
      const second = o.primary ? o.secondary : "";
      if (second || o.place || o.link) {
        const kids: ParagraphChild[] = [];
        const it = tpl === "classic";
        if (second) kids.push(run(second, { italics: it, color: muted }));
        if (o.link) {
          if (second) kids.push(run(" · ", { color: muted }));
          kids.push(link(o.link, href(o.link, "web"), { color: muted }));
        }
        if (o.place) kids.push(run(`\t${o.place}`, { italics: it, color: muted }));
        out.push(new Paragraph({ keepNext: has, tabStops: tabs, children: kids }));
      }
    }
    out.push(...bullets.map((t, i) => bullet(t, i === bullets.length - 1)));
    if (!has) out.push(spacer());
    return out;
  };

  /* ---------- sections ---------- */
  const sections: Record<string, (w: number) => Paragraph[]> = {
    summary: () => (cv.summary.trim() ? [sectionTitle(tpl === "modern" ? H.profile : H.summary), ...lines(cv.summary).map((t) => para(t))] : []),
    experience: (w) => {
      const list = cv.experience.filter((e) => e.role.trim() || e.company.trim());
      return list.length
        ? [
            sectionTitle(H.experience),
            ...list.flatMap((e) =>
              entry({ primary: clean(e.role), secondary: clean(e.company), place: clean(e.location), date: fmtRange(e.start, e.end, e.current, L) }, lines(e.bullets), w),
            ),
          ]
        : [];
    },
    education: (w) => {
      const list = cv.education.filter((e) => e.degree.trim() || e.school.trim());
      return list.length
        ? [
            sectionTitle(H.education),
            ...list.flatMap((e) =>
              entry({ primary: clean(e.degree), secondary: clean(e.school), place: clean(e.location), date: fmtRange(e.start, e.end, false, L) }, lines(e.details), w),
            ),
          ]
        : [];
    },
    projects: (w) => {
      const list = cv.projects.filter((x) => x.name.trim());
      return list.length
        ? [
            sectionTitle(H.projects),
            ...list.flatMap((x) =>
              entry(
                {
                  primary: clean(x.name),
                  secondary: style === "ats" ? clean(x.link) : "",
                  link: style === "ats" ? undefined : clean(x.link) || undefined,
                  place: "",
                  date: fmtMonth(x.date, L),
                },
                lines(x.bullets),
                w,
              ),
            ),
          ]
        : [];
    },
    skills: () => {
      const list = cv.skills.filter((s) => s.items.trim());
      return list.length
        ? [
            sectionTitle(H.skills),
            ...list.map(
              (s, i) =>
                new Paragraph({
                  indent: indentLeft,
                  spacing: { after: i === list.length - 1 ? sp(9) : sp(2) },
                  children: [...(s.name.trim() ? [run(`${clean(s.name)}: `, { bold: true })] : []), run(items(s.items).join(", "))],
                }),
            ),
          ]
        : [];
    },
    languages: () => {
      const list = cv.languages.filter((l) => l.name.trim());
      return list.length
        ? [
            sectionTitle(H.languages),
            new Paragraph({
              indent: indentLeft,
              spacing: { after: sp(9) },
              children: list.flatMap((l, i) => [
                ...(i > 0 ? [run(", ")] : []),
                run(clean(l.name), { bold: true }),
                ...(l.level.trim() ? [run(` (${clean(l.level)})`)] : []),
              ]),
            }),
          ]
        : [];
    },
    certifications: (w) => {
      const list = cv.certifications.filter((c) => c.name.trim());
      if (!list.length) return [];
      if (style === "left")
        return [sectionTitle(H.certifications), ...list.flatMap((c) => entry({ primary: clean(c.name), secondary: clean(c.issuer), place: "", date: fmtMonth(c.date, L) }, [], w))];
      return [
        sectionTitle(H.certifications),
        ...list.map(
          (c, i) =>
            new Paragraph({
              tabStops: [{ type: TabStopType.RIGHT, position: w }],
              spacing: { after: i === list.length - 1 ? sp(9) : sp(2) },
              children: [
                run(clean(c.name), { bold: true }),
                ...(c.issuer.trim() ? [run(`, ${clean(c.issuer)}`)] : []),
                ...(c.date.trim() ? [run(`\t${fmtMonth(c.date, L)}`, { color: muted })] : []),
              ],
            }),
        ),
      ];
    },
  };
  const custom = (id: string, w: number): Paragraph[] => {
    const sec = cv.custom.find((c) => c.id === id);
    if (!sec || !sec.title.trim()) return [];
    const list = sec.entries.filter((e) => e.title.trim() || e.bullets.trim());
    if (!list.length) return [];
    return [
      sectionTitle(clean(sec.title)),
      ...list.flatMap((e) =>
        e.title.trim()
          ? entry({ primary: clean(e.title), secondary: clean(e.subtitle), place: "", date: fmtMonth(e.date, L) }, lines(e.bullets), w)
          : lines(e.bullets).map((t) => para(t)),
      ),
    ];
  };
  const section = (k: string, w: number) => (k.startsWith("custom:") ? custom(k.slice(7), w) : sections[k]?.(w) ?? []);
  const order = sectionOrder(cv).filter((k) => !cv.settings.hidden.includes(k));

  /* ---------- header ---------- */
  const name = clean(p.fullName) || H.yourName;
  const contacts = contactItems(cv);
  const headerParas = (withContact: boolean, onAccent = false): Paragraph[] => {
    const centered = tpl === "classic";
    const align = centered ? AlignmentType.CENTER : AlignmentType.LEFT;
    const nameColor = onAccent ? "FFFFFF" : tpl === "modern" || tpl === "europass" ? acc : tpl === "ats" ? "000000" : "15171C";
    const nameSize = { classic: 2.35, modern: 2.6, ats: 2, academic: 2.2, executive: 2.5, europass: 1.9 }[tpl];
    const sub = onAccent ? "FFFFFF" : muted;
    const out = [new Paragraph({ alignment: align, children: [run(name, { bold: true, size: Math.round(body * nameSize), color: nameColor })] })];
    if (p.title.trim())
      out.push(
        new Paragraph({
          alignment: align,
          spacing: { before: sp(2) },
          children: [
            run(clean(p.title), {
              color: onAccent ? "FFFFFF" : tpl === "classic" ? acc : tpl === "ats" ? "000000" : "4A515E",
              italics: tpl === "academic",
              size: Math.round(body * 1.15),
            }),
          ],
        }),
      );
    if (withContact && contacts.length) {
      const sz = Math.round(body * 0.93);
      out.push(
        new Paragraph({
          alignment: align,
          spacing: { before: sp(4) },
          children: contacts.flatMap((c, i) => [
            ...(i > 0 ? [run(SEP[tpl], { color: sub, size: sz })] : []),
            c.link ? link(c.text, c.link, { color: sub, size: sz }) : run(c.text, { color: sub, size: sz }),
          ]),
        }),
      );
    }
    return out;
  };
  const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const noBorders = { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none };

  const headerBlock = (withContact: boolean): (Paragraph | Table)[] => {
    if (tpl === "executive") {
      return [
        new Table({
          layout: TableLayoutType.FIXED,
          width: { size: contentW, type: WidthType.DXA },
          columnWidths: [contentW],
          borders: noBorders,
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  width: { size: contentW, type: WidthType.DXA },
                  shading: { type: ShadingType.CLEAR, color: "auto", fill: acc },
                  margins: { top: 260, bottom: 260, left: 320, right: 320 },
                  borders: noBorders,
                  children: headerParas(withContact, true),
                }),
              ],
            }),
          ],
        }),
        spacer(),
      ];
    }
    const out: Paragraph[] = headerParas(withContact);
    if (tpl === "academic") out.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "1E2026", space: 4 } }, children: [] }));
    out.push(spacer());
    return out;
  };

  /* ---------- sidebar (Modern) ---------- */
  const sideSize = Math.round(body * 0.93);
  const sideRun = (t: string, o: RunOpts = {}) => run(t, { ...o, size: sideSize });
  const sideTitle = (t: string) =>
    new Paragraph({ keepNext: true, spacing: { before: sp(6), after: sp(6) }, children: [run(t, { bold: true, color: acc, caps: true, size: sideSize, spacing: 25 })] });
  const sidebarParas = (withSections: boolean): Paragraph[] => {
    const side: Paragraph[] = [];
    if (p.photo && cv.settings.showPhoto && p.photo.startsWith("data:image/png")) {
      const bin = atob(p.photo.split(",")[1]);
      const data = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      const px = Math.round((sideW / 15) * 0.72 * 0.9);
      side.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: sp(12) }, children: [new ImageRun({ type: "png", data, transformation: { width: px, height: px } })] }));
    }
    if (contacts.length) {
      side.push(sideTitle(H.contact));
      contacts.forEach((c, i) =>
        side.push(
          new Paragraph({
            spacing: { after: i === contacts.length - 1 ? sp(10) : sp(4) },
            children: [c.link ? link(c.text, c.link, { size: sideSize }) : sideRun(c.text)],
          }),
        ),
      );
    }
    if (withSections)
      for (const k of order.filter((k) => SIDE_SECTIONS.includes(k))) {
        if (k === "skills") {
          const sk = cv.skills.filter((s) => s.items.trim());
          if (!sk.length) continue;
          side.push(sideTitle(H.skills));
          sk.forEach((s, i) => {
            if (s.name.trim()) side.push(new Paragraph({ keepNext: true, children: [sideRun(clean(s.name), { bold: true })] }));
            side.push(new Paragraph({ spacing: { after: i === sk.length - 1 ? sp(10) : sp(4) }, children: [sideRun(items(s.items).join(" · "))] }));
          });
        } else if (k === "languages") {
          const lg = cv.languages.filter((l) => l.name.trim());
          if (!lg.length) continue;
          side.push(sideTitle(H.languages));
          lg.forEach((l, i) =>
            side.push(
              new Paragraph({
                spacing: { after: i === lg.length - 1 ? sp(10) : sp(4) },
                children: [sideRun(clean(l.name), { bold: true }), ...(l.level.trim() ? [sideRun(` · ${clean(l.level)}`, { color: "5B6270" })] : [])],
              }),
            ),
          );
        } else if (k === "certifications") {
          const ce = cv.certifications.filter((c) => c.name.trim());
          if (!ce.length) continue;
          side.push(sideTitle(H.certifications));
          ce.forEach((c, i) => {
            side.push(new Paragraph({ keepNext: true, children: [sideRun(clean(c.name), { bold: true })] }));
            const meta = [clean(c.issuer), fmtMonth(c.date, L)].filter(Boolean).join(" · ");
            side.push(new Paragraph({ spacing: { after: i === ce.length - 1 ? sp(10) : sp(4) }, children: meta ? [sideRun(meta, { color: "5B6270" })] : [] }));
          });
        }
      }
    if (!side.length) side.push(new Paragraph({ children: [] }));
    return side;
  };

  /* ---------- letter body ---------- */
  const letterParas = (): Paragraph[] => {
    const l = cv.letter;
    const out: Paragraph[] = [];
    if (l.date.trim()) out.push(new Paragraph({ spacing: { after: sp(14) }, children: [run(clean(l.date))] }));
    const rec = lines(l.recipient);
    rec.forEach((r, i) => out.push(new Paragraph({ spacing: { after: i === rec.length - 1 ? sp(16) : 0 }, children: [run(r)] })));
    if (l.subject.trim()) out.push(new Paragraph({ spacing: { after: sp(12) }, children: [run(clean(l.subject), { bold: true })] }));
    if (l.greeting.trim()) out.push(new Paragraph({ spacing: { after: sp(9) }, children: [run(clean(l.greeting))] }));
    l.body
      .split(/\n\s*\n/)
      .map(clean)
      .filter(Boolean)
      .forEach((b) => out.push(new Paragraph({ spacing: { after: sp(9) }, children: [run(b)] })));
    if (l.closing.trim()) out.push(new Paragraph({ spacing: { before: sp(6) }, children: [run(clean(l.closing))] }));
    out.push(new Paragraph({ spacing: { before: sp(30) }, children: [run(name, { bold: true })] }));
    return out;
  };

  /* ---------- assemble ---------- */
  let children: (Paragraph | Table)[];
  if (sidebar) {
    const main: Paragraph[] = [
      ...headerParas(false),
      spacer(),
      ...(kind === "letter" ? letterParas() : order.filter((k) => !SIDE_SECTIONS.includes(k)).flatMap((k) => section(k, mainW))),
    ];
    children = [
      new Table({
        layout: TableLayoutType.FIXED,
        width: { size: contentW, type: WidthType.DXA },
        columnWidths: [sideW, contentW - sideW],
        borders: noBorders,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: sideW, type: WidthType.DXA },
                shading: { type: ShadingType.CLEAR, color: "auto", fill: hex(tint(accent, 0.1)) },
                margins: { top: 300, bottom: 300, left: 260, right: 260 },
                verticalAlign: VerticalAlign.TOP,
                borders: noBorders,
                children: sidebarParas(kind === "cv"),
              }),
              new TableCell({
                width: { size: contentW - sideW, type: WidthType.DXA },
                margins: { top: 200, bottom: 200, left: 300, right: 300 },
                verticalAlign: VerticalAlign.TOP,
                borders: noBorders,
                children: main,
              }),
            ],
          }),
        ],
      }),
    ];
  } else {
    children = [...headerBlock(true), ...(kind === "letter" ? letterParas() : order.flatMap((k) => section(k, contentW)))];
  }

  const bulletLevel = (left: number) => ({
    level: 0,
    format: LevelFormat.BULLET,
    text: "•",
    alignment: AlignmentType.LEFT,
    style: { paragraph: { indent: { left, hanging: 220 } } },
  });
  const doc = new Document({
    creator: "Open Vitae",
    title: kind === "letter" ? `${name} – ${L === "tr" ? "Ön yazı" : "Cover letter"}` : `${name} – CV`,
    styles: {
      default: {
        document: {
          run: { font, size: body, color: tpl === "ats" ? "000000" : "23262D" },
          paragraph: { spacing: { line: Math.round(240 * d.lh * 0.86) } },
        },
      },
      characterStyles: [{ id: "Hyperlink", name: "Hyperlink", run: { color: muted } }],
    },
    numbering: {
      config: [
        { reference: "cv-bullets", levels: [bulletLevel(300)] },
        { reference: "cv-bullets-left", levels: [bulletLevel(LC + 260)] },
      ],
    },
    sections: [
      {
        properties: { page: { size: { width: page.w, height: page.h }, margin: { top: margin, bottom: margin, left: margin, right: margin } } },
        children,
      },
    ],
  });
  download(await Packer.toBlob(doc), filename);
}
