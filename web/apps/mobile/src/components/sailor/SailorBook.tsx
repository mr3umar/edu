import { SvgLayer } from '../ui/svg-layer';
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';
import { Text } from '../ui/text';
import { Link } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import tokens from '@edu-ai/tokens/tokens.json';
import type { LibraryBook } from '@edu-ai/core/api/learning';
import type { AppLang } from '@edu-ai/core/lang';
import { BOOK_STATUS_LABELS, bookProcessingInfo } from '@edu-ai/core/lib/bookStatus';
import { BOOK_WORDS } from '@edu-ai/core/lib/bookWords';
import { useHomeWords } from '@edu-ai/core/lib/homeWords';
import { nightColor } from '@edu-ai/core/lib/sailorNight';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { useAppScheme, useSailorColors, useThemeColors } from '../../lib/theme';
import { useSailorShadows } from '../../lib/sailor';
import { BookOpenIcon } from '../companion/icons';
import { GemIcon } from '../learning/GemIcon';
import { ProgressBar } from '../ui/progress-bar';
import { textDirStyle } from '../../lib/textDir';

// The kids' theme «البحّار»'s book (docs/kids-theme.md, Books; the web's SailorCover and SailorBookCard): the cover a
// sticker, upright, tilted by the book, white-edged, on a colour of the world (in turn along the library, so neighbours
// differ; by night deeper, the title white); a book with a picture shows it edge to edge on the cover's top half, its
// foot a gentle wave over the colour, the title below on the colour; what's learned as a sticker on its corner; the
// open button (white, the book symbol in Sailor's soft navy, a 36 circle in a 44 tap area) on the picture's wave near
// the trailing edge, or with no picture half below the cover's foot; pages under it.
const COVERS = tokens.sailor.covers.fill;
const TILTS = [-3, 2, -2, 3];
const seedOf = (text: string) => { let h = 0; for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };

// `index`: the book's place in the library; `bare`: no title on it (a thumbnail beside the title).
export function SailorCover({ uid, title, url, index, width, bare = false }: { uid: string; title: string; url?: string; index: number; width: number; bare?: boolean }) {
  const dark = useAppScheme() === 'dark', shadows = useSailorShadows();
  const color = COVERS[index % COVERS.length], cover = dark ? nightColor(color, 0.52, false) : color;
  // the picture down to its wave: about 70% of the cover (the web's, 2026-11-30: 54% before)
  const height = Math.round(width * 4 / 3), pic = Math.round(height * 0.7);
  const [failed, setFailed] = useState(false);
  return (
    <View className="justify-end overflow-hidden rounded-[16px] border-[3px] border-surface p-2.5"
      style={{ width, height, backgroundColor: cover, transform: [{ rotate: `${TILTS[seedOf(uid) % 4]}deg` }], boxShadow: shadows.sticker, paddingBottom: !url && !bare ? 28 : 10 }}>
      {!!url && !failed && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: pic }}>
          <Image source={{ uri: url }} accessibilityIgnoresInvertColors onError={() => setFailed(true)} resizeMode="cover" resizeMethod="resize" style={{ width: '100%', height: '100%' }} />
          {/* its foot a gentle wave over the cover's colour (two crests across) */}
          <SvgLayer viewBox="0 0 100 12" preserveAspectRatio="none" place={{ top: undefined, bottom: -1, height: 12 }}>
            <Path d="M0 6 C12.5 12 12.5 12 25 6 S37.5 0 50 6 S62.5 12 75 6 S87.5 0 100 6 V12 H0Z" fill={cover} />
          </SvgLayer>
        </View>
      )}
      {!bare && (
        <Text numberOfLines={url ? 2 : 3} className={`font-body-semibold ${url ? 'text-[13px] leading-4' : 'text-[17px] leading-tight'}`}
          style={{ color: dark ? '#FFFFFF' : '#12141C', ...textDirStyle(textDirection(title)) }}>{title}</Text>
      )}
    </View>
  );
}

export function SailorBookCard({ book, learned, at, lang, index, width = 120 }: { book: LibraryBook; learned?: number; at?: number; lang: AppLang; index: number; width?: number }) {
  const t = useHomeWords(lang);
  const colors = useThemeColors(), sailor = useSailorColors(), shadows = useSailorShadows();
  const { status, processing, percent } = bookProcessingInfo(book);
  const height = Math.round(width * 4 / 3);
  return (
    <View style={{ width }}>
      <Link href={{ pathname: '/books/[uid]', params: { uid: book.uid } }} asChild>
        <Pressable accessibilityRole="link" accessibilityLabel={book.title} className="gap-2.5 active:scale-97">
          <SailorCover uid={book.uid} title={book.title ?? ''} url={book.thumbnailUrl} index={index} width={width} />
          {/* (no page count in Sailor, both: the user, 2026-11-30, the web's; room under the cover only for a processing
              book's status, or for the open button hanging below a cover with no picture — none otherwise) */}
          {(processing || !book.thumbnailUrl) && (
          <View className="gap-1 px-1">
            {processing ? (
              <>
                <View className="flex-row items-center gap-1.5">
                  <ActivityIndicator size="small" color={colors['text-muted']} style={{ transform: [{ scale: 0.7 }] }} />
                  <Text numberOfLines={1} className="shrink font-body text-[13px] text-text-muted">{BOOK_STATUS_LABELS[lang][status!]}</Text>
                </View>
                <ProgressBar percent={percent} fill="bg-accent-fill" label={BOOK_STATUS_LABELS[lang][status!]} />
              </>
            ) : (
              <View className="h-4" />
            )}
          </View>
          )}
        </Pressable>
      </Link>
      {!!learned && (
        <View pointerEvents="none" accessible accessibilityLabel={t.learned(learned)}
          className="absolute -end-2 -top-2.5 h-7.5 flex-row items-center gap-1 rounded-full border-[3px] border-surface px-2.5"
          style={{ backgroundColor: sailor.pairs['violet-tint'], boxShadow: shadows.sticker }}>
          <GemIcon size={14} />
          <Text className="font-body-semibold text-[13px]" style={{ color: sailor.pairs['violet-ink'], fontVariant: ['tabular-nums'] }}>{learned}</Text>
        </View>
      )}
      {!processing && (
        <Link href={{ pathname: '/book/[uid]', params: at !== undefined ? { uid: book.uid, at: String(at) } : { uid: book.uid } }} asChild>
          <Pressable accessibilityRole="button" accessibilityLabel={`${BOOK_WORDS[lang].openBook}: ${book.title ?? ''}`}
            className="absolute size-11 items-center justify-center active:scale-95"
            style={book.thumbnailUrl ? { end: 8, top: Math.round(height * 0.62) - 22 } : { end: -6, top: height - 22 }}>
            <View className="size-9 items-center justify-center rounded-full bg-white" style={{ boxShadow: shadows.sticker }}>
              <BookOpenIcon color={sailor.ink} size={18} />
            </View>
          </Pressable>
        </Link>
      )}
    </View>
  );
}
