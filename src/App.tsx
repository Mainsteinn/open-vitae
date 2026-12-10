import { useCallback, useEffect, useRef, useState } from "react";
import { emptyCV, type CV } from "./types";
import { UI_STRINGS, UiContext, detectLang, type UiLang } from "./i18n";
import { sampleCV } from "./sample";
import { STEPS, DesignStep } from "./wizard/Steps";
import { Preview, type Layout, type PreviewHandle } from "./layout/Preview";
import { LEVELS } from "./layout/density";

const KEY = "openvitae.cv";
const UI_KEY = "openvitae.ui";
// Interface design direction under review: ?ui=corporate | minimal | focus
const UI_THEME = new URLSearchParams(location.search).get("ui") || "corporate";

function load(): CV {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return normalize(JSON.parse(raw));
  } catch {
    /* ignore broken data */
  }
  const cv = emptyCV();
  cv.settings.lang = detectLang();
  return cv;
}

/** Accepts saved or imported data and fills in anything missing. */
function normalize(x: unknown): CV {
  const base = emptyCV();
  if (!x || typeof x !== "object") return base;
  const o = x as Partial<CV>;
  const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  return {
    ...base,
    personal: { ...base.personal, ...(o.personal ?? {}) },
    summary: typeof o.summary === "string" ? o.summary : "",
    experience: arr(o.experience),
    education: arr(o.education),
    skills: arr(o.skills),
    languages: arr(o.languages),
    certifications: arr(o.certifications),
    projects: arr(o.projects),
    settings: { ...base.settings, ...(o.settings ?? {}), lang: o.settings?.lang === "tr" ? "tr" : "en" },
  };
}

function fileBase(cv: CV) {
  const n = cv.personal.fullName.trim().replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_|_$/g, "");
  return n ? `${n}_CV` : "CV";
}

