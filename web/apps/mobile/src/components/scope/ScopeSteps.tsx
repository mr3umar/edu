import { useState, type ReactNode } from 'react';
import { I18nManager, Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '../ui/text';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { gemFill } from '@edu-ai/core/api/bookDetails';
import type { ScopeStep, ScopeSteps } from '@edu-ai/core/hooks/useScopeSteps';
import type { AppLang } from '@edu-ai/core/lang';
import { PLAN_WIZARD_WORDS } from '@edu-ai/core/lib/planWizardWords';
import { PLAN_WORDS } from '@edu-ai/core/lib/planWords';
import { scopeTags } from '@edu-ai/core/lib/scopeLines';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { useScreenLayout } from '../../lib/layout';
import { useSubjectInfo } from '../../lib/subjects';
import { useSailorColors, useThemeColors } from '../../lib/theme';
import { BackIcon, BookOpenIcon, CheckIcon, CloseIcon, MinusIcon, PlusIcon } from '../companion/icons';
import { Cover } from '../home/BookCard';
import { GemIcon } from '../learning/GemIcon';
import { SubjectIcon } from '../learning/SubjectIcon';
import { SubjectCard } from '../learning/SubjectCard';
import { useSailor } from '../../lib/appStyle';
import { useSailorRing, useSailorShadows } from '../../lib/sailor';
import { useDeckSheetRoom } from '../../lib/deck';
import { SailorCover } from '../sailor/SailorBook';
import { useLibraryIndex } from '@edu-ai/core/hooks/useLibraryIndex';
import { Flag } from '../sailor/SeaMarks';
import { Loaded, Skeleton } from '../ui/loaded';
import { Notice } from '../ui/notice';
import { SheetFrame, SheetHead } from '../ui/sheet-frame';
import { useRowPress } from '../ui/row-press';
import { textDirStyle } from '../../lib/textDir';

// The wizards' shared parts (docs/plan-wizard.md; the web's
// components/h/scope/ScopeSteps, the canvas's PlanScope* boards): the frame
// (Back, "step n of m", the step's title, ×; the progress; the step; the
// footer with what's picked so far and the next action) and the scope's four
// steps (subject, books, one book's sections or pages, topics), for the
// new-plan wizard (app/plan-wizard) and the practice wizard
// (app/practice-start). What each step offers and does is core's
// (useScopeSteps, lib/scopeLines); these draw it. A native sheet, tall.

// The progress: a bar per step in groups, a gap between groups and each
// group's name under it; done in the accent, the current one in ink, a
// skipped one striped, ahead grey.
export type ProgressGroup = { label: string; steps: string[] };

export function WizardFrame({ lang, stepLine, title, canBack, onBack, groups, current, skipped, loading, error, onRetry, empty, footer, action, children, dirty = false }: {
  lang: AppLang;
  // something picked: leaving asks first (SheetFrame's `form`)
  dirty?: boolean;
  stepLine: string;
  title: string;
  canBack: boolean;
  onBack: () => void;
  groups: ProgressGroup[];
  current: string;
  skipped: readonly string[];
  loading: boolean;
  error?: boolean;
  onRetry: () => void;
  empty?: boolean;
  footer: ReactNode;
  action: ReactNode;
  children: ReactNode;
}) {
  const t = PLAN_WIZARD_WORDS[lang];
  const p = PLAN_WORDS[lang];
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { tablet } = useScreenLayout();
  const all = groups.flatMap(g => g.steps);
  const at = all.indexOf(current);
  const deckRoom = useDeckSheetRoom(!tablet);   // (the footer above the collapsed deck)
  return (
    <SheetFrame tall form={{ dirty, lang }}>
      <View className="flex-1 bg-surface">
        {/* (its whole head drags the sheet down on an Android phone: SheetHead) */}
        <SheetHead>
        <View className="gap-3.5 px-5 pb-3.5 pt-6">
          <View className="flex-row items-center gap-3">
            {canBack ? (
              <Round label={t.back} onPress={onBack}><BackIcon color={colors.text} rtl={I18nManager.isRTL} size={18} /></Round>
            ) : (
              <View className="w-10" />
            )}
            <View className="flex-1 gap-px">
              <Text className="font-body text-12h text-text-faint">{stepLine}</Text>
              <Text accessibilityRole="header" className="font-title text-[22px] leading-8 text-text">{title}</Text>
            </View>
            <Round label={p.close} onPress={() => router.back()}><CloseIcon color={colors.text} /></Round>
          </View>
          {useSailor() ? <WizardRoute groups={groups} all={all} at={at} skipped={skipped} /> : (
          <View className="flex-row gap-2.5" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            {groups.map(group => (
              <View key={group.label} className="gap-1.5" style={{ flex: group.steps.length }}>
                <View className="flex-row gap-1">
                  {group.steps.map(step => {
                    const i = all.indexOf(step);
                    const hatched = skipped.includes(step);
                    return (
                      <View
                        key={step}
                        className={`h-[5px] flex-1 overflow-hidden rounded-full ${hatched ? 'flex-row bg-surface' : i < at ? 'bg-accent' : i === at ? 'bg-primary' : 'bg-surface-3'}`}
                      >
                        {hatched && Array.from({ length: 6 }, (_, k) => <View key={k} className="me-[3px] h-full w-1 bg-surface-3" style={{ transform: [{ skewX: '-40deg' }] }} />)}
                      </View>
                    );
                  })}
                </View>
                <Text numberOfLines={1} className="font-body text-11h text-text-faint">{group.label}</Text>
              </View>
            ))}
          </View>
          )}
        </View>
        </SheetHead>

        <ScrollView className="flex-1" contentContainerClassName="gap-3 px-5 pb-4.5 pt-1" keyboardShouldPersistTaps="handled">
          <Loaded loading={loading} placeholder={<Skeleton className="h-60 rounded-xl bg-surface-2" />}>
            {error ? <Notice text={t.loadError} action={{ label: t.retry, onPress: onRetry }} /> : empty ? <Text className="font-body text-[14.5px] text-text-muted">{t.noBooks}</Text> : children}
          </Loaded>
        </ScrollView>

        <View className="flex-row items-center gap-3.5 border-t border-surface-3 px-5 pt-3.5" style={{ paddingBottom: tablet ? 20 : Math.max(Math.max(insets.bottom, 12) + 8, deckRoom) }}>
          <View className="flex-1 flex-row items-center gap-1.5">{typeof footer === 'string' ? <Text className="shrink font-body text-[13.5px] leading-5 text-text-muted">{footer}</Text> : footer}</View>
          {action}
        </View>
      </View>
    </SheetFrame>
  );
}

// A footer line (core's scopeFooter): its text, after the knowledge icon if asked.
export function FooterLine({ line }: { line?: { text: string; gem?: boolean } | string }) {
  if (!line) return null;
  const { text, gem } = typeof line === 'string' ? { text: line, gem: false } : line;
  return (
    <>
      {gem && <GemIcon size={14} />}
      <Text className="shrink font-body text-[13.5px] leading-5 text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>{text}</Text>
    </>
  );
}

function Round({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} className="size-10 items-center justify-center rounded-full bg-surface-2 active:scale-97">
      {children}
    </Pressable>
  );
}

