import { useState } from 'react';
import { FlaskConical, Plus, Shuffle, Trash2, X } from 'lucide-react';
import type { AppLang } from '@edu-ai/core/lang';
import type { GemFill } from '@edu-ai/core/lib/sailorMap3d/model';
import { LAB_KINDS, LAB_MAX_SECTIONS, labItem, labName, labRename, labSection, labTopic, placesOf, type LabSection } from '@edu-ai/core/lib/sailorMap3d/labRoute';
import type { IslandKind } from '@edu-ai/core/lib/sailorMap3d/islands';
import type { ItemDifficulty } from '@edu-ai/core/api/knowledgeItem';
import { DIFFICULTY_WORDS } from '@edu-ai/core/lib/itemDifficulty';
import { Button } from '../../h/Button';
import { cn } from '../../../lib/utils';

const W = {
  ar: {
    open: 'بيانات الخريطة التجريبية', close: 'إغلاق', sections: 'عدد الأقسام', section: (n: number) => `القسم ${n}`, shape: 'شكل الجزيرة', turn: 'الدوران', sectionName: 'عنوان القسم', difficulty: 'الصعوبة',
    kinds: { cove: 'الخليج (٦)', crescent: 'الهلال (٤)', teardrop: 'الدمعة (٦)', long: 'الطويلة (٤)' } as Record<IslandKind, string>,
    topics: 'المواضيع', place: 'المكان', name: 'الاسم', items: 'المعلومات', addTopic: 'إضافة موضوع', addItem: 'إضافة معلومة', remove: 'حذف',
    fills: { full: 'تعلّمها', half: 'في الطريق', none: 'لم تبدأ' } as Record<GemFill, string>,
    rename: 'أسماء جديدة', apply: 'تطبيق', full: 'كل الأماكن ممتلئة',
  },
  en: {
    open: 'Map test data', close: 'Close', sections: 'Sections', section: (n: number) => `Section ${n}`, shape: 'Island shape', turn: 'Turn', sectionName: 'Section title', difficulty: 'Difficulty',
    kinds: { cove: 'Cove (6)', crescent: 'Crescent (4)', teardrop: 'Teardrop (6)', long: 'Long (4)' } as Record<IslandKind, string>,
    topics: 'Topics', place: 'Place', name: 'Name', items: 'Items', addTopic: 'Add a topic', addItem: 'Add an item', remove: 'Remove',
    fills: { full: 'Learned', half: 'On the way', none: 'Not started' } as Record<GemFill, string>,
    rename: 'New names', apply: 'Apply', full: 'Every place is taken',
  },
} as const;

const input = 'h-9 w-full min-w-0 rounded-lg bg-surface-2 px-2.5 text-[13px] text-text outline-none transition-colors focus:bg-surface-3';
const select = 'h-9 rounded-lg bg-surface-2 px-2 text-[13px] text-text outline-none';
const iconBtn = 'flex size-8 shrink-0 items-center justify-center rounded-full text-text-muted transition-transform duration-100 hover:bg-surface-2 active:scale-95';

