import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDeckRoom } from '../../lib/deck';
import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../../components/ui/text';
import { Stack, useLocalSearchParams } from 'expo-router';
import { mindMapUp } from '@edu-ai/core/lib/knowledgeMap/view';
import Svg, { Path } from 'react-native-svg';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { mapGem, SAILOR_MAP_WORDS, subjectMapConfig, subjectMapRoute } from '@edu-ai/core/lib/sailorMap3d/demoRoute';
import { buildMindMap, type MindNode } from '@edu-ai/core/lib/knowledgeMap/tree';
import { KNOWLEDGE_MAP_WORDS } from '@edu-ai/core/lib/knowledgeMap/words';
import type { MapControls } from '../../components/sailor/map3d/SailorMap3D';
// three.js and expo-gl load only when the map opens (not at the app's start: every route file is loaded then, and
// three.js made the first bundle slow enough for the phone to give up on Metro).
const SailorMap3D = lazy(() => import('../../components/sailor/map3d/SailorMap3D').then(m => ({ default: m.SailorMap3D })));
import { MapItemSheet, type MapItem } from '../../components/map/MapItemSheet';
import { MindMap } from '../../components/map/MindMap';
import { useSailor } from '../../lib/appStyle';
import { MinusIcon, PlusIcon } from '../../components/companion/icons';
import { getAppLang } from '../../lib/appLanguage';
import { useSubjectInfo } from '../../lib/subjects';
import { useThemeColors } from '../../lib/theme';

// A subject's knowledge map (the web's pages/SubjectMapView), opened from home's map section: in Sailor its islands in
// 3D (docs/sailor-3d-island.md), in the standard look a mind map (docs/knowledge-map.md). Both show the same dummy map
// for every subject for now (the user, 2026-11-18).
export default function SubjectMapScreen() {
  return useSailor() ? <SailorSubjectMap /> : <StandardSubjectMap />;
}

// The standard look: the subject as a mind map, a section or topic zoomed into, an item's sheet.
function StandardSubjectMap() {
  const { key = '' } = useLocalSearchParams<{ key: string }>();
  const lang = getAppLang(), w = SAILOR_MAP_WORDS[lang], t = KNOWLEDGE_MAP_WORDS[lang];
  const name = useSubjectInfo(lang).name(key);
  const nodes = useMemo(() => buildMindMap(subjectMapConfig(key, lang), name), [key, lang, name]);
  const [focus, setFocus] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null), [item, setItem] = useState<MapItem | null>(null);
  const deckRoom = useDeckRoom();
  const insets = useSafeAreaInsets(), colors = useThemeColors();
  // back (the header's, Android's): the page before, wherever the map is (2026-11-26, the user's call: it went a level
  // up first); the chip at the map's edge goes up a level (MindMap)
  const openItem = (n: MindNode) => {
    setSelected(n.id);
    setItem({ name: n.name, topic: n.topic ?? '', where: `${n.topic} · ${t.section(n.section ?? 1)}`, fill: n.fill ?? 'none', difficulty: n.difficulty ?? 'advanced' });
  };
  return (
    <View className="flex-1 bg-bg">
      <Stack.Screen options={{ title: w.title(name) }} />
      <MindMap nodes={nodes} lang={lang} focus={focus} onFocus={setFocus} selected={selected} onItem={openItem} bottomRoom={deckRoom} />
      {/* Zoom out: a level up (2026-11-28, the user's call: the header's back went a level up before it left the page;
          that step back kept here). At the bottom on the end side above the collapsed deck, as Sailor's map's buttons;
          only while a section or topic is open. H's round: the surface, lifted. The web's. */}
      {focus !== null && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={w.zoomOut}
          onPress={() => setFocus(mindMapUp(nodes, focus))}
          className="absolute end-4 size-12 items-center justify-center rounded-full bg-surface active:scale-95"
          style={{ bottom: Math.max(insets.bottom + 16, deckRoom), boxShadow: '0 6px 16px -6px rgba(18,20,28,0.28), 0 0 0 1px rgba(18,20,28,0.06)' }}
        >
          <MinusIcon color={colors.text} size={20} />
        </Pressable>
      )}
      {selected && <MapItemSheet item={item} onClose={() => setSelected(null)} lang={lang} />}
    </View>
  );
}

// Sailor: the islands in 3D. The zoom and north buttons always work; a tapped gem opens its item (dummy details).
function SailorSubjectMap() {
  const { key = '' } = useLocalSearchParams<{ key: string }>();
  const lang = getAppLang(), w = SAILOR_MAP_WORDS[lang];
  const name = useSubjectInfo(lang).name(key);
  const colors = useThemeColors();
  const route = useMemo(() => subjectMapRoute(key, lang), [key, lang]);
  const [ready, setReady] = useState(false);
  const placeholder = useLoadingPlaceholder(!ready);
  const controls = useRef<MapControls | null>(null);
  const [yaw, setYaw] = useState(0);
  const [gem, setGem] = useState<{ island: number; gem: number } | null>(null);
  const item = gem ? mapGem(route, gem.island, gem.gem) : null;
  const round = 'size-12 items-center justify-center rounded-full bg-surface active:scale-95';
  const insets = useSafeAreaInsets(), deckRoom = useDeckRoom();
  return (
    <View className="flex-1 bg-bg">
      <Stack.Screen options={{ title: w.title(name) }} />
      <View className="flex-1" accessibilityLabel={w.hint}>
        <Suspense fallback={<View className="flex-1" style={{ backgroundColor: '#218CD1' }} />}>
          <SailorMap3D route={route} controlsRef={controls} onReady={() => setReady(true)} onGem={(island, g) => setGem({ island, gem: g })} onYaw={setYaw} />
        </Suspense>
        {/* At the bottom of the screen on its end side (the web's, 2026-11-20), above the collapsed deck; the tilt under the compass */}
        <View className="absolute end-4 gap-2" style={{ bottom: Math.max(insets.bottom + 16, deckRoom) }}>
          <Pressable accessibilityRole="button" accessibilityLabel={w.zoomIn} onPress={() => controls.current?.zoomIn()} className={round}><PlusIcon color={colors.text} size={20} /></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={w.zoomOut} onPress={() => controls.current?.zoomOut()} className={round}><MinusIcon color={colors.text} size={20} /></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={w.north} onPress={() => controls.current?.north()} className={round}>
            <View style={{ transform: [{ rotate: `${yaw}rad` }] }}>
              <Svg width={24} height={24} viewBox="0 0 24 24"><Path d="M12 3l4.5 9h-9z" fill="#E0533D" /><Path d="M12 21l-4.5-9h9z" fill="#9AA3B5" /></Svg>
            </View>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={w.tilt} onPress={() => controls.current?.tilt()} className={round}>
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round"><Path d="M3 17l5-8h13l-5 8z" /><Path d="M12 3v4" /><Path d="M10 5l2-2 2 2" /></Svg>
          </Pressable>
        </View>
        {placeholder !== 'hidden' && (
          <View pointerEvents="none" className="absolute inset-x-0 bottom-6 items-center" style={{ opacity: placeholder === 'leaving' ? 0 : 1 }}>
            <View className="rounded-full bg-surface px-4 py-2"><Text className="font-body-medium text-sm text-text">{w.loading}</Text></View>
          </View>
        )}
      </View>
      <MapItemSheet item={item ? { name: item.name, topic: item.topic, where: `${item.topic} · ${w.island(item.island + 1)}`, fill: item.fill, difficulty: item.difficulty } : null} onClose={() => setGem(null)} lang={lang} />
    </View>
  );
}