export function ScopeStepView({ wiz, step, lang }: { wiz: ScopeSteps; step: ScopeStep; lang: AppLang }) {
  switch (step) {
    case 'subject':
      return <SubjectStep wiz={wiz} lang={lang} />;
    case 'books':
      return <BooksStep wiz={wiz} lang={lang} />;
    case 'sections':
      return <SectionsStep wiz={wiz} lang={lang} />;
    case 'topics':
      return <TopicsStep wiz={wiz} lang={lang} />;
  }
}

// What it covers, on the last step (core's scopeTags); Edit goes back to
// where the scope starts.
export function ScopeCard({ wiz, lang, onEdit }: { wiz: ScopeSteps; lang: AppLang; onEdit?: () => void }) {
  const info = useSubjectInfo(lang);
  const { tags, line } = scopeTags(wiz, lang, info.name);
  return <ScopeSummary lang={lang} tags={tags} line={line} onEdit={onEdit} />;
}

export function ScopeSummary({ lang, tags, line, onEdit }: { lang: AppLang; tags: string[]; line?: string; onEdit?: () => void }) {
  const t = PLAN_WIZARD_WORDS[lang];
  // (the kids' theme: the scope card on the sea's tint)
  const sailor = useSailor(), pairs = useSailorColors().pairs, ink = sailor ? { color: pairs['sea-ink'] } : undefined;
  return (
    <View className={`gap-2 px-3.5 py-3 ${sailor ? 'rounded-[22px]' : 'rounded-[18px] bg-surface-2'}`} style={sailor ? { backgroundColor: pairs['sea-tint'] } : undefined}>
      <View className="min-h-8 flex-row items-center justify-between">
        <Text className={`font-body-semibold ${sailor ? 'text-[13px]' : 'text-12h text-text-faint'}`} style={ink}>{t.scope}</Text>
        {onEdit && (
          <Pressable accessibilityRole="button" onPress={onEdit} hitSlop={8} className="h-8 justify-center px-1 active:opacity-70">
            <Text className={sailor ? 'font-body-semibold text-[15px] underline' : 'font-body-medium text-[13.5px] text-accent'} style={ink}>{t.editScope}</Text>
          </Pressable>
        )}
      </View>
      <View className="flex-row flex-wrap gap-1.5">
        {tags.map((tag, i) => (
          <View key={i} className="h-7.5 justify-center rounded-full bg-surface px-3">
            <Text className="font-body text-[13px] text-text" style={textDirStyle(textDirection(tag))}>{tag}</Text>
          </View>
        ))}
      </View>
      {!!line && (
        <View className="flex-row items-center gap-1.5">
          <GemIcon size={14} />
          <Text className="font-body text-[13.5px] text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>{line}</Text>
        </View>
      )}
    </View>
  );
}

