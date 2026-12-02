import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import type { AppLang } from '@edu-ai/core/lang';
import type { MindNode } from '@edu-ai/core/lib/knowledgeMap/tree';
import { mindMapLayout, zoomAbout, type MindView } from '@edu-ai/core/lib/knowledgeMap/view';
import { KNOWLEDGE_MAP_WORDS } from '@edu-ai/core/lib/knowledgeMap/words';
import { MAP_MOTION, mapEntrances, nearestAngle } from '@edu-ai/core/lib/knowledgeMap/motion';
import { GemIcon } from '../h/GemIcon';
import { textDirection } from '@edu-ai/core/lib/textDirection';

// The standard look's knowledge map (docs/knowledge-map.md): draws core's layout (lib/knowledgeMap/view) and moves
// between views. Every node, line and name keeps its element, so a zoom glides (left/top/width and transforms, with
// the enter curve; still with reduced motion). A tap on a node or its name opens it (an item: its sheet); a drag
// moves the map, two fingers or a trackpad pinch zoom it.
// The room a name's box keeps past the width core worked out (the real text can be wider: core's width is an estimate).
const ROOM = 40;
export function MindMap({ nodes, lang, focus, onFocus, selected, onItem }: {
  nodes: MindNode[];
  lang: AppLang;
  focus: string | null;
  onFocus: (id: string | null) => void;
  selected: string | null;
  onItem: (node: MindNode) => void;
}) {
  const t = KNOWLEDGE_MAP_WORDS[lang];
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<[number, number] | null>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setSize([el.clientWidth, el.clientHeight]);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // the learner's own zoom and move, on top of the open node's view (back to fitted on every change of node: in the
  // same render, so the new view is never laid out with the old move — the glide set off there, then turned, a jump)
  const [own, setOwn] = useState({ zoom: 1, panX: 0, panY: 0 });
  const [ownFor, setOwnFor] = useState(focus);
  const fitted = ownFor === focus ? own : { zoom: 1, panX: 0, panY: 0 };
  if (ownFor !== focus) { setOwnFor(focus); setOwn(fitted); }
  const [W, H] = size ?? [0, 0];
  const layout = useMemo(() => {
    const view: MindView = { focus, selected, ...fitted };
    return W && H ? mindMapLayout(nodes, view, W, H, t) : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes, focus, selected, fitted.zoom, fitted.panX, fitted.panY, W, H, t]);
  // the view before: what a change of view draws out (core's motion), and each line's turn kept close to its last
  // (worked out as the layout changes, in render)
  const [seen, setSeen] = useState<{ layout: typeof layout; turns: Map<string, number>; entrances: ReturnType<typeof mapEntrances> }>({ layout: null, turns: new Map(), entrances: new Map() });
  let { turns, entrances } = seen;
  if (seen.layout !== layout) {
    const last = seen.turns;
    turns = new Map((layout?.lines ?? []).map(l => {
      const a = (Math.atan2(l.y2 - l.y1, l.x2 - l.x1) * 180) / Math.PI;
      // (folded away, a line keeps its turn: it doesn't spin round to none)
      return [l.id, l.x1 === l.x2 && l.y1 === l.y2 ? last.get(l.id) ?? 0 : nearestAngle(last.get(l.id), a)] as const;
    }));
    entrances = layout ? mapEntrances(seen.layout, layout) : new Map();
    setSeen({ layout, turns, entrances });
  }

  // ── gestures: one pointer moves (past a few pixels, then a tap no longer opens), two pinch about their middle
  const [moving, setMoving] = useState(false);
  const pointers = useRef(new Map<number, [number, number]>());
  const gesture = useRef<{ moved: boolean; start: [number, number]; pan: [number, number]; dist?: number; zoom?: number } | null>(null);
  const local = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = box.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const onPointerDown = (e: React.PointerEvent) => {
    pointers.current.set(e.pointerId, local(e));
    const pts = [...pointers.current.values()];
    if (pts.length === 1) gesture.current = { moved: false, start: pts[0], pan: [own.panX, own.panY] };
    else if (pts.length === 2 && gesture.current) {
      gesture.current.dist = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
      gesture.current.zoom = own.zoom;
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (!g || !pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, local(e));
    const pts = [...pointers.current.values()];
    if (pts.length >= 2 && g.dist) {
      const d = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
      const mid: [number, number] = [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2];
      g.moved = true;
      setMoving(true);
      setOwn(o => ({ ...o, ...zoomAbout({ focus, ...o }, W, (g.zoom ?? 1) * (d / g.dist!), mid, H) }));
      return;
    }
    const [x, y] = pts[0];
    const dx = x - g.start[0], dy = y - g.start[1];
    if (!g.moved && Math.hypot(dx, dy) < 6) return;
    if (!g.moved) e.currentTarget.setPointerCapture(e.pointerId);
    g.moved = true;
    setMoving(true);
    setOwn(o => ({ ...o, panX: g.pan[0] + dx, panY: g.pan[1] + dy }));
  };
  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) {
      setMoving(false);
      // the click that follows a move doesn't open anything
      const g = gesture.current;
      setTimeout(() => { if (gesture.current === g) gesture.current = null; }, 0);
    } else {
      // one finger left after a pinch: it moves on from where the map is
      const [p] = [...pointers.current.values()];
      gesture.current = { moved: true, start: p, pan: [own.panX, own.panY] };
    }
  };
  const onWheel = (e: React.WheelEvent) => {
    // a trackpad pinch (or ctrl + wheel) zooms about the pointer; a two-finger scroll moves
    if (e.ctrlKey) setOwn(o => ({ ...o, ...zoomAbout({ focus, ...o }, W, o.zoom * Math.exp(-e.deltaY / 200), local(e), H) }));
    else setOwn(o => ({ ...o, panX: o.panX - e.deltaX, panY: o.panY - e.deltaY }));
  };
  const tapped = () => !!gesture.current?.moved;
  const open = (n: MindNode) => {
    if (tapped()) return;
    if (n.kind === 'item') onItem(n);
    else if (n.kind === 'subject') onFocus(null);
    else onFocus(n.id);
  };

  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const glide: CSSProperties = moving || reduce ? {} : {
    transitionProperty: 'left, right, top, width, height, transform, opacity',
    transitionDuration: '420ms, 420ms, 420ms, 420ms, 420ms, 420ms, 240ms',
    transitionTimingFunction: 'var(--ease-enter)',
  };
  // a name coming in blooms: it grows from the side its node is on and fades in a moment after the branch has
  // grown out to it (its box glides with the branch all along); going, it fades straight out, smaller and quicker.
  // It blooms while the map is being moved too (a name that finds room as you scroll comes in, it doesn't pop: the
  // user, 2026-11-25), with no wait then — no branch is growing out to it — and quicker, since names come and go as
  // the map slides. Only reduced motion sets it straight.
  // A name on a branch just drawn waits for its node (`wait`, core's motion).
  const bloom = (visible: boolean, before: boolean, wait?: number): CSSProperties => ({
    opacity: visible ? 1 : 0,
    transform: visible ? 'none' : 'scale(0.86)',
    transformOrigin: before ? '100% 50%' : '0 50%',
    ...(reduce ? {} : {
      transitionProperty: 'opacity, transform',
      transitionDuration: visible ? (moving ? '180ms, 220ms' : `240ms, ${MAP_MOTION.nameIn}ms`) : '140ms, 140ms',
      transitionDelay: visible && !moving ? `${wait ?? 150}ms` : '0ms',
      transitionTimingFunction: visible ? 'var(--ease-enter)' : 'var(--ease-exit)',
    }),
  });
  const byId = useMemo(() => new Map(nodes.map(n => [n.id, n] as const)), [nodes]);
  const dots = useMemo(() => new Map((layout?.dots ?? []).map(d => [d.id, d] as const)), [layout]);

  return (
    <div
      ref={box}
      className={`absolute inset-0 touch-none select-none overflow-hidden ${moving ? 'cursor-grabbing' : 'cursor-grab'}`}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onWheel={onWheel}
    >
      {layout && (
        <>
          {layout.lines.map(l => {
            const len = Math.hypot(l.x2 - l.x1, l.y2 - l.y1), a = turns.get(l.id) ?? 0;
            const color = l.hot ? 'var(--color-accent)' : 'var(--color-border-strong)';
            // a new branch: straight to its place (it was folded away, unseen), then drawn out from its parent
            const enter = reduce ? undefined : entrances.get(l.id);
            const draw: CSSProperties = enter ? { transitionProperty: 'none', ['--mm-a' as string]: `${a}deg`, animation: `mm-draw ${MAP_MOTION.draw}ms var(--ease-enter) ${enter.line}ms backwards` } : glide;
            return (
              <div key={l.id} aria-hidden className="pointer-events-none absolute origin-[0_50%] rounded-full" style={{
                ...draw, left: l.x1, top: l.y1 - l.width / 2, width: len, height: l.width, transform: `rotate(${a}deg)`,
                opacity: l.visible ? (l.hot ? 0.55 : 1) : 0,
                background: l.dashed ? `repeating-linear-gradient(90deg, ${color} 0 4px, transparent 4px 9px)` : color,
              }} />
            );
          })}
          {layout.dots.map(d => {
            const n = d.node, item = n.kind === 'item';
            const size = item ? 40 * layout.scale : 2 * d.r;
            const p = Math.round(n.progress * 100);
            // its branch just drawn: it comes in where it stands as its line reaches it
            const enter = reduce ? undefined : entrances.get(d.id);
            const come: CSSProperties = enter ? { transitionProperty: 'none', animation: `mm-node-in ${MAP_MOTION.nodeIn}ms var(--ease-enter) ${enter.node}ms backwards` } : glide;
            const ring: CSSProperties = item ? {} : n.started
              ? { background: `conic-gradient(var(--color-accent) 0 ${p}%, var(--color-surface-3) ${p}% 100%)` }
              : { background: 'var(--color-surface)', border: '1.6px dashed var(--color-border-strong)' };
            return (
              <button
                key={d.id} type="button" tabIndex={d.visible ? 0 : -1} aria-hidden={!d.visible}
                aria-label={item ? n.name : n.kind === 'subject' ? n.name : t.open(n.name)}
                onClick={() => open(n)}
                className={`absolute box-border flex items-center justify-center rounded-full p-0 ${item && selected === n.id ? 'bg-accent/15' : ''}`}
                style={{ ...come, ...ring, left: d.x - size / 2, top: d.y - size / 2, width: size, height: size, opacity: d.visible ? 1 : 0, pointerEvents: d.visible ? 'auto' : 'none' }}
              >
                {item ? (
                  <GemIcon size={Math.round(20 * layout.scale)} fill={n.fill === 'full' ? 'full' : n.fill === 'half' ? 'half' : 'empty'} level={n.difficulty} />
                ) : (
                  <span
                    className={`absolute flex items-center justify-center rounded-full bg-surface font-semibold tabular-nums ${n.kind === 'subject' ? 'font-title' : ''} ${n.kind === 'section' && n.started ? 'text-accent' : n.kind === 'section' ? 'text-text-faint' : 'text-text'}`}
                    style={{ inset: n.started ? d.stroke : 0, fontSize: d.textSize }} dir="ltr"
                  >{d.text}</span>
                )}
              </button>
            );
          })}
          {layout.labels.map(b => {
            const n = byId.get(b.id)!;
            const pill = b.kind === 'pill', wrapped = pill && b.wrap;
            // a name before its node keeps its far edge by the node, a name after it its near edge, whatever the real
            // text's width (core's is an estimate): it sits at one end of a box as wide as the room it has, so the
            // box's own `left` never changes side and the glide between views is never cut off
            const dot = dots.get(b.id), before = !!dot && b.x + b.w / 2 < dot.x;
            const enter = reduce ? undefined : entrances.get(b.id);
            return (
              // the box: glides to where core put the name; the name inside blooms in and out
              <div
                key={b.id} aria-hidden className="pointer-events-none absolute flex"
                style={{ ...(enter ? {} : glide), left: before ? b.x - ROOM : b.x, top: b.y, width: b.w + ROOM, justifyContent: before ? 'flex-end' : 'flex-start' }}
              >
                {/* the name: a tap target too (its margin included), the same as its node */}
                <button
                  type="button" tabIndex={-1} aria-hidden onClick={() => open(n)}
                  // (a name lays out in its own text's direction: the book's words, whatever the app's language)
                  dir={textDirection(b.text)}
                  className={`box-border inline-flex items-center justify-center gap-1.5 rounded-full text-center leading-[1.3] ${pill ? 'font-semibold' : ''} ${pill && !wrapped ? 'whitespace-nowrap' : ''} ${wrapped ? 'flex-wrap' : ''} ${b.faint ? 'text-text-faint' : 'text-text'}`}
                  style={{
                    ...bloom(b.visible, before, enter?.name),
                    width: wrapped ? b.w : undefined, maxWidth: '100%', minHeight: b.h, margin: 0,
                    border: `${b.margin}px solid transparent`, backgroundClip: 'padding-box',
                    padding: pill ? `${4 * layout.scale}px ${10 * layout.scale}px` : '1px 3px',
                    borderRadius: wrapped ? b.margin + 16 : pill ? 9999 : b.margin + 6,
                    background: pill ? 'var(--color-surface)' : 'var(--color-bg)',
                    boxShadow: pill ? 'inset 0 0 0 1px var(--color-card-ring)' : undefined,
                    fontSize: b.size, fontWeight: pill ? 600 : b.selected ? 600 : 500,
                    pointerEvents: b.visible ? 'auto' : 'none',
                  }}
                >
                  {b.text}
                  {b.sub && (
                    <span dir="ltr" className={b.faint ? 'font-normal text-text-faint' : 'font-medium text-accent'} style={{ fontSize: b.subSize }}>{b.sub}</span>
                  )}
                </button>
              </div>
            );
          })}
          {layout.chip && (
            <button
              type="button" aria-label={t.back(layout.chip.text)} onClick={() => { if (!tapped()) onFocus(layout.chip!.parent === 'S' ? null : layout.chip!.parent); }}
              className={`absolute inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-accent-tint px-3 font-semibold text-accent transition-transform duration-100 active:scale-97 ${layout.chip.arrowLeft ? '' : 'flex-row-reverse'}`}
              style={{ ...glide, left: layout.chip.x, top: layout.chip.y, height: layout.chip.h, fontSize: layout.chip.size }}
              dir="ltr"
            >
              <ArrowRight aria-hidden className="size-3.5 shrink-0" strokeWidth={2.4} style={{ transform: `rotate(${layout.chip.angle}deg)` }} />
              <span dir="auto">{layout.chip.text}</span>
            </button>
          )}
        </>
      )}
    </div>
  );
}
