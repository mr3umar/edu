import { memo } from 'react';
import { Pressable, Text } from 'react-native';
import { Link } from 'expo-router';
import type { AppLang } from '@edu-ai/core/lang';
import { LEARNING_WORDS, type SubjectRow } from '@edu-ai/core/lib/learningWords';
import { useSubjectInfo } from '../../lib/subjects';

const COPY = {
  ar: { topics: (n: number) => (n === 1 ? 'موضوع واحد' : n === 2 ? 'موضوعان' : n <= 10 ? `${n} مواضيع` : `${n} موضوعاً`) },
  en: { topics: (n: number) => (n === 1 ? '1 topic' : `${n} topics`) },
} as const;

// A subject on home: what's learned in it (Number L), its name and topics;
// opens its page.
// Memoised (home re-rendered every section with any change, a book list
// refresh every 4s while one processes included).
// On a tablet (TabletHome's bento), a tile of a grid row (`flex`), its count
// larger in the wide one.
export const SubjectTile = memo(function SubjectTile({ subject, lang, tablet = false, wide = false }: { subject: SubjectRow; lang: AppLang; tablet?: boolean; wide?: boolean }) {
  // Its tint (design-system.md, Colour roles) and name: listSubjects'.
  const info = useSubjectInfo(lang);
  const tint = info.tint(subject.subjectKey);
  const name = info.name(subject.subjectKey);

  return (
    <Link href={{ pathname: '/subjects/[key]', params: { key: subject.subjectKey } }} asChild>
      <Pressable
        accessibilityRole="link"
        className={`gap-1 rounded-2xl active:scale-97 ${tablet ? 'p-5' : 'min-w-[47%] flex-1 p-4.5'}`}
        // One object: a Link's child can't take an array (expo-router).
        style={tablet ? { ...tint.fill, flex: wide ? 2 : 1 } : tint.fill}
      >
        <Text className={`font-title-medium tracking-tight ${wide ? 'text-[56px] leading-[60px]' : 'text-[44px] leading-[48px]'}`} style={[tint.ink, { fontVariant: ['tabular-nums'] }]}>
          {subject.learned}
        </Text>
        <Text numberOfLines={1} className="font-body-semibold text-[15px]" style={tint.ink}>
          {name}
        </Text>
        <Text className="font-body text-xs opacity-80" style={tint.ink}>{subject.learned > 0 ? COPY[lang].topics(subject.topics) : LEARNING_WORDS[lang].notStarted}</Text>
      </Pressable>
    </Link>
  );
});