export function Ask({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <Text className="shrink font-body text-[14.5px] leading-6 text-text-muted">{children}</Text>
      {action}
    </View>
  );
}

function LinkButton({ onPress, children }: { onPress: () => void; children: string }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={6} className="h-9 justify-center px-1 active:opacity-70">
      <Text className="font-body-medium text-sm text-accent">{children}</Text>
    </Pressable>
  );
}

// --- 1 · The subject --------------------------------------------------------

function SubjectStep({ wiz, lang }: { wiz: ScopeSteps; lang: AppLang }) {
  const t = PLAN_WIZARD_WORDS[lang];
  return (
    <>
      <Ask>{t.subjectAsk}</Ask>
      <View accessibilityRole="radiogroup" className="flex-row flex-wrap justify-between gap-y-2.5">
        {wiz.subjectRows.map((row, i) => (
          <SubjectCard key={row.subjectKey} subjectKey={row.subjectKey} learned={row.learned} lang={lang} index={i} on={row.subjectKey === wiz.subjectKey} mark={<Mark state="on" />}
            onPress={() => wiz.chooseSubject(row.subjectKey)} style={{ width: '48.8%' }} />
        ))}
      </View>
    </>
  );
}

// --- 2 · The books -----------------------------------------------------------

function BooksStep({ wiz, lang }: { wiz: ScopeSteps; lang: AppLang }) {
  const t = PLAN_WIZARD_WORDS[lang];
  const sailor = useSailor(), pairs = useSailorColors().pairs, ring = useSailorRing();
  return (
    <>
      <Ask action={wiz.bookRows.length > 1 && !wiz.allBooksPicked && <LinkButton onPress={wiz.pickAllBooks}>{t.pickAll}</LinkButton>}>{t.booksAsk}</Ask>
      <View className="gap-2">
        {wiz.bookRows.map(book => (
          <Pressable
            key={book.uid}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: book.picked }}
            accessibilityLabel={`${book.title}, ${t.bookMeta(book.pages, book.items)}`}
            onPress={() => wiz.toggleBook(book.uid)}
            className={`flex-row items-center gap-3 rounded-[18px] px-3 py-2.5 active:scale-[0.99] ${sailor ? (book.picked ? '' : 'bg-surface') : book.picked ? 'bg-accent-tint' : 'bg-surface-2'}`}
            // (the kids' theme: picked on the sea's tint, else white with the hairline; the library's cover)
            style={sailor ? (book.picked ? { backgroundColor: pairs['sea-tint'] } : ring ? { boxShadow: ring } : undefined) : undefined}
          >
            {sailor ? <RowCover uid={book.uid} title={book.title} url={book.thumbnailUrl} /> : (
            <View className="w-10 overflow-hidden rounded-lg">
              <Cover url={book.thumbnailUrl} height={52} />
            </View>
            )}
            <View className="flex-1 gap-0.5">
              <Text className="font-body-semibold text-[15px] text-text" style={textDirStyle(textDirection(book.title))}>{book.title}</Text>
              <View className="flex-row items-center gap-1.5">
                <Text className="font-body text-12h text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>{t.pagesCount(book.pages)} ·</Text>
                <GemIcon size={14} fill={gemFill(book.learned, book.items)} />
                <Text className="font-body text-12h text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>{book.items}</Text>
              </View>
            </View>
            <Mark state={book.picked ? 'on' : 'off'} />
          </Pressable>
        ))}
      </View>
    </>
  );
}

