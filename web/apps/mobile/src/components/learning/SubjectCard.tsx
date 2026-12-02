import { SvgLayer } from '../ui/svg-layer';
import { memo, type ReactNode } from 'react';
import { Pressable, View, type ViewStyle } from 'react-native';
import { Text } from '../ui/text';
import Svg, { Path } from 'react-native-svg';
import { useSailor } from '../../lib/appStyle';
import { useSailorRing, useSailorShadows } from '../../lib/sailor';
import type { AppLang } from '@edu-ai/core/lang';
import { PLAN_WIZARD_WORDS } from '@edu-ai/core/lib/planWizardWords';
import { useSubjectInfo } from '../../lib/subjects';
import { useThemeColors } from '../../lib/theme';
import { GemIcon } from './GemIcon';
import { SubjectIcon } from './SubjectIcon';

const TILTS = [-4, 3, -3, 4];

// A subject as a card (the web's components/h/SubjectCard): the plan and practice wizards' subject step, and home's
// map section (the user, 2026-11-18: the same cards in both). Its icon, name and what's learned in it.
// - Standard look: on the subject's tint.
// - Sailor (idea 2 of the canvas's "Sailor · plan wizard: subject tiles"): white with the hairline, the icon on a tilted
//   sticker in its tint, a wave of its tint at the foot; chosen, it fills with its tint, raised, with a tick.
// A choice (`on` + `onPress`, a radio, `mark` its box or tick when chosen) or a link (`link`).
export const SubjectCard = memo(function SubjectCard({ subjectKey, learned, lang, index = 0, on = false, mark, onPress, link = false, style }: {
  subjectKey: string; learned: number; lang: AppLang; index?: number; on?: boolean; mark?: ReactNode; onPress: () => void; link?: boolean; style?: ViewStyle;
}) {
  const t = PLAN_WIZARD_WORDS[lang];
  const info = useSubjectInfo(lang), tint = info.tint(subjectKey);
  const colors = useThemeColors();
  const sailor = useSailor(), ring = useSailorRing(), shadows = useSailorShadows();
  if (sailor) {
    return (
      <Pressable
        accessibilityRole={link ? 'link' : 'radio'}
        accessibilityState={link ? undefined : { selected: on }}
        onPress={onPress}
        className={`items-start gap-2 overflow-hidden rounded-3xl px-3.5 pb-7.5 pt-3.5 active:scale-97 ${on ? '' : 'bg-surface'}`}
        style={[style, on ? [tint.fill, { boxShadow: shadows.float, transform: [{ scale: 1.03 }] }] : ring ? { boxShadow: ring } : undefined]}
      >
        {on && mark && <View className="absolute end-2.5 top-2.5">{mark}</View>}
        <View style={{ transform: [{ rotate: `${TILTS[index % TILTS.length]}deg` }], borderRadius: 18, boxShadow: on ? undefined : shadows.sticker }}>
          <SubjectIcon subjectKey={subjectKey} lang={lang} size={56} onTint={on} />
        </View>
        <Text className="font-body-semibold text-[17px] text-text">{info.name(subjectKey)}</Text>
        <View className="flex-row items-center gap-1.5">
          <GemIcon size={14} fill={learned ? 'full' : 'empty'} />
          <Text className="font-body text-[13px] text-text-muted">{t.learnedIn(learned)}</Text>
        </View>
        {!on && (
          <SvgLayer viewBox="0 0 160 34" preserveAspectRatio="none" place={{ top: undefined, height: 34 }}>
            <Path d="M0 14 C30 4 60 22 90 12 S140 4 160 12 V34 H0Z" fill={tint.fill.backgroundColor as string} />
          </SvgLayer>
        )}
      </Pressable>
    );
  }
  return (
    <Pressable
      accessibilityRole={link ? 'link' : 'radio'}
      accessibilityState={link ? undefined : { selected: on }}
      onPress={onPress}
      className="items-start gap-3 rounded-[22px] p-4 active:scale-97"
      style={[style, tint.fill, on && { borderWidth: 2.5, borderColor: colors.primary, padding: 13.5 }]}
    >
      <View className="w-full flex-row items-center justify-between">
        <SubjectIcon subjectKey={subjectKey} lang={lang} size={40} onTint />
        {on && mark}
      </View>
      <Text className="font-body-semibold text-[17px]" style={tint.ink}>{info.name(subjectKey)}</Text>
      <View className="flex-row items-center gap-1.5">
        <GemIcon size={14} />
        <Text className="font-body text-[13px]" style={tint.ink}>{t.learnedIn(learned)}</Text>
      </View>
    </Pressable>
  );
});
