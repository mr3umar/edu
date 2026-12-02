import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { View } from 'react-native';
import { useSubjects } from '@edu-ai/core/api/subjects';
import type { AppLang } from '@edu-ai/core/lang';
import { subjectIconName } from '@edu-ai/core/lib/subjectIcon';
import { useSubjectInfo } from '../../lib/subjects';
import { SUBJECT_ICON_PARTS } from './subjectIconParts';

// A subject's icon (core's lib/subjectIcon: listSubjects' name, else by its
// key; the web's SubjectIcon) in the subject's ink, on its tint, a rounded
// square. `size`: the square's side (the icon about half of it). `onTint`:
// on the subject's own tint (its page's header): on the surface instead.
export function SubjectIcon({ subjectKey, lang, size = 40, onTint = false }: { subjectKey: string; lang: AppLang; size?: number; onTint?: boolean }) {
  const subjects = useSubjects();
  const tint = useSubjectInfo(lang).tint(subjectKey);
  const color = tint.ink.color;
  const icon = Math.round(size * 0.5);
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className={`items-center justify-center rounded-xl ${onTint ? 'bg-surface' : ''}`} style={[{ width: size, height: size }, !onTint && tint.fill]}>
      <Svg width={icon} height={icon} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        {SUBJECT_ICON_PARTS[subjectIconName(subjects, subjectKey)].map(([tag, attrs], i) =>
          tag === 'path' ? <Path key={i} {...attrs} /> : tag === 'circle' ? <Circle key={i} {...attrs} /> : <Rect key={i} {...attrs} />,
        )}
      </Svg>
    </View>
  );
}
