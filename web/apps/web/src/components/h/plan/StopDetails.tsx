import type { ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { CircleHelp, Layers, RotateCcw } from 'lucide-react';
import type { AppLang } from '@edu-ai/core/lang';
import { SAILOR_ICONS } from '@edu-ai/core/lib/sailorIcons';
import { demoDate, stopKind, taskPercent, tasksDone, type DemoStop, type DemoTask } from '@edu-ai/core/lib/planDemo';
import { PLAN_PATH_WORDS } from '@edu-ai/core/lib/planPathWords';
import AiCharacter from '../../AiCharacter';
import { GemIcon } from '../GemIcon';
import { cn } from '../../../lib/utils';

// A plan stop's details, as its small-sheet shows them (docs/overlays.md; the canvas's "Plan page · A · Milestone
// path, sheet version · 2" and Sailor v2's A2): its name, its status with its tasks (Sailor: a star per task, gold once
// done), what's learned (the gem), then each task: its icon in a ring of how far it got, its name and how far, Redo /
// Continue / Start (Sailor: its star at the end), and how a stop completes, until it has. The data is core's sample plan
// (lib/planDemo) until the backend sends a stop's tasks. The buttons don't start anything yet.
export function StopDetails({ stops, index, lang, sailor }: { stops: DemoStop[]; index: number; lang: AppLang; sailor: boolean }) {
  const t = PLAN_PATH_WORDS[lang];
  const stop = stops[index];
  const kind = stopKind(stops, index);
  const status = (kind === 'done' ? t.doneOn(demoDate(-(stop.doneDaysAgo ?? 0), lang)) : kind === 'current' ? t.next : t.comingUp)
    + ' · ' + t.tasksOf(tasksDone(stop), stop.tasks.length);
  return (
    <div className="flex flex-col gap-1 px-4 pb-7 pt-3 sm:pt-5">
      <Dialog.Title className="px-1 font-title text-[17px] font-semibold text-text">{stop.name[lang]}</Dialog.Title>
      {sailor
        ? <span className="flex px-1 py-0.5"><Stars stop={stop} size={18} /></span>
        : <span className={cn('px-1 text-[13px]', kind === 'done' ? 'text-done-ink' : kind === 'current' ? 'text-live-ink' : 'text-text-muted')}>{status}</span>}
      <span className="flex items-center gap-1.5 px-1 pb-1.5 pt-0.5 text-[13px] text-text-muted">
        <GemIcon size={16} />
        <span><b className="font-title font-semibold text-text">{stop.learned}</b> {t.itemsOf(stop.learned, stop.items).replace(`${stop.learned} `, '')}</span>
      </span>
      <div className="flex flex-col">
        {stop.tasks.map((task, i) => <TaskRow key={i} task={task} lang={lang} sailor={sailor} />)}
      </div>
      {kind !== 'done' && <span className="px-1 pt-2 text-[13px] text-text-faint">{t.rule}</span>}
    </div>
  );
}

function TaskRow({ task, lang, sailor }: { task: DemoTask; lang: AppLang; sailor: boolean }) {
  const t = PLAN_PATH_WORDS[lang];
  const line = task.state === 'done' ? t.taskDone(task.result[lang]) : task.state === 'part' ? t.taskPart(task.done, task.of, task.kind) : task.option[lang];
  const tonal = 'flex h-9 shrink-0 items-center gap-1 rounded-[14px] bg-surface-2 px-3.5 text-[13px] font-semibold text-text transition-transform duration-100 active:scale-97';
  return (
    <div className="flex min-h-15 items-center gap-3 py-1">
      <TaskRing percent={taskPercent(task)} sailor={sailor}><TaskIcon kind={task.kind} sailor={sailor} /></TaskRing>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[15px] font-medium text-text">{t.taskNames[task.kind]}</span>
        <span className="text-[13px] text-text-muted tabular-nums">{line}</span>
      </span>
      {task.state === 'done' ? (
        <button type="button" className={tonal}><RotateCcw className="size-[15px]" strokeWidth={2.2} aria-hidden="true" />{t.redo}</button>
      ) : task.state === 'part' ? (
        <button type="button" className="flex h-9 shrink-0 items-center rounded-[14px] bg-primary px-3.5 text-[13px] font-semibold text-primary-foreground transition-transform duration-100 active:scale-97">{t.continue}</button>
      ) : (
        <button type="button" className={tonal}>{t.start}</button>
      )}
      {sailor && <Star on={task.state === 'done'} size={22} />}
    </div>
  );
}

// A task's icon in a ring of how far it got (as home's practice rings): the track, then the progress (done: the done
// colour; Sailor: its progress fill).
export function TaskRing({ percent, sailor, children, size = 46, stroke = 4 }: { percent: number; sailor: boolean; children: ReactNode; size?: number; stroke?: number }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const color = sailor ? 'var(--sailor-progress)' : percent >= 100 ? 'var(--color-done)' : 'var(--color-live)';
  return (
    <span role="img" aria-label={`${percent}%`} className="relative flex shrink-0 items-center justify-center text-text" style={{ width: size, height: size }}>
      <svg aria-hidden="true" width={size} height={size} className="absolute inset-0 -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-surface-3)" strokeWidth={stroke} />
        {percent > 0 && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${(c * percent) / 100} ${c}`} />}
      </svg>
      {children}
    </span>
  );
}

// The companion's task: the AI icon itself (the panel's, small); cards and quiz: the look's own icons.
function TaskIcon({ kind, sailor }: { kind: DemoTask['kind']; sailor: boolean }) {
  if (kind === 'companion') {
    return <span aria-hidden="true" className="ai-core character plan-task-ai"><AiCharacter status="ready" /></span>;
  }
  if (sailor) {
    return <svg aria-hidden="true" width="26" height="26" viewBox="0 0 32 32" dangerouslySetInnerHTML={{ __html: SAILOR_ICONS[kind === 'cards' ? 'cards' : 'quiz'] }} />;
  }
  return kind === 'cards' ? <Layers className="size-[18px]" strokeWidth={2} aria-hidden="true" /> : <CircleHelp className="size-[18px]" strokeWidth={2} aria-hidden="true" />;
}

// Sailor's star (core's sailorIcons), empty as the week card's missed star.
export function Star({ on, size }: { on: boolean; size: number }) {
  return on
    ? <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" className="shrink-0" dangerouslySetInnerHTML={{ __html: SAILOR_ICONS.star }} />
    : (
      <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" className="shrink-0">
        <path d="M16 3 l4 8.2 9 1.3 -6.5 6.4 1.5 9 -8 -4.3 -8 4.3 1.5 -9 -6.5 -6.4 9 -1.3z" fill="var(--color-surface-2)" stroke="var(--color-border-strong)" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    );
}

// A star per task of the stop, gold for each done.
export function Stars({ stop, size }: { stop: DemoStop; size: number }) {
  const done = tasksDone(stop);
  return <span className="flex gap-px">{stop.tasks.map((_, i) => <Star key={i} on={i < done} size={size} />)}</span>;
}