// The map's test form (development only; lib/mapLab): its own view over the 3D map, shown or hidden by the Design lab's
// switch; open as it's shown, × folds it to its flask button. The number of
// sections; each section's island shape, its turn and its topics; each topic's place on the island (by number), name and
// items (each a name and a state). Edits apply with Apply (the map is built again, the islands it has kept reused);
// New names names every topic and item afresh, short to long, and applies at once.
export function MapLab({ lang, sections, onApply }: { lang: AppLang; sections: LabSection[]; onApply: (sections: LabSection[]) => void }) {
  const t = W[lang];
  const [open, setOpen] = useState(true);   // open as it's shown (the Design lab's switch); × folds it to its button
  const [draft, setDraft] = useState(sections);
  const changed = JSON.stringify(draft) !== JSON.stringify(sections);
  const edit = (i: number, next: LabSection) => setDraft(draft.map((s, k) => (k === i ? next : s)));

  const setCount = (n: number) => {
    const count = Math.max(1, Math.min(LAB_MAX_SECTIONS, n));
    setDraft(count <= draft.length ? draft.slice(0, count) : [...draft, ...Array.from({ length: count - draft.length }, (_, k) => labSection(lang, LAB_KINDS[(draft.length + k) % LAB_KINDS.length]))]);
  };
  // A new shape: its topics kept where they fit (places past the shape's own dropped).
  const setKind = (i: number, kind: IslandKind) => edit(i, { ...draft[i], kind, topics: draft[i].topics.filter((tp) => tp.place <= placesOf(kind)) });
  // A topic moved to a place another one has: the two swap.
  const setPlace = (i: number, k: number, place: number) => {
    const sec = draft[i], from = sec.topics[k].place;
    edit(i, { ...sec, topics: sec.topics.map((tp, j) => (j === k ? { ...tp, place } : tp.place === place ? { ...tp, place: from } : tp)) });
  };
  const freePlace = (sec: LabSection) => Array.from({ length: placesOf(sec.kind) }, (_, k) => k + 1).find((p) => !sec.topics.some((tp) => tp.place === p));

  return (
    <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-col items-start sm:inset-x-4">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className="pointer-events-auto flex h-10 items-center gap-2 rounded-full bg-surface px-3.5 text-[13.5px] font-semibold text-text shadow-e2 transition-transform duration-100 active:scale-97">
        <FlaskConical className="size-4" strokeWidth={2} aria-hidden /> {t.open}
      </button>
      {open && (
        <div role="dialog" aria-label={t.open} className="pointer-events-auto mt-2 flex max-h-[min(72vh,640px)] w-[min(420px,100%)] flex-col overflow-hidden rounded-2xl bg-surface shadow-e2">
          <div className="flex items-center gap-2 border-b border-surface-3 px-4 py-3">
            <label className="flex flex-1 items-center gap-2 text-[13px] font-medium text-text-muted">
              {t.sections}
              <input type="number" min={1} max={LAB_MAX_SECTIONS} value={draft.length} onChange={(e) => setCount(Number(e.target.value) || 1)} className={cn(input, 'w-16 text-center tabular-nums')} />
            </label>
            <button type="button" aria-label={t.close} title={t.close} onClick={() => setOpen(false)} className={iconBtn}><X className="size-4" strokeWidth={2} /></button>
          </div>

          <div className="flex flex-col gap-3 overflow-y-auto overscroll-contain px-4 py-3 pe-3">
            {draft.map((sec, i) => {
              const places = placesOf(sec.kind), free = freePlace(sec);
              return (
                <section key={i} className="flex flex-col gap-2.5 rounded-xl bg-surface-2/60 p-3">
                  <div className="flex items-center gap-2">
                    <h3 className="flex-1 text-[14px] font-semibold text-text">{t.section(i + 1)}</h3>
                    <select aria-label={t.shape} value={sec.kind} onChange={(e) => setKind(i, e.target.value as IslandKind)} className={cn(select, 'bg-surface')}>
                      {LAB_KINDS.map((k) => <option key={k} value={k}>{t.kinds[k]}</option>)}
                    </select>
                  </div>
                  {/* its title over the island, zoomed out */}
                  <input aria-label={t.sectionName} placeholder={t.sectionName} value={sec.name ?? ''} onChange={(e) => edit(i, { ...sec, name: e.target.value })} className={cn(input, 'bg-surface')} />
                  {/* the island turned about its middle (seen from above), for more variety of shapes */}
                  <label className="flex items-center gap-2.5 text-[12.5px] font-medium text-text-muted">
                    {t.turn}
                    <input type="range" min={0} max={345} step={15} value={sec.turn ?? 0} onChange={(e) => edit(i, { ...sec, turn: Number(e.target.value) })} className="flex-1 accent-[var(--color-text)]" />
                    <span className="w-10 text-end tabular-nums text-text" dir="ltr">{sec.turn ?? 0}°</span>
                  </label>
                  {[...sec.topics].map((tp, k) => ({ tp, k })).sort((a, b) => a.tp.place - b.tp.place).map(({ tp, k }) => (
                    <div key={k} className="flex flex-col gap-1.5 rounded-lg bg-surface p-2.5">
                      <div className="flex items-center gap-1.5">
                        <select aria-label={t.place} value={tp.place} onChange={(e) => setPlace(i, k, Number(e.target.value))} className={cn(select, 'w-14 tabular-nums')}>
                          {Array.from({ length: places }, (_, p) => <option key={p} value={p + 1}>{p + 1}</option>)}
                        </select>
                        <input aria-label={t.name} value={tp.name} onChange={(e) => edit(i, { ...sec, topics: sec.topics.map((x, j) => (j === k ? { ...x, name: e.target.value } : x)) })} className={input} />
                        <button type="button" aria-label={t.remove} title={t.remove} onClick={() => edit(i, { ...sec, topics: sec.topics.filter((_, j) => j !== k) })} className={iconBtn}><Trash2 className="size-4" strokeWidth={2} /></button>
                      </div>
                      <div className="flex flex-col gap-1 ps-4">
                        {tp.items.map((it, n) => {
                          const setItems = (items: typeof tp.items) => edit(i, { ...sec, topics: sec.topics.map((x, j) => (j === k ? { ...x, items } : x)) });
                          return (
                            <div key={n} className="flex items-center gap-1.5">
                              <input aria-label={t.name} value={it.name} onChange={(e) => setItems(tp.items.map((y, m) => (m === n ? { ...y, name: e.target.value } : y)))} className={cn(input, 'h-8 text-[12.5px]')} />
                              <select aria-label={t.items} value={it.fill} onChange={(e) => setItems(tp.items.map((y, m) => (m === n ? { ...y, fill: e.target.value as GemFill } : y)))} className={cn(select, 'h-8 text-[12.5px]')}>
                                {(['full', 'half', 'none'] as const).map((f) => <option key={f} value={f}>{t.fills[f]}</option>)}
                              </select>
                              {/* its difficulty: its gem's colour */}
                              <select aria-label={t.difficulty} value={it.difficulty ?? 'advanced'} onChange={(e) => setItems(tp.items.map((y, m) => (m === n ? { ...y, difficulty: e.target.value as ItemDifficulty } : y)))} className={cn(select, 'h-8 text-[12.5px]')}>
                                {(['basic', 'intermediate', 'advanced'] as const).map((d) => <option key={d} value={d}>{DIFFICULTY_WORDS[lang][d]}</option>)}
                              </select>
                              <button type="button" aria-label={t.remove} title={t.remove} onClick={() => setItems(tp.items.filter((_, m) => m !== n))} className={cn(iconBtn, 'size-7')}><X className="size-3.5" strokeWidth={2} /></button>
                            </div>
                          );
                        })}
                        <button type="button" onClick={() => edit(i, { ...sec, topics: sec.topics.map((x, j) => (j === k ? { ...x, items: [...x.items, labItem(lang)] } : x)) })}
                          className="flex h-8 items-center gap-1 self-start rounded-full px-2 text-[12.5px] font-medium text-text-muted hover:bg-surface-2"><Plus className="size-3.5" strokeWidth={2} /> {t.addItem}</button>
                      </div>
                    </div>
                  ))}
                  <button type="button" disabled={!free} onClick={() => free && edit(i, { ...sec, topics: [...sec.topics, { ...labTopic(lang, free), name: labName(lang, 'topic') }] })}
                    className="flex h-9 items-center gap-1.5 self-start rounded-full bg-surface px-3 text-[13px] font-medium text-text transition-transform duration-100 active:scale-97 disabled:opacity-50">
                    <Plus className="size-4" strokeWidth={2} /> {free ? t.addTopic : t.full}
                  </button>
                </section>
              );
            })}
          </div>

          <div className="flex items-center gap-2 border-t border-surface-3 px-4 py-3">
            <Button variant="tonal" className="flex-1" onClick={() => { const next = labRename(draft, lang); setDraft(next); onApply(next); }}>
              <Shuffle className="size-4" strokeWidth={2} aria-hidden /> {t.rename}
            </Button>
            <Button className="flex-1" disabled={!changed} onClick={() => onApply(draft)}>{t.apply}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
