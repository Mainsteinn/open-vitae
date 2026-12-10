import type { ReactNode } from "react";
import { uid, type CV, type CvLang, type Paper, type TemplateId } from "../types";
import { Area, Field, ListEditor } from "./fields";
import { TEMPLATES } from "../templates/blocks";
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
  return (
    <>
      <Intro title="Personal details">Start with who you are and how recruiters can reach you.</Intro>
      <div className="grid">
        <Field label="Full name" value={p.fullName} onChange={set("fullName")} wide autoComplete="name" />
        <Field label="Job title" value={p.title} onChange={set("title")} placeholder="e.g. Marketing Manager" wide />
        <Field label="Email" type="email" value={p.email} onChange={set("email")} autoComplete="email" />
        <Field label="Phone" type="tel" value={p.phone} onChange={set("phone")} autoComplete="tel" />
        <Field label="City, Country" value={p.location} onChange={set("location")} />
        <Field label="Website" value={p.website} onChange={set("website")} placeholder="yoursite.com" />
        <Field label="LinkedIn" value={p.linkedin} onChange={set("linkedin")} placeholder="linkedin.com/in/…" wide />
        <div className="field wide">
          <span className="flabel">Photo (optional, shown in the Modern template)</span>
          <div className="photo-row">
            {p.photo && <img src={p.photo} alt="" className="photo-thumb" />}
            <label className="btn small">
              {p.photo ? "Change photo" : "Choose photo"}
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
                Remove
              </button>
            )}
          </div>
          <span className="fhint">Many employers in the US and UK prefer CVs without a photo.</span>
        </div>
      </div>
    </>
  );
}

