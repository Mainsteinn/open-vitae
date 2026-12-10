import type { CV } from "./types";

/* ------------------------------------------------------------------ */
/*  Job advert match                                                   */
/* ------------------------------------------------------------------ */

const STOP_EN = `a about above after again against all also am an and any are as at be because been before being below between both but by can could
did do does doing down during each few for from further had has have having he her here hers him his how i if in into is it its itself just
me more most my no nor not now of off on once only or other our ours out over own same she should so some such than that the their theirs them
then there these they this those through to too under until up very was we were what when where which while who whom why will with would you
your yours etc via per including include includes within across ability able strong excellent good great well new using use work working works
job role position candidate candidates team teams company companies we're you'll year years experience experienced plus preferred required
requirements responsibilities responsible skills skill knowledge understanding opportunity apply looking join must nice have least based
environment level related relevant degree field fast paced day days help helps support supporting other others ideal etc e.g i.e
hiring hire seeking seek matters matter love passionate passion world bonus nice want wants get make like thing things way ways`.split(/\s+/);

const STOP_TR = `ve veya ile ya da de da ki bu şu o bir için gibi olarak olan olarak en çok daha her hem ise ama fakat ancak çünkü kadar sonra önce
olan olmak olması olup olacak olmalı olmayan olabilir bulunan bulunmak sahip tercih tercihen aday adaylar adayların ekip ekibe ekibimize şirket
şirketimiz firma firmamız iş işi işe pozisyon pozisyonu görev görevler sorumluluklar sorumlu yıl yıllık yılı deneyim deneyimli deneyimi tecrübe
tecrübeli bilgi bilgisi bilgili konusunda alanında iyi güçlü yüksek etkin etkili yeni yetkinlik yetkinliği arıyoruz aranan beklenen nitelikler
genel tanım katılacak çalışacak çalışma çalışmak üzere tam zamanlı en az mezun mezunu tercihen kullanım kullanımı kullanabilen
olarak tüm bizim sizin bize size biz siz ilgili mümkün alan alanı dair başta dahil şekilde içinde arasında
artı sebebi sebebidir avantaj avantajdır avantajlı tercih tercihimiz önemli konu konularında sahibi`.split(/\s+/);

const STOP = new Set([...STOP_EN, ...STOP_TR]);

