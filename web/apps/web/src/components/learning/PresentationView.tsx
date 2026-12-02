import { AlertTriangle, ArrowLeftRight, Check, CircleDot, Info, Sparkle } from 'lucide-react';
import type { AppLang } from '../../lib/appLanguage';
import type { ComparisonView, DefinitionView, FormulaView, ListView, PresentationView as View, ProcessView, RuleView, VocabularyView } from '@edu-ai/core/lib/presentation';
import { PRESENTATION_WORDS } from '@edu-ai/core/lib/presentation';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { htmlText, inlineHtml, looksLikeHtml } from '../../lib/inlineHtml';
import { mathRtlHtml } from '../../lib/mathRtl';
import { cn } from '../../lib/utils';

// An item's presentation drawn by its kind (core's presentationView:
// definition, rule, formula, comparison, list, process), in the item sheet's details
// box (surface-2): white cards for what's read, tints by meaning (the accent
// for the key idea, teal for what's alike, amber for take care). Each text
// in its own direction. `flat`: on a card of its own (ItemSummary: the topic
// page's, the panel's), its white boxes (`presentation-box`) flat, as they'd
// be unseen on the card but still padded.
// `dir`: the item's direction (its name's), for maths with no letters of its own.
export function PresentationView({ view, lang, dir, flat = false }: { view: View; lang: AppLang; dir?: 'rtl' | 'ltr'; flat?: boolean }) {
  return (
    <div className={cn('presentation-root @container flex flex-col gap-3', flat && 'presentation-flat')}>
      {view.kind === 'definition' && <Definition view={view} lang={lang} />}
      {view.kind === 'rule' && <Rule view={view} lang={lang} />}
      {view.kind === 'formula' && <Formula view={view} lang={lang} dir={dir ?? (lang === 'ar' ? 'rtl' : 'ltr')} />}
      {view.kind === 'comparison' && <Comparison view={view} lang={lang} />}
      {view.kind === 'list' && <List view={view} />}
      {view.kind === 'process' && <Process view={view} lang={lang} />}
      {view.kind === 'vocabulary' && <Vocabulary view={view} lang={lang} />}
    </div>
  );
}

// --- Pieces --------------------------------------------------------------------

function Text({ children, className, as: Tag = 'p' }: { children: string; className?: string; as?: 'p' | 'span' | 'div' }) {
  return <Tag dir={textDirection(children)} className={className}>{children}</Tag>;
}

function Heading({ children }: { children: string }) {
  return <span className="text-xs font-semibold text-text-faint">{children}</span>;
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="presentation-block flex flex-col gap-1.5">
      <Heading>{title}</Heading>
      {children}
    </div>
  );
}

// Bulleted lines, a small icon before each.
function Lines({ lines, icon: Icon, tone = 'text-text-faint' }: { lines: string[]; icon: typeof Check; tone?: string }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {lines.map((line, i) => (
        <li key={i} className="flex items-start gap-2 text-[14px] leading-6 text-text">
          <Icon className={cn('mt-[5px] size-3.5 shrink-0', tone)} strokeWidth={2.5} aria-hidden="true" />
          <Text as="span" className="min-w-0">{line}</Text>
        </li>
      ))}
    </ul>
  );
}

// MathML (through inlineHtml) or plain text, in its own direction: Arabic
// maths right to left with the Arabic fixes (mathRtlHtml, docs/mathml.md), as
// on the boards; `<math>` alone would read left to right. The direction is
// its text's, else the item's (`dir`), else left to right.
function MathText({ expression, dir, className }: { expression: string; dir?: 'rtl' | 'ltr'; className?: string }) {
  const own = textDirection(looksLikeHtml(expression) ? htmlText(expression) : expression);
  const rtl = (own ?? dir) === 'rtl';
  if (!looksLikeHtml(expression)) return <div dir={rtl ? 'rtl' : 'ltr'} className={cn('font-mono', className)}>{expression}</div>;
  const wrapped = expression.includes('<math') ? expression : `<math>${expression}</math>`;
  return <div dir={rtl ? 'rtl' : 'ltr'} className={className} dangerouslySetInnerHTML={{ __html: mathRtlHtml(inlineHtml(wrapped), rtl) }} />;
}