function SummaryStep({ cv, update }: StepProps) {
  return (
    <>
      <Intro title="Professional summary">Two to four sentences on your experience, strengths and what you are looking for.</Intro>
      <Area
        label="Summary"
        rows={7}
        value={cv.summary}
        onChange={(v) => update((c) => ({ ...c, summary: v }))}
        placeholder="Product designer with 6 years of experience in…"
        hint={`${cv.summary.trim().split(/\s+/).filter(Boolean).length} words. 40 to 80 words reads well.`}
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
  return (
    <>
      <Field label="Start" type="month" value={props.start} onChange={(v) => props.onChange({ start: v })} />
      <Field label="End" type="month" value={props.end} disabled={props.current} onChange={(v) => props.onChange({ end: v })} />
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
  return (
    <>
      <Intro title="Work experience">Most recent first. Use one line per achievement and lead with results and numbers.</Intro>
      <ListEditor
        items={cv.experience}
        onChange={(experience) => update((c) => ({ ...c, experience }))}
        addLabel="Add position"
        create={() => ({ id: uid(), role: "", company: "", location: "", start: "", end: "", current: false, bullets: "" })}
        title={(e, i) => e.role || e.company || `Position ${i + 1}`}
        render={(e, set) => (
          <>
            <Field label="Job title" value={e.role} onChange={(role) => set({ role })} />
            <Field label="Company" value={e.company} onChange={(company) => set({ company })} />
            <Field label="Location" value={e.location} onChange={(location) => set({ location })} wide />
            <Dates start={e.start} end={e.end} current={e.current} currentLabel="I currently work here" onChange={set} />
            <Area
              label="Achievements"
              value={e.bullets}
              onChange={(bullets) => set({ bullets })}
              placeholder={"Grew monthly revenue by 25% by…\nLed a team of 5 to…"}
              hint="One per line. Each line becomes a bullet point."
            />
          </>
        )}
      />
    </>
  );
}

function EducationStep({ cv, update }: StepProps) {
  return (
    <>
      <Intro title="Education">Degrees, schools and programmes, most recent first.</Intro>
      <ListEditor
        items={cv.education}
        onChange={(education) => update((c) => ({ ...c, education }))}
        addLabel="Add education"
        create={() => ({ id: uid(), degree: "", school: "", location: "", start: "", end: "", details: "" })}
        title={(e, i) => e.degree || e.school || `Education ${i + 1}`}
        render={(e, set) => (
          <>
            <Field label="Degree / programme" value={e.degree} onChange={(degree) => set({ degree })} />
            <Field label="School" value={e.school} onChange={(school) => set({ school })} />
            <Field label="Location" value={e.location} onChange={(location) => set({ location })} wide />
            <Dates start={e.start} end={e.end} onChange={set} />
            <Area label="Details (optional)" rows={2} value={e.details} onChange={(details) => set({ details })} hint="Honours, thesis, GPA. One per line." />
          </>
        )}
      />
    </>
  );
}

function SkillsStep({ cv, update }: StepProps) {
  return (
    <>
      <Intro title="Skills and languages">Group related skills. Use the words that appear in the job adverts you apply to.</Intro>
      <h3 className="sub-h">Skills</h3>
      <ListEditor
        items={cv.skills}
        onChange={(skills) => update((c) => ({ ...c, skills }))}
        addLabel="Add skill group"
        create={() => ({ id: uid(), name: "", items: "" })}
        title={(s, i) => s.name || `Skill group ${i + 1}`}
        render={(s, set) => (
          <>
            <Field label="Group name (optional)" value={s.name} onChange={(name) => set({ name })} placeholder="e.g. Software" wide />
            <Field label="Skills" value={s.items} onChange={(items) => set({ items })} placeholder="Excel, SQL, Power BI" hint="Separate with commas." wide />
          </>
        )}
      />
      <h3 className="sub-h">Languages</h3>
      <ListEditor
        items={cv.languages}
        onChange={(languages) => update((c) => ({ ...c, languages }))}
        addLabel="Add language"
        create={() => ({ id: uid(), name: "", level: "" })}
        title={(l, i) => l.name || `Language ${i + 1}`}
        render={(l, set) => (
          <>
            <Field label="Language" value={l.name} onChange={(name) => set({ name })} />
            <Field label="Level" value={l.level} onChange={(level) => set({ level })} placeholder="Native, C1, Fluent…" />
          </>
        )}
      />
    </>
  );
}

function ExtrasStep({ cv, update }: StepProps) {
  return (
    <>
      <Intro title="Projects and certifications">Optional. Add what makes your profile stronger for the role.</Intro>
      <h3 className="sub-h">Projects</h3>
      <ListEditor
        items={cv.projects}
        onChange={(projects) => update((c) => ({ ...c, projects }))}
        addLabel="Add project"
        create={() => ({ id: uid(), name: "", link: "", date: "", bullets: "" })}
        title={(p, i) => p.name || `Project ${i + 1}`}
        render={(p, set) => (
          <>
            <Field label="Name" value={p.name} onChange={(name) => set({ name })} />
            <Field label="Year or date" value={p.date} onChange={(date) => set({ date })} placeholder="2024" />
            <Field label="Link (optional)" value={p.link} onChange={(link) => set({ link })} wide />
            <Area label="Description" rows={3} value={p.bullets} onChange={(bullets) => set({ bullets })} hint="One per line." />
          </>
        )}
      />
      <h3 className="sub-h">Certifications</h3>
      <ListEditor
        items={cv.certifications}
        onChange={(certifications) => update((c) => ({ ...c, certifications }))}
        addLabel="Add certification"
        create={() => ({ id: uid(), name: "", issuer: "", date: "" })}
        title={(c, i) => c.name || `Certification ${i + 1}`}
        render={(c, set) => (
          <>
            <Field label="Name" value={c.name} onChange={(name) => set({ name })} wide />
            <Field label="Issuer" value={c.issuer} onChange={(issuer) => set({ issuer })} />
            <Field label="Date" type="month" value={c.date} onChange={(date) => set({ date })} />
          </>
        )}
      />
    </>
  );
}

const ACCENTS = ["#1f3a5f", "#0f5e6e", "#2f6b3a", "#7a2e2e", "#5a3d7a", "#333840"];

export function DesignStep({ cv, update, onPdf, onDocx, busy }: StepProps & { onPdf: () => void; onDocx: () => void; busy: string }) {
  const s = cv.settings;
  const set = <K extends keyof CV["settings"]>(k: K, v: CV["settings"][K]) => update((c) => ({ ...c, settings: { ...c.settings, [k]: v } }));
  return (
    <>
      <Intro title="Design and download">Pick a layout. The preview updates as you go, and the text size adjusts itself to fill the pages neatly.</Intro>
      <div className="tpl-grid" role="radiogroup" aria-label="Template">
        {TEMPLATES.map((t) => (
          <button
            type="button"
            role="radio"
            aria-checked={s.template === t.id}
            key={t.id}
            className={`tpl-card${s.template === t.id ? " on" : ""}`}
            onClick={() => set("template", t.id as TemplateId)}
          >
            <span className={`tpl-thumb th-${t.id}`} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            <strong>{t.name}</strong>
            <span>{t.blurb}</span>
          </button>
        ))}
      </div>

      <div className="grid settings">
        {s.template !== "ats" && (
          <div className="field wide">
            <span className="flabel">Accent colour</span>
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
              <input type="color" value={s.accent} onChange={(e) => set("accent", e.target.value)} aria-label="Custom colour" />
            </div>
          </div>
        )}
        <label className="field">
          <span className="flabel">CV language (headings and dates)</span>
          <select value={s.lang} onChange={(e) => set("lang", e.target.value as CvLang)}>
            <option value="en">English</option>
            <option value="tr">Türkçe</option>
            <option value="de">Deutsch</option>
          </select>
        </label>
        <label className="field">
          <span className="flabel">Paper size</span>
          <select value={s.paper} onChange={(e) => set("paper", e.target.value as Paper)}>
            <option value="a4">A4</option>
            <option value="letter">US Letter</option>
          </select>
        </label>
        <label className="field wide">
          <span className="flabel">Text size</span>
          <select value={String(s.fit)} onChange={(e) => set("fit", e.target.value === "auto" ? "auto" : Number(e.target.value))}>
            <option value="auto">Automatic (fit to the fewest pages)</option>
            {LEVELS.map((l, i) => (
              <option key={i} value={i}>
                {l.fs} pt
              </option>
            ))}
          </select>
        </label>
        {s.template === "modern" && cv.personal.photo && (
          <label className="check wide">
            <input type="checkbox" checked={s.showPhoto} onChange={(e) => set("showPhoto", e.target.checked)} />
            Show photo
          </label>
        )}
      </div>

      <div className="export-row">
        <button type="button" className="btn primary" disabled={!!busy} onClick={onPdf}>
          {busy === "pdf" ? "Preparing…" : "Download PDF"}
        </button>
        <button type="button" className="btn" disabled={!!busy} onClick={onDocx}>
          {busy === "docx" ? "Preparing…" : "Download Word (.docx)"}
        </button>
      </div>
    </>
  );
}

export const STEPS = [PersonalStep, SummaryStep, ExperienceStep, EducationStep, SkillsStep, ExtrasStep];
