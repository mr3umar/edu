import { ActivityIndicator, View } from 'react-native';
import { Text } from '../ui/text';
import type { UploadState } from '@edu-ai/core/hooks/useLibraryActions';
import type { AppLang } from '@edu-ai/core/lang';
import { LIBRARY_WORDS } from '@edu-ai/core/lib/libraryWords';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { useThemeColors } from '../../lib/theme';
import { AlertIcon, CheckIcon } from '../companion/icons';
import { ProgressBar } from '../ui/progress-bar';
import { textDirStyle } from '../../lib/textDir';

// A book being added (the web's upload dialog, as a card over the library):
// its name, uploading with its progress, then done or why it failed, a moment
// each (core's useBookUpload), then gone.
export function UploadStatus({ state, fileName, progress, error, lang }: { state: UploadState; fileName?: string; progress: number; error?: string; lang: AppLang }) {
  const t = LIBRARY_WORDS[lang];
  const colors = useThemeColors();
  if (state === 'idle') return null;
  return (
    <View accessibilityLiveRegion="polite" className="gap-2.5 rounded-xl bg-surface p-4">
      <View className="flex-row items-center gap-3">
        <View className={`size-9 items-center justify-center rounded-full ${state === 'done' ? 'bg-live-tint' : state === 'error' ? 'bg-danger-tint' : 'bg-accent-tint'}`}>
          {state === 'uploading' ? (
            <ActivityIndicator size="small" color={colors.accent} />
          ) : state === 'done' ? (
            <CheckIcon color={colors['live-ink']} size={18} />
          ) : (
            <AlertIcon color={colors['danger-ink']} size={18} />
          )}
        </View>
        <View className="flex-1 gap-0.5">
          <Text className={`font-body-semibold text-[14px] ${state === 'error' ? 'text-danger-ink' : 'text-text'}`}>
            {state === 'uploading' ? t.uploading : state === 'done' ? t.uploadDone : t.uploadError}
          </Text>
          <Text numberOfLines={1} className="font-body text-xs text-text-muted" style={textDirStyle(textDirection((state === 'error' ? error : fileName) ?? ''))}>
            {state === 'error' ? error : fileName}
          </Text>
        </View>
      </View>
      {state === 'uploading' && <ProgressBar percent={progress} fill="bg-accent-fill" label={t.uploading} />}
    </View>
  );
}