// --- 3 · One book's sections, or pages ----------------------------------------

function SectionsStep({ wiz, lang }: { wiz: ScopeSteps; lang: AppLang }) {
  // (a row's press, the platform's standard: components/ui/row-press)
  const rowPress = useRowPress();
  const sailor = useSailor();   // (Sailor's hairline between rows: none by night, kids-theme.md)
  const t = PLAN_WIZARD_WORDS[lang];
  const info = useSubjectInfo(lang);
  const colors = useThemeColors();
  const book = wiz.books[0];
  return (
    <>
      {/* Opened from the book: what's already chosen. */}
      {wiz.entry.from !== 'home' && book && (
        <View className="flex-row flex-wrap gap-1.5">
          {!!wiz.subjectKey && <Tag>{info.name(wiz.subjectKey)}</Tag>}
          <Tag>{book.book.title ?? ''}</Tag>
        </View>
      )}
      {wiz.pagesMode ? (
        <>
          <Ask>{t.pagesAsk}</Ask>
          {wiz.hasSections && <PagesSwitch wiz={wiz} lang={lang} />}
          <View className="flex-row gap-3">
            <PageField label={t.fromPage} value={wiz.fromShown} onChange={wiz.setFromText} onLess={() => wiz.stepPage('from', -1)} onMore={() => wiz.stepPage('from', 1)} canLess={wiz.canPageLess('from')} canMore={wiz.canPageMore('from')} lang={lang} />
            <PageField label={t.toPage} value={wiz.toShown} onChange={wiz.setToText} onLess={() => wiz.stepPage('to', -1)} onMore={() => wiz.stepPage('to', 1)} canLess={wiz.canPageLess('to')} canMore={wiz.canPageMore('to')} lang={lang} />
          </View>
          {wiz.pageProblem ? (
            <Text accessibilityRole="alert" className="rounded-lg bg-danger-tint px-3 py-2.5 font-body text-[13px] text-danger-ink">{wiz.pageProblem}</Text>
          ) : (
            wiz.pageSpan && (
              <View className="flex-row items-center gap-2 rounded-2xl bg-accent-tint px-3.5 py-3">
                <BookOpenIcon color={colors.accent} />
                <Text className="shrink font-body text-[14px] text-subject-violet-ink">
                  {t.pagesCount(wiz.pageSpan.pages)}
                  {wiz.pageSpan.fromSection && wiz.pageSpan.toSection ? ` · ${t.fromTo(wiz.pageSpan.fromSection, wiz.pageSpan.toSection)}` : ''}
                </Text>
              </View>
            )
          )}
        </>
      ) : (
        <>
          <Ask>{t.sectionsAsk}</Ask>
          {/* (each row's press edge to edge, the card clipping its corners, the line between from where the text starts;
              the user, 2026-11-30, every look) */}
          <View className="overflow-hidden rounded-[18px] border border-border bg-surface">
            {wiz.sections.map((section, i) => {
              const on = wiz.sectionIndexes.includes(section.index);
              return (
                <Pressable
                  key={section.index}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  onPress={() => wiz.toggleSection(section.index)}
                  android_ripple={rowPress.android_ripple}
                  className={`flex-row items-center gap-3 px-4.5 py-3 ${rowPress.className}`}
                  style={rowPress.style}
                >
                  {i > 0 && <View className={`absolute end-0 start-[52px] top-0 h-px ${sailor ? '' : 'bg-surface-3'}`} style={sailor ? { backgroundColor: colors['card-ring'] } : undefined} />}
                  <Mark state={on ? 'on' : 'off'} />
                  <Text className="flex-1 font-body-semibold text-[15px] text-text" style={textDirStyle(textDirection(section.title))}>{section.title}</Text>
                  <Text className="font-body text-[13px] text-text-faint" style={{ fontVariant: ['tabular-nums'] }}>{t.pageRange(section.fromPage, section.toPage)}</Text>
                </Pressable>
              );
            })}
          </View>
          <PagesSwitch wiz={wiz} lang={lang} />
        </>
      )}
    </>
  );
}

