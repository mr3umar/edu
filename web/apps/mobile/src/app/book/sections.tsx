import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '../../components/ui/text';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDeckSheetRoom } from '../../lib/deck';
import { BOOK_STATUS_LABELS, bookProcessingInfo } from '@edu-ai/core/lib/bookStatus';
import { ProgressBar } from '../../components/ui/progress-bar';
import { getAppLang } from '../../lib/appLanguage';
import { useScreenLayout } from '../../lib/layout';
import { SheetFrame } from '../../components/ui/sheet-frame';
import { useReaderSheet } from '../../lib/readerSheet';
import { MoonIcon, SunIcon, ZoomIcon } from '../../components/companion/icons';
import { setAppTheme } from '../../lib/appTheme';
import { READER_WORDS } from '@edu-ai/core/lib/readerWords';
import { useBookDetails } from '@edu-ai/core/api/bookDetails';
import { bookUi } from '@edu-ai/core/lib/bookDirection';
import { BookSections } from '../../components/book/BookParts';
import { Skeleton } from '../../components/ui/loaded';
import { useAppScheme, useThemeColors } from '../../lib/theme';

const COPY = {
  ar: {
    sections: 'الأقسام',
    sectionsLater: 'تظهر الأقسام هنا عند اكتمال تجهيز الكتاب.',
  },
  en: {
    sections: 'Sections',
    sectionsLater: 'The sections show here once the book is ready.',
  },
} as const;

// The reader's ⋯ (a native sheet over the page): on a phone, the header's
// theme and zoom (no room for them there); the book's sections and their
// sections as the book page shows them, without their topics (a section's
// pages turn there), as the web's SectionSelector. (Going to a
// page is the header's page slider.) While the
// book is still being processed its sections aren't final: what's being
// done and how far instead (the web's ProcessingStatus by the title),
// moving on as the book loads again. In the book's language and direction,
// else the app's (core's bookUi), as the reader's header.
export default function ReaderSections() {
  const colors = useThemeColors();
  const scheme = useAppScheme();
  const insets = useSafeAreaInsets();
  const { tablet } = useScreenLayout();
  const deckRoom = useDeckSheetRoom(!tablet);   // (the list ends above the collapsed deck)
  const sheet = useReaderSheet();
  const book = sheet?.book;
  // In the book's language and direction, else the app's (the reader's, core's bookUi).
  const ui = bookUi(book, getAppLang());
  const lang = ui.lang;
  const t = COPY[lang];
  const processing = bookProcessingInfo(book);
  // Its sections and topics (core's, the book page's).
  const details = useBookDetails(book?.uid);

  const go = (position: number) => {
    sheet?.goTo(position);
    router.back();
  };


  return (
    <SheetFrame tall>
    {/* (nested: Android's sheet lets the list scroll back up before a drag down closes it; its crash with one height is
        fixed by our react-native-screens patch (patches/, 2026-11-30). Tried and rejected: the app drawing this sheet
        (2026-11-30, the user: the native one is better); overScrollMode="never" — no better.) */}
    <ScrollView
      nestedScrollEnabled
      className="flex-1 bg-surface"
      style={{ direction: ui.dir }}
      // (A phone's sides narrow: the sections are long; the list inside keeps its own.)
      contentContainerClassName={tablet ? 'gap-5 px-5 pt-7' : 'gap-5 px-2 pt-7'}
      contentContainerStyle={{ paddingBottom: tablet ? 24 : Math.max(insets.bottom + 24, deckRoom) }} keyboardShouldPersistTaps="handled">
      {/* What the header has no room for on a phone (the web's header
          buttons): the theme toggle (the theme it switches to) and zoom. */}
      {sheet?.zoom && (
        <View className="flex-row gap-2.5">
          <SheetToggle
            label={scheme === 'dark' ? READER_WORDS[lang].light : READER_WORDS[lang].dark}
            icon={scheme === 'dark' ? <SunIcon color={colors.text} /> : <MoonIcon color={colors.text} />}
            onPress={() => setAppTheme(scheme === 'dark' ? 'light' : 'dark')}
          />
          <SheetToggle
            label={sheet.zoom.zoomed ? READER_WORDS[lang].zoomOut : READER_WORDS[lang].zoomIn}
            icon={<ZoomIcon color={colors.text} out={sheet.zoom.zoomed} />}
            onPress={() => {
              sheet.zoom?.toggle();
              router.back();
            }}
          />
        </View>
      )}

      {processing.processing ? (
        <View className="gap-2.5 rounded-xl bg-surface-2 p-4">
          <View className="flex-row items-center justify-between gap-3">
            <Text className="shrink font-body-medium text-sm text-text">{BOOK_STATUS_LABELS[lang][processing.status!]}</Text>
            <Text className="font-body text-xs text-text-faint" style={{ fontVariant: ['tabular-nums'] }}>
              {processing.percent}%
            </Text>
          </View>
          <ProgressBar percent={processing.percent} fill="bg-accent-fill" label={BOOK_STATUS_LABELS[lang][processing.status!]} />
          <Text className="font-body text-xs text-text-muted">{t.sectionsLater}</Text>
        </View>
      ) : details.data ? (
        // Its sections, as the book page's (the web's reader contents),
        // without their topics: a section's pages turn the reader there.
        <View className="gap-2">
          {/* In line with the sections' names (the list's own 12 in). */}
          <Text className="px-3 font-title text-[15px] text-text">{t.sections}</Text>
          <BookSections details={details.data} lang={lang} bare onOpenPage={go} />
        </View>
      ) : (
        details.loading && <Skeleton className="h-64 rounded-3xl" />
      )}
    </ScrollView>
    </SheetFrame>
  );
}

// A header control in the sheet: its icon and words on a tile.
function SheetToggle({ label, icon, onPress }: { label: string; icon: React.ReactNode; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-surface-2 active:scale-97">
      {icon}
      <Text className="font-body-medium text-[14px] text-text">{label}</Text>
    </Pressable>
  );
}
