import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { TurboModuleRegistry, View } from 'react-native';
import { Text } from '../ui/text';
import type { WebView as WebViewType, WebViewProps } from 'react-native-webview';
import type { BoardData, BoardLines } from '@edu-ai/core/types/book';
import { BOARD_PAGE_HTML } from './boardPage.generated';
import { arabicFontFaces } from '@edu-ai/core/lib/arabicFontChoice';
import { useAlive } from '../../lib/jsStalls';
import { BOARD_CLIP } from '../../config/chatDiagnostics';
import { getArabicFonts } from '../../lib/arabicFonts';

// The web view, only when the app was built with it (a native package): an
// app built before it was added would crash on importing it, so the board
// says so instead (rebuild the app, docs/mobile.md).
const WebView: ComponentType<WebViewProps & { ref?: React.Ref<WebViewType> }> | undefined = TurboModuleRegistry.get('RNCWebViewModule')
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('react-native-webview').WebView
  : undefined;

// The companion's board: the web's own board (apps/web/src/boardPage, built
// into BOARD_PAGE_HTML by scripts/build-board-page.mjs) in a web view, so
// it's drawn exactly as on the web: an HTML board with its Arabic maths fixes
// and its line-by-line reveal (`lines`), long division, long
// multiplication; fitted to its box (`height`, the full width), white. The
// page loads once; each board, and each line, is handed to it.
export function BoardView({
  board,
  dir,
  lines,
  height,
  unsupportedText,
  onTap,
  onElementClick,
  sounds,
  source,
  onDrawn,
}: {
  board: BoardData;
  dir: 'rtl' | 'ltr';
  lines?: BoardLines;
  height: number;
  unsupportedText: string;
  // A tap on the board (not on a button in it), and on a button in it (its
  // id and what it says): told by the board page.
  onTap?: () => void;
  onElementClick?: (id: string, text: string) => void;
  // The board's effects' sounds play (the board page makes them, the web's
  // lib/boardSounds).
  sounds?: boolean;
  // Whose board it is (a step's key): the board page marks a new one at
  // once, not animated to it (the web's).
  source?: string;
  // Its first board drawn (handed to the page, and two frames or so painted: the page says only 'ready'), for a
  // placeholder over it until then (the chat's thumbnails).
  onDrawn?: () => void;
}) {
  const view = useRef<WebViewType>(null);
  const [ready, setReady] = useState(false);
  // (dev: board web views alive)
  useAlive('board views', !!WebView);
  // The app's Arabic text face (its fonts' pairing), for the board's own text.
  const arabicText = arabicFontFaces(getArabicFonts()).text;
  // What it's handed: the board encoded once per board (not again with each line), the rest small. Only the lines
  // changing (the chat's reading moving on), only they are sent (the page's updateBoard); else the whole of it
  // (2026-11-26: encoded and sent whole with each line, it cost the chat ~35ms a line).
  const boardJson = useMemo(() => JSON.stringify(board), [board]);
  const restKey = `${boardJson.length}|${dir}|${arabicText}|${sounds}|${source}`;
  const linesJson = JSON.stringify(lines ?? null);
  const sent = useRef<{ board: string; rest: string; lines: string } | undefined>(undefined);
  useEffect(() => {
    if (!ready) return;
    const was = sent.current;
    if (was && was.board === boardJson && was.rest === restKey) {
      if (was.lines === linesJson) return;
      view.current?.injectJavaScript(`window.updateBoard ? window.updateBoard({ lines: ${linesJson} === null ? undefined : ${linesJson} }) : window.renderBoard && window.renderBoard(${fullProps()}); true;`);
    } else {
      view.current?.injectJavaScript(`window.renderBoard && window.renderBoard(${fullProps()}); true;`);
    }
    sent.current = { board: boardJson, rest: restKey, lines: linesJson };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, boardJson, restKey, linesJson]);
  function fullProps() {
    return `{"board":${boardJson},"dir":${JSON.stringify(dir)},"lines":${linesJson === 'null' ? 'undefined' : linesJson},"arabicText":${JSON.stringify(arabicText)},"sounds":${JSON.stringify(!!sounds)},"source":${JSON.stringify(source ?? null)}}`;
  }
  const drawnOnce = useRef(false);
  const onDrawnNow = useRef(onDrawn);
  onDrawnNow.current = onDrawn;
  useEffect(() => {
    if (!ready || drawnOnce.current) return;
    const timer = setTimeout(() => {
      drawnOnce.current = true;
      onDrawnNow.current?.();
    }, 120);
    return () => clearTimeout(timer);
  }, [ready]);

  if (!WebView) {
    return (
      <View className="rounded-lg bg-surface-2 p-4">
        <Text className="font-body text-[13px] text-text-muted">{unsupportedText}</Text>
      </View>
    );
  }
  return (
    // (dev check, config/chatDiagnostics: BOARD_CLIP off, unclipped)
    <View className={BOARD_CLIP ? 'overflow-hidden rounded-md' : ''} style={{ height, backgroundColor: '#FFFFFF' }}>
      <WebView
        ref={view}
        originWhitelist={['*']}
        source={{ html: BOARD_PAGE_HTML }}
        onMessage={e => {
          const data = e.nativeEvent.data;
          if (data === 'ready') return setReady(true);
          try {
            const message = JSON.parse(data) as { tap?: string; id?: string; text?: string };
            if (message.tap === 'element' && message.id) onElementClick?.(message.id, message.text ?? '');
            else if (message.tap === 'board') onTap?.();
          } catch {
            // Not one of the page's messages.
          }
        }}
        scrollEnabled={false}
        style={{ backgroundColor: '#FFFFFF' }}
        javaScriptEnabled
        // Its sounds play without a tap in the page (taps are the app's).
        mediaPlaybackRequiresUserAction={false}
        setSupportMultipleWindows={false}
        // Only the board itself (and the HTML board's own frame): a link in
        // it doesn't navigate the view.
        onShouldStartLoadWithRequest={request => request.url.startsWith('about:') || request.isTopFrame === false}
      />
    </View>
  );
}
