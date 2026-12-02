import { createContext, useContext, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Text } from '../ui/text';
import type { ComparisonView, DefinitionView, FormulaView, ListView, PresentationView as View_, ProcessView, RuleView, VocabularyView } from '@edu-ai/core/lib/presentation';
import { PRESENTATION_WORDS } from '@edu-ai/core/lib/presentation';
import { looksLikeHtml } from '@edu-ai/core/lib/richText';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import type { AppLang } from '@edu-ai/core/lang';
import { HtmlView } from '../HtmlView';
import { plainText } from '../../lib/itemLine';
import { useThemeColors } from '../../lib/theme';
import { textDirStyle } from '../../lib/textDir';

// An item's presentation drawn by its kind (core's presentationView:
// definition, rule, formula, comparison, list, process, vocabulary), as the
// web's components/learning/PresentationView: white boxes for what's read on
// the sheet's grey, tints by meaning (the accent for the key idea, teal for
// what's alike, amber for take care). `flat`: on a card of its own, its
// white boxes flat (unseen on the card, they only padded it). Each text in
// its own direction. A list of three or more in two columns where there's
// room (its own width, from 288), read down the first then the second.

// `reading`: on the reader's knowledge cards (the web's knowledge-card):
// text for reading, 16 on a 1.8 line, its parts further apart; chips a
// shade off the card (on the surface's second tone).
export function PresentationView({ view, lang, flat = false, reading = false }: { view: View_; lang: AppLang; flat?: boolean; reading?: boolean }) {
  const box = flat ? '' : 'rounded-lg bg-surface p-4';
  return (
    <Reading.Provider value={reading}>
    <View className={reading ? 'gap-4' : 'gap-3'}>
      {view.kind === 'definition' && <Definition view={view} lang={lang} box={box} />}
      {view.kind === 'rule' && <Rule view={view} lang={lang} />}
      {view.kind === 'formula' && <Formula view={view} lang={lang} box={box} />}
      {view.kind === 'comparison' && <Comparison view={view} lang={lang} box={box} />}
      {view.kind === 'list' && <List view={view} box={box} />}
      {view.kind === 'process' && <Process view={view} lang={lang} box={box} />}
      {view.kind === 'vocabulary' && <Vocabulary view={view} lang={lang} box={box} />}
    </View>
    </Reading.Provider>
  );
}

// --- Pieces ---------------------------------------------------------------------

const Reading = createContext(false);
// The reading text's sizes (not labels or badges), at the card's in `reading`.
const READING_SIZES = /text-\[(13\.5|14|14\.5|15|15\.5)px\]/;
const READING_STYLE = { fontSize: 16, lineHeight: 29 };
// A chip's tone: a shade off the card in `reading`.
const useChip = () => (useContext(Reading) ? 'bg-surface-3' : 'bg-surface-2');

function T({ children, className }: { children: string; className: string }) {
  const reading = useContext(Reading) && READING_SIZES.test(className);
  return <Text className={className} style={[{ ...textDirStyle(textDirection(children)) }, reading && READING_STYLE]}>{looksLikeHtml(children) ? plainText(children) : children}</Text>;
}

function Heading({ children }: { children: string }) {
  return <Text className="font-body-semibold text-12 text-text-faint">{children}</Text>;
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-1.5">
      <Heading>{title}</Heading>
      {children}
    </View>
  );
}

// Lines, a small dot in `tone` before each.
function Lines({ lines, tone }: { lines: string[]; tone: string }) {
  return (
    <View className="gap-1.5">
      {lines.map((line, i) => (
        <View key={i} className="flex-row items-start gap-2">
          <View className={`mt-[9px] size-1.5 rounded-full ${tone}`} />
          <T className="flex-1 font-body text-[14px] leading-6 text-text">{line}</T>
        </View>
      ))}
    </View>
  );
}

