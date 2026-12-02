import { SkyTop, useSkyHeader } from '../../../components/sailor/SkyTop';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '../../../components/ui/text';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBookDetails } from '@edu-ai/core/api/bookDetails';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { useBookRemoval, useBookRename } from '@edu-ai/core/hooks/useLibraryActions';
import { bookUi } from '@edu-ai/core/lib/bookDirection';
import { BOOK_WORDS } from '@edu-ai/core/lib/bookWords';
import { LIBRARY_WORDS } from '@edu-ai/core/lib/libraryWords';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { BookHero, BookPlans, BookPractice, BookSections } from '../../../components/book/BookParts';
import { EditIcon, MoreIcon, TrashIcon } from '../../../components/companion/icons';
import { BottomSheet, SheetRow } from '../../../components/ui/bottom-sheet';
import { Button } from '../../../components/ui/button';
import { Field, Input } from '../../../components/ui/field';
import { showMessage } from '../../../components/ui/message-dialog';
import { Notice } from '../../../components/ui/notice';
import { getAppLang } from '../../../lib/appLanguage';
import { pageColumn, useScreenLayout } from '../../../lib/layout';
import { useThemeColors } from '../../../lib/theme';
import { textDirStyle } from '../../../lib/textDir';

// The plans section is hidden on the book page (the user, 2026-11-30, the web's); kept in code.
const SHOW_PLANS = false;

// A book's page (docs/book-details.md; the web's BookDetailsView), opened
// from its library card: the header card (cover, title, what's learned,
// Practise, New plan, Open), the book's plans and practice, then its
// sections and their topics. ⋯ (the header's end) holds Rename and Remove
// (archived: core's useBookRemoval). What it shows is core's
// (useBookDetails, useBookPlans, useBookPractices). Its words in the book's
// language and its layout in its page direction (core's bookUi), the app's
// own bar aside.
export default function BookPage() {
  const { uid = '' } = useLocalSearchParams<{ uid: string }>();
  const details = useBookDetails(uid);
  const data = details.data;
  // Its words in the book's language, its layout in its page direction,
  // each else the app's (core's bookUi; the web's).
  const ui = bookUi(data?.book, getAppLang());
  const lang = ui.lang;
  const t = BOOK_WORDS[lang];
  const lib = LIBRARY_WORDS[lang];
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { tablet, gap } = useScreenLayout();
  const phase = useLoadingPlaceholder(details.loading && !data);
  const title = data?.book.title ?? '';

  const [menu, setMenu] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const rename = useBookRename({ lang, onChanged: details.refresh });
  const removal = useBookRemoval({ lang, onChanged: () => (router.canGoBack() ? router.back() : router.replace('/')) });

  // The bar's options, kept the same unless what they show changes (made
  // anew at each render, the navigator took them as changed and re-rendered
  // the screen, again and again).
  const hasData = !!data;
  const screenOptions = useMemo(
    () => ({
      title: '',
      headerLargeTitle: false,
      headerRight: () =>
        hasData ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t.options} onPress={() => setMenu(true)} hitSlop={8} className="size-10 items-center justify-center rounded-full active:scale-97">
            <MoreIcon color={colors.text} />
          </Pressable>
        ) : null,
    }),
    [hasData, t.options, colors],
  );

  // Remove: asked first in the app's dialog (the web's).
  const confirmRemove = async () => {
    const choice = await showMessage({
      tone: 'danger',
      icon: TrashIcon,
      title: lib.removeTitle,
      description: lib.removeDescription(title),
      actions: [
        { id: 'cancel', label: lib.cancel, variant: 'secondary' },
        { id: 'remove', label: lib.removeConfirm, variant: 'danger' },
      ],
    });
    if (choice !== 'remove') return;
    const failed = await removal.remove(uid);
    if (failed) void showMessage({ tone: 'danger', title: lib.removeError, description: failed });
  };

  const skyHeader = useSkyHeader();
  return (
    <>
      <Stack.Screen options={skyHeader ? { ...screenOptions, ...skyHeader } : screenOptions} />
      <ScrollView
        className="flex-1 bg-bg"
        // (The app's direction is set app-wide; this screen's, the book's.)
        style={{ direction: ui.dir }}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="px-3.5 pt-2"
        contentContainerStyle={[{ gap, paddingBottom: insets.bottom + 112 }, pageColumn(tablet)]}
      >
        {/* The kids' theme: the sky from the top, behind the bar, fading into the page (docs/kids-theme.md, The book page). */}
        <SkyTop />
        {data ? (
          <>
            <BookHero details={data} lang={lang} />
            {SHOW_PLANS && <BookPlans book={data.book} lang={lang} />}
            <BookPractice bookUid={data.book.uid} lang={lang} />
            <BookSections details={data} lang={lang} />
          </>
        ) : phase !== 'hidden' ? (
          <View accessibilityState={{ busy: true }} className="gap-3.5" style={{ opacity: phase === 'leaving' ? 0 : 1 }}>
            <View className="h-56 rounded-[28px] bg-surface" />
            <View className="h-40 rounded-2xl bg-surface" />
            <View className="h-64 rounded-3xl bg-surface" />
          </View>
        ) : (
          !!details.error && <Notice text={errorMessage(details.error, lang)} action={{ label: t.retry, onPress: details.reload }} />
        )}
      </ScrollView>

      {menu && (
        <BottomSheet onClose={() => setMenu(false)}>
          {leave => (
            <>
              <SheetRow icon={<EditIcon color={colors.text} />} label={t.rename} onPress={() => leave(() => { rename.setError(undefined); setRenaming(true); })} />
              <SheetRow icon={<TrashIcon color={colors['danger-ink']} />} label={lib.removeBook} danger onPress={() => leave(() => void confirmRemove())} />
            </>
          )}
        </BottomSheet>
      )}
      {renaming && <RenameSheet title={title} lang={lang} saving={rename.saving} error={rename.error} onClose={() => setRenaming(false)} onSave={value => rename.rename(uid, value)} />}
    </>
  );
}

// Rename: the name field (the current title), Cancel and Save (core's
// useBookRename does the saving; empty can't be saved).
function RenameSheet({ title, lang, saving, error, onClose, onSave }: {
  title: string;
  lang: 'ar' | 'en';
  saving: boolean;
  error?: string;
  onClose: () => void;
  onSave: (title: string) => Promise<string | undefined>;
}) {
  const t = BOOK_WORDS[lang];
  const [value, setValue] = useState(title);
  const empty = !value.trim();
  return (
    <BottomSheet title={t.renameTitle} onClose={onClose} dismissible={!saving}>
      {leave => {
        const save = () => {
          if (empty) return;
          void onSave(value).then(failed => !failed && leave());
        };
        return (
          <View className="gap-4 pt-1">
            <Field label={t.nameLabel}>
              <Input autoFocus value={value} onChangeText={setValue} editable={!saving} returnKeyType="done" onSubmitEditing={save} style={textDirStyle(textDirection(value || title))} />
            </Field>
            {!!error && <Text accessibilityRole="alert" className="rounded-lg bg-danger-tint px-3 py-2.5 font-body text-xs text-danger-ink">{error}</Text>}
            <View className="flex-row gap-2">
              <Button variant="tonal" className="flex-1" onPress={() => leave()} disabled={saving}>{t.cancel}</Button>
              <Button className="flex-1" loading={saving} disabled={empty} onPress={save}>{t.save}</Button>
            </View>
          </View>
        );
      }}
    </BottomSheet>
  );
}
