import { sectionOrder, uid, type CV, type CustomSection } from "../types";
import { HEADINGS, useT } from "../i18n";
import { Area, Field, ListEditor } from "./fields";

type Update = (fn: (cv: CV) => CV) => void;

/** Order and visibility of the CV sections (Design step). */
export function SectionOrder({ cv, update }: { cv: CV; update: Update }) {
  const t = useT();
  const order = sectionOrder(cv);
  const H = HEADINGS[cv.settings.lang];
  const name = (k: string) =>
    k.startsWith("custom:") ? cv.custom.find((c) => `custom:${c.id}` === k)?.title.trim() || t.customSection : H[k] ?? k;
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    const next = order.slice();
    [next[i], next[j]] = [next[j], next[i]];
    update((c) => ({ ...c, settings: { ...c.settings, order: next } }));
  };
  const toggle = (k: string) =>
    update((c) => ({
      ...c,
      settings: { ...c.settings, hidden: c.settings.hidden.includes(k) ? c.settings.hidden.filter((x) => x !== k) : [...c.settings.hidden, k] },
    }));
  return (
    <div className="field wide">
      <span className="flabel">{t.sectionsTitle}</span>
      <span className="fhint">{t.sectionsHint}</span>
      <ol className="sections">
        {order.map((k, i) => {
          const hidden = cv.settings.hidden.includes(k);
          return (
            <li key={k} className={hidden ? "off" : ""}>
              <span className="sname">
                {name(k)}
              </span>
              <button type="button" className="icon" aria-label={`${t.moveUp}: ${name(k)}`} disabled={i === 0} onClick={() => move(i, -1)}>
                ↑
              </button>
              <button type="button" className="icon" aria-label={`${t.moveDown}: ${name(k)}`} disabled={i === order.length - 1} onClick={() => move(i, 1)}>
                ↓
              </button>
              <button type="button" className="btn small ghost" aria-pressed={!hidden} onClick={() => toggle(k)}>
                {hidden ? t.show : t.hide}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Editor for user-defined sections (Extras step). */
export function CustomSections({ cv, update }: { cv: CV; update: Update }) {
  const t = useT();
  const setSections = (custom: CustomSection[]) => update((c) => ({ ...c, custom }));
  return (
    <>
      <h3 className="sub-h">{t.customTitle}</h3>
      <p className="fhint">{t.customHint}</p>
      <ListEditor
        items={cv.custom}
        onChange={setSections}
        addLabel={t.addSection}
        create={() => ({ id: uid(), title: "", entries: [{ id: uid(), title: "", subtitle: "", date: "", bullets: "" }] })}
        title={(s, i) => s.title || `${t.customSection} ${i + 1}`}
        render={(s, set) => (
          <>
            <Field label={t.sectionName} value={s.title} onChange={(title) => set({ title })} placeholder={t.sectionNamePh} wide />
            <div className="field wide">
              <ListEditor
                items={s.entries}
                onChange={(entries) => set({ entries })}
                addLabel={t.addEntry}
                create={() => ({ id: uid(), title: "", subtitle: "", date: "", bullets: "" })}
                title={(e, i) => e.title || `${t.entry} ${i + 1}`}
                render={(e, setE) => (
                  <>
                    <Field label={t.entryTitle} value={e.title} onChange={(title) => setE({ title })} />
                    <Field label={t.entrySubtitle} value={e.subtitle} onChange={(subtitle) => setE({ subtitle })} />
                    <Field label={t.date} value={e.date} onChange={(date) => setE({ date })} placeholder="2024" />
                    <Area label={t.entryText} rows={2} value={e.bullets} onChange={(bullets) => setE({ bullets })} hint={t.entryTextHint} />
                  </>
                )}
              />
            </div>
          </>
        )}
      />
    </>
  );
}
