import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { emptyCV, type CV } from "./types";
import { UI_STRINGS, UiContext, detectLang, type UiLang } from "./i18n";
import { sampleCV } from "./sample";
import { STEPS, DesignStep } from "./wizard/Steps";
import { CheckStep, scoreClass } from "./wizard/Check";
import { LetterForm } from "./wizard/Letter";
import { Preview, type Layout, type PreviewHandle } from "./layout/Preview";
import { LEVELS } from "./layout/density";
import { loadStore, newDoc, normalize, saveStore, type Store } from "./store";
import { MAX_LINK, clearHash, readShared, shareLink } from "./share";
import { qualityChecks } from "./analysis";
import { APK_URL, inApp, saveBlob, shareNative } from "./native";

const UI_KEY = "openvitae.ui";
const CHECK_STEP = STEPS.length; // after the data steps
const DESIGN_STEP = STEPS.length + 1;

function fileBase(cv: CV, letter: boolean) {
  const n = cv.personal.fullName.trim().replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_|_$/g, "");
  const kind = letter ? (cv.settings.lang === "tr" ? "On_Yazi" : "Cover_Letter") : "CV";
  return n ? `${n}_${kind}` : kind;
}

export default function App() {
  const [uiLang, setUiLang] = useState<UiLang>(() => {
    const v = localStorage.getItem(UI_KEY);
    return v === "tr" || v === "en" ? v : detectLang();
  });
  const UI = UI_STRINGS[uiLang];
  const [store, setStore] = useState<Store>(() => loadStore(UI.untitled));
  const doc = store.docs.find((d) => d.id === store.active) ?? store.docs[0];
  const cv = doc.cv;

  const [mode, setMode] = useState<"cv" | "letter">("cv");
  const [step, setStep] = useState(0);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [layout, setLayout] = useState<Layout | null>(null);
  const [cvPages, setCvPages] = useState(0);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [shared, setShared] = useState<CV | null>(null);
  const preview = useRef<PreviewHandle>(null);
  const formRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    localStorage.setItem(UI_KEY, uiLang);
    document.documentElement.lang = uiLang;
  }, [uiLang]);

  const setCv = useCallback(
    (fn: (cv: CV) => CV) =>
      setStore((s) => ({ ...s, docs: s.docs.map((d) => (d.id === s.active ? { ...d, cv: fn(d.cv), updated: Date.now() } : d)) })),
    [],
  );
  const update = setCv;

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        saveStore(store);
      } catch {
        setError(UI.errSave);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [store, UI.errSave]);

  // A shared link opens as a banner; it is saved only if the user wants a copy.
  useEffect(() => {
    readShared().then((c) => {
      if (c) {
        setShared(c);
        setTab("preview");
      }
    });
  }, []);

  useEffect(() => {
    formRef.current?.scrollTo({ top: 0 });
  }, [step, mode]);

  const onLayout = useCallback(
    (l: Layout) => {
      setLayout(l);
      if (mode === "cv" && !shared) setCvPages(l.pages.length);
    },
    [mode, shared],
  );

  const shown = shared ?? cv;
  const quality = useMemo(() => qualityChecks(cv, cvPages), [cv, cvPages]);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 6000);
  };
  const closeMenu = () => menuRef.current?.removeAttribute("open");

  const downloadPdf = async () => {
    setBusy("pdf");
    setError("");
    try {
      const { exportPdf } = await import("./export/pdf");
      const name = shown.personal.fullName.trim();
      const title = mode === "letter" ? `${name} – ${UI.letterMode}` : `${name} – CV`;
      await exportPdf(preview.current!.pageElements(), shown.settings.paper, `${fileBase(shown, mode === "letter")}.pdf`, name, title);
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
      await exportDocx(shown, layout?.level ?? 1, `${fileBase(shown, mode === "letter")}.docx`, mode);
    } catch (e) {
      setError(`${UI.errDocx} ${(e as Error).message}`);
    } finally {
      setBusy("");
    }
  };

  const saveJson = () => {
    const blob = new Blob([JSON.stringify(cv, null, 2)], { type: "application/json" });
    saveBlob(blob, `${fileBase(cv, false)}.json`).catch(() => setError(UI.errFile));
  };

  const addDoc = (name: string, c?: CV) => {
    const d = newDoc(name, c);
    setStore((s) => ({ docs: [...s.docs, d], active: d.id }));
    setStep(0);
    setMode("cv");
  };

  const importAny = async (f: File) => {
    setError("");
    if (/\.json$/i.test(f.name) || f.type === "application/json") {
      try {
        const c = normalize(JSON.parse(await f.text()));
        addDoc(f.name.replace(/\.json$/i, ""), c);
      } catch {
        setError(UI.errImport);
      }
      return;
    }
    setBusy("import");
    try {
      const { importFile } = await import("./importer");
      const c = await importFile(f, cv.settings.lang);
      c.settings = { ...c.settings, template: cv.settings.template, accent: cv.settings.accent, paper: cv.settings.paper };
      addDoc(c.personal.fullName.trim() || f.name.replace(/\.\w+$/, ""), c);
      flash(UI.importDone);
    } catch {
      setError(UI.importFail);
    } finally {
      setBusy("");
    }
  };

  const share = async () => {
    closeMenu();
    const url = await shareLink(cv);
    if (url.length > MAX_LINK) {
      setError(UI.shareTooLong);
      return;
    }
    if (shareNative(url)) return;
    try {
      await navigator.clipboard.writeText(url);
      flash(UI.shareCopied);
    } catch {
      window.prompt(UI.share, url);
    }
  };

  const total = DESIGN_STEP + 1;
  const StepView = step < STEPS.length ? STEPS[step] : null;

  return (
    <UiContext.Provider value={UI}>
      <div className={`app tab-${tab}`}>
        <a className="skip" href="#editor">
          {UI.skipToForm}
        </a>
        <header className="topbar">
          <div className="brand">
            <img className="logo" src="/favicon.svg" alt="" width={34} height={34} />
            <span>
              <strong>{UI.appName}</strong>
              <small>{UI.tagline}</small>
            </span>
          </div>
          <nav className="top-actions" aria-label={UI.appName}>
            <div className="lang-switch" role="group" aria-label={UI.uiLanguage}>
              {(["tr", "en"] as const).map((l) => (
                <button type="button" key={l} className={uiLang === l ? "on" : ""} aria-pressed={uiLang === l} onClick={() => setUiLang(l)}>
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
            <label className="btn ghost small" title={UI.importHint}>
              {busy === "import" ? UI.importing : UI.importJson}
              <input
                type="file"
                accept=".json,application/json,.pdf,application/pdf,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) importAny(f);
                  e.target.value = "";
                }}
              />
            </label>
            <details className="menu" ref={menuRef}>
              <summary className="btn ghost small">{UI.more} ▾</summary>
              <div className="menu-list" role="menu">
                <button type="button" role="menuitem" onClick={() => (closeMenu(), setCv((c) => ({ ...sampleCV(c.settings.lang), settings: c.settings })))}>
                  {UI.sample}
                </button>
                <button type="button" role="menuitem" onClick={() => (closeMenu(), saveJson())}>
                  {UI.exportJson}
                </button>
                <button type="button" role="menuitem" onClick={share}>
                  {UI.share}
                </button>
                {!inApp && (
                  <a role="menuitem" href={APK_URL} rel="noopener" onClick={closeMenu}>
                    {UI.androidApp}
                  </a>
                )}
                <button
                  type="button"
                  role="menuitem"
                  className="danger"
                  onClick={() => {
                    closeMenu();
                    if (confirm(UI.resetConfirm)) {
                      setCv((c) => ({ ...emptyCV(), settings: c.settings }));
                      setStep(0);
                    }
                  }}
                >
                  {UI.reset}
                </button>
              </div>
            </details>
            <button type="button" className="btn primary small" disabled={!!busy} onClick={downloadPdf}>
              {busy === "pdf" ? "…" : UI.downloadPdf}
            </button>
            <button type="button" className="btn small" disabled={!!busy} onClick={downloadDocx}>
              {busy === "docx" ? "…" : UI.downloadDocx}
            </button>
          </nav>
        </header>

        {shared && (
          <div className="banner" role="status">
            <span>{UI.sharedOpened}</span>
            <button
              type="button"
              className="btn small primary"
              onClick={() => {
                addDoc(shared.personal.fullName.trim() || UI.untitled, shared);
                setShared(null);
                clearHash();
              }}
            >
              {UI.saveCopy}
            </button>
            <button
              type="button"
              className="btn small ghost"
              onClick={() => {
                setShared(null);
                clearHash();
              }}
            >
              {UI.dismiss}
            </button>
          </div>
        )}
        {notice && (
          <div className="banner info" role="status">
            {notice}
          </div>
        )}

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
          <section className="editor" id="editor" ref={formRef} tabIndex={-1} aria-label={UI.edit}>
            <div className="docbar">
              <label className="sr-only" htmlFor="doc-pick">
                {UI.myCvs}
              </label>
              <select
                id="doc-pick"
                value={doc.id}
                onChange={(e) => {
                  setStore((s) => ({ ...s, active: e.target.value }));
                  setStep(0);
                }}
              >
                {store.docs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name || UI.untitled}
                  </option>
                ))}
              </select>
              <input
                aria-label={UI.cvName}
                className="doc-name"
                value={doc.name}
                placeholder={UI.untitled}
                onChange={(e) => setStore((s) => ({ ...s, docs: s.docs.map((d) => (d.id === s.active ? { ...d, name: e.target.value } : d)) }))}
              />
              <button type="button" className="btn small ghost" onClick={() => addDoc(UI.newCv)} title={UI.newCv}>
                + {UI.newCv}
              </button>
              <button
                type="button"
                className="btn small ghost"
                onClick={() => addDoc(`${doc.name || UI.untitled} (2)`, structuredClone(cv))}
                title={UI.duplicate}
              >
                {UI.duplicate}
              </button>
              <button
                type="button"
                className="btn small ghost danger"
                onClick={() => {
                  if (!confirm(UI.deleteConfirm)) return;
                  setStore((s) => {
                    const docs = s.docs.filter((d) => d.id !== s.active);
                    if (!docs.length) docs.push(newDoc(UI.untitled));
                    return { docs, active: docs[0].id };
                  });
                  setStep(0);
                }}
              >
                {UI.deleteCv}
              </button>
            </div>

            <div className="mode-switch" role="tablist" aria-label={UI.myCvs}>
              <button role="tab" aria-selected={mode === "cv"} className={mode === "cv" ? "on" : ""} onClick={() => setMode("cv")}>
                {UI.cvMode}
              </button>
              <button role="tab" aria-selected={mode === "letter"} className={mode === "letter" ? "on" : ""} onClick={() => setMode("letter")}>
                {UI.letterMode}
              </button>
            </div>

            {mode === "cv" && (
              <nav aria-label={UI.steps.join(", ")}>
                <ol className="stepper">
                  {UI.steps.map((s, i) => (
                    <li key={s}>
                      <button
                        type="button"
                        className={i === step ? "on" : i < step ? "done" : ""}
                        onClick={() => setStep(i)}
                        aria-current={i === step ? "step" : undefined}
                      >
                        <span className="n" aria-hidden="true">
                          {i + 1}
                        </span>
                        <span className="t">{s}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            {error && (
              <div className="alert" role="alert">
                {error}
              </div>
            )}
            <form className="step" onSubmit={(e) => e.preventDefault()}>
              {mode === "letter" ? (
                <LetterForm cv={cv} update={update} />
              ) : StepView ? (
                <StepView cv={cv} update={update} />
              ) : step === CHECK_STEP ? (
                <CheckStep cv={cv} update={update} pages={cvPages} goTo={setStep} />
              ) : (
                <DesignStep cv={cv} update={update} onPdf={downloadPdf} onDocx={downloadDocx} busy={busy} />
              )}
            </form>
            {mode === "cv" && (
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
            )}
            <p className="privacy">{UI.privacy}</p>
          </section>

          <section className="viewer" aria-label={UI.preview}>
            <div className="viewer-bar">
              <span aria-live="polite">{layout ? UI.pages(layout.pages.length) : "…"}</span>
              <span className="viewer-meta">
                {!shared && mode === "cv" && (
                  <button
                    type="button"
                    className={`score-chip ${scoreClass(quality.score)}`}
                    onClick={() => {
                      setStep(CHECK_STEP);
                      setTab("edit");
                    }}
                  >
                    {UI.score} {quality.score}
                  </button>
                )}
                <span className="muted">
                  {shown.settings.fit === "auto" ? `${UI.autoFit} · ` : ""}
                  {layout ? `${LEVELS[layout.level].fs} pt` : ""}
                </span>
              </span>
            </div>
            <Preview ref={preview} cv={shown} kind={mode} onLayout={onLayout} />
          </section>
        </main>
      </div>
    </UiContext.Provider>
  );
}
