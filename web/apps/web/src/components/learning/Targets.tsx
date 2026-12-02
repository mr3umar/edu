import * as Dialog from '@radix-ui/react-dialog';
import { AlertCircle, Minus, Plus, Target as TargetIcon } from 'lucide-react';
import type { AppLang } from '../../lib/appLanguage';
import type { LearningTarget, TargetBookInfo } from '@edu-ai/core/api/learning';
import { PLAN_WORDS } from '@edu-ai/core/lib/planWords';
import { usePlanForm } from '@edu-ai/core/hooks/usePlanForm';
import { Button } from '../h/Button';
import { Field, fieldClass } from '../h/Field';
import { Sheet } from '../h/Sheet';
import { Segmented } from '../h/Chip';
import { formatTargetDate } from '@edu-ai/core/lib/targetLabels';
import { textDirection } from '@edu-ai/core/lib/textDirection';

// A book as the targets need it: its pages' printed numbers (`index`), to
// show a target's page range and to turn the numbers typed into positions.
export type TargetBook = TargetBookInfo;

// What a plan says, and works out: core's (shared with the mobile app).
const COPY = PLAN_WORDS;

// The target dialog: a book, its first and last page (as printed), and how
// long (a number of days, weeks or months); it shows the date that makes.
// New, or `editing` a target: its pages and how long filled in, its book
// fixed (a target can't change book), the date counted from its start.
// Mount it afresh for each target edited (a `key`): it starts from them.
export function TargetDialog({ open, onClose, books, lang, editing }: {
  open: boolean;
  onClose: () => void;
  books: TargetBook[];
  lang: AppLang;
  editing?: LearningTarget;
}) {
  const t = COPY[lang];
  // What's asked, checked and saved (core's, shared with the mobile app).
  const form = usePlanForm({ books, editing, lang, onSaved: onClose });
  const { choices, book, fromText, toText, value, unit, due, problem, error, saving, reset } = form;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void form.save();
  };

  return (
    <Sheet open={open} onOpenChange={next => { if (!next && !saving) { onClose(); reset(); } }} lang={lang}>
      <div className="px-5 pb-6 pt-5 sm:px-6 sm:pt-6">
          <Dialog.Title className="text-[22px] font-semibold leading-8 text-text">{editing ? t.editTitle : t.dialogTitle}</Dialog.Title>
          <Dialog.Description className="mt-1 text-[13px] text-text-muted">{t.dialogText}</Dialog.Description>

          {choices.length === 0 && form.pagesEditable ? (
            <p className="mt-5 text-[14px] text-text-muted">{t.noBooks}</p>
          ) : (
            <form onSubmit={submit} className="mt-5 flex flex-col gap-4.5">
              {/* Its name (optional: without one it's named by its book). */}
              <Field label={t.nameLabel}>
                <input
                  className={fieldClass}
                  value={form.title}
                  onChange={e => form.setTitle(e.target.value)}
                  placeholder={editing?.books[0]?.title ?? book?.title ?? ''}
                  maxLength={form.titleMax}
                  dir={textDirection(form.title || editing?.books[0]?.title || book?.title || '')}
                  aria-describedby="plan-name-hint"
                />
                <span id="plan-name-hint" className="text-xs text-text-faint">{t.nameHint}</span>
              </Field>
              {form.pagesEditable && (<>
              <Field label={t.book}>
                <select
                  className={fieldClass}
                  disabled={!!editing}
                  value={book?.uid}
                  onChange={e => form.chooseBook(e.target.value)}
                >
                  {choices.map(choice => <option key={choice.uid} value={choice.uid}>{choice.title || choice.uid}</option>)}
                </select>
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label={t.fromPage}>
                  <input className={fieldClass} inputMode="numeric" dir="ltr" value={fromText} onChange={e => form.setFrom(e.target.value)} />
                </Field>
                <Field label={t.toPage}>
                  <input className={fieldClass} inputMode="numeric" dir="ltr" value={toText} onChange={e => form.setTo(e.target.value)} />
                </Field>
              </div>
              </>)}

              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-text-muted">{t.finishWithin}</span>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex h-12 items-center rounded-field bg-surface-2">
                    <button
                      type="button"
                      aria-label={t.less}
                      disabled={!form.canLess}
                      onClick={form.less}
                      className="flex size-12 items-center justify-center text-text transition-transform duration-100 active:scale-97 disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" strokeWidth={2.25} />
                    </button>
                    <span className="min-w-6 text-center text-[17px] font-semibold tabular-nums text-text" aria-live="polite">{value}</span>
                    <button
                      type="button"
                      aria-label={t.more}
                      disabled={!form.canMore}
                      onClick={form.more}
                      className="flex size-12 items-center justify-center text-text transition-transform duration-100 active:scale-97 disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" strokeWidth={2.25} />
                    </button>
                  </div>
                  <Segmented
                    label={t.unit}
                    value={unit}
                    onChange={form.setUnit}
                    options={(['day', 'week', 'month'] as const).map(u => ({ value: u, label: t.units[u] }))}
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl bg-accent-tint px-4 py-3.5">
                <TargetIcon className="size-5 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
                <div className="min-w-0 text-[13px]">
                  <p className="font-semibold text-text">{t.by(formatTargetDate(due, lang))}</p>
                  {form.pageCount !== undefined && <p className="text-text-muted">{t.pageCount(form.pageCount)}</p>}
                </div>
              </div>

              {(problem || error) && (
                <div role="alert" className="flex items-start gap-2 rounded-lg bg-danger-tint px-3 py-2.5 text-xs text-danger-ink">
                  <AlertCircle className="mt-px h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>{problem ?? `${t.createError}: ${error}`}</span>
                </div>
              )}

              <Button type="submit" disabled={!form.canSave} loading={saving}>
                {saving ? (editing ? t.saving : t.creating) : editing ? t.save : t.create}
              </Button>
            </form>
          )}
      </div>
    </Sheet>
  );
}
