import { ActivityIndicator, Pressable, View } from 'react-native';
import { getAppLang } from '../../lib/appLanguage';
import { useThemeColors } from '../../lib/theme';
import { COMPANION_COPY } from './copy';
import { LucidePlayIcon, PauseIcon, RotateBackIcon, RotateForwardIcon } from './icons';

// Previous / Play / Next (the web's playback-controls): a soft pill, 40
// tall, three small round buttons (32, their tap areas 44), in the same
// order in either language (media controls follow time, not reading
// order). One with nowhere to go, or nothing to do, dimmed. Play shows
// Pause while it plays, a spinner while its audio loads; none without
// `onToggle` given as undefined and `toggle: false` (a step without audio).
export function PlaybackControls({
  onPrevious,
  onNext,
  onToggle,
  toggle = true,
  playing,
  loading = false,
}: {
  onPrevious?: () => void;
  onNext?: () => void;
  onToggle?: () => void;
  toggle?: boolean;
  playing: boolean;
  loading?: boolean;
}) {
  const t = COMPANION_COPY[getAppLang()];
  const colors = useThemeColors();
  return (
    <View className="h-10 flex-row items-center gap-1.5 self-center rounded-full bg-surface-2 px-1.5" style={{ direction: 'ltr' }}>
      <Button label={t.previous} onPress={onPrevious}>
        <RotateBackIcon color={colors.text} size={16} />
      </Button>
      {toggle && (
        <Button label={playing ? t.pause : t.play} onPress={loading ? undefined : onToggle}>
          {loading ? (
            <ActivityIndicator size="small" color={colors.text} />
          ) : playing ? (
            <PauseIcon color={colors.text} size={16} />
          ) : (
            <LucidePlayIcon color={colors.text} size={13} />
          )}
        </Button>
      )}
      <Button label={t.next} onPress={onNext}>
        <RotateForwardIcon color={colors.text} size={16} />
      </Button>
    </View>
  );
}

function Button({ label, onPress, children }: { label: string; onPress?: () => void; children: React.ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      hitSlop={6}
      className={`size-8 items-center justify-center rounded-full active:scale-94 ${onPress ? '' : 'opacity-35'}`}
    >
      {children}
    </Pressable>
  );
}
