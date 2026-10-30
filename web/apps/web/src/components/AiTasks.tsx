import { AlertTriangle, Check, Loader2, Square, X } from 'lucide-react';
import type { AiTaskItem } from '../api/tutor/context';
import { AI_TASK_ACTIONS, aiTaskText } from '@edu-ai/core/lib/aiTaskText';

type Lang = 'ar' | 'en';

// What each task says, and its buttons: core's (shared with the mobile app).
const taskText = aiTaskText;

const STATUS_ICON = {
  started: <Loader2 className='panel-task-icon spin' strokeWidth={2.25} aria-hidden='true' />,
  completed: <Check className='panel-task-icon' strokeWidth={2.5} aria-hidden='true' />,
  failed: <AlertTriangle className='panel-task-icon' strokeWidth={2.25} aria-hidden='true' />,
  stopped: <Square className='panel-task-icon' fill='currentColor' strokeWidth={0} aria-hidden='true' />,
};

// The AI's background tasks, under the options message: a small bubble each,
// showing what it's doing and how it went. A running task can be stopped;
// once it's over (done, failed or stopped) it can be dismissed.
export default function AiTasks({
  tasks,
  lang,
  onStop,
  onDismiss,
}: {
  tasks: AiTaskItem[];
  lang: Lang;
  onStop: (task: AiTaskItem) => void;
  onDismiss: (key: string) => void;
}) {
  if (tasks.length === 0) return null;
  const t = AI_TASK_ACTIONS[lang];

  return (
    <div className='panel-tasks' aria-live='polite'>
      {tasks.map(task => (
        <div key={task.key} className={`panel-task is-${task.status}`}>
          {STATUS_ICON[task.status]}
          <span className='panel-task-text'>{taskText(task, lang)}</span>
          {task.status === 'started' ? (
            <button
              className='panel-task-btn'
              onClick={() => onStop(task)}
              aria-label={t.stop}
              title={t.stop}
            >
              <Square fill='currentColor' strokeWidth={0} />
            </button>
          ) : (
            <button
              className='panel-task-btn'
              onClick={() => onDismiss(task.key)}
              aria-label={t.dismiss}
              title={t.dismiss}
            >
              <X strokeWidth={2.5} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
