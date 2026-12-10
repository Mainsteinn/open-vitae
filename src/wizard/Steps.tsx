import type { ReactNode } from "react";
import { uid, type CV, type CvLang, type Paper, type TemplateId } from "../types";
import { Area, Field, ListEditor } from "./fields";
import { CustomSections, SectionOrder } from "./Sections";
import { SIDEBAR_TEMPLATES, TEMPLATE_IDS } from "../templates/blocks";
import { useT } from "../i18n";
import { LEVELS } from "../layout/density";

type Update = (fn: (cv: CV) => CV) => void;
interface StepProps {
  cv: CV;
  update: Update;
}

const Intro = ({ title, children }: { title: string; children: ReactNode }) => (
  <header className="step-intro">
    <h2>{title}</h2>
    <p>{children}</p>
  </header>
);

/** Crops an uploaded picture to a centred circle and stores it as PNG. */
async function circlePhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const size = 480;
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d")!;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.clip();
    const s = Math.min(img.naturalWidth, img.naturalHeight);
    ctx.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
    return c.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}

function PersonalStep({ cv, update }: StepProps) {
  const p = cv.personal;
  const set = (k: keyof CV["personal"]) => (v: string) => update((c) => ({ ...c, personal: { ...c.personal, [k]: v } }));
  const t = useT();
  return (
    <>
      <Intro title={t.personalTitle}>{t.personalIntro}</Intro>
      <div className="grid">
        <Field label={t.fullName} value={p.fullName} onChange={set("fullName")} wide autoComplete="name" />
        <Field label={t.jobTitle} value={p.title} onChange={set("title")} placeholder={t.jobTitlePh} wide />
        <Field label={t.email} type="email" value={p.email} onChange={set("email")} autoComplete="email" />
        <Field label={t.phone} type="tel" value={p.phone} onChange={set("phone")} autoComplete="tel" />
        <Field label={t.location} value={p.location} onChange={set("location")} />
        <Field label={t.website} value={p.website} onChange={set("website")} placeholder={t.websitePh} />
        <Field label={t.linkedin} value={p.linkedin} onChange={set("linkedin")} placeholder="linkedin.com/in/…" wide />
        <div className="field wide">
          <span className="flabel">{t.photo}</span>
          <div className="photo-row">
            {p.photo && <img src={p.photo} alt="" className="photo-thumb" />}
            <label className="btn small">
              {p.photo ? t.changePhoto : t.choosePhoto}
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) set("photo")(await circlePhoto(f));
                  e.target.value = "";
                }}
              />
            </label>
            {p.photo && (
              <button type="button" className="btn small ghost" onClick={() => set("photo")("")}>
                {t.remove}
              </button>
            )}
          </div>
          <span className="fhint">{t.photoHint}</span>
        </div>
      </div>
    </>
  );
}

function SummaryStep({ cv, update }: StepProps) {
  const t = useT();
  return (
    <>
      <Intro title={t.summaryTitle}>{t.summaryIntro}</Intro>
      <Area
        label={t.summary}
        rows={7}
        value={cv.summary}
        onChange={(v) => update((c) => ({ ...c, summary: v }))}
        placeholder={t.summaryPh}
        hint={t.words(cv.summary.trim().split(/\s+/).filter(Boolean).length)}
      />
    </>
  );
}

function Dates(props: {
  start: string;
  end: string;
  current?: boolean;
  onChange: (patch: { start?: string; end?: string; current?: boolean }) => void;
  currentLabel?: string;
}) {
  const t = useT();
  return (
    <>
      <Field label={t.start} type="month" value={props.start} onChange={(v) => props.onChange({ start: v })} />
      <Field label={t.end} type="month" value={props.end} disabled={props.current} onChange={(v) => props.onChange({ end: v })} />
      {props.currentLabel && (
        <label className="check wide">
          <input type="checkbox" checked={!!props.current} onChange={(e) => props.onChange({ current: e.target.checked })} />
          {props.currentLabel}
        </label>
      )}
    </>
  );
}

