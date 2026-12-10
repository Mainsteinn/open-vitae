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
import type { CV } from "../types";
import { HEADINGS, fmtMonth, fmtRange } from "../i18n";
import { LEVELS } from "../layout/density";
import { tint } from "../layout/Preview";

/**
 * Word export. Word lays out its own pages, so this builds a real, editable
 * document from the data: proper headings, bullet lists and tab-aligned
 * dates. Fonts are the Office fonts the preview fonts are metric-compatible
 * with (Cambria / Calibri / Arial), so line breaks come out the same.
 */

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const lines = (s: string) => s.split(/\n+/).map(clean).filter(Boolean);
const items = (s: string) => s.split(",").map(clean).filter(Boolean);
const hex = (c: string) => c.replace("#", "").toUpperCase();
const TWIP_PER_MM = 1440 / 25.4;

function webHref(v: string) {
  const t = v.trim();
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

export async function exportDocx(cv: CV, level: number, filename: string) {
  const { template: tpl, lang: L, accent, paper } = cv.settings;
  const H = HEADINGS[L];
  const d = LEVELS[level];
  const font = tpl === "classic" ? "Cambria" : tpl === "modern" ? "Calibri" : "Arial";
  const acc = tpl === "ats" ? "000000" : hex(accent);
  const body = Math.round(d.fs * 2); // half-points
  const sp = (px: number) => Math.round(px * d.g * 15); // CSS px -> twips (1px = 15 twips)
  const page = paper === "a4" ? { w: 11906, h: 16838 } : { w: 12240, h: 15840 };
  const margin = Math.round((tpl === "modern" ? 12 : 13) * d.m * TWIP_PER_MM);
  const contentW = page.w - 2 * margin;
  const sideW = Math.round(contentW * 0.31);
  const mainW = tpl === "modern" ? contentW - sideW : contentW;
  const muted = tpl === "ats" ? "000000" : "4A4F5A";
  const p = cv.personal;

  const run = (text: string, o: Partial<{ bold: boolean; italics: boolean; color: string; size: number; caps: boolean; spacing: number }> = {}) =>
    new TextRun({ text, font, size: o.size ?? body, bold: o.bold, italics: o.italics, color: o.color, allCaps: o.caps, characterSpacing: o.spacing });

  const link = (text: string, url: string, o: { color?: string; size?: number } = {}) =>
    new ExternalHyperlink({ link: url, children: [run(text, { color: o.color, size: o.size })] });

  const sectionTitle = (text: string, width: number, inSide = false) =>
    new Paragraph({
      keepNext: true,
      spacing: { before: sp(10), after: sp(5) },
      border: inSide
        ? undefined
        : { bottom: { style: BorderStyle.SINGLE, size: tpl === "modern" ? 12 : 6, color: acc, space: 1 } },
      children: [
        run(text, {
          bold: true,
          color: acc,
          caps: true,
          size: Math.round(body * (tpl === "modern" ? 1 : 1.05)),
          spacing: tpl === "ats" ? 0 : Math.round(d.fs * 2 * (tpl === "modern" ? 0.12 : 0.09) * 10),
        }),
      ],
    });

  const bullet = (text: string, last: boolean) =>
    new Paragraph({
      numbering: { reference: "cv-bullets", level: 0 },
      spacing: { before: sp(1.5), after: last ? sp(9) : 0 },
      children: [run(text)],
    });

  /** Head of an entry with the date right-aligned on a tab stop. */
  const entryHead = (
    o: { primary: string; secondary: string; place: string; date: string; link?: string },
    width: number,
    hasBullets: boolean,
  ): Paragraph[] => {
    const tabs = [{ type: TabStopType.RIGHT, position: width }];
    if (tpl === "ats") {
      const left = [o.primary, o.secondary, o.place].filter(Boolean).join(" | ");
      return [
        new Paragraph({
          keepNext: hasBullets,
          tabStops: tabs,
          spacing: { before: sp(2) },
          children: [run(left, { bold: true }), ...(o.date ? [run(`\t${o.date}`)] : [])],
        }),
      ];
    }
    const first = o.primary || o.secondary;
    const second = o.primary ? o.secondary : "";
    const out = [
      new Paragraph({
        keepNext: true,
        tabStops: tabs,
        spacing: { before: sp(2) },
        children: [run(first, { bold: true }), ...(o.date ? [run(`\t${o.date}`, { color: muted })] : [])],
      }),
    ];
    if (second || o.place || o.link) {
      const kids: ParagraphChild[] = [];
      if (second) kids.push(run(second, { italics: tpl === "classic", color: muted }));
      if (o.link) {
        if (second) kids.push(run(" · ", { color: muted }));
        kids.push(link(o.link, webHref(o.link), { color: muted }));
      }
      if (o.place) kids.push(run(`\t${o.place}`, { italics: tpl === "classic", color: muted }));
      out.push(new Paragraph({ keepNext: hasBullets, tabStops: tabs, children: kids }));
    }
    return out;
  };

  const spacer = () => new Paragraph({ spacing: { after: sp(9) }, children: [] });

  const experience = (width: number): Paragraph[] => {
    const list = cv.experience.filter((e) => e.role.trim() || e.company.trim());
    if (!list.length) return [];
    return [
      sectionTitle(H.experience, width),
      ...list.flatMap((e) => {
        const b = lines(e.bullets);
        return [
          ...entryHead(
            { primary: clean(e.role), secondary: clean(e.company), place: clean(e.location), date: fmtRange(e.start, e.end, e.current, L) },
            width,
            b.length > 0,
          ),
          ...b.map((t, i) => bullet(t, i === b.length - 1)),
          ...(b.length ? [] : [spacer()]),
        ];
      }),
    ];
  };

  const education = (width: number): Paragraph[] => {
    const list = cv.education.filter((e) => e.degree.trim() || e.school.trim());
    if (!list.length) return [];
    return [
      sectionTitle(H.education, width),
      ...list.flatMap((e) => {
        const b = lines(e.details);
        return [
          ...entryHead(
            { primary: clean(e.degree), secondary: clean(e.school), place: clean(e.location), date: fmtRange(e.start, e.end, false, L) },
            width,
            b.length > 0,
          ),
          ...b.map((t, i) => bullet(t, i === b.length - 1)),
          ...(b.length ? [] : [spacer()]),
        ];
      }),
    ];
  };

  const projects = (width: number): Paragraph[] => {
    const list = cv.projects.filter((x) => x.name.trim());
    if (!list.length) return [];
    return [
      sectionTitle(H.projects, width),
      ...list.flatMap((x) => {
        const b = lines(x.bullets);
        return [
          ...entryHead(
            {
              primary: clean(x.name),
              secondary: tpl === "ats" ? clean(x.link) : "",
              link: tpl === "ats" ? undefined : clean(x.link) || undefined,
              place: "",
              date: fmtMonth(x.date, L),
            },
            width,
            b.length > 0,
          ),
          ...b.map((t, i) => bullet(t, i === b.length - 1)),
          ...(b.length ? [] : [spacer()]),
        ];
      }),
    ];
  };

  const skillsInline = (width: number): Paragraph[] => {
    const list = cv.skills.filter((s) => s.items.trim());
    if (!list.length) return [];
    return [
      sectionTitle(H.skills, width),
      ...list.map(
        (s, i) =>
          new Paragraph({
            spacing: { after: i === list.length - 1 ? sp(9) : sp(2) },
            children: [...(s.name.trim() ? [run(`${clean(s.name)}: `, { bold: true })] : []), run(items(s.items).join(", "))],
          }),
      ),
    ];
  };

  const languagesInline = (width: number): Paragraph[] => {
    const list = cv.languages.filter((l) => l.name.trim());
    if (!list.length) return [];
    return [
      sectionTitle(H.languages, width),
      new Paragraph({
        spacing: { after: sp(9) },
        children: list.flatMap((l, i) => [
          ...(i > 0 ? [run(", ")] : []),
          run(clean(l.name), { bold: true }),
          ...(l.level.trim() ? [run(` (${clean(l.level)})`)] : []),
        ]),
      }),
    ];
  };

  const certificationsInline = (width: number): Paragraph[] => {
    const list = cv.certifications.filter((c) => c.name.trim());
    if (!list.length) return [];
    return [
      sectionTitle(H.certifications, width),
      ...list.map(
        (c, i) =>
          new Paragraph({
            tabStops: [{ type: TabStopType.RIGHT, position: width }],
            spacing: { after: i === list.length - 1 ? sp(9) : sp(2) },
            children: [
              run(clean(c.name), { bold: true }),
              ...(c.issuer.trim() ? [run(`, ${clean(c.issuer)}`)] : []),
              ...(c.date.trim() ? [run(`\t${fmtMonth(c.date, L)}`, { color: muted })] : []),
            ],
          }),
      ),
    ];
  };

  const contacts: { text: string; url?: string }[] = [];
  if (p.email.trim()) contacts.push({ text: clean(p.email), url: `mailto:${p.email.trim()}` });
  if (p.phone.trim()) contacts.push({ text: clean(p.phone) });
  if (p.location.trim()) contacts.push({ text: clean(p.location) });
  if (p.website.trim()) contacts.push({ text: clean(p.website), url: webHref(p.website) });
  if (p.linkedin.trim()) contacts.push({ text: clean(p.linkedin), url: webHref(p.linkedin) });

  const name = clean(p.fullName) || "Your Name";
  const summary = (title: string, width: number) =>
    cv.summary.trim()
      ? [
          sectionTitle(title, width),
          ...lines(cv.summary).map((t) => new Paragraph({ spacing: { after: sp(5) }, children: [run(t)] })),
        ]
      : [];

  let children: (Paragraph | Table)[];

  if (tpl === "modern") {
    const sideSize = Math.round(body * 0.93);
    const sideRun = (t: string, o: { bold?: boolean; color?: string } = {}) => run(t, { ...o, size: sideSize });
    const side: Paragraph[] = [];
    if (p.photo && cv.settings.showPhoto && p.photo.startsWith("data:image/png")) {
      const bin = atob(p.photo.split(",")[1]);
      const data = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i);
      const px = Math.round((sideW / 15) * 0.72 * 0.9);
      side.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: sp(12) },
          children: [new ImageRun({ type: "png", data, transformation: { width: px, height: px } })],
        }),
      );
    }
    const sideTitle = (t: string) =>
      new Paragraph({
        keepNext: true,
        spacing: { before: sp(6), after: sp(6) },
        children: [run(t, { bold: true, color: acc, caps: true, size: sideSize, spacing: Math.round(d.fs * 2 * 0.12 * 10) })],
      });
    if (contacts.length) {
      side.push(sideTitle(H.contact));
      contacts.forEach((c, i) =>
        side.push(
          new Paragraph({
            spacing: { after: i === contacts.length - 1 ? sp(10) : sp(4) },
            children: [c.url ? link(c.text, c.url, { size: sideSize }) : sideRun(c.text)],
          }),
        ),
      );
    }
    const sk = cv.skills.filter((s) => s.items.trim());
    if (sk.length) {
      side.push(sideTitle(H.skills));
      sk.forEach((s, i) => {
        if (s.name.trim()) side.push(new Paragraph({ keepNext: true, children: [sideRun(clean(s.name), { bold: true })] }));
        side.push(new Paragraph({ spacing: { after: i === sk.length - 1 ? sp(10) : sp(4) }, children: [sideRun(items(s.items).join(" · "))] }));
      });
    }
    const lg = cv.languages.filter((l) => l.name.trim());
    if (lg.length) {
      side.push(sideTitle(H.languages));
      lg.forEach((l, i) =>
        side.push(
          new Paragraph({
            spacing: { after: i === lg.length - 1 ? sp(10) : sp(4) },
            children: [sideRun(clean(l.name), { bold: true }), ...(l.level.trim() ? [sideRun(` · ${clean(l.level)}`, { color: "5B6270" })] : [])],
          }),
        ),
      );
    }
    const ce = cv.certifications.filter((c) => c.name.trim());
    if (ce.length) {
      side.push(sideTitle(H.certifications));
      ce.forEach((c, i) => {
        side.push(new Paragraph({ keepNext: true, children: [sideRun(clean(c.name), { bold: true })] }));
        const meta = [clean(c.issuer), fmtMonth(c.date, L)].filter(Boolean).join(" · ");
        side.push(new Paragraph({ spacing: { after: i === ce.length - 1 ? sp(10) : sp(4) }, children: meta ? [sideRun(meta, { color: "5B6270" })] : [] }));
      });
    }
    if (!side.length) side.push(new Paragraph({ children: [] }));

    const innerMain = mainW - 2 * 300;
    const main: Paragraph[] = [
      new Paragraph({ children: [run(name, { bold: true, color: acc, size: Math.round(body * 2.6) })] }),
      ...(p.title.trim() ? [new Paragraph({ spacing: { before: sp(3) }, children: [run(clean(p.title), { color: "4A515E", size: Math.round(body * 1.25) })] })] : []),
      new Paragraph({ spacing: { after: sp(10) }, children: [] }),
      ...summary(H.profile, innerMain),
      ...experience(innerMain),
      ...education(innerMain),
      ...projects(innerMain),
    ];
    const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
    const borders = { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none };
    children = [
      new Table({
        layout: TableLayoutType.FIXED,
        width: { size: contentW, type: WidthType.DXA },
        columnWidths: [sideW, mainW],
        borders,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: sideW, type: WidthType.DXA },
                shading: { type: ShadingType.CLEAR, color: "auto", fill: hex(tint(accent, 0.1)) },
                margins: { top: 300, bottom: 300, left: 260, right: 260 },
                verticalAlign: VerticalAlign.TOP,
                borders,
                children: side,
              }),
              new TableCell({
                width: { size: mainW, type: WidthType.DXA },
                margins: { top: 200, bottom: 200, left: 300, right: 300 },
                verticalAlign: VerticalAlign.TOP,
                borders,
                children: main,
              }),
            ],
          }),
        ],
      }),
    ];
  } else {
    const centered = tpl === "classic";
    const sep = tpl === "classic" ? " · " : " | ";
    const contactKids: ParagraphChild[] = contacts.flatMap((c, i) => [
      ...(i > 0 ? [run(sep, { color: muted, size: Math.round(body * 0.93) })] : []),
      c.url ? link(c.text, c.url, { color: muted, size: Math.round(body * 0.93) }) : run(c.text, { color: muted, size: Math.round(body * 0.93) }),
    ]);
    children = [
      new Paragraph({
        alignment: centered ? AlignmentType.CENTER : AlignmentType.LEFT,
        children: [run(name, { bold: true, size: Math.round(body * (centered ? 2.35 : 2)), color: centered ? "15171C" : "000000" })],
      }),
      ...(p.title.trim()
        ? [
            new Paragraph({
              alignment: centered ? AlignmentType.CENTER : AlignmentType.LEFT,
              spacing: { before: sp(2) },
              children: [run(clean(p.title), { color: centered ? acc : "000000", size: Math.round(body * (centered ? 1.15 : 1.1)) })],
            }),
          ]
        : []),
      ...(contactKids.length
        ? [new Paragraph({ alignment: centered ? AlignmentType.CENTER : AlignmentType.LEFT, spacing: { before: sp(4) }, children: contactKids })]
        : []),
      new Paragraph({ spacing: { after: sp(6) }, children: [] }),
      ...(tpl === "classic"
        ? [
            ...summary(H.summary, contentW),
            ...experience(contentW),
            ...education(contentW),
            ...skillsInline(contentW),
            ...projects(contentW),
            ...certificationsInline(contentW),
            ...languagesInline(contentW),
          ]
        : [
            ...summary(H.summary, contentW),
            ...skillsInline(contentW),
            ...experience(contentW),
            ...education(contentW),
            ...certificationsInline(contentW),
            ...projects(contentW),
            ...languagesInline(contentW),
          ]),
    ];
  }

  const doc = new Document({
    creator: "Open Vitae",
    title: `${name} – CV`,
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
        {
          reference: "cv-bullets",
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: "•",
              alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 300, hanging: 220 } } },
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: page.w, height: page.h },
            margin: { top: margin, bottom: margin, left: margin, right: margin },
          },
        },
        children,
      },
    ],
  });
  const blob = await Packer.toBlob(doc);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
