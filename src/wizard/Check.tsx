import { useMemo } from "react";
import { uid, type CV } from "../types";
import { useT } from "../i18n";
import { matchJob, qualityChecks } from "../analysis";

type Update = (fn: (cv: CV) => CV) => void;

export function scoreClass(n: number) {
  return n >= 80 ? "good" : n >= 55 ? "fair" : "poor";
}

export function CheckStep({ cv, update, pages, goTo }: { cv: CV; update: Update; pages: number; goTo: (step: number) => void }) {
  const t = useT();
  const q = useMemo(() => qualityChecks(cv, pages), [cv, pages]);
  const m = useMemo(() => (cv.job.trim() ? matchJob(cv, cv.job) : null), [cv]);

  const addSkill = (term: string) =>
    update((c) => {
      const skills = c.skills.length ? c.skills.slice() : [{ id: uid(), name: "", items: "" }];
      const last = skills[skills.length - 1];
      skills[skills.length - 1] = { ...last, items: last.items.trim() ? `${last.items.trim()}, ${term}` : term };
      return { ...c, skills };
    });

  return (
    <>
      <header className="step-intro">
        <h2>{t.checkTitle}</h2>
        <p>{t.checkIntro}</p>
      </header>

      <section className="panel" aria-labelledby="q-title">
        <div className="panel-head">
          <h3 id="q-title" className="sub-h">
            {t.qualityTitle}
          </h3>
          <span className={`score ${scoreClass(q.score)}`} aria-label={`${t.score}: ${q.score}/100`}>
            {q.score}
            <small>/100</small>
          </span>
        </div>
        <ul className="checks">
          {q.checks.map((c) => (
            <li key={c.id} className={c.ok ? "ok" : "bad"}>
              <span className="mark" aria-hidden="true">
                {c.ok ? "✓" : "!"}
              </span>
              <span className="ctext">
                {t.checks[c.id]}
                {!c.ok && c.detail && <small>{c.detail}</small>}
              </span>
              {!c.ok && (
                <button type="button" className="btn small ghost" onClick={() => goTo(c.step)}>
                  {t.fix}
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="panel" aria-labelledby="m-title">
        <div className="panel-head">
          <h3 id="m-title" className="sub-h">
            {t.matchTitle}
          </h3>
          {m && m.keywords.length > 0 && (
            <span className={`score ${scoreClass(m.score)}`} aria-live="polite">
              %{m.score}
            </span>
          )}
        </div>
        <p className="fhint">{t.matchIntro}</p>
        <label className="field wide">
          <span className="sr-only">{t.matchTitle}</span>
          <textarea rows={7} value={cv.job} placeholder={t.jobPh} onChange={(e) => update((c) => ({ ...c, job: e.target.value }))} />
        </label>
        {m && m.keywords.length > 0 && (
          <>
            <p className="match-line">{t.matchScore(m.score)}</p>
            <div className="kw-groups">
              <div>
                <h4>{t.missing}</h4>
                <ul className="kws">
                  {m.keywords
                    .filter((k) => !k.found)
                    .map((k) => (
                      <li key={k.term} className="kw miss">
                        {k.term}
                        <button type="button" className="kw-add" title={t.addToSkills} aria-label={`${t.addToSkills}: ${k.term}`} onClick={() => addSkill(k.term)}>
                          +
                        </button>
                      </li>
                    ))}
                </ul>
              </div>
              <div>
                <h4>{t.found}</h4>
                <ul className="kws">
                  {m.keywords
                    .filter((k) => k.found)
                    .map((k) => (
                      <li key={k.term} className="kw hit">
                        {k.term}
                      </li>
                    ))}
                </ul>
              </div>
            </div>
            <p className="fhint">{t.matchTip}</p>
          </>
        )}
      </section>
    </>
  );
}