// MathML (the web view) or plain text.
function MathText({ expression, size = 20 }: { expression: string; size?: number }) {
  const colors = useThemeColors();
  if (!looksLikeHtml(expression)) {
    return <Text className="text-center font-body-medium text-text" style={{ fontSize: size, writingDirection: 'ltr' }}>{expression}</Text>;
  }
  const wrapped = expression.includes('<math') ? expression : `<math>${expression}</math>`;
  return (
    <HtmlView
      content={{ html: wrapped }}
      color={colors.text}
      fontSize={size}
      lineHeight={Math.round(size * 1.5)}
      align="center"
      fallback={<Text className="text-center font-body text-[13px] text-text-muted">{plainText(expression)}</Text>}
    />
  );
}

// --- Kinds ----------------------------------------------------------------------

function Definition({ view, lang, box }: { view: DefinitionView; lang: AppLang; box: string }) {
  const t = PRESENTATION_WORDS[lang];
  return (
    <>
      <View className={`gap-1.5 ${box}`}>
        <Heading>{t.definition}</Heading>
        {!!view.term && <T className="font-body-semibold text-[16px] text-text">{view.term}</T>}
        <T className="font-body text-[14.5px] leading-7 text-text">{view.definition}</T>
      </View>
      {view.characteristics.length > 0 && (
        <Block title={t.characteristics}>
          <Lines lines={view.characteristics} tone="bg-live-ink" />
        </Block>
      )}
      {view.examples.length > 0 && (
        <Block title={t.examples}>
          <View className="gap-1.5">
            {view.examples.map((example, i) => (
              <View key={i} className={box ? 'rounded-md bg-surface px-3.5 py-2.5' : ''}>
                <T className="font-body text-[14px] leading-6 text-text">{example}</T>
              </View>
            ))}
          </View>
        </Block>
      )}
    </>
  );
}

function Rule({ view, lang }: { view: RuleView; lang: AppLang }) {
  const t = PRESENTATION_WORDS[lang];
  return (
    <>
      <View className="gap-1.5 rounded-lg bg-accent-tint px-3.5 py-3">
        <Text className="font-body-semibold text-12 text-accent">{view.name || t.rule}</Text>
        <T className="font-body-medium text-[15.5px] leading-7 text-text">{view.statement}</T>
      </View>
      {!!view.explanation && (
        <Block title={t.explanation}>
          <T className="font-body text-[14px] leading-7 text-text">{view.explanation}</T>
        </Block>
      )}
      {view.applications.length > 0 && (
        <Block title={t.applications}>
          <Lines lines={view.applications} tone="bg-accent" />
        </Block>
      )}
      {view.exceptions.length > 0 && (
        <View className="gap-1.5 rounded-lg bg-warning-tint px-3.5 py-3">
          <Text className="font-body-semibold text-12 text-warning-ink">{t.exceptions}</Text>
          <Lines lines={view.exceptions} tone="bg-warning-ink" />
        </View>
      )}
    </>
  );
}

function Formula({ view, lang, box }: { view: FormulaView; lang: AppLang; box: string }) {
  const t = PRESENTATION_WORDS[lang];
  return (
    <>
      <View className={`items-center gap-1.5 ${box}`}>
        <Heading>{view.name || t.formula}</Heading>
        <MathText expression={view.expression} />
        {!!view.result && <T className="text-center font-body text-[13.5px] leading-6 text-text-muted">{view.result}</T>}
      </View>
      {view.variables.length > 0 && (
        <Block title={t.symbols}>
          {/* Two columns: the symbols (each in its chip, at the column's
              leading side, the column as wide as the widest) and their
              meanings, lined up; a hairline between rows. */}
          <Variables variables={view.variables} box={box} />
        </Block>
      )}
      {view.conditions.length > 0 && (
        <Block title={t.conditions}>
          <Lines lines={view.conditions} tone="bg-text-muted" />
        </Block>
      )}
    </>
  );
}

