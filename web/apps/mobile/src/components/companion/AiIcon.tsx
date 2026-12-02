import { useEffect, useRef, useState, type ComponentType } from 'react';
import { I18nManager, TurboModuleRegistry, View } from 'react-native';
import type { WebView as WebViewType, WebViewProps } from 'react-native-webview';
import { onThinkingStarted } from '@edu-ai/core/lib/aiThinking';
import { useCompanionResting, useCompanionThinking } from '@edu-ai/core/lib/companionRest';
import type { AiAgentStatus } from '@edu-ai/core/types/book';
import tokens from '@edu-ai/tokens/tokens.json';
import { AI_ICON_PAGE_HTML } from './aiIconPage.generated';
import { AiIconStatic } from './AiIconStatic';
import { useAppScheme, useSailorTheme } from '../../lib/theme';

const WebView: ComponentType<WebViewProps & { ref?: React.Ref<WebViewType> }> | undefined = TurboModuleRegistry.get('RNCWebViewModule')
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('react-native-webview').WebView
  : undefined;

export type IconControl = 'stop' | 'pause' | 'play';

// How often the voices' levels go to the icon while it listens or speaks.
const LEVELS_MS = 66;
// Room round the icon for its glow and badge (they reach past its edge);
// alone, more: its wider glow (spread 3.5, blur 7: ~18px) and its lift (a
// shadow 6px down, 14px blur: ~34px below) were cut at the view's edge,
// plainly in the light theme, where the glow is stronger.
const ROOM = 12;
const ROOM_ALONE = 36;

// The AI icon: the web's own (AiCharacter, apps/web/src/aiIconPage, built into
// AI_ICON_PAGE_HTML by scripts/build-web-pages.mjs) in a see-through web view,
// so every status looks and moves exactly as on the web: its faces, blinks
// and glances, the reading eyes while thinking with the lean as a question
// starts and the "got it" hop as it ends, the mouth with the voice, the
// offline wifi and the welcome back, the glow turning with the face's
// colours, the tap's badge. `status` as it is (it paces itself); `control`
// the badge (what a tap does now); `alone`: collapsed to the icon (bigger,
// deeper). `levels` feeds its listening eyes and its mouth.
export function AiIcon({
  status: actual,
  control,
  alone = false,
  size: asked,
  levels,
}: {
  status: AiAgentStatus | 'offline';
  control?: IconControl;
  alone?: boolean;
  // Another size than the corner's or the bar's: alone, home's banner (56);
  // in the panel, the icons above it (52, 40 while searching).
  size?: number;
  levels?: () => { mic: number; tutor: number };
}) {
  // Eyes closed while the learner practises alone (core's, paced there).
  const resting = useCompanionResting();
  // Thinking while a screen has it write something (a practice being
  // prepared; core's, paced there), when it's otherwise ready.
  const thinking = useCompanionThinking();
  const status = thinking && actual === 'ready' ? 'thinking' : actual;
  const scheme = useAppScheme();
  const view = useRef<WebViewType>(null);
  const [ready, setReady] = useState(false);
  const size = asked ?? (alone ? tokens.ai.iconSize.collapsed : tokens.ai.iconSize.bar);
  const room = alone ? ROOM_ALONE : ROOM;
  // (the kids' theme: the companion the sun by day, the moon by night: the web's, drawn by the page)
  const sailor = useSailorTheme();
  const icon = JSON.stringify({ status, control, rtl: I18nManager.isRTL, theme: scheme, sailor, alone, size: asked, resting });

  useEffect(() => {
    if (ready) view.current?.injectJavaScript(`window.setIcon && window.setIcon(${icon}); true;`);
  }, [ready, icon]);

  // A new question: its thinking gesture (the web's markThinkingStarted).
  useEffect(() => onThinkingStarted(() => view.current?.injectJavaScript('window.markThinking && window.markThinking(); true;')), []);

  // The voices, while they're heard.
  const voiced = status === 'listening' || status === 'speaking';
  useEffect(() => {
    if (!ready || !voiced || !levels) return;
    const timer = setInterval(() => view.current?.injectJavaScript(`window.setLevels && window.setLevels(${JSON.stringify(levels())}); true;`), LEVELS_MS);
    return () => clearInterval(timer);
  }, [ready, voiced, levels]);

  if (!WebView) return <AiIconStatic status={status === 'offline' ? 'ready' : status} size={size} />;
  return (
    <View pointerEvents="none" style={{ width: size, height: size }}>
      <View style={{ position: 'absolute', left: -room, top: -room, width: size + 2 * room, height: size + 2 * room }}>
        <WebView
          ref={view}
          originWhitelist={['*']}
          source={{ html: AI_ICON_PAGE_HTML }}
          onMessage={e => e.nativeEvent.data === 'ready' && setReady(true)}
          scrollEnabled={false}
          style={{ backgroundColor: 'transparent' }}
          containerStyle={{ backgroundColor: 'transparent' }}
          androidLayerType="hardware"
          javaScriptEnabled
          setSupportMultipleWindows={false}
          onShouldStartLoadWithRequest={request => request.url.startsWith('about:')}
        />
      </View>
    </View>
  );
}
