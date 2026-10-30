import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import type { BoardData, BoardLines } from '@edu-ai/core/types/book';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { looksLikeHtml } from '@edu-ai/core/lib/richText';
import { plainText } from '../../lib/itemLine';
import { HtmlView } from '../HtmlView';
import { getAppLang } from '../../lib/appLanguage';
import { motion } from '../../lib/motion';
import { BoardView } from './BoardView';
import { COMPANION_COPY } from './copy';
import { LucidePlayIcon, RotateBackIcon, RotateForwardIcon } from './icons';

// How long after a pause the controls come up (a blip between lines doesn't
// flash them), as the web's.
const CONTROLS_DELAY_MS = 150;

// The board with its playback over it (the web's "Controls over the board",
// docs/tutor-panel.md): while it plays, nothing covers the board and a tap
// on it pauses; paused, over a faint shade, the web's round dark buttons:
// Play big (60) in the middle, Previous / Next (44, lucide's RotateCcw /
// RotateCw) at the edges, left and right in either language (a side with
// nowhere to go left out), and the step's place at the top; Play resumes
// and they go. Under it, only with
// captions on (`caption`: the muted voice's line), the line being said.
// `earlier`: an earlier step's board kept up, at 30%.
export function BoardStage({
  board,
  dir,
  lines,
  height,
  earlier = false,
  playing,
  onToggle,
  onPrevious,
  onNext,
  position,
  caption,
  options,
  onChoose,
}: {
  board?: BoardData;
  dir: 'rtl' | 'ltr';
  lines?: BoardLines;
  height: number;
  earlier?: boolean;
  playing: boolean;
  // None: nothing playing or paused (the answer over): just the board.
  onToggle?: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
  position?: string;
  caption?: string;
  // The answer's options, in the board's place (the web's board slot: a
  // step has one or the other); a tap asks with it.
  options?: string[];
  onChoose?: (option: string) => void;
}) {
  const t = COMPANION_COPY[getAppLang()];
  const [controls, setControls] = useState(!playing);
  useEffect(() => {
    if (playing) return setControls(false);
    const timer = setTimeout(() => setControls(true), CONTROLS_DELAY_MS);
    return () => clearTimeout(timer);
  }, [playing]);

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
                      fallback={<Text className="font-body-medium text-[15px] leading-[22px] text-[#1a1a1a]">{text}</Text>}
                      loading={<Text className="font-body-medium text-[15px] leading-[22px] text-[#1a1a1a]">{text}</Text>}
                    />
                  ) : (
                    <Text className="font-body-medium text-[15px] leading-[22px] text-[#1a1a1a]" style={{ writingDirection: textDirection(text) }}>
                      {text}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        ) : board ? (
          <View style={{ opacity: earlier ? 0.3 : 1, flex: 1 }}>
            <BoardView board={board} dir={dir} lines={lines} height={height} unsupportedText={t.boardUnsupported} />
          </View>
        ) : (
          <View className="flex-1 items-center justify-center">
            <Text className="font-body text-[13px] text-[#5B6072]">{t.noBoard}</Text>
          </View>
        )}
        {/* Over the board (the web view keeps its own taps): playing, a tap pauses. */}
        {!options?.length && playing && onToggle && <Pressable accessibilityRole="button" accessibilityLabel={t.pause} onPress={onToggle} style={{ position: 'absolute', inset: 0 }} />}
        {!options?.length && !playing && controls && onToggle && (
          <Animated.View entering={FadeIn.duration(motion.quick)} exiting={FadeOut.duration(motion.press)} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.08)' }}>
            {!!position && (
              <Text className="absolute start-3 top-2.5 font-body-medium text-xs text-[#5B6072]" style={{ fontVariant: ['tabular-nums'] }}>
                {position}
              </Text>
            )}
            <View className="flex-1 flex-row items-center justify-between px-2.5" style={{ direction: 'ltr' }}>
              <Edge label={t.previous} onPress={onPrevious}>
                <RotateBackIcon color="#FFFFFF" />
              </Edge>
              <Pressable accessibilityRole="button" accessibilityLabel={t.play} onPress={onToggle} className="size-15 items-center justify-center rounded-full active:scale-94" style={BUTTON}>
                <LucidePlayIcon color="#FFFFFF" />
              </Pressable>
              <Edge label={t.next} onPress={onNext}>
                <RotateForwardIcon color="#FFFFFF" />
              </Edge>
            </View>
          </Animated.View>
        )}
      </View>
      {!!caption && (
        <Text className="px-1 font-body text-[14px] leading-6 text-text" style={{ writingDirection: textDirection(caption) }} accessibilityLiveRegion="polite">
          {caption}
        </Text>
      )}
    </View>
  );
}

// Previous or Next at the board's edge; none where there's nowhere to go.
// The web's board buttons: a dark round, white icon, a soft shadow (iOS's:
// Android's elevation drew its outline through the see-through round, a
// polygon inside the button).
const BUTTON = { backgroundColor: 'rgba(20,20,24,0.62)', shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 5, shadowOffset: { width: 0, height: 2 } };

function Edge({ label, onPress, children }: { label: string; onPress?: () => void; children: React.ReactNode }) {
  if (!onPress) return <View className="size-11" />;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} className="size-11 items-center justify-center rounded-full active:scale-94" style={BUTTON}>
      {children}
    </Pressable>
  );
}
