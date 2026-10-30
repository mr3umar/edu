import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PageM } from '@edu-ai/core/domain';
import { sectionAt, sectionLabel, sectionStarts, sortedSections } from '@edu-ai/core/lib/bookSections';
import { BOOK_STATUS_LABELS, bookProcessingInfo } from '@edu-ai/core/lib/bookStatus';
import { CheckIcon } from '../../components/companion/icons';
import { Button } from '../../components/ui/button';
import { ProgressBar } from '../../components/ui/progress-bar';
import { getAppLang } from '../../lib/appLanguage';
import { useScreenLayout } from '../../lib/layout';
import { SheetFrame } from '../../components/ui/sheet-frame';
import { useReaderSheet } from '../../lib/readerSheet';
import { useThemeColors } from '../../lib/theme';

const COPY = {
  ar: {
    goTo: 'الانتقال إلى صفحة',
    page: 'رقم الصفحة',
    go: 'انتقال',
    noPage: (n: string) => `لا توجد صفحة ${n} في هذا الكتاب`,
    sections: 'الأقسام',
    from: (n: string) => `من صفحة ${n}`,
    sectionsLater: 'تظهر الأقسام هنا عند اكتمال تجهيز الكتاب.',
  },
  en: {
    goTo: 'Go to page',
    page: 'Page number',
    go: 'Go',
    noPage: (n: string) => `This book has no page ${n}`,
    sections: 'Sections',
    from: (n: string) => `From page ${n}`,
    sectionsLater: 'The sections show here once the book is ready.',
  },
} as const;

// The reader's ⋯ (a native sheet over the page): go to a page by its printed
// number, and the book's sections (the one open checked; a tap goes to its
// first page), as the web's header slider and SectionSelector. While the
// book is still being processed its sections aren't final: what's being
// done and how far instead (the web's ProcessingStatus by the title),
// moving on as the book loads again.
export default function ReaderSections() {
  const lang = getAppLang();
  const t = COPY[lang];
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { tablet } = useScreenLayout();
  const sheet = useReaderSheet();
  const book = sheet?.book;
  const pages = (book?.pages ?? []) as PageM[];
  const sections = useMemo(() => sortedSections(book), [book]);
  const starts = useMemo(() => sectionStarts(book, sections), [book, sections]);
  const current = sheet ? sectionAt(sections, starts, sheet.position) : undefined;
  const processing = bookProcessingInfo(book);
  const [number, setNumber] = useState('');
  const [error, setError] = useState<string>();

  const go = (position: number) => {
    sheet?.goTo(position);
    router.back();
  };
  const goToNumber = () => {
    const wanted = number.trim();
    if (!wanted) return;
    const position = pages.findIndex(page => String(page.index) === wanted);
    if (position < 0) setError(t.noPage(wanted));
    else go(position);
  };

  return (
    <SheetFrame tall>
    <ScrollView className="flex-1 bg-surface" contentContainerClassName="gap-5 px-5 pt-7" contentContainerStyle={{ paddingBottom: tablet ? 24 : insets.bottom + 24 }} keyboardShouldPersistTaps="handled">
      <View className="gap-2">
        <Text className="font-title text-[15px] text-text">{t.goTo}</Text>
        <View className="flex-row gap-2">
          <TextInput
            value={number}
            onChangeText={value => {
              setNumber(value.replace(/[^\d]/g, ''));
              setError(undefined);
            }}
            placeholder={t.page}
            placeholderTextColor={colors['text-faint']}
            keyboardType="number-pad"
            returnKeyType="go"
            onSubmitEditing={goToNumber}
            className="h-12 flex-1 rounded-field border border-border bg-surface-2 px-4 font-body text-[15px] text-text"
          />
          <Button onPress={goToNumber} disabled={!number.trim()} className="h-12">
            {t.go}
          </Button>
        </View>
        {!!error && <Text className="font-body text-xs text-danger-ink">{error}</Text>}
      </View>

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
      ) : sections.length > 0 && (
        <View className="gap-1">
          <Text className="pb-1 font-title text-[15px] text-text">{t.sections}</Text>
          {sections.map((section, i) => {
            const start = starts.get(section.id);
            const selected = section.id === current?.id;
            return (
              <Pressable
                key={section.id}
                accessibilityRole="button"
                accessibilityState={{ selected, disabled: start === undefined }}
                disabled={start === undefined}
                onPress={() => start !== undefined && go(start)}
                className={`min-h-13 flex-row items-center gap-3 rounded-md px-3 active:opacity-70 ${selected ? 'bg-surface-2' : ''}`}
              >
                <View className="flex-1 py-2">
                  <Text className={`font-body text-[15px] ${start === undefined ? 'text-text-faint' : 'text-text'}`}>{sectionLabel(section, i, lang)}</Text>
                  {start !== undefined && <Text className="font-body text-xs text-text-muted">{t.from(String(pages[start]?.index ?? start + 1))}</Text>}
                </View>
                {selected && <CheckIcon color={colors.text} />}
              </Pressable>
            );
          })}
        </View>
      )}
    </ScrollView>
    </SheetFrame>
  );
}
