import { useSailor } from '../lib/appStyle';
import { useSailorRing, useSailorShadows } from '../lib/sailor';
import { SailorIcon } from '../components/sailor/SailorIcon';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../components/ui/text';
import { router } from 'expo-router';
import type { GemFill } from '@edu-ai/core/api/bookDetails';
import type { PracticeFocus, PracticeKind } from '@edu-ai/core/api/practice';
import { SCOPE_STEPS, type ScopeStep } from '@edu-ai/core/hooks/useScopeSteps';
import { usePracticeWizard, type PracticeEntry, type PracticeWizard as Wizard } from '@edu-ai/core/hooks/usePracticeWizard';
import type { AppLang } from '@edu-ai/core/lang';
import { PLAN_WIZARD_WORDS } from '@edu-ai/core/lib/planWizardWords';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { practiceOptionsLine, scopeFooter, scopeTitle } from '@edu-ai/core/lib/scopeLines';
import { CardsIcon, MinusIcon, PlusIcon, QuestionIcon } from '../components/companion/icons';
import { GemIcon } from '../components/learning/GemIcon';
import { Ask, FooterLine, ScopeCard, ScopeStepView, ScopeSummary, Segmented, StepButton, Tick, WizardFrame } from '../components/scope/ScopeSteps';
import { Button } from '../components/ui/button';
import { getAppLang } from '../lib/appLanguage';
import { getOpenedPractice, openPracticeSession } from '../lib/openedPractice';
import { useSubjectInfo } from '../lib/subjects';
import { useSailorColors, useThemeColors } from '../lib/theme';

const KINDS: PracticeKind[] = ['quiz', 'flashcards'];
const FOCUSES: PracticeFocus[] = ['weak', 'learned', 'all'];
const FOCUS_GEM: Partial<Record<PracticeFocus, GemFill>> = { weak: 'half', learned: 'full' };

// The practice wizard (docs/plan-wizard.md, docs/practice.md; the web's
// PracticeWizard): the wizards' frame, first the type (a quiz or cards),
// then the scope's steps as a new plan's (from where it was opened), then
// the session's options (which items, how many) and Start; the session's
// screen takes over from the sheet. A failure (nothing to practise, out of
// energy) shows on the last step. What's offered and done is core's
// (usePracticeWizard).
export default function PracticeStart() {
  const opened = getOpenedPractice();
  // Opened with nothing to practise (restored after a reload): close.
  useEffect(() => {
    if (!opened && router.canGoBack()) router.back();
  }, [opened]);
  if (!opened) return null;
  return <Body entry={opened} />;
}

function Body({ entry }: { entry: PracticeEntry }) {
  const lang = getAppLang();
  const t = PLAN_WIZARD_WORDS[lang];
  const pw = PRACTICE_WORDS[lang];
  const info = useSubjectInfo(lang);
  const wiz = usePracticeWizard({ entry, lang, onStarted: (uid, kind, what) => openPracticeSession(uid, what, kind, 'sheet') });
  const { form } = wiz;
  const scopeStep = wiz.step === 'kind' || wiz.step === 'options' ? undefined : (wiz.step as ScopeStep);
  const scopeShown = SCOPE_STEPS.filter(step => wiz.steps.includes(step) || (wiz.skipped.includes(step) && SCOPE_STEPS.indexOf(step) >= SCOPE_STEPS.indexOf(wiz.firstStep)));
  const groups = [
    { label: t.kindPart, steps: ['kind'] },
    ...(scopeShown.length ? [{ label: t.scopePart, steps: scopeShown as string[] }] : []),
    { label: t.practicePart, steps: ['options'] },
  ];
  const title = scopeStep ? scopeTitle(wiz, scopeStep, lang) : t.practiceStepTitle[wiz.step as 'kind' | 'options'];
  const footer = wiz.step === 'kind' ? pw.kinds[form.kind].name : scopeStep ? scopeFooter(wiz, scopeStep, lang, info.name) : practiceOptionsLine(form, lang);

  return (
    <WizardFrame
      dirty={wiz.dirty}
      lang={lang}
      stepLine={t.practiceStepOf(wiz.at + 1, wiz.steps.length)}
      title={title}
      canBack={wiz.canBack}
      onBack={wiz.back}
      groups={groups}
      current={wiz.step}
      skipped={wiz.skipped}
      // The type needs nothing loaded; the scope's steps wait for the books.
      loading={wiz.step !== 'kind' && wiz.loading}
      error={wiz.step !== 'kind' && !wiz.fixedScope && !!wiz.error && !wiz.subjectRows.length}
      onRetry={wiz.reload}
      empty={wiz.step !== 'kind' && wiz.noBooks}
      footer={<FooterLine line={footer} />}
      action={
        wiz.step === 'options' ? (
          <Button className="min-w-36" disabled={!wiz.canStart} loading={form.starting} onPress={form.start}>
            {form.starting ? pw.starting : pw.start}
          </Button>
        ) : (
          <Button className="min-w-36" disabled={!wiz.canNext} onPress={wiz.next}>{t.next}</Button>
        )
      }
    >
      {wiz.step === 'kind' ? <KindStep wiz={wiz} lang={lang} /> : scopeStep ? <ScopeStepView wiz={wiz} step={scopeStep} lang={lang} /> : <OptionsStep wiz={wiz} lang={lang} />}
    </WizardFrame>
  );
}