function Tag({ children }: { children: string }) {
  return (
    <View className="h-8 justify-center rounded-full bg-surface-2 px-3">
      <Text className="font-body-medium text-xs text-text" style={textDirStyle(textDirection(children))}>{children}</Text>
    </View>
  );
}

function PagesSwitch({ wiz, lang }: { wiz: ScopeSteps; lang: AppLang }) {
  const t = PLAN_WIZARD_WORDS[lang];
  const on = wiz.pagesMode;
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} onPress={() => wiz.setPagesMode(!on)} className="flex-row items-center gap-3 rounded-2xl bg-surface-2 px-3.5 py-3 active:scale-[0.99]">
      <View className="flex-1 gap-px">
        <Text className="font-body-semibold text-[14.5px] text-text">{t.byPages}</Text>
        <Text className="font-body text-12h text-text-muted">{t.byPagesLine}</Text>
      </View>
      <View className={`h-6.5 w-11 justify-center rounded-full px-[3px] ${on ? 'items-end bg-primary' : 'items-start bg-border-strong'}`}>
        <View className="size-5 rounded-full bg-surface" />
      </View>
    </Pressable>
  );
}

function PageField({ label, value, onChange, onLess, onMore, canLess, canMore, lang }: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  onLess: () => void;
  onMore: () => void;
  canLess: boolean;
  canMore: boolean;
  lang: AppLang;
}) {
  const t = PLAN_WIZARD_WORDS[lang];
  const colors = useThemeColors();
  return (
    <View className="flex-1 gap-1.5">
      <Text className="font-body-medium text-[13px] text-text-muted">{label}</Text>
      <View className="flex-row items-center gap-1.5 rounded-2xl bg-surface-2 p-1.5">
        <StepButton label={t.less} disabled={!canLess} onPress={onLess}><MinusIcon color={colors.text} size={16} /></StepButton>
        <TextInput
          accessibilityLabel={label}
          keyboardType="number-pad"
          value={value}
          onChangeText={onChange}
          cursorColor={colors.text}
          className="h-10 min-w-0 flex-1 text-center font-title text-[22px] text-text"
          style={{ writingDirection: 'ltr', fontVariant: ['tabular-nums'] }}
        />
        <StepButton label={t.more} disabled={!canMore} onPress={onMore}><PlusIcon color={colors.text} size={16} /></StepButton>
      </View>
    </View>
  );
}

export function StepButton({ label, disabled, onPress, children }: { label: string; disabled?: boolean; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`items-center justify-center bg-surface active:scale-97 ${useSailor() ? 'size-11 rounded-full' : 'size-10 rounded-xl'} ${disabled ? 'opacity-40' : ''}`}
    >
      {children}
    </Pressable>
  );
}

// --- 4 · The topics ------------------------------------------------------------

