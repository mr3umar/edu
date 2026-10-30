import { useEffect, useRef, useState, type ComponentType } from 'react';
import { Text, TurboModuleRegistry, View } from 'react-native';
import type { WebView as WebViewType, WebViewProps } from 'react-native-webview';
import type { BoardData, BoardLines } from '@edu-ai/core/types/book';
import { BOARD_PAGE_HTML } from './boardPage.generated';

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
}: {
  board: BoardData;
  dir: 'rtl' | 'ltr';
  lines?: BoardLines;
  height: number;
  unsupportedText: string;
}) {
  const view = useRef<WebViewType>(null);
  const [ready, setReady] = useState(false);
  const props = JSON.stringify({ board, dir, lines });
  useEffect(() => {
    if (ready) view.current?.injectJavaScript(`window.renderBoard && window.renderBoard(${props}); true;`);
  }, [ready, props]);

  if (!WebView) {
    return (
      <View className="rounded-lg bg-surface-2 p-4">
        <Text className="font-body text-[13px] text-text-muted">{unsupportedText}</Text>
      </View>
    );
  }
  return (
    <View className="overflow-hidden rounded-md" style={{ height, backgroundColor: '#FFFFFF' }}>
      <WebView
        ref={view}
        originWhitelist={['*']}
        source={{ html: BOARD_PAGE_HTML }}
        onMessage={e => e.nativeEvent.data === 'ready' && setReady(true)}
        scrollEnabled={false}
        style={{ backgroundColor: '#FFFFFF' }}
        javaScriptEnabled
        setSupportMultipleWindows={false}
        // Only the board itself (and the HTML board's own frame): a link in
        // it doesn't navigate the view.
        onShouldStartLoadWithRequest={request => request.url.startsWith('about:') || request.isTopFrame === false}
      />
    </View>
  );
}
