export type TemplateId = "classic" | "modern" | "ats";
export type CvLang = "en" | "tr" | "de";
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

export interface Settings {
  template: TemplateId;
  accent: string;
  lang: CvLang;
  paper: Paper;
  fit: "auto" | number; // "auto" or a density level index
  showPhoto: boolean;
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
  settings: { template: "classic", accent: "#1f3a5f", lang: "en", paper: "a4", fit: "auto", showPhoto: true },
});
