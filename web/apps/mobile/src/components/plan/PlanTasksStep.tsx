import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import type { AppLang } from '@edu-ai/core/lang';
import {
  PLAN_TASK_KINDS, PLAN_TASKS_WORDS, TASK_COUNT, isFreeReading, setCompanionDepth, stepCount, toggleTask,
  type PlanTaskKind, type PlanTasks,
} from '@edu-ai/core/lib/planTasks';
import { BookOpenIcon, CardsIcon, CheckIcon, MinusIcon, PlusIcon, QuestionIcon, SparkleIcon } from '../companion/icons';
import { Segmented, StepButton } from '../scope/ScopeSteps';
import { Text } from '../ui/text';
import { useSailor } from '../../lib/appStyle';
import { useThemeColors } from '../../lib/theme';

// The plan wizard's Tasks step (docs/plan-wizard.md; the web's PlanTasksStep): «قراءة ذاتية» on its own, or one or more
// tasks, each opening its options under it once picked. What's picked and how it changes is core's (lib/planTasks);
// this draws it, in every look.
export function PlanTasksStep({ tasks, onChange, lang }: { tasks: PlanTasks; onChange: (next: PlanTasks) => void; lang: AppLang }) {
  const t = PLAN_TASKS_WORDS[lang];
  const colors = useThemeColors();
  const sailor = useSailor();
  const free = isFreeReading(tasks);
  const icon = (kind: PlanTaskKind | 'free') => {
    const c = kind === 'companion' ? colors.accent : colors['text-muted'];
    return kind === 'free' ? <BookOpenIcon color={c} size={22} /> : kind === 'companion' ? <SparkleIcon color={c} size={22} /> : kind === 'cards' ? <CardsIcon color={c} size={22} /> : <QuestionIcon color={c} size={22} />;
  };
  const card = `${sailor ? 'rounded-[22px]' : 'rounded-[18px]'} bg-surface px-3.5 py-0.5`;
  const ring = { boxShadow: `0 0 0 1px ${colors['card-ring']}` };
  return (
    <>
      <Text className={`font-body text-text-muted ${sailor ? 'text-[15px]' : 'text-[14.5px]'}`}>{t.ask}</Text>
      <View accessibilityRole="radiogroup" className={card} style={ring}>
        <Row role="radio" on={free} icon={icon('free')} name={t.free} line={t.freeLine} onPress={() => onChange({})} control={<Radio on={free} />} />
      </View>
      <Text className="ps-1 font-body-semibold text-[13px] text-text-faint">{t.orAdd}</Text>
      <View className={card} style={ring}>
        {PLAN_TASK_KINDS.map((kind, i) => {
          const on = tasks[kind] !== undefined;
          return (
            <View key={kind} className={i > 0 ? 'border-t border-surface-3' : ''}>
              <Row role="checkbox" on={on} icon={icon(kind)} accent={kind === 'companion'} name={t.names[kind]} line={t.lines[kind]} onPress={() => onChange(toggleTask(tasks, kind))} control={<Box on={on} />} />
              {on && (
                <View className="gap-2 pb-4 pe-1 ps-[62px]">
                  {kind === 'companion' ? (
                    <>
                      <Segmented label={t.names.companion} value={tasks.companion!} onChange={depth => onChange(setCompanionDepth(tasks, depth))} options={(['quick', 'detailed'] as const).map(d => ({ value: d, label: t.depth[d] }))} />
                      <Text className="font-body text-[13px] leading-5 text-text-faint">{t.depthLines[tasks.companion!]}</Text>
                    </>
                  ) : (
                    <View className="flex-row items-center gap-3">
                      <Text className="flex-1 font-body-medium text-[13.5px] text-text-muted">{t.countLabel[kind]}</Text>
                      <View className="flex-row items-center gap-1.5 rounded-2xl bg-surface-2 p-1.5">
                        <StepButton label={t.less} disabled={tasks[kind]! <= TASK_COUNT.min} onPress={() => onChange(stepCount(tasks, kind, -1))}><MinusIcon color={colors.text} size={16} /></StepButton>
                        <Text accessibilityLiveRegion="polite" className="min-w-10 text-center font-title text-[20px] text-text" style={{ fontVariant: ['tabular-nums'] }}>{tasks[kind]}</Text>
                        <StepButton label={t.more} disabled={tasks[kind]! >= TASK_COUNT.max} onPress={() => onChange(stepCount(tasks, kind, 1))}><PlusIcon color={colors.text} size={16} /></StepButton>
                      </View>
                    </View>
                  )}
                </View>
              )}
            </View>
          );
        })}
      </View>
    </>
  );
}

