import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { Text } from '../components/ui/text';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSheetBottom, sheetMaxHeight } from '../lib/sheet';
import { SheetFrame } from '../components/ui/sheet-frame';
import { useMyBooks, useTargets, type LearningTarget, type TargetBookInfo, type TargetDurationUnit } from '@edu-ai/core/api/learning';
import { usePlanForm } from '@edu-ai/core/hooks/usePlanForm';
import { PLAN_WORDS } from '@edu-ai/core/lib/planWords';
import { formatTargetDate } from '@edu-ai/core/lib/targetLabels';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { AiIconStatic } from '../components/companion/AiIconStatic';
import { CheckIcon, ChevronDownIcon, MinusIcon, PlusIcon } from '../components/companion/icons';
import { Aurora } from '../components/ui/aurora';
import { Button } from '../components/ui/button';
import { Field, Input } from '../components/ui/field';
import { getAppLang } from '../lib/appLanguage';
import { useScreenLayout } from '../lib/layout';
import { useThemeColors } from '../lib/theme';
import { useRowPress } from '../components/ui/row-press';
import { textDirStyle } from '../lib/textDir';

// A new plan, or editing one (`?edit=<uid>`): look H's new-plan sheet
// (FinalTarget), a native sheet. What's asked, checked and saved is core's
// usePlanForm (the web's dialog): the book (the library's books with pages;
// fixed when editing), from and to page as printed, how long (− / + and
// days, weeks or months), and the companion's box with the date that makes
// and the number of pages. Saved, the sheet closes and the plans load again.
export default function PlanForm() {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const targets = useTargets();
  const library = useMyBooks();
  const books = (library.data ?? []) as TargetBookInfo[];
  // Editing: the plan, with its book (core joins it from the library).
  const editing = edit ? targets.data?.find(item => item.uid === edit) : undefined;

  // A plan to edit that isn't there (deleted, or not loaded after a reload): close.
  useEffect(() => {
    if (edit && targets.data && !editing && router.canGoBack()) router.back();
  }, [edit, targets.data, editing]);
  if (edit && !editing) return null;

  // Afresh for each plan edited: the form starts from it.
  return <Form key={editing?.uid ?? 'new'} books={books} editing={editing} />;
}

