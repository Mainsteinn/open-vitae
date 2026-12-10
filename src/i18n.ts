import { createContext, useContext } from "react";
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
    yourName: "Your Name",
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
    yourName: "Adınız Soyadınız",
  },
};

const MONTHS: Record<CvLang, string[]> = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  tr: ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"],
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

export type UiLang = "en" | "tr";

const en = {
  appName: "Open Vitae",
  tagline: "CV builder that runs in your browser",
  steps: ["Personal", "Summary", "Experience", "Education", "Skills", "Extras", "Design"],
  next: "Next",
  back: "Back",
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
  uiLanguage: "Interface language",
  errSave: "Could not save in this browser (storage full?). Use “Save data” to keep a copy.",
  errPdf: "PDF export failed:",
  errDocx: "Word export failed:",
  errImport: "That file is not an Open Vitae data file.",
  preparing: "Preparing…",

  personalTitle: "Personal details",
  personalIntro: "Start with who you are and how recruiters can reach you.",
  fullName: "Full name",
  jobTitle: "Job title",
  jobTitlePh: "e.g. Marketing Manager",
  email: "Email",
  phone: "Phone",
  location: "City, Country",
  website: "Website",
  websitePh: "yoursite.com",
  linkedin: "LinkedIn",
  photo: "Photo (optional, shown in the Modern template)",
  choosePhoto: "Choose photo",
  changePhoto: "Change photo",
  photoHint: "Many employers in the US and UK prefer CVs without a photo.",

  summaryTitle: "Professional summary",
  summaryIntro: "Two to four sentences on your experience, strengths and what you are looking for.",
  summary: "Summary",
  summaryPh: "Product designer with 6 years of experience in…",
  words: (n: number) => `${n} words. 40 to 80 words reads well.`,

  start: "Start",
  end: "End",
  currentJob: "I currently work here",

  expTitle: "Work experience",
  expIntro: "Most recent first. Use one line per achievement and lead with results and numbers.",
  addPosition: "Add position",
  position: "Position",
  company: "Company",
  place: "Location",
  achievements: "Achievements",
  achievementsPh: "Grew monthly revenue by 25% by…\nLed a team of 5 to…",
  onePerLineBullet: "One per line. Each line becomes a bullet point.",

  eduTitle: "Education",
  eduIntro: "Degrees, schools and programmes, most recent first.",
  addEducation: "Add education",
  educationN: "Education",
  degree: "Degree / programme",
  school: "School",
  eduDetails: "Details (optional)",
  eduDetailsHint: "Honours, thesis, GPA. One per line.",

  skillsTitle: "Skills and languages",
  skillsIntro: "Group related skills. Use the words that appear in the job adverts you apply to.",
  skills: "Skills",
  addSkillGroup: "Add skill group",
  skillGroup: "Skill group",
  groupName: "Group name (optional)",
  groupNamePh: "e.g. Software",
  skillsPh: "Excel, SQL, Power BI",
  commaHint: "Separate with commas.",
  languages: "Languages",
  addLanguage: "Add language",
  language: "Language",
  level: "Level",
  levelPh: "Native, C1, Fluent…",

  extrasTitle: "Projects and certifications",
  extrasIntro: "Optional. Add what makes your profile stronger for the role.",
  projects: "Projects",
  addProject: "Add project",
  project: "Project",
  name: "Name",
  yearOrDate: "Year or date",
  link: "Link (optional)",
  description: "Description",
  onePerLine: "One per line.",
  certifications: "Certifications",
  addCertification: "Add certification",
  certification: "Certification",
  issuer: "Issuer",
  date: "Date",

  designTitle: "Design and download",
  designIntro: "Pick a layout. The preview updates as you go, and the text size adjusts itself to fill the pages neatly.",
  template: "Template",
  accent: "Accent colour",
  customColour: "Custom colour",
  cvLanguage: "CV language (headings and dates)",
  paper: "Paper size",
  textSize: "Text size",
  textAuto: "Automatic (fit to the fewest pages)",
  showPhoto: "Show photo",
  dlPdf: "Download PDF",
  dlDocx: "Download Word (.docx)",

  templates: {
    classic: ["Classic", "Reverse-chronological, one column, serif type. The safe choice for most industries."],
    modern: ["Modern", "Two columns with a sidebar for contact, skills and languages. Good for tech and creative roles."],
    ats: ["ATS Minimal", "Plain single column with standard headings, built to be read cleanly by applicant tracking systems."],
  } as Record<string, [string, string]>,
};

export type Strings = typeof en;

