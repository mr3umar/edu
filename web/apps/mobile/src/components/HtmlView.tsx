import { createContext, useContext, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { TurboModuleRegistry, View } from 'react-native';
import type { WebView as WebViewType, WebViewProps } from 'react-native-webview';
import { getAppLang } from '../lib/appLanguage';
import { arabicFontFaces, getArabicFonts } from '@edu-ai/core/lib/arabicFontChoice';
import { HTML_PAGE_HTML } from './htmlPage.generated';

// Only when the app was built with the web view (as the board's).
const WebView: ComponentType<WebViewProps & { ref?: React.Ref<WebViewType> }> | undefined = TurboModuleRegistry.get('RNCWebViewModule')
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('react-native-webview').WebView
  : undefined;

// A screen's slide in (the native stack's) and a little more.
const MOUNT_AFTER_MS = 400;

// While a list of them scrolls (the chat), web views not made yet wait for it
// to stop: made on Android's UI thread, each one coming into view stuttered
// the scrolling. Once made, they stay.
export const WebViewsWait = createContext(false);

export type HtmlContent = { html: string; keepLines?: boolean } | { text: string; rtl: boolean };

// HTML the phone can't draw itself (MathML, a drawing, overlined digits:
// core's looksLikeHtml / hasOverlinedDigits say when), drawn by the web's own
// code as the web shows it: its htmlPage in a see-through web view, in the
// app's font, sized to what it draws (hidden until then, so it doesn't jump).
// Plain text stays a Text. `fitWidth`: as wide as the content up to that (a
// chat bubble), else the width it's given. `fallback` without the web view.
export function HtmlView({
  content,
  color,
  fontSize,
  lineHeight,
  fontWeight,
  align,
  dir,
  maxLines,
  fitWidth,
  fallback,
  loading,
}: {
  content: HtmlContent;
  color: string;
  fontSize: number;
  lineHeight: number;
  fontWeight?: number;
  align?: 'start' | 'center';
  dir?: 'rtl' | 'ltr' | 'auto';
  maxLines?: number;
  fitWidth?: number;
  fallback: ReactNode;
  // What shows until it has drawn (its plain text, say); else its room.
  loading?: ReactNode;
}) {
  const view = useRef<WebViewType>(null);
  // Made once the screen's opening slide is over (MOUNT_AFTER_MS): a page of
  // formula tiles making their web views during it stuttered the slide.
  const [mounted, setMounted] = useState(false);
  const wait = useContext(WebViewsWait);
  useEffect(() => {
    if (mounted || wait) return;
    const timer = setTimeout(() => setMounted(true), MOUNT_AFTER_MS);
    return () => clearTimeout(timer);
  }, [mounted, wait]);
  const [ready, setReady] = useState(false);
  const [size, setSize] = useState<{ width: number; height: number }>();
  const props = JSON.stringify({ content, color, fontSize, lineHeight, fontWeight, align, dir, maxLines, fitWidth, arabicText: getAppLang() === 'ar' ? arabicFontFaces(getArabicFonts()).text : undefined });
  useEffect(() => {
    if (ready) view.current?.injectJavaScript(`window.renderHtml && window.renderHtml(${props}); true;`);
  }, [ready, props]);

  if (!WebView) return <>{fallback}</>;
  return (
    // Until it has drawn (measured), its plain text shows (an option was an
    // empty box while its web view loaded), the web view measuring itself
    // unseen behind it; then the web view, as tall as what it draws.
    <View pointerEvents="none" style={size ? { height: size.height, width: fitWidth ? size.width : undefined } : undefined}>
      {!size && (loading ?? <View style={{ height: lineHeight }} />)}
      {mounted && (
        <View style={size ? { flex: 1 } : { position: 'absolute', top: 0, left: 0, width: fitWidth ?? '100%', height: lineHeight, opacity: 0 }}>
          <WebView
            ref={view}
            originWhitelist={['*']}
            source={{ html: HTML_PAGE_HTML }}
            onMessage={e => {
              const data = e.nativeEvent.data;
              if (data === 'ready') setReady(true);
              else if (data.startsWith('size:')) {
                const [width, height] = data.slice(5).split(',').map(Number);
                if (height) setSize(current => (current?.width === width && current.height === height ? current : { width, height }));
              }
            }}
            scrollEnabled={false}
            style={{ backgroundColor: 'transparent' }}
            containerStyle={{ backgroundColor: 'transparent' }}
            javaScriptEnabled
            setSupportMultipleWindows={false}
            onShouldStartLoadWithRequest={request => request.url.startsWith('about:')}
          />
        </View>
      )}
    </View>
  );
}
