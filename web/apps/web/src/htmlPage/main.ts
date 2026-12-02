import { inlineHtml } from '../lib/inlineHtml';
import { mathRtlHtml, overlinedTextHtml } from '../lib/mathRtl';

// HTML the phone can't draw by itself (MathML, simple drawings, overlined
// digits) as a page of its own, for the mobile app's web views (built into
// one HTML string by apps/mobile/scripts/build-web-pages.mjs), drawn by the
// web's own code as the web shows it: HTML cleaned by inlineHtml (an
// option, a user's message, an item's line or formula), or a companion's
// line through overlinedTextHtml (MathText), on a see-through page, in the
// app's fonts (Readex Pro; text in Arabic in the face of the pairing the
// user chose, `arabicText`, as the app's text: IBM Plex Sans Arabic one size
// up, or Noto Naskh Arabic). The app draws it with `renderHtml(props)`, is told
// it's ready by a 'ready' message, and is sent the content's size
// ('size:<width>,<height>', once the font is in) to fit the view to it.

type Props = {
  content: { html: string; keepLines?: boolean } | { text: string; rtl: boolean };
  color: string;
  fontSize: number;
  lineHeight: number;
  fontWeight?: number;
  align?: 'start' | 'center';
  dir?: 'rtl' | 'ltr' | 'auto';
  // Cut to this many lines (an item tile's 2).
  maxLines?: number;
  // As wide as the content, up to this (a chat bubble); else the view's width.
  fitWidth?: number;
  // The app's in Arabic: its text's face (core's arabicFontChoice; titles
  // aren't drawn here).
  arabicText?: 'plex' | 'naskh';
};

declare global {
  interface Window {
    renderHtml?: (props: Props) => void;
    ReactNativeWebView?: { postMessage: (message: string) => void };
  }
}

const font = document.createElement('link');
font.rel = 'stylesheet';
font.href = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600&family=Noto+Naskh+Arabic:wght@400;500;600&family=Readex+Pro:wght@400;500;600&display=swap';
document.head.appendChild(font);

// The web's rules for maths and drawings in a message (Panel.css,
// conv-history-html, pannel-message-option).
const style = document.createElement('style');
style.textContent = `
html, body { margin: 0; background: transparent; -webkit-text-size-adjust: 100%; }
#content { box-sizing: border-box; font-family: 'Readex Pro', ui-sans-serif, system-ui, sans-serif; overflow-wrap: anywhere; }
#content math { display: inline math; font-size: 1em; color: inherit; }
#content svg { display: inline-block; max-height: 1.6em; max-width: 100%; width: auto; vertical-align: middle; }
#content sup, #content sub { line-height: 0; }
#content.clamp { display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden; }
#content.fit { display: inline-block; }
`;
document.head.appendChild(style);

const box = document.createElement('div');
box.id = 'content';
document.body.appendChild(box);

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Its size straight away, and again as the font comes (swapped in: blocked,
// text stayed invisible while the font loaded, up to 3s, and options showed
// as empty boxes).
const post = () => {
  const rect = box.getBoundingClientRect();
  window.ReactNativeWebView?.postMessage(`size:${Math.ceil(rect.width)},${Math.ceil(rect.height)}`);
};
new ResizeObserver(post).observe(box);
void document.fonts.ready.then(post);
// Drawn: once its fonts are in and two frames have painted it, 'drawn' (the
// app shows it only then, its plain text until: shown at its size, it
// could still be blank for a frame, and the line flickered).
// (A timer too: a web view the app holds almost unseen may get no frames.)
let drawnFor = 0;
const postDrawn = () => {
  const mine = ++drawnFor;
  let sent = false;
  const send = () => {
    if (sent || mine !== drawnFor) return;
    sent = true;
    window.ReactNativeWebView?.postMessage('drawn');
  };
  void document.fonts.ready.then(() => {
    requestAnimationFrame(() => requestAnimationFrame(send));
    setTimeout(send, 80);
  });
};

window.renderHtml = props => {
  const { content } = props;
  box.innerHTML =
    'html' in content
      // Right to left (an Arabic line or option): its maths too, fixed as on
      // the board (the web's MathText).
      ? (props.dir === 'rtl' ? mathRtlHtml(inlineHtml(content.html, { keepLines: content.keepLines }), true) : inlineHtml(content.html, { keepLines: content.keepLines }))
      : (overlinedTextHtml(content.text, content.rtl) ?? escape(content.text));
  Object.assign(box.style, {
    color: props.color,
    // Arabic text in Plex one size up at every weight, as the app's own (its
    // glyphs 7% larger: AppBodyArabic, design-system.md Type); Naskh as it is.
    fontSize: `${props.arabicText === 'plex' ? props.fontSize * 1.07 : props.fontSize}px`,
    lineHeight: `${props.lineHeight}px`,
    fontWeight: String(props.fontWeight ?? 400),
    fontFamily:
      props.arabicText === 'plex'
        ? "'IBM Plex Sans Arabic', 'Readex Pro', ui-sans-serif, system-ui, sans-serif"
        : props.arabicText === 'naskh'
          ? "'Noto Naskh Arabic', 'Readex Pro', ui-sans-serif, system-ui, serif"
          : "'Readex Pro', ui-sans-serif, system-ui, sans-serif",
    textAlign: props.align ?? 'start',
    maxWidth: props.fitWidth ? `${props.fitWidth}px` : '',
    webkitLineClamp: props.maxLines ? String(props.maxLines) : '',
  });
  box.dir = props.dir ?? 'auto';
  box.className = [props.maxLines ? 'clamp' : '', props.fitWidth ? 'fit' : ''].filter(Boolean).join(' ');
  post();
  postDrawn();
};
window.ReactNativeWebView?.postMessage('ready');
