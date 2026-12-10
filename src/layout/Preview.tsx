import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { CV } from "../types";
import { buildColumns, buildLetter, SIDEBAR_TEMPLATES, type Block } from "../templates/blocks";
import { LEVELS, PAPER, densityVars } from "./density";
import { paginate } from "./paginate";

export interface Layout {
  level: number;
  pages: { side: string[]; main: string[] }[];
}

export interface PreviewHandle {
  pageElements(): HTMLElement[];
  layout(): Layout | null;
}

interface Props {
  cv: CV;
  kind?: "cv" | "letter";
  onLayout?: (l: Layout) => void;
}

let fontsPromise: Promise<unknown> | null = null;
function loadFonts() {
  if (!fontsPromise) {
    const faces = ["Carlito", "Caladea", "Arimo"].flatMap((f) => [
      `400 12px ${f}`,
      `700 12px ${f}`,
      `italic 400 12px ${f}`,
      `italic 700 12px ${f}`,
    ]);
    fontsPromise = Promise.all(faces.map((f) => document.fonts.load(f))).then(() => document.fonts.ready);
  }
  return fontsPromise;
}

/** Mixes a hex colour with white; `t` is the share of the colour. */
export function tint(hex: string, t: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#eef1f5";
  const n = parseInt(m[1], 16);
  const ch = [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(255 - (255 - c) * t));
  return `#${ch.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

function pageStyle(cv: CV, level: number): CSSProperties {
  const paper = PAPER[cv.settings.paper];
  return {
    ...densityVars(LEVELS[level]),
    "--accent": cv.settings.accent,
    "--tint": tint(cv.settings.accent, 0.1),
    "--pw": `${paper.w}px`,
    "--ph": `${paper.h}px`,
  } as CSSProperties;
}

function Page({ cv, kind, level, side, main, byId, measure }: {
  cv: CV;
  kind: string;
  level: number;
  side?: Block[];
  main: Block[];
  byId?: Map<string, Block>;
  measure?: boolean;
}) {
  const tpl = cv.settings.template;
  const render = (list: Block[]) =>
    list.map((b) => (
      <div key={b.id} data-b={b.id} className="bwrap">
        {(byId?.get(b.id) ?? b).el}
      </div>
    ));
  return (
    <div className={`page tpl-${tpl}${kind === "letter" ? " letter" : ""}${measure ? " measure" : ""}`} style={pageStyle(cv, level)} lang={cv.settings.lang}>
      {SIDEBAR_TEMPLATES.includes(tpl) && <div className="col side">{render(side ?? [])}</div>}
      <div className="col main">{render(main)}</div>
    </div>
  );
}

export const Preview = forwardRef<PreviewHandle, Props>(function Preview({ cv, kind = "cv", onLayout }, ref) {
  const cols = useMemo(() => (kind === "letter" ? buildLetter(cv) : buildColumns(cv)), [cv, kind]);
  const byId = useMemo(() => {
    const m = new Map<string, Block>();
    for (const b of [...(cols.side ?? []), ...cols.main]) m.set(b.id, b);
    return m;
  }, [cols]);

  const measureRef = useRef<HTMLDivElement>(null);
  const pagesRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [fontsReady, setFontsReady] = useState(false);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [scale, setScale] = useState(0.6);

  useEffect(() => {
    loadFonts().then(() => setFontsReady(true));
  }, []);

  // Measure every block at every density level and pick the layout.
  useLayoutEffect(() => {
    const root = measureRef.current?.querySelector<HTMLElement>(".page");
    if (!root || !fontsReady) return;
    const paper = PAPER[cv.settings.paper];
    const colEls = {
      side: root.querySelector<HTMLElement>(".col.side"),
      main: root.querySelector<HTMLElement>(".col.main")!,
    };
    const results: Layout[] = [];
    for (let lv = 0; lv < LEVELS.length; lv++) {
      for (const [k, v] of Object.entries(densityVars(LEVELS[lv]))) root.style.setProperty(k, v);
      const run = (el: HTMLElement | null, blocks: Block[] | undefined) => {
        if (!el || !blocks?.length) return [[]] as string[][];
        const cs = getComputedStyle(el);
        const pageH = paper.h - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        const hs = blocks.map((b) => el.querySelector<HTMLElement>(`[data-b="${CSS.escape(b.id)}"]`)!.getBoundingClientRect().height);
        return paginate(blocks, hs, pageH);
      };
      const side = run(colEls.side, cols.side);
      const main = run(colEls.main, cols.main);
      const n = Math.max(side.length, main.length);
      results.push({
        level: lv,
        pages: Array.from({ length: n }, (_, i) => ({ side: side[i] ?? [], main: main[i] ?? [] })),
      });
    }
    let chosen: Layout;
    if (cv.settings.fit === "auto") {
      const fewest = Math.min(...results.map((r) => r.pages.length));
      chosen = results.find((r) => r.pages.length === fewest)!;
    } else {
      chosen = results[Math.min(Math.max(cv.settings.fit, 0), LEVELS.length - 1)];
    }
    setLayout(chosen);
    onLayout?.(chosen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cols, fontsReady, cv.settings.paper, cv.settings.fit]);

  // Fit the pages to the width of the preview pane.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth - 32;
      setScale(Math.min(1.2, Math.max(0.2, w / PAPER[cv.settings.paper].w)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [cv.settings.paper]);

  useImperativeHandle(ref, () => ({
    pageElements: () => Array.from(pagesRef.current?.querySelectorAll<HTMLElement>(".page") ?? []),
    layout: () => layout,
  }));

  const paper = PAPER[cv.settings.paper];
  const pick = (ids: string[]) => ids.map((id) => byId.get(id)!).filter(Boolean);

  return (
    <div className="preview-frame" ref={frameRef}>
      <div className="measure-root" ref={measureRef} aria-hidden="true">
        <Page cv={cv} kind={kind} level={0} side={cols.side} main={cols.main} measure />
      </div>
      <div className="pages" ref={pagesRef} style={{ width: paper.w * scale }}>
        {layout &&
          layout.pages.map((p, i) => (
            <div key={i} className="page-slot" style={{ width: paper.w * scale, height: paper.h * scale }}>
              <div className="page-scale" style={{ transform: `scale(${scale})` }}>
                <Page cv={cv} kind={kind} level={layout.level} side={pick(p.side)} main={pick(p.main)} />
              </div>
              <div className="page-no">
                {i + 1} / {layout.pages.length}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
});