const tr: Strings = {
  appName: "Open Vitae",
  tagline: "Tarayıcınızda çalışan CV oluşturucu",
  steps: ["Kişisel", "Özet", "Deneyim", "Eğitim", "Yetenekler", "Ekler", "Tasarım"],
  next: "İleri",
  back: "Geri",
  remove: "Sil",
  moveUp: "Yukarı taşı",
  moveDown: "Aşağı taşı",
  edit: "Düzenle",
  preview: "Önizleme",
  downloadPdf: "PDF",
  downloadDocx: "Word",
  sample: "Örnek yükle",
  reset: "Tümünü temizle",
  importJson: "İçe aktar",
  exportJson: "Veriyi kaydet",
  resetConfirm: "Tüm alanlar temizlensin mi? Bu işlem geri alınamaz.",
  privacy: "Verileriniz bu tarayıcıda kalır. Hiçbir şey sunucuya gönderilmez.",
  pages: (n: number) => `${n} sayfa`,
  autoFit: "Otomatik sığdırma",
  uiLanguage: "Arayüz dili",
  errSave: "Bu tarayıcıya kaydedilemedi (depolama dolu olabilir). Bir kopya için “Veriyi kaydet”i kullanın.",
  errPdf: "PDF oluşturulamadı:",
  errDocx: "Word dosyası oluşturulamadı:",
  errImport: "Bu dosya bir Open Vitae veri dosyası değil.",
  preparing: "Hazırlanıyor…",

  personalTitle: "Kişisel bilgiler",
  personalIntro: "Kim olduğunuzu ve işverenlerin size nasıl ulaşacağını yazarak başlayın.",
  fullName: "Ad soyad",
  jobTitle: "Unvan",
  jobTitlePh: "ör. Pazarlama Müdürü",
  email: "E-posta",
  phone: "Telefon",
  location: "Şehir, Ülke",
  website: "Web sitesi",
  websitePh: "siteniz.com",
  linkedin: "LinkedIn",
  photo: "Fotoğraf (isteğe bağlı, Modern şablonda görünür)",
  choosePhoto: "Fotoğraf seç",
  changePhoto: "Fotoğrafı değiştir",
  photoHint: "ABD ve İngiltere'deki birçok işveren fotoğrafsız CV tercih eder.",

  summaryTitle: "Profesyonel özet",
  summaryIntro: "Deneyiminizi, güçlü yönlerinizi ve aradığınız işi iki ila dört cümleyle anlatın.",
  summary: "Özet",
  summaryPh: "6 yıllık deneyime sahip ürün tasarımcısı…",
  words: (n: number) => `${n} kelime. 40 ila 80 kelime idealdir.`,

  start: "Başlangıç",
  end: "Bitiş",
  currentJob: "Halen burada çalışıyorum",

  expTitle: "İş deneyimi",
  expIntro: "En yeniden eskiye doğru. Her başarıyı ayrı satıra yazın, sonuç ve rakamlarla başlayın.",
  addPosition: "Pozisyon ekle",
  position: "Pozisyon",
  company: "Şirket",
  place: "Konum",
  achievements: "Başarılar",
  achievementsPh: "Aylık geliri %25 artırdım…\n5 kişilik ekibe liderlik ettim…",
  onePerLineBullet: "Her satır ayrı bir madde işareti olur.",

  eduTitle: "Eğitim",
  eduIntro: "Dereceler, okullar ve programlar, en yeniden eskiye.",
  addEducation: "Eğitim ekle",
  educationN: "Eğitim",
  degree: "Bölüm / derece",
  school: "Okul",
  eduDetails: "Ayrıntılar (isteğe bağlı)",
  eduDetailsHint: "Onur derecesi, tez, not ortalaması. Her biri ayrı satırda.",

  skillsTitle: "Yetenekler ve diller",
  skillsIntro: "Benzer yetenekleri gruplayın. Başvurduğunuz ilanlardaki ifadeleri kullanın.",
  skills: "Yetenekler",
  addSkillGroup: "Yetenek grubu ekle",
  skillGroup: "Yetenek grubu",
  groupName: "Grup adı (isteğe bağlı)",
  groupNamePh: "ör. Yazılım",
  skillsPh: "Excel, SQL, Power BI",
  commaHint: "Virgülle ayırın.",
  languages: "Diller",
  addLanguage: "Dil ekle",
  language: "Dil",
  level: "Seviye",
  levelPh: "Ana dil, C1, İleri…",

  extrasTitle: "Projeler ve sertifikalar",
  extrasIntro: "İsteğe bağlı. Profilinizi pozisyon için güçlendiren her şeyi ekleyin.",
  projects: "Projeler",
  addProject: "Proje ekle",
  project: "Proje",
  name: "Ad",
  yearOrDate: "Yıl veya tarih",
  link: "Bağlantı (isteğe bağlı)",
  description: "Açıklama",
  onePerLine: "Her biri ayrı satırda.",
  certifications: "Sertifikalar",
  addCertification: "Sertifika ekle",
  certification: "Sertifika",
  issuer: "Veren kurum",
  date: "Tarih",

  designTitle: "Tasarım ve indirme",
  designIntro: "Bir düzen seçin. Önizleme siz yazdıkça güncellenir, yazı boyutu sayfaları düzgün dolduracak şekilde kendiliğinden ayarlanır.",
  template: "Şablon",
  accent: "Vurgu rengi",
  customColour: "Özel renk",
  cvLanguage: "CV dili (başlıklar ve tarihler)",
  paper: "Kâğıt boyutu",
  textSize: "Yazı boyutu",
  textAuto: "Otomatik (en az sayfaya sığdır)",
  showPhoto: "Fotoğrafı göster",
  dlPdf: "PDF indir",
  dlDocx: "Word indir (.docx)",

  templates: {
    classic: ["Klasik", "Tersine kronolojik, tek sütun, tırnaklı yazı tipi. Çoğu sektör için güvenli seçim."],
    modern: ["Modern", "İletişim, yetenek ve diller için kenar çubuklu iki sütun. Teknoloji ve yaratıcı roller için uygun."],
    ats: ["ATS Sade", "Standart başlıklı yalın tek sütun. Aday takip sistemlerinin sorunsuz okuması için tasarlandı."],
  },
};

export const UI_STRINGS: Record<UiLang, Strings> = { en, tr };
export const UiContext = createContext<Strings>(en);
export const useT = () => useContext(UiContext);

export function detectLang(): UiLang {
  return typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("tr") ? "tr" : "en";
}