// --- Definition: the term and what it means, then its characteristics and examples.

function Definition({ view, lang }: { view: DefinitionView; lang: AppLang }) {
  const t = PRESENTATION_WORDS[lang];
  return (
    <>
      <div className="presentation-box flex flex-col gap-1.5 rounded-2xl bg-surface p-4">
        <Heading>{t.definition}</Heading>
        {view.term && <Text className="text-base font-semibold text-text">{view.term}</Text>}
        <Text className="text-[14.5px] leading-7 text-text">{view.definition}</Text>
      </div>
      {view.characteristics.length > 0 && (
        <Block title={t.characteristics}>
          <Lines lines={view.characteristics} icon={Check} tone="text-live-ink" />
        </Block>
      )}
      {view.examples.length > 0 && <Examples examples={view.examples} title={t.examples} />}
    </>
  );
}

function Examples({ examples, title }: { examples: string[]; title: string }) {
  return (
    <Block title={title}>
      <div className="flex flex-col gap-1.5">
        {examples.map((example, i) => (
          <Text key={i} className="presentation-box rounded-xl bg-surface px-3.5 py-2.5 text-[14px] leading-6 text-text">{example}</Text>
        ))}
      </div>
    </Block>
  );
}

// --- Rule: the statement on the accent's tint, why, when to use it, exceptions.

function Rule({ view, lang }: { view: RuleView; lang: AppLang }) {
  const t = PRESENTATION_WORDS[lang];
  return (
    <>
      <div className="presentation-tint flex flex-col gap-1.5 rounded-2xl bg-accent-tint px-3.5 py-3">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-accent">
          <Sparkle className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
          {view.name || t.rule}
        </span>
        <Text className="text-[15.5px] font-medium leading-7 text-text">{view.statement}</Text>
      </div>
      {view.explanation && (
        <Block title={t.explanation}>
          <Text className="text-[14px] leading-7 text-text">{view.explanation}</Text>
        </Block>
      )}
      {view.applications.length > 0 && (
        <Block title={t.applications}>
          <Lines lines={view.applications} icon={CircleDot} tone="text-accent" />
        </Block>
      )}
      {view.exceptions.length > 0 && (
        <div className="presentation-tint flex flex-col gap-1.5 rounded-2xl bg-warning-tint px-3.5 py-3">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-warning-ink">
            <AlertTriangle className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
            {t.exceptions}
          </span>
          <Lines lines={view.exceptions} icon={CircleDot} tone="text-warning-ink" />
        </div>
      )}
    </>
  );
}

// --- Formula: the expression large on a white card, its result, its symbols, conditions.

function Formula({ view, lang, dir }: { view: FormulaView; lang: AppLang; dir: 'rtl' | 'ltr' }) {
  const t = PRESENTATION_WORDS[lang];
  return (
    <>
      <div className="presentation-box flex flex-col items-center gap-1.5 rounded-2xl bg-surface px-4 py-4 text-center">
        <Heading>{view.name || t.formula}</Heading>
        <MathText expression={view.expression} dir={dir} className="presentation-math max-w-full overflow-x-auto overflow-y-hidden py-1 text-[20px] leading-normal text-text" />
        {view.result && <Text className="text-[13.5px] leading-6 text-text-muted">{view.result}</Text>}
      </div>
      {view.variables.length > 0 && (
        <Block title={t.symbols}>
          {/* Two columns: the symbols (each in its chip, at the
              column's leading side) and their meanings, lined up;
              a hairline between rows. */}
          <dl className="presentation-box presentation-vars grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 overflow-hidden rounded-2xl bg-surface px-3.5 py-1">
            {view.variables.map((variable, i) => (
              <div key={i} className="contents">
                <dt className={cn('flex items-center justify-start self-stretch py-[3px]', i > 0 && 'border-t border-surface-3')}>
                  <span className="min-w-9 rounded-md bg-surface-2 px-2 text-center text-[15px] font-semibold leading-snug text-text">
                    {/* The symbol in the text's own font (not monospace or the
                        maths font). */}
                    <MathText expression={variable.symbol} dir={dir} className="presentation-symbol" />
                  </span>
                </dt>
                <dd className={cn('self-stretch py-[3px] text-[14px] leading-snug text-text', i > 0 && 'border-t border-surface-3')}>
                  <Text as="span">{variable.meaning}</Text>
                  {variable.unit && <span className="ms-1.5 text-text-faint">({variable.unit})</span>}
                </dd>
              </div>
            ))}
          </dl>
        </Block>
      )}
      {view.conditions.length > 0 && (
        <Block title={t.conditions}>
          <Lines lines={view.conditions} icon={Info} tone="text-text-muted" />
        </Block>
      )}
    </>
  );
}

