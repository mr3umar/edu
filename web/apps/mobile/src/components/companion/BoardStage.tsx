import type { ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '../ui/text';
import type { BoardData, BoardLines } from '@edu-ai/core/types/book';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { looksLikeHtml } from '@edu-ai/core/lib/richText';
import { plainText } from '../../lib/itemLine';
import { HtmlView } from '../HtmlView';
import { getAppLang } from '../../lib/appLanguage';
import { useThemeColors } from '../../lib/theme';
import { BoardView } from './BoardView';
import { COMPANION_COPY } from './copy';
import { htmlDirection, inAppDirection } from './textDir';
import { textDirStyle } from '../../lib/textDir';

// The board (the web's, docs/tutor-panel.md): while it plays, a tap on it
// pauses. Under it its Previous / Play / Next when given (`controls`: the
// live answer's; a saved step's are in the panel's bar, the web's), then,
// only with captions on (`caption`: the muted voice's line), the line being
// said.
export function BoardStage({
  board,
  dir,
  lines,
  height,
  playing,
  onToggle,
  controls,
  caption,
  options,
  onChoose,
  onElementClick,
  sounds,
  source,
}: {
  board?: BoardData;
  dir: 'rtl' | 'ltr';
  lines?: BoardLines;
  height: number;
  playing: boolean;
  // Pauses it, playing (a tap on it).
  onToggle?: () => void;
  controls?: ReactNode;
  caption?: string;
  // The answer's options, in the board's place (the web's board slot: a
  // step has one or the other); a tap asks with it.
  options?: string[];
  onChoose?: (option: string) => void;
  // A button on the board tapped (its id and what it says): asks the
  // companion about it (the web's).
  onElementClick?: (id: string, text: string) => void;
  // Its effects' sounds play (the companion not muted; made in the board page).
  sounds?: boolean;
  // Whose board it is (see BoardView).
  source?: string;
}) {
  const captionColor = useThemeColors().text;
  const t = COMPANION_COPY[getAppLang()];

  return (
    <View className="gap-2">
      <View className="overflow-hidden rounded-md bg-white" style={{ height }}>
        {options?.length ? (
          // The web's slot options: «اختر:», then each in full on a light
          // round, wrapping as it must; centred when they fit, scrolling if not.
          <ScrollView className="flex-1" contentContainerClassName="grow justify-center px-3.5 py-3">
            <Text className="font-body-semibold text-[16px] text-[#1a1a1a]">{t.choose}</Text>
            {options.map(option => {
              const text = looksLikeHtml(option) ? plainText(option) : option;
              return (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  // Sent as written, HTML and all (the web's).
                  onPress={() => onChoose?.(option)}
                  className="mt-2 rounded-[10px] px-3 py-[9px]"
                  style={({ pressed }) => ({ backgroundColor: `rgba(20,22,30,${pressed ? 0.14 : 0.06})` })}
                >
                  {looksLikeHtml(option) ? (
                    // On the board's white, in its ink.
                    <HtmlView
                      content={{ html: option }}
                      color="#1a1a1a"
                      fontSize={15}
                      lineHeight={22}
                      fontWeight={500}
                      dir={htmlDirection(option)}
                      fallback={<Text className="font-body-medium text-[15px] leading-[22px] text-[#1a1a1a]">{text}</Text>}
                      loading={<Text className="font-body-medium text-[15px] leading-[22px] text-[#1a1a1a]">{text}</Text>}
                    />
                  ) : (
                    <Text className="font-body-medium text-[15px] leading-[22px] text-[#1a1a1a]" style={textDirStyle(textDirection(text))}>
                      {inAppDirection(text)}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        ) : board ? (
          <View style={{ flex: 1 }}>
            {/* Its taps from the board page: a button asks the companion; anywhere
                else, playing, pauses (a cover over it did, which kept the
                buttons from being tapped). */}
            <BoardView
              board={board}
              dir={dir}
              lines={lines}
              height={height}
              unsupportedText={t.boardUnsupported}
              onTap={playing ? onToggle : undefined}
              onElementClick={onElementClick}
              sounds={sounds}
              source={source}
            />
          </View>
        ) : (
          <View className="flex-1 items-center justify-center">
            <Text className="font-body text-[13px] text-[#5B6072]">{t.noBoard}</Text>
          </View>
        )}
        {/* No board: playing, a tap pauses (on a board, the board page tells its taps). */}
        {!options?.length && !board && playing && onToggle && <Pressable accessibilityRole="button" accessibilityLabel={t.pause} onPress={onToggle} style={{ position: 'absolute', inset: 0 }} />}
      </View>
      {controls}
      {!!caption && (looksLikeHtml(caption) ? (
        // MathML in the line: drawn as maths (it showed as code).
        <View className="px-1" accessibilityLiveRegion="polite">
          <HtmlView
            content={{ html: caption }}
            color={captionColor}
            fontSize={14}
            lineHeight={24}
            dir={htmlDirection(caption)}
            fallback={<Text className="font-body text-[14px] leading-6 text-text">{plainText(caption)}</Text>}
            loading={<Text className="font-body text-[14px] leading-6 text-text">{plainText(caption)}</Text>}
          />
        </View>
      ) : (
        <Text className="px-1 font-body text-[14px] leading-6 text-text" style={textDirStyle(textDirection(caption))} accessibilityLiveRegion="polite">
          {caption}
        </Text>
      ))}
    </View>
  );
}
