// Picking an image to send the companion (the panel's «+»): a photo taken
// now, or one from the device's photos (expo-image-picker). Loaded only when
// asked for: an app built before the package was added would crash on
// importing it (rebuild the app, docs/mobile.md).
export type PickedImage = { uri: string; name: string; type: string };

export async function pickImage(source: 'camera' | 'library'): Promise<PickedImage | 'denied' | 'unavailable' | undefined> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  let picker: typeof import('expo-image-picker');
  try {
    picker = require('expo-image-picker');
  } catch {
    return 'unavailable';
  }
  const permission = source === 'camera' ? await picker.requestCameraPermissionsAsync() : await picker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return 'denied';
  const options = { mediaTypes: ['images'] as ['images'], quality: 0.8 };
  const result = source === 'camera' ? await picker.launchCameraAsync(options) : await picker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets?.[0]) return undefined;
  const asset = result.assets[0];
  const type = asset.mimeType ?? 'image/jpeg';
  return { uri: asset.uri, name: asset.fileName ?? `image.${type.split('/')[1] ?? 'jpg'}`, type };
}