// --- Comparison: a table (criteria by rows, the things by columns), then
// what's alike (teal) and what differs (amber).

function Comparison({ view, lang }: { view: ComparisonView; lang: AppLang }) {
  const t = PRESENTATION_WORDS[lang];
  return (
    <>
      {view.subject && (
        <span className="flex items-center gap-1.5 text-[14px] font-semibold text-text">
          <ArrowLeftRight className="size-4 text-text-faint" strokeWidth={2} aria-hidden="true" />
          <Text as="span">{view.subject}</Text>
        </span>
      )}
      {view.rows.length > 0 ? (
        <div className="presentation-box overflow-x-auto rounded-2xl bg-surface">
          <table className="w-full min-w-[360px] border-collapse text-start text-[13.5px] leading-6">
            <thead>
              <tr>
                <th scope="col" className="px-3 py-2 text-start text-xs font-semibold text-text-faint">{t.criterion}</th>
                {view.items.map((item, i) => (
                  <th key={i} scope="col" className="px-3 py-2 text-start align-bottom">
                    <Text as="span" className="block font-semibold text-text">{item.name}</Text>
                    {item.description && <Text as="span" className="block text-xs font-normal leading-5 text-text-muted">{item.description}</Text>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {view.rows.map((row, r) => (
                <tr key={r} className="border-t border-surface-3">
                  <th scope="row" className="px-3 py-2 text-start font-medium text-text-muted"><Text as="span">{row.criterion}</Text></th>
                  {row.values.map((value, c) => (
                    <td key={c} className="px-3 py-2 text-text">{value ? <Text as="span">{value}</Text> : <span className="text-text-faint">—</span>}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {view.items.map((item, i) => (
            <div key={i} className="presentation-box rounded-xl bg-surface px-3.5 py-2.5">
              <Text className="text-[14px] font-semibold text-text">{item.name}</Text>
              {item.description && <Text className="text-[13.5px] leading-6 text-text-muted">{item.description}</Text>}
            </div>
          ))}
        </div>
      )}
      {(view.similarities.length > 0 || view.differences.length > 0) && (
        <div className="presentation-pair grid gap-2.5 @[26rem]:grid-cols-2">
          {view.similarities.length > 0 && (
            <div className="presentation-tint flex flex-col gap-1.5 rounded-2xl bg-live-tint px-3.5 py-3">
              <span className="text-xs font-semibold text-live-ink">{t.similarities}</span>
              <Lines lines={view.similarities} icon={Check} tone="text-live-ink" />
            </div>
          )}
          {view.differences.length > 0 && (
            <div className="presentation-tint flex flex-col gap-1.5 rounded-2xl bg-warning-tint px-3.5 py-3">
              <span className="text-xs font-semibold text-warning-ink">{t.differences}</span>
              <Lines lines={view.differences} icon={ArrowLeftRight} tone="text-warning-ink" />
            </div>
          )}
        </div>
      )}
    </>
  );
}

// --- List: its title and line, then each entry numbered, with what it is
// and its examples. Three or more entries in two columns where there's room
// (its own width, from 288: the panel's side column too; only a phone's
// narrowest keeps one), long text wrapping onto more lines, read down
// the first then the second (1, 2, 3… under one another, as a numbered list
// reads; the rows shared, so the columns line up).

function List({ view }: { view: ListView }) {
  const twoColumns = view.items.length >= 3;
  const rows = Math.ceil(view.items.length / 2);
  return (
    <>
      {(view.title || view.description) && (
        <div className="flex flex-col gap-1">
          {view.title && <Text className="text-[15px] font-semibold text-text">{view.title}</Text>}
          {view.description && <Text className="text-[14px] leading-6 text-text-muted">{view.description}</Text>}
        </div>
      )}
      <ol
        className={twoColumns ? 'flex flex-col gap-2 @[18rem]:grid @[18rem]:grid-flow-col @[18rem]:grid-cols-2' : 'flex flex-col gap-2'}
        style={twoColumns ? { gridTemplateRows: `repeat(${rows}, auto)` } : undefined}
      >
        {view.items.map((entry, i) => (
          <li key={i} className={cn('presentation-box flex min-w-0 items-start rounded-2xl bg-surface', twoColumns ? 'gap-2 px-3 py-2.5' : 'gap-3 px-3.5 py-3')}>
            <span className={cn('flex shrink-0 items-center justify-center rounded-full bg-accent-tint font-title font-semibold tabular-nums text-accent', twoColumns ? 'size-6 text-xs' : 'size-7 text-[13px]')}>{i + 1}</span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Text className="text-[14.5px] font-semibold text-text [overflow-wrap:anywhere]">{entry.name}</Text>
              {entry.description && <Text className="text-[13.5px] leading-6 text-text-muted [overflow-wrap:anywhere]">{entry.description}</Text>}
              {entry.examples.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {entry.examples.map((example, j) => (
                    <Text key={j} as="span" className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs text-text">{example}</Text>
                  ))}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

// --- Vocabulary: each word on its own (as a definition's card): the word,
// how it's said, what it means, its examples.

function Vocabulary({ view, lang }: { view: VocabularyView; lang: AppLang }) {
  const t = PRESENTATION_WORDS[lang];
  return (
    <div className="flex flex-col gap-2">
      {view.terms.map((entry, i) => (
        <div key={i} className="presentation-box flex flex-col gap-1 rounded-2xl bg-surface p-4">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <Text as="span" className="text-base font-semibold text-text">{entry.term}</Text>
            {entry.pronunciation && <Text as="span" className="text-[13px] text-text-muted">{entry.pronunciation}</Text>}
          </div>
          {entry.definition && <Text className="text-[14.5px] leading-7 text-text">{entry.definition}</Text>}
          {entry.examples.length > 0 && (
            <div className="mt-1 flex flex-col gap-1">
              <Heading>{t.examples}</Heading>
              <Lines lines={entry.examples} icon={CircleDot} tone="text-text-faint" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// --- Process: its name and line, then its stages as a vertical stepper
// (numbered circles joined by a line, each stage's name and what happens).

function Process({ view, lang }: { view: ProcessView; lang: AppLang }) {
  const t = PRESENTATION_WORDS[lang];
  return (
    <>
      {(view.name || view.description) && (
        <div className="flex flex-col gap-1">
          {view.name && <Text className="text-[15px] font-semibold text-text">{view.name}</Text>}
          {view.description && <Text className="text-[14px] leading-6 text-text-muted">{view.description}</Text>}
        </div>
      )}
      <Block title={t.stages}>
        <ol className="presentation-box flex flex-col rounded-2xl bg-surface p-3.5">
          {view.stages.map((stage, i) => {
            const last = i === view.stages.length - 1;
            return (
              <li key={i} className="flex gap-3">
                {/* The number, and the line down to the next one. */}
                <span className="flex flex-col items-center">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-tint font-title text-[13px] font-semibold tabular-nums text-accent">{i + 1}</span>
                  {!last && <span aria-hidden="true" className="my-1 w-0.5 flex-1 rounded-full bg-surface-3" />}
                </span>
                <span className={cn('presentation-stage flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5', !last && 'pb-2.5')}>
                  <Text as="span" className="text-[14.5px] font-semibold text-text">{stage.name}</Text>
                  {stage.description && <Text as="span" className="text-[13.5px] leading-6 text-text-muted">{stage.description}</Text>}
                </span>
              </li>
            );
          })}
        </ol>
      </Block>
    </>
  );
}
