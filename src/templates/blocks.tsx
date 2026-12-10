import type { ReactNode } from "react";
import { sectionOrder, type CV, type TemplateId } from "../types";
import { HEADINGS, fmtMonth, fmtRange } from "../i18n";

/**
 * A template turns the CV into a list of blocks per column. A block is the
 * smallest piece the paginator will not split across pages. `keep` keeps a
 * block on the same page as the block after it (section titles, entry heads).
 */
export interface Block {
  id: string;
  el: ReactNode;
  keep?: boolean;
}
export interface Columns {
  side?: Block[];
  main: Block[];
}

export const TEMPLATE_IDS: TemplateId[] = ["classic", "modern", "ats", "academic", "executive", "europass"];
/** Templates with a sidebar column. */
export const SIDEBAR_TEMPLATES: TemplateId[] = ["modern"];
/** Sections the Modern template places in its sidebar. */
export const SIDE_SECTIONS = ["skills", "languages", "certifications"];

/** How an entry head is laid out. */
type HeadStyle = "two" | "ats" | "left";
const HEAD_STYLE: Record<TemplateId, HeadStyle> = {
  classic: "two",
  modern: "two",
  executive: "two",
  ats: "ats",
  academic: "left",
  europass: "left",
};

export const clean = (s: string) => s.replace(/\s+/g, " ").trim();
export const lines = (s: string) => s.split(/\n+/).map(clean).filter(Boolean);
export const items = (s: string) => s.split(",").map(clean).filter(Boolean);

