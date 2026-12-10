export type TemplateId = "classic" | "modern" | "ats" | "academic" | "executive" | "europass";
export type CvLang = "en" | "tr";
export type Paper = "a4" | "letter";

export interface Personal {
  fullName: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
  photo: string; // data URL, optional
}

export interface Experience {
  id: string;
  role: string;
  company: string;
  location: string;
  start: string; // "YYYY-MM" or free text
  end: string;
  current: boolean;
  bullets: string; // one per line
}

export interface Education {
  id: string;
  degree: string;
  school: string;
  location: string;
  start: string;
  end: string;
  details: string; // one per line
}

export interface SkillGroup {
  id: string;
  name: string; // optional label, e.g. "Languages & Frameworks"
  items: string; // comma separated
}

export interface Language {
  id: string;
  name: string;
  level: string;
}

export interface Certification {
  id: string;
  name: string;
  issuer: string;
  date: string;
}

export interface Project {
  id: string;
  name: string;
  link: string;
  date: string;
  bullets: string;
}

export interface CustomEntry {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  bullets: string;
}

export interface CustomSection {
  id: string;
  title: string;
  entries: CustomEntry[];
}

export interface Letter {
  recipient: string; // name and address, one line each
  date: string;
  subject: string;
  greeting: string;
  body: string; // paragraphs separated by blank lines
  closing: string;
}

/** Built-in section keys; custom sections use "custom:<id>". */
export const BUILTIN_SECTIONS = ["summary", "experience", "education", "skills", "projects", "certifications", "languages"] as const;
export type SectionKey = (typeof BUILTIN_SECTIONS)[number] | `custom:${string}`;

export interface Settings {
  template: TemplateId;
  accent: string;
  lang: CvLang;
  paper: Paper;
  fit: "auto" | number; // "auto" or a density level index
  showPhoto: boolean;
  order: string[]; // section keys in print order
  hidden: string[]; // section keys left off the CV
}

export interface CV {
  version: 1;
  personal: Personal;
  summary: string;
  experience: Experience[];
  education: Education[];
  skills: SkillGroup[];
  languages: Language[];
  certifications: Certification[];
  projects: Project[];
  custom: CustomSection[];
  letter: Letter;
  job: string; // job advert text for the match check
  settings: Settings;
}

export const uid = () => Math.random().toString(36).slice(2, 10);

export const emptyCV = (): CV => ({
  version: 1,
  personal: { fullName: "", title: "", email: "", phone: "", location: "", website: "", linkedin: "", photo: "" },
  summary: "",
  experience: [],
  education: [],
  skills: [],
  languages: [],
  certifications: [],
  projects: [],
  custom: [],
  letter: { recipient: "", date: "", subject: "", greeting: "", body: "", closing: "" },
  job: "",
  settings: {
    template: "classic",
    accent: "#1f3a5f",
    lang: "en",
    paper: "a4",
    fit: "auto",
    showPhoto: true,
    order: [...BUILTIN_SECTIONS],
    hidden: [],
  },
});

/** Section keys in print order: saved order first, then anything new. */
export function sectionOrder(cv: CV): string[] {
  const all: string[] = [...BUILTIN_SECTIONS, ...cv.custom.map((c) => `custom:${c.id}`)];
  const known = cv.settings.order.filter((k) => all.includes(k));
  return [...known, ...all.filter((k) => !known.includes(k))];
}
