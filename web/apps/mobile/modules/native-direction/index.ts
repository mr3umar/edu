import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

// iOS: the app's language direction for UIKit's navigation (modules/native-direction/ios). Absent (Android, an older
// build without the module): nothing to do.
const native = Platform.OS === 'ios' ? requireOptionalNativeModule<{ setDirection(rtl: boolean): Promise<void> }>('NativeDirection') : null;

export function setNativeDirection(rtl: boolean): Promise<void> {
  return native ? native.setDirection(rtl) : Promise.resolve();
}
