import { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSailor } from '../../lib/appStyle';
import { useSailorColors } from '../../lib/theme';
import { SvgLayer } from '../ui/svg-layer';

// The kids' theme's sky pages (the web's .sailor-sky-page: the book page, the practices page): the sky's tint from the
// very top, behind the bar, fading into the page's background. The bar takes the sky's colour (`useSkyHeader`); the
// page draws the rest of the fade (`SkyTop`, first in its scroll content: the sky until the content's top, gone ~200
// lower; wide past the page's padding).
export function useSkyHeader() {
  const sailor = useSailor(), sky = useSailorColors().sky;
  return sailor ? { headerStyle: { backgroundColor: sky }, headerLargeStyle: { backgroundColor: sky } } : undefined;
}

export function SkyTop() {
  const sailor = useSailor(), sky = useSailorColors().sky;
  if (!sailor) return null;
  return (
    <SvgLayer place={{ top: -300, left: -400, right: -400, bottom: undefined, height: 500 }}>
      <Defs><LinearGradient id="skyTop" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={sky} /><Stop offset="0.6" stopColor={sky} /><Stop offset="1" stopColor={sky} stopOpacity={0} /></LinearGradient></Defs>
      <Rect width="100%" height="100%" fill="url(#skyTop)" />
    </SvgLayer>
  );
}
