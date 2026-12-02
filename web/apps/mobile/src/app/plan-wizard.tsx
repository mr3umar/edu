import { useEffect } from 'react';
import { View } from 'react-native';
import { Text } from '../components/ui/text';
import { router } from 'expo-router';
import { SCOPE_STEPS, type ScopeStep } from '@edu-ai/core/hooks/useScopeSteps';
import { usePlanWizard, type PlanEntry, type PlanWizard as Wizard } from '@edu-ai/core/hooks/usePlanWizard';
import type { AppLang } from '@edu-ai/core/lang';
import { PLAN_WIZARD_WORDS } from '@edu-ai/core/lib/planWizardWords';
import { PLAN_WORDS } from '@edu-ai/core/lib/planWords';
import { scopeFooter, scopeTitle } from '@edu-ai/core/lib/scopeLines';
import { formatTargetDate } from '@edu-ai/core/lib/targetLabels';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { CalendarIcon, HourglassIcon, MinusIcon, PlusIcon } from '../components/companion/icons';
import { FooterLine, ScopeCard, ScopeStepView, Segmented, StepButton, WizardFrame } from '../components/scope/ScopeSteps';
import { Button } from '../components/ui/button';
import { Field, Input } from '../components/ui/field';
import { getAppLang } from '../lib/appLanguage';
import { getOpenedPlanWizard } from '../lib/openedPlan';
import { useSubjectInfo } from '../lib/subjects';
import { useAppScheme, useSailorColors, useThemeColors } from '../lib/theme';
import { useSailor } from '../lib/appStyle';
import { PlanPicture } from '../components/sailor/PlanPicture';
import { GemIcon } from '../components/learning/GemIcon';
import { textDirStyle } from '../lib/textDir';
import { PLAN_TASKS_WORDS } from '@edu-ai/core/lib/planTasks';
import { PlanTasksCard, PlanTasksStep } from '../components/plan/PlanTasksStep';

// The new-plan wizard (docs/plan-wizard.md; the web's PlanWizard, the
// canvas's PlanScope* boards): the wizards' frame with the scope's four
// steps (from where it was opened: home, a book), then the plan's own (its
// name, how long, the date, the pace). What each step offers and does is
// core's (usePlanWizard); this draws it, the Tasks step too (PlanTasksStep, 2026-11-28). Saved, the sheet closes.
export default function PlanWizardScreen() {
  const entry = getOpenedPlanWizard();
  useEffect(() => {
    if (!entry && router.canGoBack()) router.back();
  }, [entry]);
  if (!entry) return null;
  return <Body entry={entry} />;
}

function Body({ entry }: { entry: PlanEntry }) {
  const lang = getAppLang();
  const t = PLAN_WIZARD_WORDS[lang];
  const p = PLAN_WORDS[lang];
  const info = useSubjectInfo(lang);
  const wiz = usePlanWizard({ entry, lang, onSaved: () => router.canGoBack() && router.back(), withTasks: true });
  const scopeStep = wiz.step === 'plan' || wiz.step === 'tasks' ? undefined : (wiz.step as ScopeStep);
  return (
    <WizardFrame
      dirty={wiz.dirty}
      lang={lang}
      stepLine={t.stepOf(wiz.at + 1, wiz.steps.length)}
      title={scopeStep ? scopeTitle(wiz, scopeStep, lang) : t.stepTitle[wiz.step]}
      canBack={wiz.canBack}
      onBack={wiz.back}
      groups={[
        { label: t.scopePart, steps: SCOPE_STEPS.filter(s => wiz.steps.includes(s) || (wiz.skipped.includes(s) && SCOPE_STEPS.indexOf(s) >= SCOPE_STEPS.indexOf(wiz.firstStep))) },
        { label: t.planPart, steps: ['tasks', 'plan'] },
      ]}
      current={wiz.step}
      skipped={wiz.skipped}
      loading={wiz.loading}
      error={!!wiz.error && !wiz.subjectRows.length}
      onRetry={wiz.reload}
      empty={wiz.noBooks}
      footer={<FooterLine line={scopeStep ? scopeFooter(wiz, scopeStep, lang, info.name) : wiz.step === 'tasks' ? PLAN_TASKS_WORDS[lang].footer(wiz.tasks) : t.durationUntil(p.duration(wiz.value, wiz.unit), formatTargetDate(wiz.due, lang))} />}
      action={
        wiz.step === 'plan' ? (
          <Button className="min-w-36" disabled={!wiz.canSave} loading={wiz.saving} onPress={() => void wiz.save()}>
            {wiz.saving ? p.creating : p.create}
          </Button>
        ) : (
          <Button className="min-w-36" disabled={!wiz.canNext} onPress={wiz.next}>{t.next}</Button>
        )
      }
    >
      {scopeStep ? <ScopeStepView wiz={wiz} step={scopeStep} lang={lang} />
        : wiz.step === 'tasks' ? <PlanTasksStep tasks={wiz.tasks} onChange={wiz.setTasks} lang={lang} />
        : <PlanOptions wiz={wiz} lang={lang} />}
    </WizardFrame>
  );
}