function TopicsStep({ wiz, lang }: { wiz: ScopeSteps; lang: AppLang }) {
  const t = PLAN_WIZARD_WORDS[lang];
  if (!wiz.topicGroups.length) return <Ask>{t.noTopics}</Ask>;
  const chipSailor = useSailor(), chipPairs = useSailorColors().pairs, chipRing = useSailorRing(), colors = useThemeColors();
  return (
    <>
      <Ask action={!wiz.allTopicsPicked && <LinkButton onPress={wiz.pickAllTopics}>{t.pickAll}</LinkButton>}>{t.topicsAsk}</Ask>
      <View>
        {wiz.topicGroups.map(group => {
          const state = wiz.groupState(group);
          const title = group.title || t.otherTopics;
          return (
            <View key={group.key} className="gap-2.5 border-t border-surface-3 py-3">
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: state === 'part' ? 'mixed' : state === 'on' }}
                onPress={() => wiz.toggleGroup(group)}
                className="min-h-8 flex-row items-center gap-2.5"
              >
                <Mark state={state} />
                <Text className="flex-1 font-body-semibold text-[15px] text-text" style={textDirStyle(textDirection(title))}>{title}</Text>
                <Text className="font-body text-xs text-text-faint" style={{ fontVariant: ['tabular-nums'] }}>{t.pickedOf(wiz.groupCount(group), group.topics.length)}</Text>
              </Pressable>
              <View className="flex-row flex-wrap gap-1.5 ps-8">
                {group.topics.map(entry => {
                  const on = wiz.isPicked(group.bookUid, entry.topic.uid);
                  const name = entry.topic.translated?.[lang]?.name || entry.topic.name;
                  return (
                    <Pressable
                      key={entry.topic.uid}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: on }}
                      onPress={() => wiz.toggleTopic(group.bookUid, entry.topic.uid)}
                      // (the kids' theme: picked on the sea's tint, else white with the hairline)
                      className={`flex-row items-center gap-1.5 rounded-full px-3 active:scale-97 ${chipSailor ? 'h-9' : 'h-8'} ${chipSailor ? (on ? '' : 'bg-surface') : on ? 'bg-primary' : 'bg-surface-2'}`}
                      style={chipSailor ? (on ? { backgroundColor: chipPairs['sea-tint'] } : chipRing ? { boxShadow: chipRing } : undefined) : undefined}
                    >
                      <GemIcon size={14} fill={gemFill(entry.learned, entry.count)} />
                      <Text className={`font-body-medium text-[13px] ${chipSailor ? '' : on ? 'text-primary-foreground' : 'text-text'}`} style={{ ...textDirStyle(textDirection(name)), ...(chipSailor ? { color: on ? chipPairs['sea-ink'] : colors.text } : null) }}>{name}</Text>
                      <Text className={`font-body text-12 ${chipSailor ? '' : on ? 'text-primary-foreground' : 'text-text-faint'}`} style={{ fontVariant: ['tabular-nums'], opacity: on && !chipSailor ? 0.75 : 1, ...(chipSailor ? { color: on ? chipPairs['sea-ink'] : colors['text-faint'] } : null) }}>{entry.count}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          );
        })}
      </View>
      {wiz.noTopicsPicked && <Text accessibilityLiveRegion="polite" className="px-1 font-body text-[13px] text-text-muted">{t.noneLeft}</Text>}
    </>
  );
}

// The kids' theme's tick (the web's Tick): a round sea tick, never a ring; off, an empty circle.
export function Tick({ state }: { state: 'on' | 'part' | 'off' }) {
  return (
    <View className={`size-7 items-center justify-center rounded-full ${state === 'off' ? 'border-2 border-border-strong' : 'bg-sailor-sea'}`}>
      {state === 'on' && <CheckIcon color="#FFFFFF" size={16} />}
      {state === 'part' && <MinusIcon color="#FFFFFF" size={16} />}
    </View>
  );
}

// A box or, under Sailor, a tick (the web's Mark).
export function Mark({ state }: { state: 'on' | 'part' | 'off' }) {
  return useSailor() ? <Tick state={state} /> : <Box state={state} />;
}

export function Box({ state }: { state: 'on' | 'part' | 'off' }) {
  const colors = useThemeColors();
  return (
    <View className={`size-[22px] items-center justify-center rounded-[7px] ${state === 'off' ? 'border-[1.5px] border-border-strong' : 'bg-primary'}`}>
      {state === 'on' && <CheckIcon color={colors['primary-foreground']} size={15} />}
      {state === 'part' && <MinusIcon color={colors['primary-foreground']} size={15} />}
    </View>
  );
}

