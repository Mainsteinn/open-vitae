import type { ReactNode } from "react";
import type { CV } from "../types";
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

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const lines = (s: string) => s.split(/\n+/).map(clean).filter(Boolean);
const items = (s: string) => s.split(",").map(clean).filter(Boolean);

function href(v: string, kind: "mail" | "tel" | "web"): string {
  const t = v.trim();
  if (kind === "mail") return `mailto:${t}`;
  if (kind === "tel") return `tel:${t.replace(/[^\d+]/g, "")}`;
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

function contactItems(cv: CV): { key: string; text: string; link?: string }[] {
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

function bulletBlocks(prefix: string, list: string[], last: boolean): Block[] {
  return list.map((b, i) => ({
    id: `${prefix}-b${i}`,
    el: (
      <div className={`blk bullet${i === list.length - 1 && last ? " entry-end" : ""}`}>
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
function entry(h: EntryHead, bullets: string[], style: "classic" | "modern" | "ats"): Block[] {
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
    ...bulletBlocks(h.id, bullets, true),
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

function experience(cv: CV, style: "classic" | "modern" | "ats"): Block[] {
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
}

function education(cv: CV, style: "classic" | "modern" | "ats"): Block[] {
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
}

function projects(cv: CV, style: "classic" | "modern" | "ats"): Block[] {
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
}

function skillsInline(cv: CV): Block[] {
  const L = cv.settings.lang;
  const list = cv.skills.filter((s) => s.items.trim());
  if (!list.length) return [];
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
}

function languagesInline(cv: CV): Block[] {
  const L = cv.settings.lang;
  const list = cv.languages.filter((l) => l.name.trim());
  if (!list.length) return [];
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
}

function certificationsInline(cv: CV): Block[] {
  const L = cv.settings.lang;
  const list = cv.certifications.filter((c) => c.name.trim());
  if (!list.length) return [];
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
}

/* ------------------------------------------------------------------ */

function classic(cv: CV): Columns {
  const p = cv.personal;
  const L = cv.settings.lang;
  const contacts = contactItems(cv);
  const header: Block = {
    id: "hdr",
    el: (
      <div className="blk header">
        <h1>{clean(p.fullName) || "Your Name"}</h1>
        {p.title.trim() && <div className="headline">{clean(p.title)}</div>}
        {contacts.length > 0 && (
          <div className="contact">
            {contacts.map((c, i) => (
              <span key={c.key}>
                {i > 0 && <span className="sep"> · </span>}
                <Link {...c} />
              </span>
            ))}
          </div>
        )}
      </div>
    ),
  };
  const summary = cv.summary.trim() ? [title("sum", HEADINGS[L].summary), ...paragraphs("sum", cv.summary)] : [];
  return {
    main: [
      header,
      ...summary,
      ...experience(cv, "classic"),
      ...education(cv, "classic"),
      ...skillsInline(cv),
      ...projects(cv, "classic"),
      ...certificationsInline(cv),
      ...languagesInline(cv),
    ],
  };
}

function modern(cv: CV): Columns {
  const p = cv.personal;
  const L = cv.settings.lang;
  const H = HEADINGS[L];
  const side: Block[] = [];
  if (p.photo && cv.settings.showPhoto) {
    side.push({
      id: "photo",
      el: (
        <div className="blk photo">
          <img src={p.photo} alt="" />
        </div>
      ),
    });
  }
  const contacts = contactItems(cv);
  if (contacts.length) {
    side.push(title("con", H.contact));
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
  const skills = cv.skills.filter((s) => s.items.trim());
  if (skills.length) {
    side.push(title("skl", H.skills));
    skills.forEach((s, i) =>
      side.push({
        id: `skl-${s.id}`,
        el: (
          <div className={`blk side-item${i === skills.length - 1 ? " entry-end" : ""}`}>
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
      }),
    );
  }
  const langs = cv.languages.filter((l) => l.name.trim());
  if (langs.length) {
    side.push(title("lng", H.languages));
    langs.forEach((l, i) =>
      side.push({
        id: `lng-${l.id}`,
        el: (
          <div className={`blk side-item${i === langs.length - 1 ? " entry-end" : ""}`}>
            <p>
              <span className="strong">{clean(l.name)}</span>
            </p>
            {l.level.trim() && <p className="muted">{clean(l.level)}</p>}
          </div>
        ),
      }),
    );
  }
  const certs = cv.certifications.filter((c) => c.name.trim());
  if (certs.length) {
    side.push(title("crt", H.certifications));
    certs.forEach((c, i) =>
      side.push({
        id: `crt-${c.id}`,
        el: (
          <div className={`blk side-item${i === certs.length - 1 ? " entry-end" : ""}`}>
            <p>
              <span className="strong">{clean(c.name)}</span>
            </p>
            <p className="muted">{[clean(c.issuer), fmtMonth(c.date, L)].filter(Boolean).join(" · ")}</p>
          </div>
        ),
      }),
    );
  }

  const header: Block = {
    id: "hdr",
    el: (
      <div className="blk header">
        <h1>{clean(p.fullName) || "Your Name"}</h1>
        {p.title.trim() && <div className="headline">{clean(p.title)}</div>}
      </div>
    ),
  };
  const summary = cv.summary.trim() ? [title("sum", H.profile), ...paragraphs("sum", cv.summary)] : [];
  return {
    side,
    main: [header, ...summary, ...experience(cv, "modern"), ...education(cv, "modern"), ...projects(cv, "modern")],
  };
}

function ats(cv: CV): Columns {
  const p = cv.personal;
  const L = cv.settings.lang;
  const contacts = contactItems(cv);
  const header: Block = {
    id: "hdr",
    el: (
      <div className="blk header">
        <h1>{clean(p.fullName) || "Your Name"}</h1>
        {p.title.trim() && <div className="headline">{clean(p.title)}</div>}
        {contacts.length > 0 && (
          <div className="contact">
            {contacts.map((c, i) => (
              <span key={c.key}>
                {i > 0 && <span className="sep"> | </span>}
                <Link {...c} />
              </span>
            ))}
          </div>
        )}
      </div>
    ),
  };
  const summary = cv.summary.trim() ? [title("sum", HEADINGS[L].summary), ...paragraphs("sum", cv.summary)] : [];
  return {
    main: [
      header,
      ...summary,
      ...skillsInline(cv),
      ...experience(cv, "ats"),
      ...education(cv, "ats"),
      ...certificationsInline(cv),
      ...projects(cv, "ats"),
      ...languagesInline(cv),
    ],
  };
}

export function buildColumns(cv: CV): Columns {
  switch (cv.settings.template) {
    case "modern":
      return modern(cv);
    case "ats":
      return ats(cv);
    default:
      return classic(cv);
  }
}

export const TEMPLATES: { id: CV["settings"]["template"]; name: string; blurb: string }[] = [
  {
    id: "classic",
    name: "Classic",
    blurb: "Reverse-chronological, one column, serif type. The safe choice for most industries.",
  },
  {
    id: "modern",
    name: "Modern",
    blurb: "Two columns with a sidebar for contact, skills and languages. Good for tech and creative roles.",
  },
  {
    id: "ats",
    name: "ATS Minimal",
    blurb: "Plain single column with standard headings, built to be read cleanly by applicant tracking systems.",
  },
];