function Form({ books, editing }: { books: TargetBookInfo[]; editing?: LearningTarget }) {
  // (a row's press, the platform's standard: components/ui/row-press)
  const rowPress = useRowPress();
  const lang = getAppLang();
  const t = PLAN_WORDS[lang];
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { tablet } = useScreenLayout();
  const sheetEnd = useSheetBottom(tablet);   // (above the collapsed deck)
  const { height: windowHeight } = useWindowDimensions();
  const form = usePlanForm({ books, editing, lang, onSaved: () => router.canGoBack() && router.back() });
  const [choosing, setChoosing] = useState(false);
  const { book } = form;

  return (
    <SheetFrame form={{ dirty: form.dirty, lang }}>
    <ScrollView
      className="bg-surface"
      style={{ maxHeight: sheetMaxHeight(tablet, windowHeight) }}
      contentContainerClassName="gap-4.5 px-4.5 pt-7"
      contentContainerStyle={{ paddingBottom: sheetEnd }}
      keyboardShouldPersistTaps="handled"
    >
      <View className="gap-1">
        <Text accessibilityRole="header" className="font-title text-[21px] text-text">
          {editing ? t.editTitle : t.dialogTitle}
        </Text>
        <Text className="font-body text-[13px] leading-5 text-text-muted">{t.dialogText}</Text>
      </View>

      {form.choices.length === 0 && form.pagesEditable ? (
        <Text className="font-body text-sm text-text-muted">{t.noBooks}</Text>
      ) : (
        <>
          {/* The book: a row (its initial on the accent's tint, its title, a
              chevron); a tap lists the others under it. Fixed when editing.
              With its pages; neither for a plan made with sections, topics or
              several books (only how long changes: core's pagesEditable). */}
          {form.pagesEditable && (<>
          <Field label={t.book}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !!editing, expanded: choosing }}
              disabled={!!editing}
              onPress={() => setChoosing(open => !open)}
              className="h-13 flex-row items-center gap-2.5 rounded-field border border-border bg-surface px-3.5 active:scale-[0.99]"
            >
              <BookMark title={book?.title} />
              <Text numberOfLines={1} className="flex-1 font-body-medium text-[15px] text-text" style={textDirStyle(textDirection(book?.title ?? ''))}>
                {book?.title || book?.uid}
              </Text>
              {!editing && <ChevronDownIcon color={colors['text-faint']} />}
            </Pressable>
            {choosing && (
              <View className="overflow-hidden rounded-field border border-border">
                {form.choices.map((choice, i) => (
                  <Pressable
                    key={choice.uid}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: choice.uid === book?.uid }}
                    onPress={() => {
                      form.chooseBook(choice.uid);
                      setChoosing(false);
                    }}
                    android_ripple={rowPress.android_ripple}
                    className={`min-h-12 flex-row items-center gap-2.5 px-3.5 py-2.5 ${rowPress.className} ${i > 0 ? 'border-t border-border' : ''}`}
                    style={rowPress.style}
                  >
                    <BookMark title={choice.title} />
                    <Text className="flex-1 font-body text-[14.5px] text-text" style={textDirStyle(textDirection(choice.title ?? ''))}>
                      {choice.title || choice.uid}
                    </Text>
                    {choice.uid === book?.uid && <CheckIcon color={colors.text} size={16} />}
                  </Pressable>
                ))}
              </View>
            )}
          </Field>

          <View className="flex-row gap-2.5">
            <View className="flex-1">
              <Field label={t.fromPage}>
                <Input value={form.fromText} onChangeText={form.setFrom} keyboardType="number-pad" style={{ writingDirection: 'ltr' }} />
              </Field>
            </View>
            <View className="flex-1">
              <Field label={t.toPage}>
                <Input value={form.toText} onChangeText={form.setTo} keyboardType="number-pad" style={{ writingDirection: 'ltr' }} />
              </Field>
            </View>
          </View>
          </>)}

          {/* How long: − n + and the unit. */}
          <View className="gap-1.5">
            <Text className="px-1 font-body-medium text-[13px] text-text-muted">{t.finishWithin}</Text>
            <View className="flex-row gap-2">
              <View className="h-12 flex-row items-center rounded-field border border-border">
                <StepButton label={t.less} disabled={!form.canLess} onPress={form.less}>
                  <MinusIcon color={colors.text} />
                </StepButton>
                <Text accessibilityLiveRegion="polite" className="min-w-6 text-center font-body-semibold text-base text-text" style={{ fontVariant: ['tabular-nums'] }}>
                  {form.value}
                </Text>
                <StepButton label={t.more} disabled={!form.canMore} onPress={form.more}>
                  <PlusIcon color={colors.text} />
                </StepButton>
              </View>
              <View accessibilityRole="radiogroup" accessibilityLabel={t.unit} className="flex-1 flex-row gap-1 rounded-field bg-surface-2 p-1">
                {(['day', 'week', 'month'] as TargetDurationUnit[]).map(unit => {
                  const selected = unit === form.unit;
                  return (
                    <Pressable
                      key={unit}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      onPress={() => form.setUnit(unit)}
                      className={`flex-1 items-center justify-center rounded-[10px] active:scale-97 ${selected ? 'bg-surface shadow-sm' : ''}`}
                    >
                      <Text className={`text-[13px] ${selected ? 'font-title text-text' : 'font-title-medium text-text-muted'}`}>{t.units[unit]}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          {/* The companion's box (its aurora): the date that makes, and the pages. */}
          <View className="flex-row items-center gap-3 overflow-hidden rounded-[18px] border border-border p-3.5">
            <Aurora />
            <AiIconStatic status="ready" size={44} />
            <View className="flex-1 gap-0.5">
              <Text className="font-body-semibold text-[13px] text-text">{t.by(formatTargetDate(form.due, lang))}</Text>
              {form.pageCount !== undefined && <Text className="font-body text-[13px] text-text-muted">{t.pageCount(form.pageCount)}</Text>}
            </View>
          </View>

          {(form.problem || form.error) && (
            <Text accessibilityRole="alert" className="font-body text-[13px] leading-5 text-danger-ink">
              {form.problem ?? `${t.createError}: ${form.error}`}
            </Text>
          )}

          <Button disabled={!form.canSave} loading={form.saving} onPress={() => void form.save()}>
            {form.saving ? (editing ? t.saving : t.creating) : editing ? t.save : t.create}
          </Button>
        </>
      )}
    </ScrollView>
    </SheetFrame>
  );
}

// A book's mark: its title's first letter on the accent's tint (the mock's
// subject mark, until books say their subject).
function BookMark({ title }: { title?: string }) {
  return (
    <View className="size-7 items-center justify-center rounded-sm bg-accent-tint">
      <Text className="font-body-semibold text-[13px] text-accent">{(title ?? '').trim().charAt(0)}</Text>
    </View>
  );
}

function StepButton({ label, disabled, onPress, children }: { label: string; disabled: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`h-12 w-11 items-center justify-center active:scale-97 ${disabled ? 'opacity-40' : ''}`}
    >
      {children}
    </Pressable>
  );
}
