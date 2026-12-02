import { Fragment, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { SailorMap3D, type MapControls } from '../components/sailor/map3d/SailorMap3D';
import { useSubjectInfo } from '../components/h/useSubjectInfo';
import { getAppLang } from '../lib/appLanguage';
import { goBack } from '../lib/goBack';
import { mindMapUp } from '@edu-ai/core/lib/knowledgeMap/view';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { mapGem, SAILOR_MAP_WORDS, subjectMapRoute } from '@edu-ai/core/lib/sailorMap3d/demoRoute';
import { MapLab } from '../components/sailor/map3d/MapLab';
import { mapLab, saveLabSections, useLabSections } from '../lib/mapLab';
import { labRoute } from '@edu-ai/core/lib/sailorMap3d/labRoute';
import { MapItemSheet, type MapItem } from '../components/map/MapItemSheet';
import { MindMap } from '../components/map/MindMap';
import { useAppStyle } from '../lib/appStyle';
import { subjectMapConfig } from '@edu-ai/core/lib/sailorMap3d/demoRoute';
import { buildMindMap, type MindNode } from '@edu-ai/core/lib/knowledgeMap/tree';
import { KNOWLEDGE_MAP_WORDS } from '@edu-ai/core/lib/knowledgeMap/words';

// A subject's knowledge map, opened from home's map section: in Sailor its islands in 3D (docs/sailor-3d-island.md),
// in the standard look a mind map (docs/knowledge-map.md). Both show the same dummy map for every subject for now (the
// user, 2026-11-18), to measure speed and feel.
export default function SubjectMapView() {
  return useAppStyle() === 'sailor' ? <SailorSubjectMap /> : <StandardSubjectMap />;
}

// The standard look: the subject as a mind map, a section or topic zoomed into, an item's sheet.
function StandardSubjectMap() {
  const { subjectKey = '' } = useParams();
  const navigate = useNavigate();
  const lang = getAppLang(), w = SAILOR_MAP_WORDS[lang], t = KNOWLEDGE_MAP_WORDS[lang];
  const name = useSubjectInfo(lang).name(subjectKey);
  const nodes = useMemo(() => buildMindMap(subjectMapConfig(subjectKey, lang), name), [subjectKey, lang, name]);
  const [focus, setFocus] = useState<string | null>(null);
  // an item tapped: its sheet (kept while it closes)
  const [selected, setSelected] = useState<string | null>(null), [shown, setShown] = useState<MapItem | null>(null);
  const openItem = (n: MindNode) => {
    setSelected(n.id);
    setShown({ name: n.name, topic: n.topic ?? '', where: `${n.topic} · ${t.section(n.section ?? 1)}`, fill: n.fill ?? 'none', difficulty: n.difficulty ?? 'advanced' });
  };
  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden overscroll-none bg-bg">
      {/* back: the page before, wherever the map is (2026-11-26, the user's call: it went a level up first); the chip
          at the map's edge goes up a level */}
      <PageHeader title={w.title(name)} onBack={() => goBack(navigate, '/')} wide />
      <main className="relative min-h-0 flex-1 overflow-hidden" aria-label={t.hint}>
        <MindMap nodes={nodes} lang={lang} focus={focus} onFocus={setFocus} selected={selected} onItem={openItem} />
        {/* Zoom out: a level up (2026-11-28, the user's call: the header's back went a level up before it left the page;
            that step back kept here, the back now leaves at once). At the bottom on the end side, as Sailor's map's
            buttons; only while a section or topic is open. H's round: the surface, lifted. */}
        {focus !== null && (
          <button
            type="button"
            aria-label={w.zoomOut}
            title={w.zoomOut}
            className="absolute bottom-[calc(16px+var(--deck-bottom,0px)+var(--deck-height,0px))] end-4 flex size-12 items-center justify-center rounded-full bg-surface text-text shadow-e2 transition-transform duration-100 active:scale-95"
            onClick={() => setFocus(mindMapUp(nodes, focus))}
          >
            <Minus className="size-5" strokeWidth={2.2} aria-hidden="true" />
          </button>
        )}
      </main>
      <MapItemSheet item={shown} open={!!selected} onClose={() => setSelected(null)} lang={lang} />
    </div>
  );
}

