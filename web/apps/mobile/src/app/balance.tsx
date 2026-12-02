import { ScrollView, View, useWindowDimensions } from 'react-native';
import { Text } from '../components/ui/text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUserBalance } from '@edu-ai/core/api/balance';
import { BALANCE_WORDS } from '@edu-ai/core/lib/balanceWords';
import { BatteryIcon } from '../components/companion/icons';
import { BalanceView } from '../components/Balance';
import { SheetFrame } from '../components/ui/sheet-frame';
import { getAppLang } from '../lib/appLanguage';
import { useScreenLayout } from '../lib/layout';
import { useSheetBottom, sheetMaxHeight } from '../lib/sheet';
import { useThemeColors } from '../lib/theme';

// The energy balance's sheet (docs/profiles.md, See my energy balance), from
// the account sheet's row: shared by the account and its profiles, loaded
// as it opens (core's useUserBalance). More details will go under it.
export default function BalanceSheet() {
  const lang = getAppLang();
  const t = BALANCE_WORDS[lang];
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { tablet } = useScreenLayout();
  const sheetEnd = useSheetBottom(tablet);   // (above the collapsed deck)
  const { height: windowHeight } = useWindowDimensions();
  const { balance, error, loading, retry } = useUserBalance(true);
  return (
    <SheetFrame>
      <ScrollView
        className="bg-surface"
        style={{ maxHeight: sheetMaxHeight(tablet, windowHeight) }}
        contentContainerClassName="gap-4.5 px-5 pt-7"
        contentContainerStyle={{ paddingBottom: sheetEnd }}
      >
        <View className="flex-row items-center gap-2.5">
          <View className="size-10 items-center justify-center rounded-full bg-surface-2">
            <BatteryIcon color={colors.text} size={20} />
          </View>
          <Text accessibilityRole="header" className="font-title text-[22px] leading-8 text-text">{t.balance}</Text>
        </View>
        <BalanceView balance={balance} error={error} loading={loading} retry={retry} lang={lang} />
      </ScrollView>
    </SheetFrame>
  );
}
