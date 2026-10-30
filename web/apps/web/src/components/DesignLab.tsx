import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { FlaskConical } from 'lucide-react';
import { resolveAppTheme, useAppTheme } from '../lib/appTheme';
import { panelStyle as panelStyleOption, usePanelStyle } from '../lib/panelStyle';
import { panelCollapse } from '../lib/panelCollapse';
import { panelPosition } from '../lib/panelPosition';
import { pageDim } from '../lib/pageDim';
import { tutorBubbles } from '../lib/tutorBubbles';
import { ACCENT_SWATCHES, accentColor } from '../lib/accentColor';
import { duoLead } from '../lib/duoLead';
import { convDividers } from '../lib/convDividers';
import { appFont } from '../lib/appFont';
import { iconPosition } from '../lib/iconPosition';
import { iconMorph } from '../lib/iconMorph';
import { playbackLayout } from '../lib/playbackLayout';
import { bulbDemo } from '../lib/bulbDemo';

const COPY = {
  ar: {
    panel: 'خلفية لوحة المعلّم',
    panelStyles: { glass: 'شفافة', frosted: 'شبه معتمة', solid: 'معتمة' },
    collapse: 'تصغير اللوحة إلى أيقونة',
    collapseValues: { off: 'إيقاف', on: 'تشغيل' },
    position: 'موضع اللوحة',
    positions: { floating: 'عائمة', sheet: 'ملتصقة بالحافة' },
    pageDim: 'تخفيف سطوع الصفحة (الوضع الداكن)',
    pageDimValues: { off: 'إيقاف', on: 'تشغيل' },
    playback: 'أزرار التشغيل',
    playbackValues: { below: 'تحت السبورة', overlay: 'فوق السبورة' },
    designLab: 'مختبر التصميم',
    iconPos: 'موضع الأيقونة',
    iconPosValues: { corner: 'الزاوية', center: 'الوسط' },
    morph: 'حركة الأيقونة والشريط',
    morphValues: { current: 'الحالية', morph: 'تحوّل' },
    font: 'الخط',
    fonts: { noto: 'نوتو', readex: 'ريدكس', plex: 'بلكس', almarai: 'المراعي', 'readex-plex': 'ريدكس + بلكس' },
    dividers: 'فصل أقسام المحادثة',
    dividerValues: { off: 'بدون', scroll: 'عند التمرير', always: 'دائمًا', tint: 'تظليل' },
    accent: 'اللون الأساسي',
    accents: { teal: 'تركوازي', ocean: 'محيطي', azure: 'لازوردي', cobalt: 'كوبالتي', blue: 'أزرق', indigo: 'نيلي', violet: 'بنفسجي', duo: 'ثنائي' },
    duoLead: 'اللون الرئيسي في الثنائي',
    duoLeads: { violet: 'بنفسجي', indigo: 'نيلي', teal: 'تركوازي' },
    bubbles: 'فقاعات المعلّم (الوضع الداكن)',
    bubbleValues: { white: 'بيضاء', dark: 'داكنة' },
    bulbDemo: 'عرض المصباح (كل ١٠ ثوانٍ)',
    bulbDemoValues: { off: 'إيقاف', on: 'تشغيل' },
  },
  en: {
    panel: 'Tutor panel',
    panelStyles: { glass: 'Glass', frosted: 'Frosted', solid: 'Solid' },
    collapse: 'Collapse panel to icon',
    collapseValues: { off: 'Off', on: 'On' },
    position: 'Panel position',
    positions: { floating: 'Floating', sheet: 'Sheet' },
    pageDim: 'Dim pages (dark mode)',
    pageDimValues: { off: 'Off', on: 'On' },
    playback: 'Playback buttons',
    playbackValues: { below: 'Under the board', overlay: 'Over the board' },
    designLab: 'Design lab',
    iconPos: 'Icon position',
    iconPosValues: { corner: 'Corner', center: 'Centre' },
    morph: 'Icon ↔ bar motion',
    morphValues: { current: 'Current', morph: 'Morph' },
    font: 'Font',
    fonts: { noto: 'Noto', readex: 'Readex', plex: 'Plex', almarai: 'Almarai', 'readex-plex': 'Readex + Plex' },
    dividers: 'Conversation sections',
    dividerValues: { off: 'Off', scroll: 'On scroll', always: 'Always', tint: 'Tint' },
    accent: 'Accent colour',
    accents: { teal: 'Teal', ocean: 'Ocean', azure: 'Azure', cobalt: 'Cobalt', blue: 'Blue', indigo: 'Indigo', violet: 'Violet', duo: 'AI duo' },
    duoLead: 'Duo leads with',
    duoLeads: { violet: 'Violet', indigo: 'Indigo', teal: 'Teal' },
    bubbles: 'Tutor bubbles (dark mode)',
    bubbleValues: { white: 'White', dark: 'Dark' },
    bulbDemo: 'Bulb demo (every 10s)',
    bulbDemoValues: { off: 'Off', on: 'On' },
  },
} as const;