// A segmented choice (the web's Segmented): one of a few, the chosen one raised.
// The kids' theme: one round pill, the chosen a raised white pill (docs/kids-theme.md, The wizards).
// `onPage`: on the page's colour (not a sheet or card), the track a step darker, as surface-2 is the page's own grey.
export function Segmented<T extends string>({ label, value, options, onChange, onPage = false }: { label: string; value: T; options: { value: T; label: ReactNode }[]; onChange: (value: T) => void; onPage?: boolean }) {
  const sailor = useSailor(), shadows = useSailorShadows();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} className={`h-12 flex-row gap-1 p-1 ${onPage ? 'bg-surface-3' : 'bg-surface-2'} ${sailor ? 'rounded-full' : 'rounded-lg'}`}>
      {options.map(option => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            className={`flex-1 items-center justify-center active:scale-97 ${sailor ? 'rounded-full' : 'rounded-md'} ${selected ? (sailor ? 'bg-surface' : 'bg-surface shadow-sm') : ''}`}
            style={sailor && selected ? { boxShadow: shadows.sticker } : undefined}
          >
            {typeof option.label === 'string' ? (
              <Text className={`text-[14px] ${selected ? 'font-title text-text' : 'font-title-medium text-text-muted'}`}>{option.label}</Text>
            ) : (
              option.label
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

// The kids' theme's progress (the web's WizardRoute): the steps as a route, as the plan cards' and the session's (no
// boat here): done stops in the sea, a skipped one a small grey dot, ahead white rings; a pin at this step, the flag
// at the end; each group's name under its part.
function WizardRoute({ groups, all, at, skipped }: { groups: { label: string; steps: string[] }[]; all: string[]; at: number; skipped: readonly string[] }) {
  const colors = useThemeColors(), c = useSailorColors(), shadows = useSailorShadows();
  const [width, setWidth] = useState(0);
  const total = all.length, here = (at + 0.5) / total, rtl = I18nManager.isRTL;
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden className="gap-1 pe-2 ps-3.5">
      <View className="h-6" onLayout={e => setWidth(e.nativeEvent.layout.width)}>
        <View className="absolute start-0 end-1.5 top-[11px]" style={{ borderTopWidth: 3, borderStyle: 'dotted', borderColor: c.practice.route }} />
        <View className="absolute start-0 top-[11px]" style={{ width: here * width, borderTopWidth: 3, borderColor: c.practice.route }} />
        {all.map((step, i) => {
          if (i === at) return null;
          const x = ((i + 0.5) / total) * width;
          if (skipped.includes(step)) return <View key={step} className="absolute top-2 size-2 rounded-full bg-border-strong" style={{ start: x - 4 }} />;
          return i < at
            ? <View key={step} className="absolute top-1.5 size-3 rounded-full bg-sailor-sea" style={{ start: x - 6, borderWidth: 2.5, borderColor: colors.surface }} />
            : <View key={step} className="absolute top-2 size-2 rounded-full bg-surface" style={{ start: x - 4, borderWidth: 2, borderColor: c.practice.route }} />;
        })}
        <View className="absolute top-0.5 size-5 items-center justify-center rounded-full bg-surface" style={{ start: here * width - 10, borderWidth: 2, borderColor: c.practice.route, boxShadow: shadows.sticker }}>
          <View className="size-2.5 rounded-full bg-sailor-sea" />
        </View>
        <View className="absolute -end-3.5 -top-0.5" style={{ transform: [{ scaleX: rtl ? 1 : -1 }] }}><Flag /></View>
      </View>
      <View className="flex-row">
        {groups.map(group => <Text key={group.label} numberOfLines={1} className="text-center font-body text-[13px] text-text-faint" style={{ flex: group.steps.length }}>{group.label}</Text>)}
      </View>
    </View>
  );
}

// A book row's cover in the kids' theme: the library's (its colour by its place there), small and tilted.
function RowCover({ uid, title, url }: { uid: string; title: string; url?: string }) {
  const index = useLibraryIndex(uid);
  return <SailorCover uid={uid} title={title} url={url} index={index} width={44} bare />;
}