function Row({ role, on, icon, accent = false, name, line, onPress, control }: {
  role: 'radio' | 'checkbox'; on: boolean; icon: ReactNode; accent?: boolean; name: string; line: string; onPress: () => void; control: ReactNode;
}) {
  return (
    <Pressable accessibilityRole={role} accessibilityState={{ checked: on }} onPress={onPress} className="flex-row items-center gap-3.5 px-1 py-3.5 active:opacity-80">
      <View className={`size-11 items-center justify-center rounded-[14px] ${accent ? 'bg-accent-tint' : 'bg-surface-2'}`}>{icon}</View>
      <View className="flex-1 gap-0.5">
        <Text className="font-body-semibold text-[15.5px] text-text">{name}</Text>
        <Text className="font-body text-[13px] leading-5 text-text-muted">{line}</Text>
      </View>
      {control}
    </Pressable>
  );
}

function Radio({ on }: { on: boolean }) {
  const colors = useThemeColors();
  return on
    ? <View className="size-[22px] items-center justify-center rounded-full bg-text"><View className="size-2 rounded-full bg-surface" /></View>
    : <View className="size-[22px] rounded-full" style={{ borderWidth: 1.5, borderColor: colors['border-strong'] }} />;
}

function Box({ on }: { on: boolean }) {
  const colors = useThemeColors();
  return on
    ? <View className="size-[22px] items-center justify-center rounded-[7px] bg-text"><CheckIcon color={colors.surface} size={14} /></View>
    : <View className="size-[22px] rounded-[7px]" style={{ borderWidth: 1.5, borderColor: colors['border-strong'] }} />;
}

// On Your plan: the tasks picked, as chips (Edit goes back to Tasks).
export function PlanTasksCard({ tasks, lang, onEdit }: { tasks: PlanTasks; lang: AppLang; onEdit: () => void }) {
  const t = PLAN_TASKS_WORDS[lang];
  const colors = useThemeColors();
  const sailor = useSailor();
  const kinds = PLAN_TASK_KINDS.filter(kind => tasks[kind] !== undefined);
  const chip = (key: string, icon: ReactNode, label: string) => (
    <View key={key} className="h-7.5 flex-row items-center gap-1.5 rounded-full bg-surface px-3">{icon}<Text className="font-body text-[13px] text-text">{label}</Text></View>
  );
  return (
    <View className={`gap-2 px-3.5 py-3 ${sailor ? 'rounded-[22px]' : 'rounded-[18px]'} bg-surface-2`}>
      <View className="min-h-8 flex-row items-center justify-between">
        <Text className={`font-body-semibold ${sailor ? 'text-[13px] text-text' : 'text-[12.5px] text-text-faint'}`}>{t.card}</Text>
        <Pressable accessibilityRole="button" onPress={onEdit} className="h-8 justify-center px-1 active:opacity-70">
          <Text className={sailor ? 'font-body-semibold text-[15px] text-text underline' : 'font-body-medium text-[13.5px] text-accent'}>{t.edit}</Text>
        </Pressable>
      </View>
      <View className="flex-row flex-wrap gap-1.5">
        {isFreeReading(tasks)
          ? chip('free', <BookOpenIcon color={colors['text-muted']} size={15} />, t.free)
          : kinds.map(kind => chip(kind, kind === 'companion' ? <SparkleIcon color={colors.accent} size={15} /> : kind === 'cards' ? <CardsIcon color={colors['text-muted']} size={15} /> : <QuestionIcon color={colors['text-muted']} size={15} />, t.chip(kind, tasks)))}
      </View>
    </View>
  );
}