/** Lower-cases with Turkish rules and keeps tech tokens like c++, c#, node.js. */
function tokens(text: string): string[] {
  return (
    text
      .toLowerCase()
      .replace(/\u0307/g, "")
      .replace(/[“”"'’`()[\]{}<>!?;:*•·|/\\]/g, " ")
      .match(/[\p{L}\p{N}][\p{L}\p{N}+#.\-]*/gu) ?? []
  )
    .map((t) => t.replace(/[.\-]+$/, ""))
    .filter((t) => t.length > 1);
}

// Turkish verb and copula endings ("geliştirecek", "arıyoruz", "sebebidir") are not skills.
const TR_VERB = /(ecek|acak|ecektir|acaktır|iyor|ıyor|uyor|üyor|iyoruz|ıyoruz|uyoruz|üyoruz|dir|dır|dur|dür|tir|tır|tur|tür|mektedir|maktadır)$/;
const isWord = (t: string) => !STOP.has(t) && !/^\d+$/.test(t) && t.length > 1 && !(t.length > 5 && TR_VERB.test(t));

/** Loose stem so Turkish suffixes still match: "yönetimi" ~ "yönetim". */
const stem = (t: string) => (t.length > 6 ? t.slice(0, Math.max(5, t.length - 3)) : t);

export function cvText(cv: CV): string {
  return [
    cv.personal.title,
    cv.summary,
    ...cv.experience.flatMap((e) => [e.role, e.company, e.bullets]),
    ...cv.education.flatMap((e) => [e.degree, e.school, e.details]),
    ...cv.skills.flatMap((s) => [s.name, s.items]),
    ...cv.languages.map((l) => l.name),
    ...cv.certifications.flatMap((c) => [c.name, c.issuer]),
    ...cv.projects.flatMap((p) => [p.name, p.bullets]),
    ...cv.custom.flatMap((c) => [c.title, ...c.entries.flatMap((e) => [e.title, e.subtitle, e.bullets])]),
  ].join("\n");
}

export interface MatchResult {
  keywords: { term: string; found: boolean; weight: number }[];
  score: number; // 0-100
}

/**
 * Picks the terms an advert repeats or names as tools (single words and
 * two-word phrases) and checks which ones the CV mentions.
 */
export function matchJob(cv: CV, advert: string): MatchResult {
  const words = tokens(advert);
  const freq = new Map<string, number>();
  const add = (k: string, w: number) => freq.set(k, (freq.get(k) ?? 0) + w);
  for (let i = 0; i < words.length; i++) {
    const a = words[i];
    if (!isWord(a)) continue;
    // Tech-looking tokens (c++, node.js, ci/cd, sql) weigh more.
    add(a, /[+#.]|^[a-z]{2,4}$/.test(a) && !/[ğüşıöç]/.test(a) ? 1.5 : 1);
    const b = words[i + 1];
    if (b && isWord(b)) add(`${a} ${b}`, 0.9);
  }
  // Keep phrases only when they repeat, and drop single words fully covered by a kept phrase.
  let list = [...freq.entries()].filter(([k, v]) => (k.includes(" ") ? v >= 1.8 : true));
  const phrases = list.filter(([k]) => k.includes(" ")).map(([k]) => k);
  list = list.filter(([k, v]) => k.includes(" ") || !phrases.some((p) => p.split(" ").includes(k)) || v >= 2);
  list.sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
  const top = list.slice(0, 24);

  const cvTokens = tokens(cvText(cv));
  const have = new Set(cvTokens.map(stem));
  const cvJoined = ` ${cvTokens.join(" ")} `;
  const keywords = top.map(([term, weight]) => ({
    term,
    weight,
    found: term.includes(" ") ? cvJoined.includes(` ${term} `) || term.split(" ").every((w) => have.has(stem(w))) : have.has(stem(term)),
  }));
  const total = keywords.reduce((s, k) => s + k.weight, 0);
  const got = keywords.filter((k) => k.found).reduce((s, k) => s + k.weight, 0);
  return { keywords, score: total ? Math.round((got / total) * 100) : 0 };
}

/* ------------------------------------------------------------------ */
/*  Quality checks                                                     */
/* ------------------------------------------------------------------ */

export type CheckId =
  | "name"
  | "email"
  | "phone"
  | "title"
  | "summaryLen"
  | "experience"
  | "dates"
  | "dateOrder"
  | "bulletsCount"
  | "numbers"
  | "longBullets"
  | "weakPhrases"
  | "firstPerson"
  | "skills"
  | "education"
  | "pages";

export interface Check {
  id: CheckId;
  ok: boolean;
  weight: number;
  step: number; // wizard step that fixes it
  detail?: string; // e.g. the offending phrase
}

const WEAK = [
  "responsible for",
  "worked on",
  "helped with",
  "helped to",
  "duties included",
  "tasked with",
  "involved in",
  "sorumluydum",
  "sorumlu oldum",
  "görev aldım",
  "yardımcı oldum",
  "çalıştım",
  "katkıda bulundum",
  "ilgilendim",
];

const FIRST_PERSON = /(?<!\p{L})(I|me|my|mine|My|Ben|ben|benim|Benim|bana)(?!\p{L})/u;

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const bulletLines = (s: string) => s.split(/\n+/).map((x) => x.trim()).filter(Boolean);

export function qualityChecks(cv: CV, pages: number): { checks: Check[]; score: number } {
  const p = cv.personal;
  const exp = cv.experience.filter((e) => e.role.trim() || e.company.trim());
  const allBullets = [...exp.flatMap((e) => bulletLines(e.bullets)), ...cv.projects.flatMap((x) => bulletLines(x.bullets))];
  const skillCount = cv.skills.flatMap((s) => s.items.split(",").map((x) => x.trim()).filter(Boolean)).length;
  const sumWords = words(cv.summary);
  const texts = [...allBullets, cv.summary].flatMap((b) => [b.toLowerCase(), b.toLocaleLowerCase("tr")]);
  const weak = WEAK.find((w) => texts.some((b) => b.includes(w)));
  const fp = [cv.summary, ...allBullets].find((t) => FIRST_PERSON.test(t));
  const withNumbers = allBullets.filter((b) => /\d/.test(b)).length;
  const long = allBullets.find((b) => words(b) > 32);
  const badOrder = exp.find((e) => !e.current && /^\d{4}-\d{2}$/.test(e.start) && /^\d{4}-\d{2}$/.test(e.end) && e.end < e.start);

  const checks: Check[] = [
    { id: "name", ok: !!p.fullName.trim(), weight: 8, step: 0 },
    { id: "email", ok: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim()), weight: 8, step: 0 },
    { id: "phone", ok: p.phone.replace(/\D/g, "").length >= 7, weight: 5, step: 0 },
    { id: "title", ok: !!p.title.trim(), weight: 4, step: 0 },
    { id: "summaryLen", ok: sumWords >= 25 && sumWords <= 90, weight: 7, step: 1, detail: String(sumWords) },
    { id: "experience", ok: exp.length > 0, weight: 10, step: 2 },
    { id: "dates", ok: exp.length > 0 && exp.every((e) => e.start.trim() && (e.current || e.end.trim())), weight: 6, step: 2 },
    { id: "dateOrder", ok: !badOrder, weight: 4, step: 2, detail: badOrder?.role || badOrder?.company },
    {
      id: "bulletsCount",
      ok: exp.length > 0 && exp.every((e) => bulletLines(e.bullets).length >= 2 && bulletLines(e.bullets).length <= 7),
      weight: 7,
      step: 2,
    },
    { id: "numbers", ok: allBullets.length > 0 && withNumbers / allBullets.length >= 0.4, weight: 8, step: 2, detail: `${withNumbers}/${allBullets.length}` },
    { id: "longBullets", ok: !long, weight: 4, step: 2, detail: long ? `${long.slice(0, 60)}…` : undefined },
    { id: "weakPhrases", ok: !weak, weight: 5, step: 2, detail: weak },
    { id: "firstPerson", ok: !fp, weight: 4, step: 2, detail: fp ? `${fp.slice(0, 60)}…` : undefined },
    { id: "skills", ok: skillCount >= 6, weight: 7, step: 4, detail: String(skillCount) },
    { id: "education", ok: cv.education.some((e) => e.degree.trim() || e.school.trim()), weight: 6, step: 3 },
    { id: "pages", ok: pages > 0 && pages <= 2, weight: 7, step: 7, detail: String(pages) },
  ];
  const total = checks.reduce((s, c) => s + c.weight, 0);
  const got = checks.filter((c) => c.ok).reduce((s, c) => s + c.weight, 0);
  return { checks, score: Math.round((got / total) * 100) };
}