const segmentClass =
  'flex min-h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md text-[12.5px] font-medium text-text-muted outline-none transition-colors data-[highlighted]:text-text data-[state=checked]:bg-surface data-[state=checked]:text-text data-[state=checked]:shadow-e1 data-[highlighted]:bg-surface/70';

// The Design lab: design choices on trial (see lib/trialOption), picked while
// we decide. Its button is the last in the page tools' bar (PageTools,
// development only); the lab opens as a menu beside the bar, towards the
// page (the bar is at the screen's inline-end side), as tall as the screen
// leaves it and scrolling within that. Picking keeps it open, so a change
// shows right away.
export default function DesignLab({ lang }: { lang: 'en' | 'ar' }) {
  const t = COPY[lang];
  const resolvedTheme = resolveAppTheme(useAppTheme());
  const panelStyle = usePanelStyle(resolvedTheme);
  const collapse = panelCollapse.use() ?? 'off';
  const position = panelPosition.use() ?? 'floating';
  const dim = pageDim.use() ?? 'off';
  const bubbles = tutorBubbles.use() ?? 'white';
  const accent = accentColor.use() ?? 'blue';
  const lead = duoLead.use() ?? 'violet';
  const dividers = convDividers.use() ?? 'off';
  const font = appFont.use() ?? 'noto';
  const iconPos = iconPosition.use() ?? 'corner';
  const morph = iconMorph.use() ?? 'current';
  const playback = playbackLayout.use() ?? 'below';
  const demo = bulbDemo.use() ?? 'off';

  return (
    <DropdownMenu.Root dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <DropdownMenu.Trigger asChild>
        <button className='page-tools-btn' aria-label={t.designLab} title={t.designLab}>
          <FlaskConical strokeWidth={1.8} aria-hidden='true' />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          // Towards the page: left of the bar in English, right in Arabic.
          side={lang === 'ar' ? 'right' : 'left'}
          align='center'
          sideOffset={10}
          collisionPadding={16}
          // Over the bar (z-index 105).
          className='profile-menu z-[110] max-h-[var(--radix-dropdown-menu-content-available-height)] w-[288px] max-w-[calc(100vw-32px)] overflow-y-auto overscroll-contain rounded-xl border border-border bg-surface p-1.5 shadow-e2'
        >
          <DropdownMenu.Label className='px-3 pb-1 pt-2 text-[13.5px] font-semibold text-text'>{t.designLab}</DropdownMenu.Label>
          <TrialRow label={t.font} value={font} values={appFont.values} labels={t.fonts} onChange={appFont.set} />
          <SwatchRow label={t.accent} value={accent} values={accentColor.values} labels={t.accents} swatches={ACCENT_SWATCHES} onChange={accentColor.set} />
          {accent === 'duo' && (
            <SwatchRow label={t.duoLead} value={lead} values={duoLead.values} labels={t.duoLeads} swatches={ACCENT_SWATCHES} onChange={duoLead.set} />
          )}
          <TrialRow label={t.panel} value={panelStyle} values={panelStyleOption.values} labels={t.panelStyles} onChange={panelStyleOption.set} />
          <TrialRow label={t.position} value={position} values={panelPosition.values} labels={t.positions} onChange={panelPosition.set} />
          <TrialRow label={t.collapse} value={collapse} values={panelCollapse.values} labels={t.collapseValues} onChange={panelCollapse.set} />
          {collapse === 'on' && (
            <TrialRow label={t.iconPos} value={iconPos} values={iconPosition.values} labels={t.iconPosValues} onChange={iconPosition.set} />
          )}
          {collapse === 'on' && (
            <TrialRow label={t.morph} value={morph} values={iconMorph.values} labels={t.morphValues} onChange={iconMorph.set} />
          )}
          <TrialRow label={t.playback} value={playback} values={playbackLayout.values} labels={t.playbackValues} onChange={playbackLayout.set} />
          <TrialRow label={t.dividers} value={dividers} values={convDividers.values} labels={t.dividerValues} onChange={convDividers.set} />
          <TrialRow label={t.bubbles} value={bubbles} values={tutorBubbles.values} labels={t.bubbleValues} onChange={tutorBubbles.set} />
          <TrialRow label={t.pageDim} value={dim} values={pageDim.values} labels={t.pageDimValues} onChange={pageDim.set} />
          {/* Not a design choice: shows the knowledge bulb lighting up. */}
          <TrialRow label={t.bulbDemo} value={demo} values={bulbDemo.values} labels={t.bulbDemoValues} onChange={bulbDemo.set} />
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

// One design choice on trial: its name, and its values as a segmented row
// (picking one keeps the menu open, so the change shows right away).
function TrialRow<T extends string>({ label, value, values, labels, onChange }: {
  label: string;
  value: T;
  values: readonly T[];
  labels: Record<T, string>;
  onChange: (value: T) => void;
}) {
  return (
    <>
      <DropdownMenu.Label className="px-3 pb-1.5 pt-2 text-[12px] font-medium text-text-faint">{label}</DropdownMenu.Label>
      <DropdownMenu.RadioGroup
        value={value}
        onValueChange={next => onChange(next as T)}
        className="mx-1.5 mb-1 flex gap-1 rounded-lg bg-surface-2 p-1"
      >
        {values.map(option => (
          <DropdownMenu.RadioItem key={option} value={option} onSelect={event => event.preventDefault()} className={segmentClass}>
            {labels[option]}
          </DropdownMenu.RadioItem>
        ))}
      </DropdownMenu.RadioGroup>
    </>
  );
}

// A colour choice on trial: round swatches (each named for screen readers and
// on hover), the chosen one ringed and named beside the row's label.
function SwatchRow<T extends string>({ label, value, values, labels, swatches, onChange }: {
  label: string;
  value: T;
  values: readonly T[];
  labels: Record<T, string>;
  swatches: Partial<Record<string, string>>;
  onChange: (value: T) => void;
}) {
  return (
    <>
      <DropdownMenu.Label className="flex items-baseline justify-between gap-2 px-3 pb-1.5 pt-2 text-[12px] font-medium text-text-faint">
        {label}
        <span className="text-text-muted">{labels[value]}</span>
      </DropdownMenu.Label>
      <DropdownMenu.RadioGroup
        value={value}
        onValueChange={next => onChange(next as T)}
        className="mx-1.5 mb-1 flex flex-wrap gap-1.5 rounded-lg bg-surface-2 p-1.5"
      >
        {values.map(option => (
          <DropdownMenu.RadioItem
            key={option}
            value={option}
            aria-label={labels[option]}
            title={labels[option]}
            onSelect={event => event.preventDefault()}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full outline-none transition-shadow data-[state=checked]:ring-2 data-[state=checked]:ring-text data-[highlighted]:ring-2 data-[highlighted]:ring-border-strong data-[state=checked]:data-[highlighted]:ring-text"
          >
            <span className="h-6 w-6 rounded-full shadow-e1" style={{ background: swatches[option] }} />
          </DropdownMenu.RadioItem>
        ))}
      </DropdownMenu.RadioGroup>
    </>
  );
}
