import type { CvLang } from "./types";

/** Section headings printed on the CV, in the CV's own language. */
export const HEADINGS: Record<CvLang, Record<string, string>> = {
  en: {
    summary: "Summary",
    profile: "Profile",
    experience: "Experience",
    education: "Education",
    skills: "Skills",
    languages: "Languages",
    certifications: "Certifications",
    projects: "Projects",
    contact: "Contact",
    present: "Present",
  },
  tr: {
    summary: "Özet",
    profile: "Profil",
    experience: "İş Deneyimi",
    education: "Eğitim",
    skills: "Yetenekler",
    languages: "Diller",
    certifications: "Sertifikalar",
    projects: "Projeler",
    contact: "İletişim",
    present: "Halen",
  },
  de: {
    summary: "Kurzprofil",
    profile: "Profil",
    experience: "Berufserfahrung",
    education: "Ausbildung",
    skills: "Kenntnisse",
    languages: "Sprachen",
    certifications: "Zertifikate",
    projects: "Projekte",
    contact: "Kontakt",
    present: "heute",
  },
};

const MONTHS: Record<CvLang, string[]> = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  tr: ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"],
  de: ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sep.", "Okt.", "Nov.", "Dez."],
};

/** "2023-04" -> "Apr 2023"; anything else is shown as typed. */
export function fmtMonth(v: string, lang: CvLang): string {
  const m = /^(\d{4})-(\d{2})$/.exec(v.trim());
  if (!m) return v.trim();
  const i = Number(m[2]) - 1;
  return i >= 0 && i < 12 ? `${MONTHS[lang][i]} ${m[1]}` : m[1];
}

export function fmtRange(start: string, end: string, current: boolean, lang: CvLang): string {
  const s = fmtMonth(start, lang);
  const e = current ? HEADINGS[lang].present : fmtMonth(end, lang);
  if (s && e) return `${s} – ${e}`;
  return s || e;
}

/** Interface strings. English only for now; other languages plug in here. */
export const UI = {
  appName: "Open Vitae",
  tagline: "CV builder that runs in your browser",
  steps: ["Personal", "Summary", "Experience", "Education", "Skills", "Extras", "Design"],
  next: "Next",
  back: "Back",
  add: "Add",
  remove: "Remove",
  moveUp: "Move up",
  moveDown: "Move down",
  edit: "Edit",
  preview: "Preview",
  downloadPdf: "PDF",
  downloadDocx: "Word",
  sample: "Load sample",
  reset: "Clear all",
  importJson: "Import",
  exportJson: "Save data",
  resetConfirm: "Clear every field? This cannot be undone.",
  privacy: "Your data stays in this browser. Nothing is uploaded.",
  pages: (n: number) => (n === 1 ? "1 page" : `${n} pages`),
  autoFit: "Auto fit",
};