// The type: two tiles, the chosen one on the accent's tint.
function KindStep({ wiz, lang }: { wiz: Wizard; lang: AppLang }) {
  const t = PLAN_WIZARD_WORDS[lang];
  const pw = PRACTICE_WORDS[lang];
  const colors = useThemeColors();
  const { form } = wiz;
  const sailor = useSailor(), pairs = useSailorColors().pairs, ring = useSailorRing(), shadows = useSailorShadows();
  return (
    <>
      <Ask>{t.kindAsk}</Ask>
      <View accessibilityRole="radiogroup" className="flex-row gap-2.5">
        {KINDS.map(kind => {
          const selected = kind === form.kind;
          const Icon = kind === 'quiz' ? QuestionIcon : CardsIcon;
          if (sailor) {
            // The kids' theme: picture tiles (the quiz on the sea's tint, cards on sand); chosen, its tint, raised, a tick.
            const tint = kind === 'quiz' ? { bg: pairs['sea-tint'], ink: pairs['sea-ink'] } : { bg: pairs['sand-tint'], ink: pairs['sand-ink'] };
            return (
              <Pressable key={kind} accessibilityRole="radio" accessibilityState={{ selected }} onPress={() => form.setKind(kind)}
                className={`flex-1 items-start gap-2 rounded-3xl p-4 active:scale-97 ${selected ? '' : 'bg-surface'}`}
                style={selected ? { backgroundColor: tint.bg, boxShadow: shadows.float } : ring ? { boxShadow: ring } : undefined}>
                {selected && <View className="absolute end-3 top-3"><Tick state="on" /></View>}
                <View className="size-21 items-center justify-center rounded-[22px]" style={{ backgroundColor: selected ? colors.surface : tint.bg }}>
                  <SailorIcon name={kind === 'quiz' ? 'quiz' : 'cards'} size={64} />
                </View>
                <Text className="font-body-semibold text-[17px]" style={{ color: selected ? tint.ink : colors.text }}>{pw.kinds[kind].name}</Text>
                <Text className="font-body text-[13px] leading-5" style={{ color: selected ? tint.ink : colors['text-muted'] }}>{pw.kinds[kind].line}</Text>
              </Pressable>
            );
          }
          return (
            <Pressable
              key={kind}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => form.setKind(kind)}
              className={`flex-1 gap-2.5 rounded-[22px] p-4 active:scale-97 ${selected ? 'bg-accent-tint' : 'bg-surface-2'}`}
            >
              <View className="size-10 items-center justify-center rounded-[14px] bg-surface">
                <Icon color={selected ? colors.accent : colors.text} size={22} />
              </View>
              <Text className={`font-body-semibold text-[16px] ${selected ? 'text-subject-violet-ink' : 'text-text'}`}>{pw.kinds[kind].name}</Text>
              <Text className={`font-body text-[13px] leading-5 ${selected ? 'text-subject-violet-ink' : 'text-text-muted'}`}>{pw.kinds[kind].line}</Text>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

// The session's options: what it covers (Edit: back to the scope), which
// items (the weakest and the learned with the gem they mean), how many.
function OptionsStep({ wiz, lang }: { wiz: Wizard; lang: AppLang }) {
  const pw = PRACTICE_WORDS[lang];
  const colors = useThemeColors();
  const { form } = wiz;
  return (
    <>
      {wiz.fixedScope ? <ScopeSummary lang={lang} tags={[wiz.what]} /> : <ScopeCard wiz={wiz} lang={lang} onEdit={wiz.canEdit ? wiz.edit : undefined} />}

      <View className="gap-2">
        <Text className="font-body-semibold text-[14px] text-text-muted">{pw.focusLabel}</Text>
        <Segmented
          label={pw.focusLabel}
          value={form.focus}
          onChange={form.setFocus}
          options={FOCUSES.map(focus => {
            const selected = focus === form.focus;
            return {
              value: focus,
              label: FOCUS_GEM[focus] ? (
                <View className="flex-row items-center gap-1.5">
                  <GemIcon size={16} fill={FOCUS_GEM[focus]} />
                  <Text className={`text-[14px] ${selected ? 'font-title text-text' : 'font-title-medium text-text-muted'}`}>{pw.focus[focus]}</Text>
                </View>
              ) : (
                pw.focus[focus]
              ),
            };
          })}
        />
      </View>

      <View className="flex-row items-center justify-between">
        <Text className="font-body-semibold text-[14px] text-text-muted">{pw.countLabel[form.kind]}</Text>
        <View className="flex-row items-center gap-1.5 rounded-2xl bg-surface-2 p-1.5">
          <StepButton label={pw.fewer} disabled={!form.canFewer} onPress={form.fewer}><MinusIcon color={colors.text} size={16} /></StepButton>
          <Text accessibilityLiveRegion="polite" className="min-w-12 text-center font-title text-[22px] text-text" style={{ fontVariant: ['tabular-nums'] }}>{form.count}</Text>
          <StepButton label={pw.more} disabled={!form.canMore} onPress={form.more}><PlusIcon color={colors.text} size={16} /></StepButton>
        </View>
      </View>

      {!!form.error && <Text accessibilityLiveRegion="polite" className="rounded-lg bg-warning-tint p-3.5 font-body text-[14px] leading-6 text-warning-ink">{form.error}</Text>}
    </>
  );
}
