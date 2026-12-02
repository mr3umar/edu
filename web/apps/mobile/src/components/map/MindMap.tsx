import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';
import { Text } from '../ui/text';
import Animated, { Easing, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Svg, { Circle, Path } from 'react-native-svg';
import type { AppLang } from '@edu-ai/core/lang';
import type { MindNode } from '@edu-ai/core/lib/knowledgeMap/tree';
import { mindMapLayout } from '@edu-ai/core/lib/knowledgeMap/view';
import { KNOWLEDGE_MAP_WORDS } from '@edu-ai/core/lib/knowledgeMap/words';
import { MAP_MOTION, mapEntrances, nearestAngle, type MapEntrance } from '@edu-ai/core/lib/knowledgeMap/motion';
import { GemIcon } from '../learning/GemIcon';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { useThemeColors } from '../../lib/theme';
import { textDirStyle } from '../../lib/textDir';

// The standard look's knowledge map (docs/knowledge-map.md; the web's components/map/MindMap): draws core's layout
// (lib/knowledgeMap/view) and glides between views. Every node, line and name keeps its view, each easing to its new
// place (the enter curve; at once with reduced motion or while a finger moves the map). A tap on a node or its name
// opens it (an item: its sheet); a drag moves the map, two fingers zoom it.
const EASE = Easing.bezier(0.2, 0, 0, 1);

// A view that eases to where it's told, by transforms only (no layout runs while it moves: the panel's rule): its
// place (its top-left corner), turn, stretch along its length (a line's, drawn LINE_UNIT long) and opacity. Its size
// is set, not eased.
const LINE_UNIT = 100;
// A name waits this long before it comes in (the branch grows out to it first), and grows from BLOOM_FROM of its size.
const BLOOM_WAIT = 150, BLOOM_FROM = 0.86;
// The room a name's box keeps past the width core worked out (the real text can be wider: core's width is an estimate).
const ROOM = 40;
// `from`: where a newly drawn view starts (the place the view before gave it: folded into its nearest shown ancestor),
// so a branch grows out of the node opened instead of popping in.
type Place = { x: number; y: number; rotate?: number; stretch?: number; opacity: number };
// `enter`: on a branch a change of view has just drawn (core's motion): straight to its place (it was folded away,
// unseen), then a line drawn out from its parent end (`fromX`/`fromY`: its top-left with its middle at that end), a
// node coming in as the line reaches it, a name blooming after that.
type Enter = { kind: 'draw'; wait: number; fromX: number; fromY: number } | { kind: 'pop'; wait: number } | { kind: 'name'; wait: number };
// (`rotate` left out: a line folded away keeps its turn, so it doesn't spin round to none)
function Glide({ x, y, w, h, rotate, stretch = 1, opacity, from, still, reduce = false, bloom, enter, children, pointer = true }: {
  x: number; y: number; w?: number; h?: number; rotate?: number; stretch?: number; opacity: number; from?: Place; still: boolean; reduce?: boolean; bloom?: 'start' | 'end'; enter?: Enter; children: ReactNode; pointer?: boolean;
}) {
  const f = from ?? { x, y, rotate, stretch, opacity };
  const sx = useSharedValue(f.x), sy = useSharedValue(f.y), sr = useSharedValue(f.rotate ?? rotate ?? 0), ss = useSharedValue(f.stretch ?? stretch), so = useSharedValue(f.opacity);
  const sb = useSharedValue(bloom && f.opacity === 0 ? BLOOM_FROM : 1);
  // a line's drawing (1: drawn) and where it's drawn from (off its place)
  const sp = useSharedValue(enter?.kind === 'draw' ? 0 : 1), ox = useSharedValue(0), oy = useSharedValue(0);
  const turn = useRef(f.rotate ?? rotate ?? 0);
  // (by its values: a new object each render would start the drawing again)
  const enterKey = enter ? `${enter.kind}:${enter.wait}` : '';
  useEffect(() => {
    // the nearest way round (+179° to −179° is two degrees, not a full turn back)
    const r = rotate === undefined ? turn.current : nearestAngle(turn.current, rotate);
    turn.current = r;
    if (enter && !reduce && !still) {
      sx.value = x; sy.value = y; sr.value = r; ss.value = stretch;
      if (enter.kind === 'draw') {
        ox.value = enter.fromX - x; oy.value = enter.fromY - y; so.value = opacity;
        sp.value = 0;
        sp.value = withDelay(enter.wait, withTiming(1, { duration: MAP_MOTION.draw, easing: EASE }));
      } else if (enter.kind === 'pop') {
        so.value = 0; sb.value = 0.5;
        so.value = withDelay(enter.wait, withTiming(opacity, { duration: MAP_MOTION.nodeIn }));
        sb.value = withDelay(enter.wait, withTiming(1, { duration: MAP_MOTION.nodeIn, easing: EASE }));
      } else {
        so.value = 0; sb.value = BLOOM_FROM;
        so.value = withDelay(enter.wait, withTiming(opacity, { duration: 240 }));
        sb.value = withDelay(enter.wait, withTiming(1, { duration: MAP_MOTION.nameIn, easing: EASE }));
      }
      return;
    }
    const fade = { duration: still ? 180 : 240 };
    // a name blooms whenever it comes in — a zoom, or the room it found as the map was moved (the user, 2026-11-25) —
    // and only reduced motion sets it straight. Moved, it comes in at once: no branch is growing out to it.
    const blooming = bloom && !reduce;
    if (blooming) {
      if (opacity > 0) {
        const wait = still ? 0 : BLOOM_WAIT;
        so.value = withDelay(wait, withTiming(opacity, fade));
        sb.value = withDelay(wait, withTiming(1, { duration: still ? 220 : 300, easing: EASE }));
      } else {
        so.value = withTiming(0, { duration: 140 });
        sb.value = withTiming(BLOOM_FROM, { duration: 140 });
      }
    }
    if (still || reduce) {
      // straight there, this frame (a timing of 0 lands a frame late: the map's own move, reset now, would show the
      // old places for that frame)
      sx.value = x; sy.value = y; sr.value = r; ss.value = stretch; sp.value = 1;
      if (!blooming) { so.value = opacity; sb.value = bloom && opacity === 0 ? BLOOM_FROM : 1; }
      return;
    }
    const move = { duration: MAP_MOTION.move, easing: EASE };
    sx.value = withTiming(x, move); sy.value = withTiming(y, move);
    sr.value = withTiming(r, move); ss.value = withTiming(stretch, move);
    if (!blooming) so.value = withTiming(opacity, fade);
    // (a line still being drawn goes on drawing)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [x, y, rotate, stretch, opacity, still, reduce, bloom, enterKey, sx, sy, sr, ss, so, sb, sp, ox, oy]);
  // (a turned or stretched view turns about its middle: x, y place its top-left before that; a name grows about the
  // end its node is on)
  const style = useAnimatedStyle(() => ({
    opacity: so.value,
    transform: [{ translateX: sx.value + (1 - sp.value) * ox.value }, { translateY: sy.value + (1 - sp.value) * oy.value }, { rotate: `${sr.value}deg` }, { scaleX: ss.value * Math.max(sp.value, 0.001) }, { scale: sb.value }],
  }));
  return (
    <Animated.View
      style={[{ position: 'absolute', left: 0, top: 0, width: w, height: h }, bloom ? { transformOrigin: bloom === 'end' ? ['100%', '50%', 0] : ['0%', '50%', 0] } : null, style]}
      pointerEvents={pointer && opacity > 0 ? 'box-none' : 'none'}
    >
      {children}
    </Animated.View>
  );
}

export function MindMap({ nodes, lang, focus, onFocus, selected, onItem, bottomRoom = 0 }: {
  nodes: MindNode[];
  lang: AppLang;
  focus: string | null;
  onFocus: (id: string | null) => void;
  selected: string | null;
  onItem: (node: MindNode) => void;
  // the room the collapsed deck takes at the bottom (kept clear of the map's nodes)
  bottomRoom?: number;
}) {
  const t = KNOWLEDGE_MAP_WORDS[lang];
  const c = useThemeColors();
  const reduce = useReducedMotion();
  const [size, setSize] = useState<[number, number] | null>(null);
  const onLayout = (e: LayoutChangeEvent) => setSize([e.nativeEvent.layout.width, e.nativeEvent.layout.height]);

  // the learner's own zoom and move, on top of the open node's view (back to fitted on every change of node: in the
  // same render, so the new view is never laid out with the old move — the glide set off there, then turned, a jump)
  const [own, setOwn] = useState({ zoom: 1, panX: 0, panY: 0 });
  const [ownFor, setOwnFor] = useState(focus);
  if (ownFor !== focus) { setOwnFor(focus); setOwn({ zoom: 1, panX: 0, panY: 0 }); }
  const [W, Hfull] = size ?? [0, 0];
  const H = Math.max(Hfull - bottomRoom, 0);
  const layout = useMemo(() => {
    if (!W || !H) return null;
    const t0 = performance.now();
    const l = mindMapLayout(nodes, { focus, selected, ...own }, W, H, t);
    if (__DEV__) console.log(`[perf] map layout ${(performance.now() - t0).toFixed(1)}ms (${focus ?? 'whole subject'})`);
    return l;
  }, [nodes, focus, selected, own, W, H, t]);
  const dots = useMemo(() => new Map((layout?.dots ?? []).map(d => [d.id, d] as const)), [layout]);
  const byId = useMemo(() => new Map(nodes.map(n => [n.id, n] as const)), [nodes]);

  // ── gestures, on the UI thread: while a finger moves, the whole map moves and scales as one (no layout, no render);
  //    let go, the move is taken into the learner's own zoom and move and laid out once (names placed again)
  const tx = useSharedValue(0), ty = useSharedValue(0), sc = useSharedValue(1);
  const t0 = useSharedValue({ x: 0, y: 0, s: 1, fx: 0, fy: 0 });
  const moved = useRef(false);
  const [settling, setSettling] = useState(false);
  const began = () => { moved.current = true; };
  const ended = () => setTimeout(() => { moved.current = false; }, 0);
  // the moved map taken into the layout: a point p shows at c + t + s·(p − c), c the map's middle
  const commit = (x: number, y: number, s: number) => {
    setSettling(true);
    setOwn(o => ({ zoom: o.zoom * s, panX: x + s * o.panX, panY: y + s * o.panY }));
  };
  // once the new places are given, the map's own move goes back to none: an effect (a parent's runs after its
  // children's, so after every node is sent its new place), all in the same frame, so nothing jumps back
  useEffect(() => {
    if (!settling) return;
    tx.value = 0; ty.value = 0; sc.value = 1;
    const id = setTimeout(() => setSettling(false), 0);
    return () => clearTimeout(id);
  }, [own, settling, tx, ty, sc]);
  // (the two run together: a pinch moves the map too, so a drag pauses while two fingers are down; taken into the
  // layout once, when the last of them ends)
  const panOn = useSharedValue(false), pinchOn = useSharedValue(false), dragged = useSharedValue({ x: 0, y: 0 });
  // (made once per size and zoom: a new gesture every render made the handler attach again each time)
  const zoomNow = own.zoom;
  const gestures = useMemo(() => {
  const pan = Gesture.Pan().minDistance(6).averageTouches(true)
    .onStart(() => { panOn.value = true; t0.value = { x: tx.value, y: ty.value, s: sc.value, fx: 0, fy: 0 }; runOnJS(began)(); })
    .onUpdate(e => {
      dragged.value = { x: e.translationX, y: e.translationY };
      if (pinchOn.value) return;
      tx.value = t0.value.x + e.translationX; ty.value = t0.value.y + e.translationY;
    })
    .onFinalize(() => {
      if (!panOn.value) return;
      panOn.value = false;
      if (!pinchOn.value) runOnJS(commit)(tx.value, ty.value, sc.value);
      runOnJS(ended)();
    });
  const pinch = Gesture.Pinch()
    .onStart(e => { pinchOn.value = true; t0.value = { x: tx.value, y: ty.value, s: sc.value, fx: e.focalX, fy: e.focalY }; runOnJS(began)(); })
    .onUpdate(e => {
      // about the fingers' middle, within the zoom core allows (0.6–3 of the fitted)
      const s0 = t0.value.s, s1 = Math.min(Math.max(s0 * e.scale, 0.6 / zoomNow), 3 / zoomNow);
      const cx = W / 2, cy = H / 2;
      const qx = cx + (t0.value.fx - cx - t0.value.x) / s0, qy = cy + (t0.value.fy - cy - t0.value.y) / s0;
      sc.value = s1; tx.value = e.focalX - cx - s1 * (qx - cx); ty.value = e.focalY - cy - s1 * (qy - cy);
    })
    .onFinalize(() => {
      if (!pinchOn.value) return;
      pinchOn.value = false;
      // a finger still down: the drag carries on from here
      if (panOn.value) t0.value = { x: tx.value - dragged.value.x, y: ty.value - dragged.value.y, s: sc.value, fx: 0, fy: 0 };
      else runOnJS(commit)(tx.value, ty.value, sc.value);
      runOnJS(ended)();
    });
  return Gesture.Simultaneous(pan, pinch);
  }, [W, H, zoomNow]);
  const moving = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: sc.value }] }));

  // the view before (where a newly drawn view starts)
  const lastLayout = useRef<typeof layout>(null);
  useEffect(() => { lastLayout.current = layout; }, [layout]);
  const prev = lastLayout.current;
  const prevLines = useMemo(() => new Map((prev?.lines ?? []).map(l => [l.id, l] as const)), [prev]);
  const prevDots = useMemo(() => new Map((prev?.dots ?? []).map(d => [d.id, d] as const)), [prev]);
  const prevLabels = useMemo(() => new Map((prev?.labels ?? []).map(b => [b.id, b] as const)), [prev]);
  // what this change of view draws out (core's motion): new branches, their nodes and names
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const entrances = useMemo(() => (layout && !reduce ? mapEntrances(prev, layout) : new Map<string, MapEntrance>()), [layout]);
  const lineAt = (l: { x1: number; y1: number; x2: number; y2: number; width: number; visible: boolean; hot: boolean }): Place => {
    const len = Math.hypot(l.x2 - l.x1, l.y2 - l.y1);
    return { x: (l.x1 + l.x2) / 2 - LINE_UNIT / 2, y: (l.y1 + l.y2) / 2 - l.width / 2, rotate: (Math.atan2(l.y2 - l.y1, l.x2 - l.x1) * 180) / Math.PI, stretch: Math.max(len, 0.01) / LINE_UNIT, opacity: l.visible ? (l.hot ? 0.55 : 1) : 0 };
  };

  // drawn: what shows now, and what showed in the view before (fading out); the rest isn't drawn at all
  const shownBefore = useRef(new Set<string>());
  const shown = useMemo(() => {
    const now = new Set<string>();
    if (layout) {
      for (const d of layout.dots) if (d.visible) now.add(d.id);
      for (const l of layout.lines) if (l.visible) now.add(`L${l.id}`);
      for (const b of layout.labels) if (b.visible) now.add(`T${b.id}`);
    }
    const drawn = new Set([...now, ...shownBefore.current]);
    shownBefore.current = now;
    return drawn;
  }, [layout]);

  const open = (n: MindNode) => {
    if (moved.current) return;
    if (n.kind === 'item') onItem(n);
    else if (n.kind === 'subject') onFocus(null);
    else onFocus(n.id);
  };
  const still = settling || reduce;

  // (core's layout is in screen terms, so the map runs left to right in both languages; each name lays out in its own
  // text's direction: the book's words, whatever the app's language)
  return (
    <GestureDetector gesture={gestures}>
      <View className="flex-1 overflow-hidden" style={{ direction: 'ltr' }} onLayout={onLayout} accessibilityLabel={t.hint}>
        {layout && (
          <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: W, height: H }, moving]}>
            {layout.lines.filter(l => shown.has(`L${l.id}`)).map(l => {
              const len = Math.hypot(l.x2 - l.x1, l.y2 - l.y1), a = (Math.atan2(l.y2 - l.y1, l.x2 - l.x1) * 180) / Math.PI;
              const mx = (l.x1 + l.x2) / 2, my = (l.y1 + l.y2) / 2;
              const color = l.hot ? c.accent : c['border-strong'];
              return (
                // centred on its middle, turned about it (so no turning origin is needed)
                <Glide key={l.id} x={mx - LINE_UNIT / 2} y={my - l.width / 2} w={LINE_UNIT} h={l.width} rotate={len < 0.01 ? undefined : a}
                  enter={entrances.has(l.id) ? { kind: 'draw', wait: entrances.get(l.id)!.line, fromX: l.x1 - LINE_UNIT / 2, fromY: l.y1 - l.width / 2 } : undefined}
                  stretch={Math.max(len, 0.01) / LINE_UNIT} opacity={l.visible ? (l.hot ? 0.55 : 1) : 0} from={prevLines.has(l.id) ? lineAt(prevLines.get(l.id)!) : undefined} still={still} pointer={false}>
                  {l.dashed
                    ? <View style={{ flex: 1, borderTopWidth: l.width, borderStyle: 'dashed', borderColor: color }} />
                    : <View style={{ flex: 1, borderRadius: 999, backgroundColor: color }} />}
                </Glide>
              );
            })}
            {layout.dots.filter(d => shown.has(d.id)).map(d => {
              const n = d.node, item = n.kind === 'item';
              const size = item ? 40 * layout.scale : 2 * d.r;
              const r = d.r - d.stroke / 2, circ = 2 * Math.PI * r;
              return (
                <Glide key={d.id} x={d.x - size / 2} y={d.y - size / 2} w={size} h={size} opacity={d.visible ? 1 : 0} from={prevDots.has(d.id) ? { x: prevDots.get(d.id)!.x - size / 2, y: prevDots.get(d.id)!.y - size / 2, opacity: prevDots.get(d.id)!.visible ? 1 : 0 } : undefined} still={still} pointer={d.visible} enter={entrances.has(d.id) ? { kind: 'pop', wait: entrances.get(d.id)!.node } : undefined}>
                  <Pressable
                    accessibilityRole="button" accessibilityLabel={item || n.kind === 'subject' ? n.name : t.open(n.name)}
                    accessibilityElementsHidden={!d.visible} importantForAccessibility={d.visible ? 'auto' : 'no-hide-descendants'}
                    onPress={() => open(n)}
                    className="size-full items-center justify-center rounded-full active:scale-95"
                    style={item && selected === n.id ? { backgroundColor: c['accent-tint'] } : undefined}
                  >
                    {item ? (
                      <GemIcon size={Math.round(20 * layout.scale)} fill={n.fill === 'full' ? 'full' : n.fill === 'half' ? 'half' : 'empty'} level={n.difficulty} />
                    ) : (
                      <>
                        <Svg width={size} height={size} style={{ position: 'absolute' }}>
                          <Circle cx={size / 2} cy={size / 2} r={d.r - 0.8} fill={c.surface} />
                          {n.started ? (
                            <>
                              <Circle cx={size / 2} cy={size / 2} r={r} stroke={c['surface-3']} strokeWidth={d.stroke} fill="none" />
                              <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.accent} strokeWidth={d.stroke} fill="none" strokeLinecap="round"
                                strokeDasharray={`${circ * n.progress} ${circ}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
                            </>
                          ) : (
                            <Circle cx={size / 2} cy={size / 2} r={d.r - 0.8} stroke={c['border-strong']} strokeWidth={1.6} strokeDasharray="3 4" fill="none" />
                          )}
                        </Svg>
                        {d.text !== undefined && (
                          <Text className={n.kind === 'subject' ? 'font-title' : 'font-body-semibold'} style={{ fontSize: d.textSize, color: n.kind === 'section' ? (n.started ? c.accent : c['text-faint']) : c.text }}>{d.text}</Text>
                        )}
                      </>
                    )}
                  </Pressable>
                </Glide>
              );
            })}
            {layout.labels.filter(b => shown.has(`T${b.id}`)).map(b => {
              const n = byId.get(b.id)!, pill = b.kind === 'pill', dot = dots.get(b.id);
              const dir = textDirection(b.text) ?? (lang === 'ar' ? 'rtl' : 'ltr');
              // a name before its node keeps its far edge by the node, whatever the real text's width
              const before = !!dot && b.x + b.w / 2 < dot.x;
              return (
                <Glide key={b.id} x={before ? b.x - ROOM : b.x} y={b.y} w={b.w + ROOM} opacity={b.visible ? 1 : 0} from={prevLabels.has(b.id) ? { x: prevLabels.get(b.id)!.x + (before ? -ROOM : 0), y: prevLabels.get(b.id)!.y, opacity: prevLabels.get(b.id)!.visible ? 1 : 0 } : undefined} still={settling} reduce={reduce} bloom={before ? 'end' : 'start'} pointer={b.visible} enter={entrances.has(b.id) && b.visible ? { kind: 'name', wait: entrances.get(b.id)!.name } : undefined}>
                  <View style={{ flexDirection: 'row', justifyContent: before ? 'flex-end' : 'flex-start' }} pointerEvents="box-none">
                  {/* the name: a tap target too (its margin included), the same as its node */}
                  <Pressable onPress={() => open(n)} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ padding: b.margin, maxWidth: b.wrap ? b.w : pill ? undefined : b.w + ROOM, width: b.wrap ? b.w : undefined }}>
                    <View
                      style={pill
                        ? { direction: dir, flexDirection: 'row', flexWrap: b.wrap ? 'wrap' : 'nowrap', alignItems: 'center', justifyContent: 'center', columnGap: 6, paddingVertical: 4 * layout.scale, paddingHorizontal: 10 * layout.scale, borderRadius: b.wrap ? 16 : 999, backgroundColor: c.surface, borderWidth: 1, borderColor: c['card-ring'] }
                        : { direction: dir, paddingHorizontal: 3, paddingVertical: 1, borderRadius: 6, backgroundColor: c.bg }}
                    >
                      <Text className={pill || b.selected ? 'font-body-semibold' : 'font-body-medium'} style={{ fontSize: b.size, lineHeight: b.size * 1.3, color: b.faint ? c['text-faint'] : c.text, textAlign: 'center', ...textDirStyle(dir) }}>{b.text}</Text>
                      {!!b.sub && (
                        <Text className={b.faint ? 'font-body' : 'font-body-medium'} style={{ fontSize: b.subSize, color: b.faint ? c['text-faint'] : c.accent, writingDirection: 'ltr' }}>{b.sub}</Text>
                      )}
                    </View>
                  </Pressable>
                  </View>
                </Glide>
              );
            })}
            {layout.chip && (
              <Glide x={layout.chip.x} y={layout.chip.y} opacity={1} still={still}>
                <Pressable
                  accessibilityRole="button" accessibilityLabel={t.back(layout.chip.text)}
                  onPress={() => { if (!moved.current) onFocus(layout.chip!.parent === 'S' ? null : layout.chip!.parent); }}
                  className="items-center gap-1.5 rounded-full bg-accent-tint px-3 active:scale-95"
                  style={{ height: layout.chip.h, flexDirection: layout.chip.arrowLeft ? 'row' : 'row-reverse' }}
                >
                  <View style={{ transform: [{ rotate: `${layout.chip.angle}deg` }] }}>
                    <Svg width={14} height={14} viewBox="0 0 24 24"><Path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke={c.accent} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" /></Svg>
                  </View>
                  <Text className="font-body-semibold" style={{ fontSize: layout.chip.size, color: c.accent, ...textDirStyle(textDirection(layout.chip.text) ?? (lang === 'ar' ? 'rtl' : 'ltr')) }}>{layout.chip.text}</Text>
                </Pressable>
              </Glide>
            )}
          </Animated.View>
        )}
      </View>
    </GestureDetector>
  );
}
