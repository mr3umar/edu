// Android's scroll indicators in a neutral grey that reads on the app's
// light and dark pages alike (docs/mobile.md, Theme): Android takes their
// colour from its own day / night theme, which follows the device, so with
// the app dark on a light device they were light. A rounded thumb, set as
// the theme's android:scrollbarThumbVertical / Horizontal: by day the
// tokens' muted grey half see-through; at night (drawable-night, picked with
// the app dark) white at 18%, darker on the dark page (the day's grey read
// too light there).
const fs = require('fs');
const path = require('path');
const { AndroidConfig, withAndroidStyles, withDangerousMod } = require('expo/config-plugins');

const DRAWABLE = 'scrollbar_thumb';
const thumb = color => `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
  <solid android:color="${color}" />
  <corners android:radius="2dp" />
  <size android:width="4dp" />
</shape>
`;
const DAY = '#8C868B98';
const NIGHT = '#2EFFFFFF';

module.exports = function withScrollbarThumb(config) {
  config = withDangerousMod(config, [
    'android',
    async cfg => {
      for (const [folder, color] of [['drawable', DAY], ['drawable-night', NIGHT]]) {
        const dir = path.join(cfg.modRequest.platformProjectRoot, 'app/src/main/res', folder);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, `${DRAWABLE}.xml`), thumb(color));
      }
      return cfg;
    },
  ]);
  return withAndroidStyles(config, cfg => {
    const parent = AndroidConfig.Styles.getAppThemeGroup();
    for (const name of ['android:scrollbarThumbVertical', 'android:scrollbarThumbHorizontal']) {
      cfg.modResults = AndroidConfig.Styles.assignStylesValue(cfg.modResults, { add: true, parent, name, value: `@drawable/${DRAWABLE}` });
    }
    return cfg;
  });
};