function Variables({ variables, box }: { variables: FormulaView['variables']; box: string }) {
  const chip = useChip();
  // The symbols' column as wide as its widest chip (measured).
  const [widths, setWidths] = useState<Record<number, number>>({});
  const column = Object.keys(widths).length === variables.length ? Math.max(...Object.values(widths)) : undefined;
  return (
    <View className={box ? 'rounded-lg bg-surface px-3.5 py-1' : ''}>
      {variables.map((variable, i) => (
        <View key={i} className={`flex-row items-center gap-3 py-[3px] ${i > 0 ? 'border-t border-surface-3' : ''}`}>
          <View style={column ? { width: column } : undefined} onLayout={column ? undefined : event => {
            const width = event.nativeEvent.layout.width;
            setWidths(current => (current[i] === width ? current : { ...current, [i]: width }));
          }}>
            <View className={`min-w-9 self-start rounded-md px-2 ${chip}`}>
              <Text className="text-center font-body-semibold text-[15px] leading-6 text-text" style={textDirStyle(textDirection(variable.symbol))}>
                {looksLikeHtml(variable.symbol) ? plainText(variable.symbol) : variable.symbol}
              </Text>
            </View>
          </View>
          <Text className="flex-1 font-body text-[14px] leading-6 text-text" style={textDirStyle(textDirection(variable.meaning))}>
            {variable.meaning}
            {!!variable.unit && <Text className="text-text-faint">{`  (${variable.unit})`}</Text>}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Comparison({ view, lang, box }: { view: ComparisonView; lang: AppLang; box: string }) {
  const t = PRESENTATION_WORDS[lang];
  return (
    <>
      {!!view.subject && <T className="font-body-semibold text-[14px] text-text">{view.subject}</T>}
      {view.rows.length > 0 ? (
        // A table, sideways scrolling where it's wider than the screen.
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className={box ? 'rounded-lg bg-surface' : ''}>
          <View>
            <View className="flex-row">
              <View className="w-28 px-3 py-2"><Text className="font-body-semibold text-12 text-text-faint">{t.criterion}</Text></View>
              {view.items.map((item, i) => (
                <View key={i} className="w-36 px-3 py-2">
                  <T className="font-body-semibold text-[13.5px] text-text">{item.name}</T>
                  {!!item.description && <T className="font-body text-12 leading-5 text-text-muted">{item.description}</T>}
                </View>
              ))}
            </View>
            {view.rows.map((row, r) => (
              <View key={r} className="flex-row border-t border-surface-3">
                <View className="w-28 px-3 py-2"><T className="font-body-medium text-[13.5px] text-text-muted">{row.criterion}</T></View>
                {row.values.map((value, c) => (
                  <View key={c} className="w-36 px-3 py-2">
                    {value ? <T className="font-body text-[13.5px] leading-6 text-text">{value}</T> : <Text className="text-text-faint">—</Text>}
                  </View>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      ) : (
        <View className="gap-1.5">
          {view.items.map((item, i) => (
            <View key={i} className={box ? 'rounded-md bg-surface px-3.5 py-2.5' : ''}>
              <T className="font-body-semibold text-[14px] text-text">{item.name}</T>
              {!!item.description && <T className="font-body text-[13.5px] leading-6 text-text-muted">{item.description}</T>}
            </View>
          ))}
        </View>
      )}
      {view.similarities.length > 0 && (
        <View className="gap-1.5 rounded-lg bg-live-tint px-3.5 py-3">
          <Text className="font-body-semibold text-12 text-live-ink">{t.similarities}</Text>
          <Lines lines={view.similarities} tone="bg-live-ink" />
        </View>
      )}
      {view.differences.length > 0 && (
        <View className="gap-1.5 rounded-lg bg-warning-tint px-3.5 py-3">
          <Text className="font-body-semibold text-12 text-warning-ink">{t.differences}</Text>
          <Lines lines={view.differences} tone="bg-warning-ink" />
        </View>
      )}
    </>
  );
}

function List({ view, box }: { view: ListView; box: string }) {
  const chip = useChip();
  // Two columns from 288 of its own width (measured), three or more entries.
  const [width, setWidth] = useState(0);
  const twoColumns = view.items.length >= 3 && width >= 288;
  const half = Math.ceil(view.items.length / 2);
  const entry = (item: ListView['items'][number], i: number) => (
    <View key={i} className={`flex-row items-start gap-2 ${box ? 'rounded-lg bg-surface px-3 py-2.5' : ''}`}>
      <View className="size-6 items-center justify-center rounded-full bg-accent-tint">
        <Text className="font-title text-12 text-accent" style={{ fontVariant: ['tabular-nums'] }}>{i + 1}</Text>
      </View>
      <View className="flex-1 gap-1">
        <T className="font-body-semibold text-[14.5px] text-text">{item.name}</T>
        {!!item.description && <T className="font-body text-[13.5px] leading-6 text-text-muted">{item.description}</T>}
        {item.examples.length > 0 && (
          <View className="flex-row flex-wrap gap-1.5 pt-0.5">
            {item.examples.map((example, j) => (
              <View key={j} className={`rounded-full px-2.5 py-0.5 ${chip}`}><T className="font-body text-12 text-text">{example}</T></View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
  return (
    <>
      {(!!view.title || !!view.description) && (
        <View className="gap-1">
          {!!view.title && <T className="font-body-semibold text-[15px] text-text">{view.title}</T>}
          {!!view.description && <T className="font-body text-[14px] leading-6 text-text-muted">{view.description}</T>}
        </View>
      )}
      <View onLayout={event => setWidth(event.nativeEvent.layout.width)}>
        {twoColumns ? (
          <View className="flex-row gap-4">
            <View className="flex-1 gap-2">{view.items.slice(0, half).map((item, i) => entry(item, i))}</View>
            <View className="flex-1 gap-2">{view.items.slice(half).map((item, i) => entry(item, half + i))}</View>
          </View>
        ) : (
          <View className="gap-2">{view.items.map(entry)}</View>
        )}
      </View>
    </>
  );
}

function Process({ view, lang, box }: { view: ProcessView; lang: AppLang; box: string }) {
  const t = PRESENTATION_WORDS[lang];
  return (
    <>
      {(!!view.name || !!view.description) && (
        <View className="gap-1">
          {!!view.name && <T className="font-body-semibold text-[15px] text-text">{view.name}</T>}
          {!!view.description && <T className="font-body text-[14px] leading-6 text-text-muted">{view.description}</T>}
        </View>
      )}
      <Block title={t.stages}>
        <View className={box ? 'rounded-lg bg-surface p-3.5' : ''}>
          {view.stages.map((stage, i) => {
            const last = i === view.stages.length - 1;
            return (
              <View key={i} className="flex-row gap-3">
                <View className="items-center">
                  <View className="size-7 items-center justify-center rounded-full bg-accent-tint">
                    <Text className="font-title text-[13px] text-accent" style={{ fontVariant: ['tabular-nums'] }}>{i + 1}</Text>
                  </View>
                  {!last && <View className="my-1 w-0.5 flex-1 rounded-full bg-surface-3" />}
                </View>
                <View className={`flex-1 gap-0.5 pt-0.5 ${last ? '' : 'pb-2.5'}`}>
                  <T className="font-body-semibold text-[14.5px] text-text">{stage.name}</T>
                  {!!stage.description && <T className="font-body text-[13.5px] leading-6 text-text-muted">{stage.description}</T>}
                </View>
              </View>
            );
          })}
        </View>
      </Block>
    </>
  );
}

function Vocabulary({ view, lang, box }: { view: VocabularyView; lang: AppLang; box: string }) {
  const t = PRESENTATION_WORDS[lang];
  return (
    <View className="gap-2">
      {view.terms.map((entry, i) => (
        <View key={i} className={`gap-1 ${box}`}>
          <View className="flex-row flex-wrap items-baseline gap-x-2">
            <T className="font-body-semibold text-[16px] text-text">{entry.term}</T>
            {!!entry.pronunciation && <T className="font-body text-[13px] text-text-muted">{entry.pronunciation}</T>}
          </View>
          {!!entry.definition && <T className="font-body text-[14.5px] leading-7 text-text">{entry.definition}</T>}
          {entry.examples.length > 0 && (
            <View className="mt-1 gap-1">
              <Heading>{t.examples}</Heading>
              <Lines lines={entry.examples} tone="bg-text-faint" />
            </View>
          )}
        </View>
      ))}
    </View>
  );
}
