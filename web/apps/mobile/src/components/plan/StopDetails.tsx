import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { AppLang } from '@edu-ai/core/lang';
import { demoDate, stopKind, taskPercent, tasksDone, type DemoStop, type DemoTask } from '@edu-ai/core/lib/planDemo';
import { PLAN_PATH_WORDS } from '@edu-ai/core/lib/planPathWords';
import { CardsIcon, QuestionIcon, RefreshIcon } from '../companion/icons';
import { AiIconStatic } from '../companion/AiIconStatic';
import { GemIcon } from '../learning/GemIcon';
import { SailorIcon } from '../sailor/SailorIcon';
import { Text } from '../ui/text';
import { useSailorColors, useThemeColors } from '../../lib/theme';

// A plan stop's details in its small-sheet (docs/overlays.md, the phone's ui/bottom-sheet; the web's StopDetails): its
// status with its tasks (Sailor: a star per task), what's learned (the gem), then each task: its icon in a ring of how
// far it got, its name and how far, Redo / Continue / Start (Sailor: its star at the end), and how a stop completes,
// until it has. Its name is the sheet's title. Core's sample plan (lib/planDemo); the buttons don't start anything yet.
export function StopDetails({ stops, index, lang, sailor }: { stops: DemoStop[]; index: number; lang: AppLang; sailor: boolean }) {
  const t = PLAN_PATH_WORDS[lang];
  const colors = useThemeColors();
  const stop = stops[index];
  const kind = stopKind(stops, index);
  const status = (kind === 'done' ? t.doneOn(demoDate(-(stop.doneDaysAgo ?? 0), lang)) : kind === 'current' ? t.next : t.comingUp)
    + ' · ' + t.tasksOf(tasksDone(stop), stop.tasks.length);
  return (
    <View className="gap-1 pb-2">
      {sailor
        ? <View className="flex-row px-1 py-0.5"><Stars stop={stop} size={18} /></View>
        : <Text className="px-1 font-body text-[13px]" style={{ color: kind === 'done' ? colors['done-ink'] : kind === 'current' ? colors['live-ink'] : colors['text-muted'] }}>{status}</Text>}
      <View className="flex-row items-center gap-1.5 px-1 pb-1.5 pt-0.5">
        <GemIcon size={16} />
        <Text className="font-body text-[13px] text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>{t.itemsOf(stop.learned, stop.items)}</Text>
      </View>
      {stop.tasks.map((task, i) => <TaskRow key={i} task={task} lang={lang} sailor={sailor} />)}
      {kind !== 'done' && <Text className="px-1 pt-2 font-body text-[13px] text-text-faint">{t.rule}</Text>}
    </View>
  );
}

function TaskRow({ task, lang, sailor }: { task: DemoTask; lang: AppLang; sailor: boolean }) {
  const t = PLAN_PATH_WORDS[lang];
  const colors = useThemeColors();
  const line = task.state === 'done' ? t.taskDone(task.result[lang]) : task.state === 'part' ? t.taskPart(task.done, task.of, task.kind) : task.option[lang];
  return (
    <View className="min-h-15 flex-row items-center gap-3 py-1">
      <TaskRing percent={taskPercent(task)} sailor={sailor}><TaskIcon kind={task.kind} sailor={sailor} /></TaskRing>
      <View className="flex-1">
        <Text className="font-body-medium text-[15px] text-text">{t.taskNames[task.kind]}</Text>
        <Text className="font-body text-[13px] text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>{line}</Text>
      </View>
      {task.state === 'done' ? (
        <Pressable accessibilityRole="button" className="h-9 flex-row items-center gap-1 rounded-[14px] bg-surface-2 px-3.5 active:scale-97">
          <RefreshIcon color={colors.text} size={15} /><Text className="font-body-semibold text-[13px] text-text">{t.redo}</Text>
        </Pressable>
      ) : task.state === 'part' ? (
        <Pressable accessibilityRole="button" className="h-9 items-center justify-center rounded-[14px] bg-primary px-3.5 active:scale-97">
          <Text className="font-body-semibold text-[13px] text-primary-foreground">{t.continue}</Text>
        </Pressable>
      ) : (
        <Pressable accessibilityRole="button" className="h-9 items-center justify-center rounded-[14px] bg-surface-2 px-3.5 active:scale-97">
          <Text className="font-body-semibold text-[13px] text-text">{t.start}</Text>
        </Pressable>
      )}
      {sailor && <Star on={task.state === 'done'} size={22} />}
    </View>
  );
}

// A task's icon in a ring of how far it got (as home's practice rings).
function TaskRing({ percent, sailor, children, size = 46, stroke = 4 }: { percent: number; sailor: boolean; children: ReactNode; size?: number; stroke?: number }) {
  const colors = useThemeColors();
  const sailorProgress = useSailorColors().progress;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const color = sailor ? sailorProgress : percent >= 100 ? colors.done : colors.live;
  return (
    <View accessibilityLabel={`${percent}%`} className="items-center justify-center" style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colors['surface-3']} strokeWidth={stroke} />
        {percent > 0 && <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${(c * percent) / 100} ${c}`} />}
      </Svg>
      {children}
    </View>
  );
}

// The companion's task: the AI icon itself; cards and quiz: the look's own icons.
function TaskIcon({ kind, sailor }: { kind: DemoTask['kind']; sailor: boolean }) {
  const colors = useThemeColors();
  if (kind === 'companion') return <AiIconStatic status="ready" size={26} />;
  if (sailor) return <SailorIcon name={kind === 'cards' ? 'cards' : 'quiz'} size={26} />;
  return kind === 'cards' ? <CardsIcon color={colors.text} size={18} /> : <QuestionIcon color={colors.text} size={18} />;
}

// Sailor's star (core's sailorIcons), empty as the week card's missed star.
export function Star({ on, size }: { on: boolean; size: number }) {
  const colors = useThemeColors();
  return on ? <SailorIcon name="star" size={size} /> : (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Path d="M16 3 l4 8.2 9 1.3 -6.5 6.4 1.5 9 -8 -4.3 -8 4.3 1.5 -9 -6.5 -6.4 9 -1.3z" fill={colors['surface-2']} stroke={colors['border-strong']} strokeWidth={1.6} strokeLinejoin="round" />
    </Svg>
  );
}

// A star per task of the stop, gold for each done.
export function Stars({ stop, size }: { stop: DemoStop; size: number }) {
  const done = tasksDone(stop);
  return <View className="flex-row gap-px">{stop.tasks.map((_, i) => <Star key={i} on={i < done} size={size} />)}</View>;
}
