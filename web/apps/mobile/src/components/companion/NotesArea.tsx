import { View } from 'react-native';
import { Text } from '../ui/text';
import { NOTES_WORDS } from '@edu-ai/core/lib/notesWords';
import { getAppLang } from '../../lib/appLanguage';
import { NotesTile } from './PanelIcons';
import { useSailorTheme } from '../../lib/theme';

// The notes tab (the web's notes-soon): coming soon, centred in the area,
// its words core's (lib/notesWords).
export function NotesArea() {
  const t = NOTES_WORDS[getAppLang()];
  const sailor = useSailorTheme();
  return (
    <View className="flex-1 items-center gap-2 px-6 pt-12">
      {/* (the kids' theme: the coral round a little tilted) */}
      <View className="mb-1" style={sailor ? { transform: [{ rotate: '-6deg' }] } : undefined}>
        <NotesTile size={52} />
      </View>
      <Text accessibilityRole="header" className="font-title text-[17px] text-text">{t.soon}</Text>
      <Text className="max-w-[320px] text-center font-body text-[14px] leading-6 text-text-muted">{t.soonText}</Text>
    </View>
  );
}
