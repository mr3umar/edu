import { textDirection } from '@edu-ai/core/lib/textDirection';
import { getAppLang } from '../../lib/appLanguage';
import { plainText } from '../../lib/itemLine';

// Text with no letters (a sign or a number: an option ">", the user's pick
// of it) runs in the app's direction, as on the board: in Arabic a
// right-to-left mark before it, so a lone < or > shows mirrored as the
// board's does (Android doesn't honour writingDirection, so the mark does it
// on both). With letters, as written.
export const inAppDirection = (text: string) => (!textDirection(text) && getAppLang() === 'ar' ? `‏${text}` : text);

// The direction for HTML (its maths fixed by it, see the web's htmlPage):
// its first letter's, else the app's, the same way.
export const htmlDirection = (html: string) => textDirection(plainText(html)) ?? (getAppLang() === 'ar' ? 'rtl' : 'ltr');
