import { useEffect, useState, memo } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import { Link } from 'expo-router';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { LibraryBook } from '@edu-ai/core/api/learning';
import { BOOK_STATUS_LABELS, bookProcessingInfo } from '@edu-ai/core/lib/bookStatus';
import { LIBRARY_WORDS } from '@edu-ai/core/lib/libraryWords';
import type { AppLang } from '@edu-ai/core/lang';
import { useThemeColors } from '../../lib/theme';
import { ProgressBar } from '../ui/progress-bar';

const COPY = {
  ar: { pages: (n: number) => `${n} صفحة`, learned: (n: number) => `تعلّمت ${n}` },
  en: { pages: (n: number) => `${n} pages`, learned: (n: number) => `${n} learned` },
} as const;

// A book in مكتبتي: its cover (the page's top, cropped), title, and its pages
// and what's learned in it; while the backend still processes it, that
// instead, with its progress.
// Opens the reader, at `at` (a position) when given; a long press (or the
// screen reader's action) offers removing it (`onRemove`).
// Memoised (home re-rendered every section with any change, a book list
// refresh every 4s while one processes included).
// `width`: a tablet's grid's (the phone's row: 152, its cover 120 tall; the
// cover keeps that shape at any width).
export const BookCard = memo(function BookCard({ book, learned, at, lang, onRemove, width = 152 }: { book: LibraryBook; learned?: number; at?: number; lang: AppLang; onRemove?: (uid: string, title: string) => void; width?: number }) {
  const t = COPY[lang];
  const colors = useThemeColors();
  const { status, processing, percent } = bookProcessingInfo(book);

  return (
    <Link href={{ pathname: '/book/[uid]', params: at !== undefined ? { uid: book.uid, at: String(at) } : { uid: book.uid } }} asChild>
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={book.title}
      onLongPress={onRemove && (() => onRemove(book.uid, book.title ?? ''))}
      accessibilityActions={onRemove ? [{ name: 'remove', label: LIBRARY_WORDS[lang].removeBook }] : undefined}
      onAccessibilityAction={event => event.nativeEvent.actionName === 'remove' && onRemove?.(book.uid, book.title ?? '')}
      className="overflow-hidden rounded-xl bg-surface active:scale-97"
      style={{ width }}
    >
      <Cover url={book.thumbnailUrl} height={Math.round(width * 0.79)} />
      <View className="min-h-23 gap-2 p-3">
        <Text numberOfLines={2} className="font-body-semibold text-[13.5px] leading-5 text-text">
          {book.title}
        </Text>
        <View className="mt-auto gap-1.5">
          {processing ? (
            <>
              <View className="flex-row items-center gap-1.5">
                <ActivityIndicator size="small" color={colors['text-muted']} style={{ transform: [{ scale: 0.7 }] }} />
                <Text numberOfLines={1} className="shrink font-body text-[11px] text-text-muted">
                  {BOOK_STATUS_LABELS[lang][status!]}
                </Text>
              </View>
              <ProgressBar percent={percent} fill="bg-accent-fill" label={BOOK_STATUS_LABELS[lang][status!]} />
            </>
          ) : (
            <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
              {!!book.pages?.length && <Text className="font-body text-[11px] text-text-faint">{t.pages(book.pages.length)}</Text>}
              {!!learned && (
                <View className="rounded-full bg-done-tint px-2 py-0.5">
                  <Text className="font-body-medium text-[11px] text-done-ink">{t.learned(learned)}</Text>
                </View>
              )}
            </View>
          )}
        </View>
      </View>
    </Pressable>
    </Link>
  );
});

// The cover fades in once loaded, on a tint; none (or a failed one): the tint.
function Cover({ url, height }: { url?: string; height: number }) {
  const [failed, setFailed] = useState(false);
  const opacity = useSharedValue(0);
  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));
  useEffect(() => setFailed(false), [url]);

  return (
    <View className="overflow-hidden bg-accent-tint" style={{ height }}>
      {!!url && !failed && (
        <Animated.View style={fade}>
          <Image
            source={{ uri: url }}
            accessibilityIgnoresInvertColors
            onLoad={() => {
              opacity.value = withTiming(1, { duration: 220 });
            }}
            onError={() => setFailed(true)}
            style={{ width: '100%', aspectRatio: 0.72 }}
            resizeMode="cover"
            // Decoded at the size it shows (Android), not the cover's full size:
            // decoding them in full hitched home's scrolling (as the reader's pages).
            resizeMethod="resize"
          />
        </Animated.View>
      )}
    </View>
  );
}