// The plan's own step: its name (the suggestion filled in; empty, the
// suggestion), what it covers (Edit: back to the scope), how long, the date
// it ends and the pace it asks.
function PlanOptions({ wiz, lang }: { wiz: Wizard; lang: AppLang }) {
  const t = PLAN_WIZARD_WORDS[lang];
  const p = PLAN_WORDS[lang];
  const colors = useThemeColors();
  const sailor = useSailor(), pairs = useSailorColors().pairs, dark = useAppScheme() === 'dark';
  const due = formatTargetDate(wiz.due, lang);
  const name = wiz.title.trim() || wiz.suggestedTitle;
  const halo = { textShadowColor: dark ? 'rgba(13,26,51,0.85)' : 'rgba(255,255,255,0.9)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 0 } };
  return (
    <>
      {sailor && (
        // The kids' theme (the canvas's "Sailor · plan wizard: your plan"): the plan's own card as it will look, its
        // name as typed.
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="h-[132px] overflow-hidden rounded-3xl"
          style={{ boxShadow: dark ? `0 0 0 1px ${colors['card-ring']}` : '0 6px 14px -8px rgba(20, 60, 90, 0.45)' }}>
          <PlanPicture uid={`new-${wiz.subjectKey ?? ''}`} percent={0} />
          <View className="gap-0.5 px-4 pt-3">
            <Text numberOfLines={1} className="font-body-semibold text-[17px]" style={[{ color: dark ? '#EEF1FA' : '#12141C', ...textDirStyle(textDirection(name)) }, halo]}>{name}</Text>
            <View className="flex-row items-center gap-1.5">
              {wiz.counts.items > 0 && <GemIcon size={14} />}
              <Text className="shrink font-body-medium text-[13px]" style={[{ color: dark ? '#C9D3EA' : '#3B4256', fontVariant: ['tabular-nums'] }, halo]}>
                {wiz.counts.items > 0 ? `${t.itemsCount(wiz.counts.items)} · ` : ''}{t.durationUntil(p.duration(wiz.value, wiz.unit), due)}
              </Text>
            </View>
          </View>
        </View>
      )}
      <Field label={p.nameLabel}>
        <Input value={wiz.title} onChangeText={wiz.setTitle} placeholder={wiz.suggestedTitle} maxLength={wiz.titleMax} style={textDirStyle(textDirection(wiz.title || wiz.suggestedTitle))} />
      </Field>

      <ScopeCard wiz={wiz} lang={lang} onEdit={wiz.edit} />
      <PlanTasksCard tasks={wiz.tasks} lang={lang} onEdit={wiz.editTasks} />

      <View className="gap-2">
        <Text className={`font-body-semibold text-text-muted ${sailor ? 'text-[15px]' : 'text-[14px]'}`}>{t.howLong}</Text>
        <View className="flex-row items-center gap-2.5">
          <View className="flex-row items-center gap-1.5 rounded-2xl bg-surface-2 p-1.5">
            <StepButton label={p.less} disabled={!wiz.canLess} onPress={wiz.less}><MinusIcon color={colors.text} size={16} /></StepButton>
            <Text accessibilityLiveRegion="polite" className="min-w-12 text-center font-title text-[22px] text-text" style={{ fontVariant: ['tabular-nums'] }}>{wiz.value}</Text>
            <StepButton label={p.more} disabled={!wiz.canMore} onPress={wiz.more}><PlusIcon color={colors.text} size={16} /></StepButton>
          </View>
          <View className="flex-1">
            <Segmented label={p.unit} value={wiz.unit} onChange={wiz.setUnit} options={(['day', 'week', 'month'] as const).map(u => ({ value: u, label: p.units[u] }))} />
          </View>
        </View>
      </View>

      {sailor ? (
        // The kids' theme: each line with its small tile (the date on sand, the pace on the sea's tint).
        <View className="gap-2">
          <View className="flex-row items-center gap-2.5">
            <View className="size-9 items-center justify-center rounded-[12px]" style={{ backgroundColor: pairs['sand-tint'] }}><CalendarIcon color={pairs['sand-ink']} size={18} /></View>
            <Text className="shrink font-body text-[15px] text-text">{t.endsOn(due)}</Text>
          </View>
          {wiz.counts.items > 0 && (
            <View className="flex-row items-center gap-2.5">
              <View className="size-9 items-center justify-center rounded-[12px]" style={{ backgroundColor: pairs['sea-tint'] }}><HourglassIcon color={pairs['sea-ink']} size={18} /></View>
              <Text className="shrink font-body text-[15px] text-text">{t.perDay(wiz.perDay)}</Text>
            </View>
          )}
        </View>
      ) : (
      <View className="gap-2">
        <View className="flex-row items-center gap-2">
          <CalendarIcon color={colors['text-muted']} size={16} />
          <Text className="font-body text-[14px] text-text-muted">{t.endsOn(formatTargetDate(wiz.due, lang))}</Text>
        </View>
        {wiz.counts.items > 0 && (
          <View className="flex-row items-center gap-2">
            <HourglassIcon color={colors['text-muted']} size={16} />
            <Text className="font-body text-[14px] text-text-muted">{t.perDay(wiz.perDay)}</Text>
          </View>
        )}
      </View>
      )}
      {!!wiz.saveError && (
        <Text accessibilityRole="alert" className="rounded-lg bg-danger-tint px-3 py-2.5 font-body text-[13px] text-danger-ink">
          {p.createError}: {wiz.saveError}
        </Text>
      )}
    </>
  );
}
