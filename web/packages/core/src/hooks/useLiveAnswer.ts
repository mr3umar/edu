import { useEffect, useRef, useState } from 'react';
import {
  onBoardCleared, onBoardContentUpdated, onBoardLineChanged, setCurrentStepId, setTutorDelegate,
  type AiTask, type TutorDelegate,
} from '../api/books';
import type { BoardData, BoardLines, Message, MessageOptionsData, MessageTextData, StepId } from '../types/book';

// What the companion's live answer has put up, for every platform (moved
// from the web's TutorProvider, where it was tested): its board (and the
// line its step is at, revealing its parts; whether it's an earlier step's,
// the one heard having none), the caption of the line heard, the options it
// ends on (as messages, the last one the options), and the tasks it runs
// (page analysis...). Each platform draws them.

// How long a completed task stays before it clears itself.
const COMPLETED_TASK_MS = 3_000;

// A task in the panel's list: identified by task + page, as the server's
// 'ai-task' messages carry no id of their own.
export type AiTaskItem = AiTask & { key: string };

export function useLiveAnswer({ onServerStatus }: { onServerStatus: TutorDelegate['setAiAgentStatus'] }) {
  const [isBoardOpen, setIsBoardOpen] = useState(false);
  const [boardContent, setBoardContent] = useState<BoardData>();
  // The line the board on screen is at (its step's line being heard).
  const [boardLines, setBoardLines] = useState<BoardLines>();
  // Counts the boards written (the same one again too, e.g. gone back to
  // with Previous), so options in the board's place give it back.
  const [boardWrites, setBoardWrites] = useState(0);
  // The step of the board on screen, as soon as it's written (the state
  // below updates later), so its lines can be told from another step's.
  const boardStepRef = useRef<StepId | undefined>(undefined);
  const [boardStepId, setBoardStepId] = useState<StepId>();
  const [captionText, setCaptionText] = useState<string>();
  const [captionLang, setCaptionLang] = useState<'ar' | 'en'>();
  // The step the line being heard is of (the chat finds the playing step by it).
  const [captionStepId, setCaptionStepId] = useState<string>();
  const [captionLineId, setCaptionLineId] = useState<string>();
  const [messages, setMessages] = useState<Message<any>[]>([]);
  const [aiTasks, setAiTasks] = useState<AiTaskItem[]>([]);
  const dismissAiTask = (key: string) => setAiTasks(current => current.filter(task => task.key !== key));
  // Completed tasks clear themselves after a moment (failed or stopped ones
  // wait for the user). Keyed by task, so a task that starts again cancels it.
  const autoDismissTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(() => () => autoDismissTimers.current.forEach(clearTimeout), []);

  // The platform's panel is hidden (or shows something else), so the open
  // board isn't actually seen.
  const [isBoardHidden, setIsBoardHidden] = useState(false);
  // Messages to the server carry the step only while its board shows.
  useEffect(() => {
    setCurrentStepId(isBoardOpen && !isBoardHidden ? boardStepId : undefined);
  }, [isBoardOpen, isBoardHidden, boardStepId]);

  const statusRef = useRef(onServerStatus);
  statusRef.current = onServerStatus;

  // Only functional state updates below, so it's registered once.
  useEffect(() => {
    onBoardContentUpdated((content, stepId) => {
      boardStepRef.current = stepId;
      setBoardLines(undefined);
      setBoardContent(content);
      setBoardWrites(n => n + 1);
      setBoardStepId(stepId);
      setIsBoardOpen(true);
    });
    // A step without a board leaves the last one up, as its last line left it.
    onBoardLineChanged((stepId, lines) => {
      if (stepId !== undefined && String(stepId) === String(boardStepRef.current)) setBoardLines(lines);
    });
    onBoardCleared(() => {
      boardStepRef.current = undefined;
      setBoardLines(undefined);
      setBoardContent(undefined);
      setBoardStepId(undefined);
      setIsBoardOpen(false);
    });
    setTutorDelegate({
      showOptions: options => {
        const message: Message<MessageOptionsData> = {
          type: 'options',
          data: { options: options.map(option => ({ text: option.content, isCorrect: false })) },
        };
        setMessages(current => [...current, message]);
      },
      // A text-only line reached: its text as the answer's last message, in the companion's bubble as options are.
      showText: (text, lang) => {
        const message: Message<MessageTextData> = { type: 'text', data: { text, lang } };
        setMessages(current => [...current, message]);
      },
      showCaption: (text, lang, stepId, lineId) => {
        setCaptionText(text);
        setCaptionStepId(stepId);
        setCaptionLineId(lineId);
        setCaptionLang(lang);
      },
      // Latest state per task. Once the user has stopped one, the server's
      // own late "completed"/"failed" for it is ignored; a new "started" is
      // a new run. A dismissed task comes back only when it starts again.
      onAiTask: task => {
        const key = `${task.task}:${task.pageIndex ?? ''}`;
        clearTimeout(autoDismissTimers.current.get(key));
        autoDismissTimers.current.delete(key);
        if (task.status === 'completed') {
          autoDismissTimers.current.set(key, setTimeout(() => {
            autoDismissTimers.current.delete(key);
            setAiTasks(current => current.filter(item => !(item.key === key && item.status === 'completed')));
          }, COMPLETED_TASK_MS));
        }
        setAiTasks(current => {
          const existing = current.find(item => item.key === key);
          if (existing?.status === 'stopped' && task.status !== 'started') return current;
          const item = { ...task, key };
          return existing ? current.map(other => (other.key === key ? item : other)) : [...current, item];
        });
      },
      setAiAgentStatus: status => statusRef.current(status),
      addMessage: message => setMessages(current => [...current, message]),
    });
    return () => {
      onBoardContentUpdated(undefined);
      onBoardLineChanged(undefined);
      onBoardCleared(undefined);
      setCurrentStepId(undefined);
      setTutorDelegate(undefined);
    };
  }, []);

  // Leaving the conversation: what its answer left goes (board, caption,
  // options, tasks).
  const clear = () => {
    autoDismissTimers.current.forEach(clearTimeout);
    autoDismissTimers.current.clear();
    setMessages([]);
    setCaptionText(undefined);
    setCaptionStepId(undefined);
    setCaptionLineId(undefined);
    setAiTasks([]);
    setBoardContent(undefined);
    setBoardLines(undefined);
    boardStepRef.current = undefined;
    setBoardStepId(undefined);
    setIsBoardOpen(false);
  };

  // The options the answer ends on: the last message, if it's options (the
  // count tells one set from the next).
  const last = messages[messages.length - 1] as Message<MessageOptionsData> | undefined;
  const options = last?.type === 'options' ? last.data.options.map(option => option.text) : [];
  // A text-only line the answer last wrote (shown in the bubble as options are), until something follows it.
  const writtenText = last?.type === 'text' ? (last as unknown as Message<MessageTextData>).data : undefined;

  return {
    isBoardOpen, setIsBoardOpen, setIsBoardHidden, boardContent, boardLines, boardWrites, boardStepId,
    captionText, captionLang, captionStepId, captionLineId, messages, options, optionsKey: messages.length, writtenText,
    aiTasks, dismissAiTask, clear,
  };
}
