import { useContext, memo, useMemo, useState, useSyncExternalStore } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../ui/text';
import Animated, { FadeOut } from 'react-native-reanimated';
import { router } from 'expo-router';
import { goToPageIndex } from '@edu-ai/core/api/books';
import { useMyBooks } from '@edu-ai/core/api/learning';
import type { SearchHit } from '@edu-ai/core/api/search';
import { useContentSearch, type ContentSearch } from '@edu-ai/core/hooks/useContentSearch';
import type { AppLang } from '@edu-ai/core/lang';
import { SEARCH_WORDS, markedParts } from '@edu-ai/core/lib/searchWords';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { getAppLang } from '../../lib/appLanguage';
import { motion } from '../../lib/motion';
import { useAppScheme, useSailorColors, useSailorTheme, useThemeColors } from '../../lib/theme';
import { useSailorRing } from '../../lib/sailor';
import { BookOpenIcon, RefreshIcon } from './icons';
import { PanelHiddenBelow, listEdge, listEdgeContent, usePanelListScroll } from './panelScroll';
import { textDirStyle } from '../../lib/textDir';


// What's typed in the panel's field, shared by the field and the search (the
// web's one draft: what's typed stays as the bar switches between talking
// and searching). A store of its own, so a keystroke renders only what reads
// it, not the whole panel.
let draft = '';
const listeners = new Set<() => void>();
export const panelDraft = {
  get: () => draft,
  set: (text: string) => {
    if (text === draft) return;
    draft = text;
    listeners.forEach(listener => listener());
  },
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
export const usePanelDraft = () => useSyncExternalStore(panelDraft.subscribe, panelDraft.get);

// The panel's search (the web's search tab, core's useContentSearch): in the
// scope its chips in the bar give (SearchScopes: this book, in the reader;
// or all of them), the passages found as the learner types, a row each as the conversations' list: its
// text (the words searched for marked), then its kind, page and book; a tap
// opens the book at its page (this book: turned there). Before anything's
// typed, a line on what it does; none found, says so; failed, why and Try
// again. The loading indicator paced (useLoadingPlaceholder).
export const SearchArea = memo(function SearchArea({ bookUid, active, scope }: { bookUid: string | undefined; active: boolean; scope: SearchScope }) {
  // (room at its end for what's behind the panel's bar: panelScroll's PanelHiddenBelow)
  const hiddenBelow = useContext(PanelHiddenBelow);
  const lang = getAppLang();
  const listScroll = usePanelListScroll();
  const text = usePanelDraft();
  const [retry, setRetry] = useState(0);
  const scopeBook = scope === 'book' && bookUid ? bookUid : undefined;
  const search = useContentSearch({ text, resourceUid: scopeBook, enabled: active, lang, retryKey: retry });
  const open = (hit: SearchHit) => {
    if (hit.resourceUid === bookUid) goToPageIndex(hit.pageIndex);
    else router.push({ pathname: '/book/[uid]', params: { uid: hit.resourceUid, at: String(hit.pageIndex) } });
  };

  return (
    <ScrollView {...listScroll} className="flex-1" style={listEdge} contentContainerClassName="pt-3" contentContainerStyle={[listEdgeContent, { paddingBottom: 12 + hiddenBelow }]} keyboardShouldPersistTaps="handled">
      <Results search={search} lang={lang} showBook={!scopeBook} onOpen={open} onRetry={() => setRetry(n => n + 1)} />
    </ScrollView>
  );
});

function Results({ search, lang, showBook, onOpen, onRetry }: { search: ContentSearch; lang: AppLang; showBook: boolean; onOpen: (hit: SearchHit) => void; onRetry: () => void }) {
  const t = SEARCH_WORDS[lang];
  const colors = useThemeColors();
  // The kids' theme (docs/kids-theme.md, The panel): results as white cards with the hairline, the kind on sand, the
  // page on the sea's tint, the words searched for in the sun's gold (the moon's silver by night).
  const sailor = useSailorTheme(), pairs = useSailorColors().pairs, dark = useAppScheme() === 'dark';
  const markTint = sailor ? (dark ? 'rgba(201, 211, 234, 0.28)' : 'rgba(255, 201, 61, 0.38)') : undefined;
  const books = useMyBooks(search.status !== 'idle');
  // Each book's title and its pages' printed numbers.
  const byUid = useMemo(() => new Map((books.data ?? []).map(book => [book.uid, book])), [books.data]);
  const hits = search.status === 'ready' || search.status === 'loading' ? search.hits : undefined;
  const spinner = useLoadingPlaceholder(search.status === 'loading' && !hits);
  const query = search.status === 'ready' ? search.text : '';

  const note = (words: string) => <Text className="px-3 py-[18px] text-center font-body text-[14px] leading-6 text-text-muted">{words}</Text>;
  if (search.status === 'idle') return note(t.hint);
  if (search.status === 'error') {
    return (
      <View className="items-center px-3 py-[18px]">
        <Text className="text-center font-body text-[14px] leading-6 text-text-muted">{search.message}</Text>
        <Pressable accessibilityRole="button" onPress={onRetry} className="mt-2.5 h-9 flex-row items-center gap-1.5 rounded-full bg-surface-2 px-3.5 active:scale-97">
          <RefreshIcon color={colors.text} />
          <Text className="font-body-medium text-[13px] leading-[18px] text-text">{t.retry}</Text>
        </Pressable>
      </View>
    );
  }
  if (!hits) {
    if (spinner === 'hidden') return null;
    return (
      <Animated.View exiting={FadeOut.duration(motion.quick)} style={{ opacity: spinner === 'leaving' ? 0 : 1 }} className="flex-row items-center justify-center gap-2 py-[18px]" accessibilityRole="progressbar">
        <ActivityIndicator size="small" color={colors['text-muted']} />
        <Text className="font-body text-[14px] leading-5 text-text-muted">{t.searching}</Text>
      </Animated.View>
    );
  }
  if (!hits.length) return note(t.none);

  return (
    <View className="gap-2 px-1" style={{ opacity: search.status === 'loading' ? 0.6 : 1 }}>
      {hits.map(hit => {
        const book = byUid.get(hit.resourceUid);
        const pages = (book?.pages ?? []) as { pageNumber?: string | null }[];
        const label = pages[hit.pageIndex]?.pageNumber || String(hit.pageIndex + 1);
        return (
          <Pressable key={hit.id} accessibilityRole="button" onPress={() => onOpen(hit)} className={`gap-2 px-3.5 py-3 active:scale-[0.99] ${sailor ? 'rounded-[20px] bg-surface' : 'rounded-2xl bg-surface-2'}`} style={sailor ? { boxShadow: `0 0 0 1px ${colors.border}` } : undefined}>
            <Text numberOfLines={4} className="font-body text-[14.5px] leading-6 text-text" style={textDirStyle(textDirection(hit.content))}>
              {markedParts(hit.content, query).map((part, i) =>
                part.marked ? (
                  <Text key={i} className={sailor ? '' : 'bg-accent-tint'} style={markTint ? { backgroundColor: markTint } : undefined}>{part.text}</Text>
                ) : (
                  part.text
                ),
              )}
            </Text>
            <View className="flex-row flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <View className={`rounded-full px-2 py-px ${sailor ? '' : 'bg-surface'}`} style={sailor ? { backgroundColor: pairs['sand-tint'] } : undefined}>
                <Text className={`font-body-semibold text-12 leading-[17px] ${sailor ? '' : 'text-text'}`} style={sailor ? { color: pairs['sand-ink'] } : undefined}>{t.kinds[hit.chunkType] ?? hit.chunkType}</Text>
              </View>
              <View className={`flex-row items-center gap-1 ${sailor ? 'rounded-full px-2 py-px' : ''}`} style={sailor ? { backgroundColor: pairs['sea-tint'] } : undefined}>
                <BookOpenIcon color={sailor ? pairs['sea-ink'] : colors['text-muted']} size={13} />
                <Text className={`font-body text-12 leading-[17px] ${sailor ? '' : 'text-text-muted'}`} style={{ fontVariant: ['tabular-nums'], ...(sailor ? { color: pairs['sea-ink'] } : null) }}>{t.page(label)}</Text>
              </View>
              {showBook && !!book?.title && (
                <Text numberOfLines={1} className="shrink font-body text-12 leading-[17px] text-text-muted" style={textDirStyle(textDirection(book.title))}>
                  {book.title}
                </Text>
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

// Where a search looks: the open book, or all of them.
export type SearchScope = 'book' | 'books';

// The scope's chips (this book, in the reader; all books), in the panel's
// bar over the field while searching (the web's, 2026-11-14).
export function SearchScopes({ bookUid, scope, onScope }: { bookUid: string | undefined; scope: SearchScope; onScope: (scope: SearchScope) => void }) {
  const t = SEARCH_WORDS[getAppLang()];
  const inBook = scope === 'book' && !!bookUid;
  // (the kids' theme: chips white with the hairline, the chosen on the sea's tint)
  const sailor = useSailorTheme(), pairs = useSailorColors().pairs, ring = useSailorRing(), colors = useThemeColors();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t.scope} className="flex-row flex-wrap items-center gap-1.5 px-1">
      {(bookUid ? (['book', 'books'] as const) : (['books'] as const)).map(key => {
        const on = key === 'books' ? !inBook : inBook;
        return (
          <Pressable
            key={key}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => onScope(key)}
            className={`justify-center rounded-full px-3 active:scale-97 ${sailor ? (on ? 'h-9' : 'h-9 bg-surface') : on ? 'h-8 bg-primary' : 'h-8 bg-surface-2'}`}
            style={sailor ? (on ? { backgroundColor: pairs['sea-tint'] } : ring ? { boxShadow: ring } : undefined) : undefined}
          >
            <Text className={`font-body-semibold ${sailor ? 'text-[15px] leading-[21px]' : 'text-[13px] leading-[18px]'} ${sailor ? '' : on ? 'text-primary-foreground' : 'text-text'}`} style={sailor ? { color: on ? pairs['sea-ink'] : colors.text } : undefined}>{key === 'book' ? t.inThisBook : t.allBooks}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