function ExperienceStep({ cv, update }: StepProps) {
  const t = useT();
  return (
    <>
      <Intro title={t.expTitle}>{t.expIntro}</Intro>
      <ListEditor
        items={cv.experience}
        onChange={(experience) => update((c) => ({ ...c, experience }))}
        addLabel={t.addPosition}
        create={() => ({ id: uid(), role: "", company: "", location: "", start: "", end: "", current: false, bullets: "" })}
        title={(e, i) => e.role || e.company || `${t.position} ${i + 1}`}
        render={(e, set) => (
          <>
            <Field label={t.jobTitle} value={e.role} onChange={(role) => set({ role })} />
            <Field label={t.company} value={e.company} onChange={(company) => set({ company })} />
            <Field label={t.place} value={e.location} onChange={(location) => set({ location })} wide />
            <Dates start={e.start} end={e.end} current={e.current} currentLabel={t.currentJob} onChange={set} />
            <Area
              label={t.achievements}
              value={e.bullets}
              onChange={(bullets) => set({ bullets })}
              placeholder={t.achievementsPh}
              hint={t.onePerLineBullet}
            />
          </>
        )}
      />
    </>
  );
}

function EducationStep({ cv, update }: StepProps) {
  const t = useT();
  return (
    <>
      <Intro title={t.eduTitle}>{t.eduIntro}</Intro>
      <ListEditor
        items={cv.education}
        onChange={(education) => update((c) => ({ ...c, education }))}
        addLabel={t.addEducation}
        create={() => ({ id: uid(), degree: "", school: "", location: "", start: "", end: "", details: "" })}
        title={(e, i) => e.degree || e.school || `${t.educationN} ${i + 1}`}
        render={(e, set) => (
          <>
            <Field label={t.degree} value={e.degree} onChange={(degree) => set({ degree })} />
            <Field label={t.school} value={e.school} onChange={(school) => set({ school })} />
            <Field label={t.place} value={e.location} onChange={(location) => set({ location })} wide />
            <Dates start={e.start} end={e.end} onChange={set} />
            <Area label={t.eduDetails} rows={2} value={e.details} onChange={(details) => set({ details })} hint={t.eduDetailsHint} />
          </>
        )}
      />
    </>
  );
}

function SkillsStep({ cv, update }: StepProps) {
  const t = useT();
  return (
    <>
      <Intro title={t.skillsTitle}>{t.skillsIntro}</Intro>
      <h3 className="sub-h">{t.skills}</h3>
      <ListEditor
        items={cv.skills}
        onChange={(skills) => update((c) => ({ ...c, skills }))}
        addLabel={t.addSkillGroup}
        create={() => ({ id: uid(), name: "", items: "" })}
        title={(s, i) => s.name || `${t.skillGroup} ${i + 1}`}
        render={(s, set) => (
          <>
            <Field label={t.groupName} value={s.name} onChange={(name) => set({ name })} placeholder={t.groupNamePh} wide />
            <Field label={t.skills} value={s.items} onChange={(items) => set({ items })} placeholder={t.skillsPh} hint={t.commaHint} wide />
          </>
        )}
      />
      <h3 className="sub-h">{t.languages}</h3>
      <ListEditor
        items={cv.languages}
        onChange={(languages) => update((c) => ({ ...c, languages }))}
        addLabel={t.addLanguage}
        create={() => ({ id: uid(), name: "", level: "" })}
        title={(l, i) => l.name || `${t.language} ${i + 1}`}
        render={(l, set) => (
          <>
            <Field label={t.language} value={l.name} onChange={(name) => set({ name })} />
            <Field label={t.level} value={l.level} onChange={(level) => set({ level })} placeholder={t.levelPh} />
          </>
        )}
      />
    </>
  );
}

function ExtrasStep({ cv, update }: StepProps) {
  const t = useT();
  return (
    <>
      <Intro title={t.extrasTitle}>{t.extrasIntro}</Intro>
      <h3 className="sub-h">{t.projects}</h3>
      <ListEditor
        items={cv.projects}
        onChange={(projects) => update((c) => ({ ...c, projects }))}
        addLabel={t.addProject}
        create={() => ({ id: uid(), name: "", link: "", date: "", bullets: "" })}
        title={(p, i) => p.name || `${t.project} ${i + 1}`}
        render={(p, set) => (
          <>
            <Field label={t.name} value={p.name} onChange={(name) => set({ name })} />
            <Field label={t.yearOrDate} value={p.date} onChange={(date) => set({ date })} placeholder="2024" />
            <Field label={t.link} value={p.link} onChange={(link) => set({ link })} wide />
            <Area label={t.description} rows={3} value={p.bullets} onChange={(bullets) => set({ bullets })} hint={t.onePerLine} />
          </>
        )}
      />
      <h3 className="sub-h">{t.certifications}</h3>
      <ListEditor
        items={cv.certifications}
        onChange={(certifications) => update((c) => ({ ...c, certifications }))}
        addLabel={t.addCertification}
        create={() => ({ id: uid(), name: "", issuer: "", date: "" })}
        title={(c, i) => c.name || `${t.certification} ${i + 1}`}
        render={(c, set) => (
          <>
            <Field label={t.name} value={c.name} onChange={(name) => set({ name })} wide />
            <Field label={t.issuer} value={c.issuer} onChange={(issuer) => set({ issuer })} />
            <Field label={t.date} type="month" value={c.date} onChange={(date) => set({ date })} />
          </>
        )}
      />
      <CustomSections cv={cv} update={update} />
    </>
  );
}