export default function App() {
  const [cv, setCv] = useState<CV>(load);
  const [uiLang, setUiLang] = useState<UiLang>(() => {
    const v = localStorage.getItem(UI_KEY);
    return v === "tr" || v === "en" ? v : detectLang();
  });
  const UI = UI_STRINGS[uiLang];
  useEffect(() => {
    localStorage.setItem(UI_KEY, uiLang);
    document.documentElement.lang = uiLang;
  }, [uiLang]);
  const [step, setStep] = useState(0);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [layout, setLayout] = useState<Layout | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const preview = useRef<PreviewHandle>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const update = useCallback((fn: (cv: CV) => CV) => setCv((c) => fn(c)), []);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(cv));
      } catch {
        setError(UI.errSave);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [cv]);

  useEffect(() => {
    formRef.current?.scrollTo({ top: 0 });
  }, [step]);

  const total = STEPS.length + 1;
  const StepView = STEPS[step];

  const downloadPdf = async () => {
    setBusy("pdf");
    setError("");
    try {
      const { exportPdf } = await import("./export/pdf");
      await exportPdf(preview.current!.pageElements(), cv.settings.paper, `${fileBase(cv)}.pdf`, cv.personal.fullName.trim());
    } catch (e) {
      setError(`${UI.errPdf} ${(e as Error).message}`);
    } finally {
      setBusy("");
    }
  };

  const downloadDocx = async () => {
    setBusy("docx");
    setError("");
    try {
      const { exportDocx } = await import("./export/docx");
      await exportDocx(cv, layout?.level ?? 1, `${fileBase(cv)}.docx`);
    } catch (e) {
      setError(`${UI.errDocx} ${(e as Error).message}`);
    } finally {
      setBusy("");
    }
  };

  const saveJson = () => {
    const blob = new Blob([JSON.stringify(cv, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${fileBase(cv)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const importJson = async (f: File) => {
    try {
      setCv(normalize(JSON.parse(await f.text())));
      setError("");
    } catch {
      setError(UI.errImport);
    }
  };

  return (
    <UiContext.Provider value={UI}>
    <div className={`app tab-${tab}`} data-ui={UI_THEME}>
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            OV
          </span>
          <span>
            <strong>{UI.appName}</strong>
            <small>{UI.tagline}</small>
          </span>
        </div>
        <nav className="top-actions">
          <div className="lang-switch" role="group" aria-label={UI.uiLanguage}>
            {(["tr", "en"] as const).map((l) => (
              <button type="button" key={l} className={uiLang === l ? "on" : ""} aria-pressed={uiLang === l} onClick={() => setUiLang(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
          <button type="button" className="btn ghost small" onClick={() => setCv((c) => ({ ...sampleCV(c.settings.lang), settings: c.settings }))}>
            {UI.sample}
          </button>
          <label className="btn ghost small">
            {UI.importJson}
            <input type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
          </label>
          <button type="button" className="btn ghost small" onClick={saveJson}>
            {UI.exportJson}
          </button>
          <button
            type="button"
            className="btn ghost small danger"
            onClick={() => {
              if (confirm(UI.resetConfirm)) {
                setCv((c) => ({ ...emptyCV(), settings: c.settings }));
                setStep(0);
              }
            }}
          >
            {UI.reset}
          </button>
          <button type="button" className="btn primary small" disabled={!!busy} onClick={downloadPdf}>
            {busy === "pdf" ? "…" : UI.downloadPdf}
          </button>
          <button type="button" className="btn small" disabled={!!busy} onClick={downloadDocx}>
            {busy === "docx" ? "…" : UI.downloadDocx}
          </button>
        </nav>
      </header>

      <div className="mobile-tabs" role="tablist">
        <button role="tab" aria-selected={tab === "edit"} className={tab === "edit" ? "on" : ""} onClick={() => setTab("edit")}>
          {UI.edit}
        </button>
        <button role="tab" aria-selected={tab === "preview"} className={tab === "preview" ? "on" : ""} onClick={() => setTab("preview")}>
          {UI.preview}
          {layout ? ` · ${UI.pages(layout.pages.length)}` : ""}
        </button>
      </div>

      <main className="workspace">
        <section className="editor" ref={formRef}>
          <ol className="stepper">
            {UI.steps.map((s, i) => (
              <li key={s}>
                <button type="button" className={i === step ? "on" : i < step ? "done" : ""} onClick={() => setStep(i)} aria-current={i === step ? "step" : undefined}>
                  <span className="n">{i + 1}</span>
                  <span className="t">{s}</span>
                </button>
              </li>
            ))}
          </ol>
          {error && (
            <div className="alert" role="alert">
              {error}
            </div>
          )}
          <form className="step" onSubmit={(e) => e.preventDefault()}>
            {step < STEPS.length ? (
              <StepView cv={cv} update={update} />
            ) : (
              <DesignStep cv={cv} update={update} onPdf={downloadPdf} onDocx={downloadDocx} busy={busy} />
            )}
          </form>
          <div className="step-nav">
            <button type="button" className="btn ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>
              ← {UI.back}
            </button>
            <span className="muted">
              {step + 1} / {total}
            </span>
            {step < total - 1 ? (
              <button type="button" className="btn primary" onClick={() => setStep(step + 1)}>
                {UI.next} →
              </button>
            ) : (
              <span />
            )}
          </div>
          <p className="privacy">{UI.privacy}</p>
        </section>

        <section className="viewer" aria-label={UI.preview}>
          <div className="viewer-bar">
            <span>{layout ? UI.pages(layout.pages.length) : "…"}</span>
            <span className="muted">
              {cv.settings.fit === "auto" ? `${UI.autoFit} · ` : ""}
              {layout ? `${LEVELS[layout.level].fs} pt` : ""}
            </span>
          </div>
          <Preview ref={preview} cv={cv} onLayout={setLayout} />
        </section>
      </main>
    </div>
    </UiContext.Provider>
  );
}
