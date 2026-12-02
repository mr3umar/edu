import { useEffect, useState, memo } from 'react';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';
import { Text } from '../ui/text';
import { Link } from 'expo-router';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { LibraryBook } from '@edu-ai/core/api/learning';
import { BOOK_STATUS_LABELS, bookProcessingInfo } from '@edu-ai/core/lib/bookStatus';
import { BOOK_WORDS } from '@edu-ai/core/lib/bookWords';
import { contentDirection } from '@edu-ai/core/lib/textDirection';
import { BookOpenIcon } from '../companion/icons';
import { GemIcon } from '../learning/GemIcon';
import type { AppLang } from '@edu-ai/core/lang';
import { useThemeColors } from '../../lib/theme';
import { ProgressBar } from '../ui/progress-bar';
import { useHomeWords } from '@edu-ai/core/lib/homeWords';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useAppScheme } from '../../lib/theme';
import { useSailor } from '../../lib/appStyle';
import { SailorBookCard } from '../sailor/SailorBook';
import { textDirStyle } from '../../lib/textDir';


// A book in مكتبتي (the web's library card B): its cover (the page's top,
// cropped), title, and its pages and what's learned in it (the gem and the
// count); while the backend still processes it, that instead, with its
// progress. A tap opens the book's page (its options there); the round
// button on the cover's trailing side opens the reader (at `at`, a
// position, when given; not while it's processed).
// Memoised (home re-rendered every section with any change, a book list
// refresh every 4s while one processes included).
// `width`: a tablet's grid's (the phone's row: 152, its cover 120 tall; the
// cover keeps that shape at any width).
export const BookCard = memo(function BookCard({ book, learned, at, lang, width = 152, index = 0 }: { book: LibraryBook; learned?: number; at?: number; lang: AppLang; width?: number; index?: number }) {
  const sailor = useSailor();
  if (sailor) return <SailorBookCard book={book} learned={learned} at={at} lang={lang} index={index} width={width === 152 ? 120 : width} />;
  return <StandardBookCard book={book} learned={learned} at={at} lang={lang} width={width} />;
});

const StandardBookCard = memo(function StandardBookCard({ book, learned, at, lang, width = 152 }: { book: LibraryBook; learned?: number; at?: number; lang: AppLang; width?: number }) {
  const t = useHomeWords(lang);   // (in the learner's gender in Arabic: core's lib/gender)
  const colors = useThemeColors();
  const { status, processing, percent } = bookProcessingInfo(book);
  const coverHeight = Math.round(width * 0.79);

  return (
    <View style={{ width }}>
    <Link href={{ pathname: '/books/[uid]', params: { uid: book.uid } }} asChild>
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={book.title}
      className="flex-1 overflow-hidden rounded-3xl bg-surface active:scale-97"
    >
      <Cover url={book.thumbnailUrl} height={coverHeight} />
      <View className="min-h-23 gap-2 p-3">
        <Text numberOfLines={2} className="font-body-semibold text-[15px] leading-5 text-text" style={textDirStyle(contentDirection(book.title, book))}>
          {book.title}
        </Text>
        <View className="mt-auto gap-1.5">
          {processing ? (
            <>
              <View className="flex-row items-center gap-1.5">
                <ActivityIndicator size="small" color={colors['text-muted']} style={{ transform: [{ scale: 0.7 }] }} />
                <Text numberOfLines={1} className="shrink font-body text-11 text-text-muted">
                  {BOOK_STATUS_LABELS[lang][status!]}
                </Text>
              </View>
              <ProgressBar percent={percent} fill="bg-accent-fill" label={BOOK_STATUS_LABELS[lang][status!]} />
            </>
          ) : (
            <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
              {!!book.pages?.length && <Text className="font-body text-11 text-text-faint">{t.pages(book.pages.length)}</Text>}
              {/* What's learned: the gem and the count (the words for screen readers). */}
              {!!learned && (
                <View accessible accessibilityLabel={t.learned(learned)} className="flex-row items-center gap-1">
                  <GemIcon size={14} />
                  <Text className="font-body-semibold text-12 text-text" style={{ fontVariant: ['tabular-nums'] }}>{learned}</Text>
                </View>
              )}
            </View>
          )}
        </View>
      </View>
    </Pressable>
    </Link>
    {/* Open: on the cover's bottom edge at the trailing side, a quarter of it
        below the edge; beside the card's link, not inside it. White with the book in the accent (the user,
        2026-11-25, the web's: the ink one was heavy). */}
    {!processing && (
      <Link href={{ pathname: '/book/[uid]', params: at !== undefined ? { uid: book.uid, at: String(at) } : { uid: book.uid } }} asChild>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${BOOK_WORDS[lang].openBook}: ${book.title ?? ''}`}
          className="absolute end-3 size-11 items-center justify-center rounded-full bg-surface active:scale-95"
          style={{ top: coverHeight - 33, boxShadow: `0 0 0 1px ${colors['card-ring']}, 0 6px 14px -8px rgba(18, 20, 28, 0.4)` }}
        >
          <BookOpenIcon color={colors.accent} size={20} />
        </Pressable>
      </Link>
    )}
    </View>
  );
});

// The cover fades in once loaded, on a tint; none (or a failed one): the tint.
// H in light: a faint grey wash down the picture (the web's, 2026-11-25),
// nothing at the head and deepest at the foot, so a pale cover doesn't melt
// into the card's white. The web multiplies it; there is no such blend here,
// so it is laid on at a lower strength instead.
export function Cover({ url, height }: { url?: string; height: number }) {
  const colors = useThemeColors();
  const dark = useAppScheme() === 'dark';
  const sailor = useSailor();
  const wash = !dark && !sailor;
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
      {!!url && !failed && wash && (
        <Svg width="100%" height="100%" style={{ position: 'absolute', inset: 0 }} pointerEvents="none">
          <Defs>
            <LinearGradient id="coverWash" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0.3" stopColor={colors['surface-3']} stopOpacity={0} />
              <Stop offset="1" stopColor={colors['surface-3']} stopOpacity={0.55} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#coverWash)" />
        </Svg>
      )}
    </View>
  );
}