const ACCENTS = ["#1f3a5f", "#0f5e6e", "#2f6b3a", "#7a2e2e", "#5a3d7a", "#333840"];

export function DesignStep({ cv, update, onPdf, onDocx, busy }: StepProps & { onPdf: () => void; onDocx: () => void; busy: string }) {
  const s = cv.settings;
  const t = useT();
  const set = <K extends keyof CV["settings"]>(k: K, v: CV["settings"][K]) => update((c) => ({ ...c, settings: { ...c.settings, [k]: v } }));
  return (
    <>
      <Intro title={t.designTitle}>{t.designIntro}</Intro>
      <div className="tpl-grid" role="radiogroup" aria-label={t.template}>
        {TEMPLATE_IDS.map((id) => (
          <button
            type="button"
            role="radio"
            aria-checked={s.template === id}
            key={id}
            className={`tpl-card${s.template === id ? " on" : ""}`}
            onClick={() => set("template", id as TemplateId)}
          >
            <span className={`tpl-thumb th-${id}`} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            <strong>{t.templates[id][0]}</strong>
            <span>{t.templates[id][1]}</span>
          </button>
        ))}
      </div>

      <div className="grid settings">
        {s.template !== "ats" && (
          <div className="field wide">
            <span className="flabel">{t.accent}</span>
            <div className="swatches">
              {ACCENTS.map((a) => (
                <button
                  type="button"
                  key={a}
                  className={`swatch${s.accent === a ? " on" : ""}`}
                  style={{ background: a }}
                  aria-label={a}
                  onClick={() => set("accent", a)}
                />
              ))}
              <input type="color" value={s.accent} onChange={(e) => set("accent", e.target.value)} aria-label={t.customColour} />
            </div>
          </div>
        )}
        <label className="field">
          <span className="flabel">{t.cvLanguage}</span>
          <select value={s.lang} onChange={(e) => set("lang", e.target.value as CvLang)}>
            <option value="en">English</option>
            <option value="tr">Türkçe</option>
          </select>
        </label>
        <label className="field">
          <span className="flabel">{t.paper}</span>
          <select value={s.paper} onChange={(e) => set("paper", e.target.value as Paper)}>
            <option value="a4">A4</option>
            <option value="letter">US Letter</option>
          </select>
        </label>
        <SectionOrder cv={cv} update={update} />
        <label className="field wide">
          <span className="flabel">{t.textSize}</span>
          <select value={String(s.fit)} onChange={(e) => set("fit", e.target.value === "auto" ? "auto" : Number(e.target.value))}>
            <option value="auto">{t.textAuto}</option>
            {LEVELS.map((l, i) => (
              <option key={i} value={i}>
                {l.fs} pt
              </option>
            ))}
          </select>
        </label>
        {SIDEBAR_TEMPLATES.includes(s.template) && cv.personal.photo && (
          <label className="check wide">
            <input type="checkbox" checked={s.showPhoto} onChange={(e) => set("showPhoto", e.target.checked)} />
            {t.showPhoto}
          </label>
        )}
      </div>

      <div className="export-row">
        <button type="button" className="btn primary" disabled={!!busy} onClick={onPdf}>
          {busy === "pdf" ? t.preparing : t.dlPdf}
        </button>
        <button type="button" className="btn" disabled={!!busy} onClick={onDocx}>
          {busy === "docx" ? t.preparing : t.dlDocx}
        </button>
      </div>
    </>
  );
}

export const STEPS = [PersonalStep, SummaryStep, ExperienceStep, EducationStep, SkillsStep, ExtrasStep];