export function href(v: string, kind: "mail" | "tel" | "web"): string {
  const t = v.trim();
  if (kind === "mail") return `mailto:${t}`;
  if (kind === "tel") return `tel:${t.replace(/[^\d+]/g, "")}`;
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

export function contactItems(cv: CV): { key: string; text: string; link?: string }[] {
  const p = cv.personal;
  const out: { key: string; text: string; link?: string }[] = [];
  if (p.email.trim()) out.push({ key: "email", text: clean(p.email), link: href(p.email, "mail") });
  if (p.phone.trim()) out.push({ key: "phone", text: clean(p.phone), link: href(p.phone, "tel") });
  if (p.location.trim()) out.push({ key: "loc", text: clean(p.location) });
  if (p.website.trim()) out.push({ key: "web", text: clean(p.website), link: href(p.website, "web") });
  if (p.linkedin.trim()) out.push({ key: "li", text: clean(p.linkedin), link: href(p.linkedin, "web") });
  return out;
}

const Link = ({ text, link }: { text: string; link?: string }) =>
  link ? (
    <a href={link} target="_blank" rel="noreferrer">
      {text}
    </a>
  ) : (
    <>{text}</>
  );

function title(id: string, text: string): Block {
  return {
    id: `t-${id}`,
    keep: true,
    el: (
      <div className="blk sec-title">
        <h2>{text}</h2>
      </div>
    ),
  };
}

function bulletBlocks(prefix: string, list: string[]): Block[] {
  return list.map((b, i) => ({
    id: `${prefix}-b${i}`,
    el: (
      <div className={`blk bullet${i === list.length - 1 ? " entry-end" : ""}`}>
        <span className="dot">•</span>
        <span className="btxt">{b}</span>
      </div>
    ),
  }));
}

interface EntryHead {
  id: string;
  primary: string;
  secondary: string;
  date: string;
  place: string;
  link?: string;
}

/** Head row(s) of an experience / education / project entry. */
function entry(h: EntryHead, bullets: string[], style: HeadStyle): Block[] {
  const hasBullets = bullets.length > 0;
  let head: ReactNode;
  if (style === "ats") {
    const left = [h.primary, h.secondary, h.place].filter(Boolean).join(" | ");
    head = (
      <div className="row">
        <span className="strong">{left}</span>
        {h.date && <span className="date">{h.date}</span>}
      </div>
    );
  } else if (style === "left") {
    const sub = [h.primary ? h.secondary : "", h.place].filter(Boolean).join(", ");
    head = (
      <div className="lrow">
        <span className="ldate">{h.date}</span>
        <span className="lbody">
          <span className="strong">{h.primary || h.secondary}</span>
          {sub && <span className="sub">{`, ${sub}`}</span>}
          {h.link && (
            <span className="sub">
              {" · "}
              <Link text={h.link} link={href(h.link, "web")} />
            </span>
          )}
        </span>
      </div>
    );
  } else {
    head = (
      <>
        <div className="row">
          <span className="strong">{h.primary || h.secondary}</span>
          {h.date && <span className="date">{h.date}</span>}
        </div>
        {(h.primary ? h.secondary : "") || h.place || h.link ? (
          <div className="row sub">
            <span className="org">
              {h.primary ? h.secondary : ""}
              {h.link && (
                <>
                  {h.primary && h.secondary ? " · " : ""}
                  <Link text={h.link} link={href(h.link, "web")} />
                </>
              )}
            </span>
            {h.place && <span className="place">{h.place}</span>}
          </div>
        ) : null}
      </>
    );
  }
  return [
    {
      id: `${h.id}-h`,
      keep: hasBullets,
      el: <div className={`blk entry-head${hasBullets ? "" : " entry-end"}`}>{head}</div>,
    },
    ...bulletBlocks(h.id, bullets),
  ];
}

function paragraphs(id: string, text: string): Block[] {
  return lines(text).map((p, i) => ({
    id: `${id}-p${i}`,
    el: (
      <div className="blk para">
        <p>{p}</p>
      </div>
    ),
  }));
}

/* ---------------- sections ---------------- */

type Builder = (cv: CV, style: HeadStyle, side: boolean) => Block[];

const SECTIONS: Record<string, Builder> = {
  summary: (cv) => {
    if (!cv.summary.trim()) return [];
    const H = HEADINGS[cv.settings.lang];
    return [title("sum", cv.settings.template === "modern" ? H.profile : H.summary), ...paragraphs("sum", cv.summary)];
  },

  experience: (cv, style) => {
    const L = cv.settings.lang;
    const list = cv.experience.filter((e) => e.role.trim() || e.company.trim());
    if (!list.length) return [];
    return [
      title("exp", HEADINGS[L].experience),
      ...list.flatMap((e) =>
        entry(
          {
            id: `exp-${e.id}`,
            primary: clean(e.role),
            secondary: clean(e.company),
            place: clean(e.location),
            date: fmtRange(e.start, e.end, e.current, L),
          },
          lines(e.bullets),
          style,
        ),
      ),
    ];
  },

  education: (cv, style) => {
    const L = cv.settings.lang;
    const list = cv.education.filter((e) => e.degree.trim() || e.school.trim());
    if (!list.length) return [];
    return [
      title("edu", HEADINGS[L].education),
      ...list.flatMap((e) =>
        entry(
          {
            id: `edu-${e.id}`,
            primary: clean(e.degree),
            secondary: clean(e.school),
            place: clean(e.location),
            date: fmtRange(e.start, e.end, false, L),
          },
          lines(e.details),
          style,
        ),
      ),
    ];
  },

  projects: (cv, style) => {
    const L = cv.settings.lang;
    const list = cv.projects.filter((p) => p.name.trim());
    if (!list.length) return [];
    return [
      title("prj", HEADINGS[L].projects),
      ...list.flatMap((p) =>
        entry(
          {
            id: `prj-${p.id}`,
            primary: clean(p.name),
            secondary: style === "ats" ? clean(p.link) : "",
            link: style === "ats" ? undefined : clean(p.link) || undefined,
            place: "",
            date: fmtMonth(p.date, L),
          },
          lines(p.bullets),
          style,
        ),
      ),
    ];
  },

  skills: (cv, _style, side) => {
    const L = cv.settings.lang;
    const list = cv.skills.filter((s) => s.items.trim());
    if (!list.length) return [];
    if (side) {
      return [
        title("skl", HEADINGS[L].skills),
        ...list.map((s, i) => ({
          id: `skl-${s.id}`,
          el: (
            <div className={`blk side-item${i === list.length - 1 ? " entry-end" : ""}`}>
              {s.name.trim() && <p className="label">{clean(s.name)}</p>}
              <div className="chips">
                {items(s.items).map((it, j) => (
                  <span className="chip" key={j}>
                    {it}
                  </span>
                ))}
              </div>
            </div>
          ),
        })),
      ];
    }
    return [
      title("skl", HEADINGS[L].skills),
      ...list.map((s, i) => ({
        id: `skl-${s.id}`,
        el: (
          <div className={`blk kv${i === list.length - 1 ? " entry-end" : ""}`}>
            <p>
              {s.name.trim() && <span className="strong">{clean(s.name)}: </span>}
              {items(s.items).join(", ")}
            </p>
          </div>
        ),
      })),
    ];
  },

  languages: (cv, _style, side) => {
    const L = cv.settings.lang;
    const list = cv.languages.filter((l) => l.name.trim());
    if (!list.length) return [];
    if (side) {
      return [
        title("lng", HEADINGS[L].languages),
        ...list.map((l, i) => ({
          id: `lng-${l.id}`,
          el: (
            <div className={`blk side-item${i === list.length - 1 ? " entry-end" : ""}`}>
              <p>
                <span className="strong">{clean(l.name)}</span>
              </p>
              {l.level.trim() && <p className="muted">{clean(l.level)}</p>}
            </div>
          ),
        })),
      ];
    }
    return [
      title("lng", HEADINGS[L].languages),
      {
        id: "lng-all",
        el: (
          <div className="blk kv entry-end">
            <p>
              {list.map((l, i) => (
                <span key={l.id}>
                  {i > 0 && ", "}
                  <span className="strong">{clean(l.name)}</span>
                  {l.level.trim() && ` (${clean(l.level)})`}
                </span>
              ))}
            </p>
          </div>
        ),
      },
    ];
  },

  certifications: (cv, style, side) => {
    const L = cv.settings.lang;
    const list = cv.certifications.filter((c) => c.name.trim());
    if (!list.length) return [];
    if (side) {
      return [
        title("crt", HEADINGS[L].certifications),
        ...list.map((c, i) => ({
          id: `crt-${c.id}`,
          el: (
            <div className={`blk side-item${i === list.length - 1 ? " entry-end" : ""}`}>
              <p>
                <span className="strong">{clean(c.name)}</span>
              </p>
              <p className="muted">{[clean(c.issuer), fmtMonth(c.date, L)].filter(Boolean).join(" · ")}</p>
            </div>
          ),
        })),
      ];
    }
    if (style === "left") {
      return [
        title("crt", HEADINGS[L].certifications),
        ...list.flatMap((c) =>
          entry({ id: `crt-${c.id}`, primary: clean(c.name), secondary: clean(c.issuer), place: "", date: fmtMonth(c.date, L) }, [], style),
        ),
      ];
    }
    return [
      title("crt", HEADINGS[L].certifications),
      ...list.map((c, i) => ({
        id: `crt-${c.id}`,
        el: (
          <div className={`blk row-blk${i === list.length - 1 ? " entry-end" : ""}`}>
            <div className="row">
              <span>
                <span className="strong">{clean(c.name)}</span>
                {c.issuer.trim() && `, ${clean(c.issuer)}`}
              </span>
              {c.date.trim() && <span className="date">{fmtMonth(c.date, L)}</span>}
            </div>
          </div>
        ),
      })),
    ];
  },
};

function customSection(cv: CV, id: string, style: HeadStyle): Block[] {
  const sec = cv.custom.find((c) => c.id === id);
  if (!sec || !sec.title.trim()) return [];
  const list = sec.entries.filter((e) => e.title.trim() || e.bullets.trim());
  if (!list.length) return [];
  const L = cv.settings.lang;
  return [
    title(`cus-${sec.id}`, clean(sec.title)),
    ...list.flatMap((e) =>
      e.title.trim()
        ? entry({ id: `cus-${e.id}`, primary: clean(e.title), secondary: clean(e.subtitle), place: "", date: fmtMonth(e.date, L) }, lines(e.bullets), style)
        : paragraphs(`cus-${e.id}`, e.bullets),
    ),
  ];
}

function section(cv: CV, key: string, side: boolean): Block[] {
  const style = HEAD_STYLE[cv.settings.template];
  if (key.startsWith("custom:")) return customSection(cv, key.slice(7), style);
  return SECTIONS[key]?.(cv, style, side) ?? [];
}

/* ---------------- headers ---------------- */

function header(cv: CV, withContact: boolean, sep: string): Block {
  const p = cv.personal;
  const contacts = withContact ? contactItems(cv) : [];
  return {
    id: "hdr",
    el: (
      <div className="blk header">
        <div className="header-in">
          <h1>{clean(p.fullName) || HEADINGS[cv.settings.lang].yourName}</h1>
          {p.title.trim() && <div className="headline">{clean(p.title)}</div>}
          {contacts.length > 0 && (
            <div className="contact">
              {contacts.map((c, i) => (
                <span key={c.key}>
                  {i > 0 && <span className="sep">{sep}</span>}
                  <Link {...c} />
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    ),
  };
}

function sidebarTop(cv: CV): Block[] {
  const side: Block[] = [];
  if (cv.personal.photo && cv.settings.showPhoto) {
    side.push({
      id: "photo",
      el: (
        <div className="blk photo">
          <img src={cv.personal.photo} alt="" />
        </div>
      ),
    });
  }
  const contacts = contactItems(cv);
  if (contacts.length) {
    side.push(title("con", HEADINGS[cv.settings.lang].contact));
    contacts.forEach((c, i) =>
      side.push({
        id: `con-${c.key}`,
        el: (
          <div className={`blk side-item${i === contacts.length - 1 ? " entry-end" : ""}`}>
            <p>
              <Link {...c} />
            </p>
          </div>
        ),
      }),
    );
  }
  return side;
}

export const SEP: Record<TemplateId, string> = {
  classic: " · ",
  modern: " · ",
  ats: " | ",
  academic: " · ",
  executive: "  |  ",
  europass: " · ",
};

export function buildColumns(cv: CV): Columns {
  const tpl = cv.settings.template;
  const order = sectionOrder(cv).filter((k) => !cv.settings.hidden.includes(k));
  if (SIDEBAR_TEMPLATES.includes(tpl)) {
    const side = [...sidebarTop(cv), ...order.filter((k) => SIDE_SECTIONS.includes(k)).flatMap((k) => section(cv, k, true))];
    const main = [header(cv, false, ""), ...order.filter((k) => !SIDE_SECTIONS.includes(k)).flatMap((k) => section(cv, k, false))];
    return { side, main };
  }
  return { main: [header(cv, true, SEP[tpl]), ...order.flatMap((k) => section(cv, k, false))] };
}

/* ---------------- cover letter ---------------- */

export function buildLetter(cv: CV): Columns {
  const tpl = cv.settings.template;
  const l = cv.letter;
  const para = (id: string, text: string, cls: string): Block => ({
    id,
    el: (
      <div className={`blk ${cls}`}>
        <p>{text}</p>
      </div>
    ),
  });
  const body = l.body
    .split(/\n\s*\n/)
    .map(clean)
    .filter(Boolean);
  const blocks: Block[] = [];
  const recip = lines(l.recipient);
  if (l.date.trim()) blocks.push(para("l-date", clean(l.date), "l-date"));
  recip.forEach((r, i) => blocks.push(para(`l-r${i}`, r, `l-recip${i === recip.length - 1 ? " l-gap" : ""}`)));
  if (l.subject.trim()) blocks.push(para("l-subj", clean(l.subject), "l-subj"));
  if (l.greeting.trim()) blocks.push(para("l-greet", clean(l.greeting), "l-par"));
  body.forEach((b, i) => blocks.push(para(`l-b${i}`, b, "l-par")));
  if (l.closing.trim()) blocks.push(para("l-close", clean(l.closing), "l-close"));
  blocks.push(para("l-sign", clean(cv.personal.fullName) || HEADINGS[cv.settings.lang].yourName, "l-sign"));

  if (SIDEBAR_TEMPLATES.includes(tpl)) {
    return { side: sidebarTop(cv), main: [header(cv, false, ""), ...blocks] };
  }
  return { main: [header(cv, true, SEP[tpl]), ...blocks] };
}
