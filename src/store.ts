import { emptyCV, uid, type CV } from "./types";
import { detectLang } from "./i18n";

/** Several CVs live side by side in local storage. */
export interface Doc {
  id: string;
  name: string;
  updated: number;
  cv: CV;
}
export interface Store {
  docs: Doc[];
  active: string;
}

const KEY = "openvitae.docs";
const OLD_KEY = "openvitae.cv";

/** Accepts saved, imported or shared data and fills in anything missing. */
export function normalize(x: unknown): CV {
  const base = emptyCV();
  if (!x || typeof x !== "object") return base;
  const o = x as Partial<CV>;
  const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const tpl = ["classic", "modern", "ats", "academic", "executive", "europass"];
  const settings = { ...base.settings, ...(o.settings ?? {}) };
  return {
    ...base,
    personal: { ...base.personal, ...(o.personal ?? {}) },
    summary: str(o.summary),
    experience: arr(o.experience),
    education: arr(o.education),
    skills: arr(o.skills),
    languages: arr(o.languages),
    certifications: arr(o.certifications),
    projects: arr(o.projects),
    custom: arr<CV["custom"][number]>(o.custom).map((c) => ({ ...c, entries: arr(c.entries) })),
    letter: { ...base.letter, ...(o.letter ?? {}) },
    job: str(o.job),
    settings: {
      ...settings,
      lang: settings.lang === "tr" ? "tr" : "en",
      template: tpl.includes(settings.template) ? settings.template : "classic",
      order: arr<string>(settings.order).length ? arr<string>(settings.order) : base.settings.order,
      hidden: arr<string>(settings.hidden),
    },
  };
}

export function newDoc(name: string, cv?: CV): Doc {
  const c = cv ?? emptyCV();
  if (!cv) c.settings.lang = detectLang();
  return { id: uid(), name, updated: Date.now(), cv: c };
}

export function loadStore(defaultName: string): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Store;
      const docs = (Array.isArray(s.docs) ? s.docs : []).map((d) => ({ ...d, cv: normalize(d.cv) }));
      if (docs.length) return { docs, active: docs.some((d) => d.id === s.active) ? s.active : docs[0].id };
    }
    const old = localStorage.getItem(OLD_KEY);
    if (old) {
      const d = newDoc(defaultName, normalize(JSON.parse(old)));
      return { docs: [d], active: d.id };
    }
  } catch {
    /* ignore broken data */
  }
  const d = newDoc(defaultName);
  return { docs: [d], active: d.id };
}

export function saveStore(s: Store) {
  localStorage.setItem(KEY, JSON.stringify(s));
  localStorage.removeItem(OLD_KEY);
}
