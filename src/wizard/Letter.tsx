import type { CV, CvLang } from "../types";
import { fmtRange, useT } from "../i18n";
import { Area, Field } from "./fields";

type Update = (fn: (cv: CV) => CV) => void;

function today(lang: CvLang) {
  return new Date().toLocaleDateString(lang === "tr" ? "tr-TR" : "en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/** A plain draft built from the CV, for the user to rewrite. No AI, no network. */
export function draftLetter(cv: CV): CV["letter"] {
  const L = cv.settings.lang;
  const p = cv.personal;
  const role = p.title.trim() || (L === "tr" ? "ilgili pozisyon" : "the advertised role");
  const last = cv.experience[0];
  const skills = cv.skills.flatMap((s) => s.items.split(",").map((x) => x.trim()).filter(Boolean)).slice(0, 4);
  const firstBullet = last?.bullets.split(/\n+/).map((x) => x.trim()).find(Boolean);
  if (L === "tr") {
    return {
      recipient: "İnsan Kaynakları\nŞirket Adı\nŞehir",
      date: today(L),
      subject: `${role} pozisyonu için başvuru`,
      greeting: "Sayın Yetkili,",
      body: [
        `Şirketinizin ${role} pozisyonu için başvurumu bilgilerinize sunarım.`,
        last
          ? `${last.company.trim() || "Son görevimde"} bünyesinde ${last.role.trim() || "çalıştığım"} olarak (${fmtRange(last.start, last.end, last.current, L)}) ${firstBullet ? firstBullet.charAt(0).toLocaleLowerCase("tr") + firstBullet.slice(1).replace(/\.$/, "") : "önemli projelerde görev aldım"}.`
          : "Bu alandaki bilgi ve deneyimimi ekibinize katmak istiyorum.",
        skills.length ? `${skills.join(", ")} konularındaki yetkinliğimle ekibinize hızla katkı sağlayabileceğime inanıyorum.` : "Ekibinize hızla katkı sağlayabileceğime inanıyorum.",
        "Görüşme fırsatı için şimdiden teşekkür eder, değerlendirmenizi rica ederim.",
      ].join("\n\n"),
      closing: "Saygılarımla,",
    };
  }
  return {
    recipient: "Hiring Manager\nCompany name\nCity",
    date: today(L),
    subject: `Application for ${role}`,
    greeting: "Dear Hiring Manager,",
    body: [
      `I am writing to apply for the ${role} position.`,
      last
        ? `As ${last.role.trim() || "a team member"} at ${last.company.trim() || "my current employer"} (${fmtRange(last.start, last.end, last.current, L)}), I ${firstBullet ? firstBullet.charAt(0).toLowerCase() + firstBullet.slice(1).replace(/\.$/, "") : "worked on projects that matter to the business"}.`
        : "I would welcome the chance to bring my knowledge and energy to your team.",
      skills.length ? `With strengths in ${skills.join(", ")}, I am confident I can contribute quickly.` : "I am confident I can contribute quickly.",
      "Thank you for your time and consideration. I look forward to hearing from you.",
    ].join("\n\n"),
    closing: "Kind regards,",
  };
}

export function LetterForm({ cv, update }: { cv: CV; update: Update }) {
  const t = useT();
  const l = cv.letter;
  const set = (k: keyof CV["letter"]) => (v: string) => update((c) => ({ ...c, letter: { ...c.letter, [k]: v } }));
  return (
    <>
      <header className="step-intro">
        <h2>{t.letterTitle}</h2>
        <p>{t.letterIntro}</p>
      </header>
      <div className="grid">
        <div className="wide">
          <button
            type="button"
            className="btn small"
            onClick={() => {
              if (!l.body.trim() || confirm(t.letterDraftConfirm)) update((c) => ({ ...c, letter: draftLetter(c) }));
            }}
          >
            {t.letterDraft}
          </button>
        </div>
        <Area label={t.recipient} rows={3} value={l.recipient} onChange={set("recipient")} placeholder={t.recipientPh} />
        <Field label={t.letterDate} value={l.date} onChange={set("date")} placeholder={today(cv.settings.lang)} />
        <Field label={t.subject} value={l.subject} onChange={set("subject")} placeholder={t.subjectPh} />
        <Field label={t.greeting} value={l.greeting} onChange={set("greeting")} placeholder={t.greetingPh} wide />
        <Area label={t.letterBody} rows={12} value={l.body} onChange={set("body")} hint={t.letterBodyHint} />
        <Field label={t.closing} value={l.closing} onChange={set("closing")} placeholder={t.closingPh} wide />
      </div>
    </>
  );
}
