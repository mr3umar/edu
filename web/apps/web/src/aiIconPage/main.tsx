import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import AiCharacter, { type CharacterControl } from '../components/AiCharacter';
import { requestAiBlink } from '@edu-ai/core/lib/aiBlink';
import { markThinkingStarted } from '@edu-ai/core/lib/aiThinking';
import { setMicLevel, setTutorLevelSource } from '@edu-ai/core/lib/voiceLevel';
import type { AiAgentStatus } from '../types/book';

// The AI icon as a page of its own, for the mobile app's web view (built into
// one HTML string by apps/mobile/scripts/build-web-pages.mjs): the web's
// AiCharacter, exactly, in the panel's own containers (.panel, .ai-control,
// .ai-core) so its glow, badge and collapsed size apply. The app sets it with
// `setIcon({ status, control, rtl, theme, alone, size, resting })`, feeds the voices'
// levels (`setLevels({ mic, tutor })`), and says when a new question starts
// (`markThinking()`, its thinking gesture) or to blink (`blink()`).
type Icon = {
  status: AiAgentStatus | 'offline';
  control?: CharacterControl;
  rtl: boolean;
  theme: 'light' | 'dark';
  // Alone over the page (the panel collapsed to the icon): bigger, deeper.
  alone: boolean;
  // Alone at another size than the corner's 64 (the home banner's): the
  // same look, scaled.
  size?: number;
  // Eyes closed while the learner practises alone (AiCharacter's `resting`).
  resting?: boolean;
};

declare global {
  interface Window {
    setIcon?: (icon: Icon) => void;
    // A setting that came before the icon was drawn, taken as it is.
    pendingIcon?: Icon;
    setLevels?: (levels: { mic: number; tutor: number }) => void;
    markThinking?: () => void;
    blink?: () => void;
    ReactNativeWebView?: { postMessage: (message: string) => void };
  }
}

let tutor = 0;
setTutorLevelSource(() => tutor);
window.setLevels = levels => {
  setMicLevel(levels.mic);
  tutor = levels.tutor;
};
window.markThinking = markThinkingStarted;
window.blink = requestAiBlink;

// Until the icon is drawn, a setting is kept for it.
window.setIcon = next => {
  window.pendingIcon = next;
};

function Page() {
  const [icon, setIcon] = useState<Icon>(() => window.pendingIcon ?? { status: 'ready', rtl: true, theme: 'light', alone: false });
  // Drawn: settings go straight to it, and the app is told it's ready (only
  // now: told earlier, its first setting came before this and was lost).
  useEffect(() => {
    window.setIcon = next => {
      document.documentElement.dataset.theme = next.theme;
      setIcon(next);
    };
    if (window.pendingIcon) document.documentElement.dataset.theme = window.pendingIcon.theme;
    window.ReactNativeWebView?.postMessage('ready');
  }, []);
  // The corner's sizes (64, its character 58), scaled to `size`.
  const sized = icon.alone && icon.size
    ? `.panel.collapsed .ai-control { width: ${icon.size}px; height: ${icon.size}px; }
       .panel.collapsed .ai-core, .panel.collapsed .ai-meter { width: ${Math.round((icon.size * 58) / 64)}px; height: ${Math.round((icon.size * 58) / 64)}px; }`
    : '';
  return (
    <div className={`panel ${icon.alone ? 'collapsed' : ''}`}>
      {sized && <style>{sized}</style>}
      <div className={`ai-control ${icon.status}`}>
        <span className="ai-core character">
          <AiCharacter status={icon.status} control={icon.control} resting={icon.resting} rtl={icon.rtl} />
        </span>
      </div>
    </div>
  );
}

const style = document.createElement('style');
style.textContent = `
html, body, #root { margin: 0; height: 100%; background: transparent; overflow: hidden; }
#root { display: flex; align-items: center; justify-content: center; }
.panel { display: contents; }
.ai-control { position: relative; width: 52px; height: 52px; display: flex; align-items: center; justify-content: center; }
.panel.collapsed .ai-control { width: 64px; height: 64px; }
.ai-core { position: relative; z-index: 2; width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; }
.ai-control .ai-core.character { border-radius: 0; overflow: visible; }
`;
document.head.appendChild(style);
createRoot(document.getElementById('root')!).render(<Page />);