// Sailor: the islands in 3D.
function SailorSubjectMap() {
  const { subjectKey = '' } = useParams();
  const navigate = useNavigate();
  const lang = getAppLang(), w = SAILOR_MAP_WORDS[lang];
  const name = useSubjectInfo(lang).name(subjectKey);
  // The Design lab's map test data (development only, lib/mapLab): on, the test route made in its form.
  const lab = import.meta.env.DEV && mapLab.use() === 'on', labSections = useLabSections(lang);
  const route = useMemo(() => (lab ? labRoute(labSections) : subjectMapRoute(subjectKey, lang)), [lab, labSections, subjectKey, lang]);
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false);
  const placeholder = useLoadingPlaceholder(!ready && !failed);
  const controls = useRef<MapControls | null>(null), needle = useRef<SVGSVGElement>(null), readout = useRef<HTMLDivElement>(null);
  // a tapped gem: its item's sheet (dummy details for now)
  const [gem, setGem] = useState<{ island: number; gem: number } | null>(null), [shown, setShown] = useState<ReturnType<typeof mapGem>>(null);
  const item = gem ? mapGem(route, gem.island, gem.gem) : shown;
  const round = 'flex size-12 items-center justify-center rounded-full bg-surface text-text shadow-[0_6px_14px_-8px_rgba(20,50,80,0.6)] transition-transform duration-100 active:scale-95';
  return (
    // Fixed to the screen: the page itself never scrolls (labels and the test form spilling past the map made it), the
    // header stays at the top; only the test form's list scrolls, within itself.
    <div className="fixed inset-0 flex flex-col overflow-hidden overscroll-none bg-bg">
      <PageHeader title={w.title(name)} onBack={() => goBack(navigate, '/')} wide />
      <main className="relative min-h-0 flex-1 overflow-hidden" aria-label={w.hint}>
        {failed ? (
          <p className="p-8 text-center text-text-muted">{w.noWebgl}</p>
        ) : (
          <SailorMap3D key={lab ? JSON.stringify(route) : 'demo'} route={route} controlsRef={controls} needleRef={needle} readoutRef={import.meta.env.DEV ? readout : undefined} onReady={() => setReady(true)} onFail={() => setFailed(true)} onGem={(island, g) => { setGem({ island, gem: g }); setShown(mapGem(route, island, g)); }} />
        )}
        {lab && !failed && <MapLab lang={lang} sections={labSections} onApply={(next) => { setReady(false); setGem(null); saveLabSections(next); }} />}
        {!failed && (
          // At the bottom of the screen, on its end side (the user, 2026-11-20); the tilt under the compass
          <div className="absolute bottom-6 end-4 flex flex-col items-end gap-2">
            {/* The Design lab's measures (development): tilt from straight down · zoom (distance) · turn from north */}
            {/* (each measure its own row, its name then its value: in Arabic one line of names over one of values read
                in opposite orders) */}
            {import.meta.env.DEV && (
              <div ref={readout} className="grid grid-cols-[auto_auto] gap-x-2.5 gap-y-0.5 rounded-xl bg-surface/90 px-2.5 py-1.5 text-[11px] font-medium text-text-muted shadow-[0_6px_14px_-8px_rgba(20,50,80,0.6)]">
                {(['tilt', 'zoom', 'turn'] as const).map((m) => (
                  <Fragment key={m}><span>{w.measures[m]}</span><span data-m={m} dir="ltr" className="text-end font-semibold tabular-nums text-text" /></Fragment>
                ))}
              </div>
            )}
            <button type="button" aria-label={w.zoomIn} className={round} onClick={() => controls.current?.zoomIn()}><Plus className="size-5" strokeWidth={2.2} /></button>
            <button type="button" aria-label={w.zoomOut} className={round} onClick={() => controls.current?.zoomOut()}><Minus className="size-5" strokeWidth={2.2} /></button>
            <button type="button" aria-label={w.north} className={round} onClick={() => controls.current?.north()}>
              <svg ref={needle} viewBox="0 0 24 24" className="size-6"><path d="M12 3l4.5 9h-9z" fill="#E0533D" /><path d="M12 21l-4.5-9h9z" fill="#9AA3B5" /></svg>
            </button>
            <button type="button" aria-label={w.tilt} title={w.tilt} className={round} onClick={() => controls.current?.tilt()}>
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d="M3 17l5-8h13l-5 8z" /><path d="M12 3v4" /><path d="M10 5l2-2 2 2" /></svg>
            </button>
          </div>
        )}
        {placeholder !== 'hidden' && (
          <div className={`pointer-events-none absolute inset-x-0 bottom-6 flex justify-center transition-opacity duration-150 ${placeholder === 'leaving' ? 'opacity-0' : 'opacity-100'}`}>
            <span className="rounded-full bg-surface/95 px-4 py-2 text-sm font-medium text-text shadow-[0_6px_14px_-8px_rgba(20,50,80,0.6)]">{w.loading}</span>
          </div>
        )}
      </main>
      <MapItemSheet item={item ? { name: item.name, topic: item.topic, where: `${item.topic} · ${w.island(item.island + 1)}`, fill: item.fill, difficulty: item.difficulty } : null} open={!!gem} onClose={() => setGem(null)} lang={lang} />
    </div>
  );
}
