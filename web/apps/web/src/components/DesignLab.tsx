import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { FlaskConical } from 'lucide-react';
import { bulbDemo } from '../lib/bulbDemo';
import { mapLab } from '../lib/mapLab';
import { optionsPlace } from '../lib/optionsPlace';
import { playbackLayout } from '../lib/playbackLayout';
import { readerContents } from '../lib/readerContents';
import { topicLink } from '../lib/topicLink';
import { aiIconWhite } from '../lib/aiIconWhite';
import { aiStatusPreview } from '../lib/aiStatusPreview';
import { searchScores } from '../lib/searchScores';
import { companionDeck } from '../lib/companionDeck';
import { deckOverSheet } from '../lib/deckOverSheet';
import { panelLayout } from '../lib/panelLayout';
import { pagePartsLook } from '../lib/pagePartsLook';
import { chatBoardPlace } from '../lib/chatBoardPlace';
import { sceneStyle, sceneWay } from '../lib/sceneStyle';
import { sailorV2Cards, sailorV2Hero, sailorV2Plan } from '../lib/sailorV2Archive';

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
    options: 'خيارات الإجابة',
    optionsValues: { bubble: 'فقاعة فوق الأيقونة', board: 'على السبورة' },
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
    mapLab: 'نموذج بيانات الخريطة التجريبية',
    mapLabValues: { off: 'مخفي', on: 'ظاهر' },
    bulbDemoValues: { off: 'إيقاف', on: 'تشغيل' },
    contents: 'فهرس القارئ',
    contentsValues: { list: 'قائمة الأقسام', contents: 'المحتوى والمعلومات' },
    topicLink: 'روابط المواضيع',
    topicLinkValues: { page: 'صفحة الموضوع', reader: 'القارئ + المعلومات' },
    aiWhite: 'خلفية أيقونة الرفيق',
    deck: 'أيقونات الرفيق المصغّرة',
    deckValues: { on: 'منصّة', off: 'الزاوية' },
    deckSheet: 'الأيقونات فوق اللوحة المثبّتة',
    deckSheetValues: { pill: 'الكبسولة', bar: 'لوحة قصيرة' },
    layout: 'ترتيب اللوحة (مع المنصّة)',
    layoutValues: { bar: 'الشريط', compact: 'مدمج' },
    scores: 'درجات نتائج البحث',
    scoresValues: { off: 'مخفية', on: 'ظاهرة' },
    partsLook: 'أجزاء الصفحة',
    chatBoard: 'سبورة الخطوة في المحادثة',
    chatBoardValues: { beside: 'بجانب النص', above: 'فوق النص (مثبّتة)' },
    scene: 'منظر الترويسة (البحّار)',
    sceneValues: { current: 'الحالي', joy: 'المرح', shore: 'الشاطئ', minimal: 'الأقل', sunk: 'الشمس خلف الرأس' },
    v2Hero: 'ترويسة البحّار ٢',
    v2HeroValues: { n: 'N', painted: 'المرسومة (أرشيف)' },
    v2Plan: 'صفحة الخطة (البحّار ٢)',
    v2Cards: 'بطاقات الخطط (البحّار ٢)',
    sceneWay: 'ألوان المنظر',
    sceneWayValues: { asis: 'كما رُسم', sailor: 'البحّار', sunset: 'غروب دافئ', night: 'ليل' },
    partsLookValues: { glare: 'لمعة ورفع', markers: 'نجوم' },
    aiStates: 'حالات أيقونة الرفيق',
    aiStatesValues: { live: 'الفعلية', ready: 'جاهز', listening: 'يستمع', thinking: 'يفكر', speaking: 'يتحدث', paused: 'متوقف', offline: 'غير متصل', resting: 'يستريح' },
    aiWhiteValues: { auto: 'تلقائي', off: 'داكنة', on: 'بيضاء', tint: 'بنفسجي هادئ', fill: 'بنفسجي', surface: 'رمادي', live: 'فيروزي' },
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
    options: 'Answer options',
    optionsValues: { bubble: 'Bubble over the icon', board: 'On the board' },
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
    mapLab: 'Map test form',
    mapLabValues: { off: 'Hidden', on: 'Shown' },
    bulbDemoValues: { off: 'Off', on: 'On' },
    contents: 'Reader contents',
    contentsValues: { list: 'Sections list', contents: 'Content & items' },
    topicLink: 'Topic links',
    topicLinkValues: { page: 'Topic page', reader: 'Reader + knowledge' },
    aiWhite: 'Companion icon tile',
    deck: 'Collapsed companion icons',
    deckValues: { on: 'Deck', off: 'Corner' },
    deckSheet: 'Deck over the docked sheet',
    deckSheetValues: { pill: 'Pill', bar: 'Short panel' },
    layout: 'Panel layout (with the deck)',
    layoutValues: { bar: 'Bar', compact: 'Compact' },
    scores: 'Search scores',
    scoresValues: { off: 'Hidden', on: 'Shown' },
    partsLook: 'Page parts',
    chatBoard: 'Chat boards',
    chatBoardValues: { beside: 'Beside the text', above: 'Above (sticky)' },
    scene: 'Header scene (Sailor)',
    sceneValues: { current: 'As built', joy: 'Playful', shore: 'Shore', minimal: 'Minimal', sunk: 'Sun behind the headland' },
    v2Hero: 'Sailor 2 home hero',
    v2HeroValues: { n: 'N', painted: 'Painted (archived)' },
    v2Plan: 'Sailor 2 plan page',
    v2Cards: 'Sailor 2 plan cards',
    sceneWay: 'Scene colours',
    sceneWayValues: { asis: 'As drawn', sailor: 'Sailor', sunset: 'Warm sunset', night: 'Night' },
    partsLookValues: { glare: 'Glare + lift', markers: 'Sparkles' },
    aiStates: 'Companion icon states',
    aiStatesValues: { live: 'Live', ready: 'Ready', listening: 'Listening', thinking: 'Thinking', speaking: 'Speaking', paused: 'Paused', offline: 'Offline', resting: 'Resting' },
    aiWhiteValues: { auto: 'Auto', off: 'Dark', on: 'White', tint: 'Accent tint', fill: 'Accent fill', surface: 'Surface', live: 'Live tint' },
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
  const demo = bulbDemo.use() ?? 'off';
  const mapTest = mapLab.use() ?? 'off';
  const playback = playbackLayout.use() ?? 'below';
  const options = optionsPlace.use() ?? 'bubble';
  const contents = readerContents.use() ?? 'list';
  const topicMode = topicLink.use() ?? 'reader';
  const aiWhite = aiIconWhite.use() ?? 'auto';
  const aiStates = aiStatusPreview.use() ?? 'live';
  const scores = searchScores.use() ?? 'off';
  const deck = companionDeck.use() ?? 'on';
  const deckSheet = deckOverSheet.use() ?? 'bar';
  const layout = panelLayout.use() ?? 'compact';
  const partsLook = pagePartsLook.use() ?? 'glare';
  const chatBoard = chatBoardPlace.use() ?? 'above';
  const scene = sceneStyle.use() ?? 'current';
  const way = sceneWay.use() ?? 'sailor';
  const v2Hero = sailorV2Hero.use() ?? 'n';
  const v2Plan = sailorV2Plan.use() ?? 'n';
  const v2Cards = sailorV2Cards.use() ?? 'n';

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
          {/* The panel's and accent's choices are decided (look H, 2026-10-30): no longer here. */}
          <TrialRow label={t.partsLook} value={partsLook} values={pagePartsLook.values} labels={t.partsLookValues} onChange={pagePartsLook.set} />
          <TrialRow label={t.deck} value={deck} values={companionDeck.values} labels={t.deckValues} onChange={companionDeck.set} />
          {deck === 'on' && <TrialRow label={t.deckSheet} value={deckSheet} values={deckOverSheet.values} labels={t.deckSheetValues} onChange={deckOverSheet.set} />}
          <TrialRow label={t.layout} value={layout} values={panelLayout.values} labels={t.layoutValues} onChange={panelLayout.set} />
          <TrialRow label={t.chatBoard} value={chatBoard} values={chatBoardPlace.values} labels={t.chatBoardValues} onChange={chatBoardPlace.set} />
          <TrialRow label={t.scene} value={scene} values={sceneStyle.values} labels={t.sceneValues} onChange={sceneStyle.set} />
          {/* The colourways belong to the pared-back scenes; «الشاطئ» has its own day and night. */}
          {(scene === 'minimal' || scene === 'sunk') && (
            <TrialRow label={t.sceneWay} value={way} values={sceneWay.values} labels={t.sceneWayValues} onChange={sceneWay.set} />
          )}
          <TrialRow label={t.v2Hero} value={v2Hero} values={sailorV2Hero.values} labels={t.v2HeroValues} onChange={sailorV2Hero.set} />
          <TrialRow label={t.v2Plan} value={v2Plan} values={sailorV2Plan.values} labels={t.v2HeroValues} onChange={sailorV2Plan.set} />
          <TrialRow label={t.v2Cards} value={v2Cards} values={sailorV2Cards.values} labels={t.v2HeroValues} onChange={sailorV2Cards.set} />
          <TrialRow label={t.playback} value={playback} values={playbackLayout.values} labels={t.playbackValues} onChange={playbackLayout.set} />
          <TrialRow label={t.options} value={options} values={optionsPlace.values} labels={t.optionsValues} onChange={optionsPlace.set} />
          <TrialRow label={t.contents} value={contents} values={readerContents.values} labels={t.contentsValues} onChange={readerContents.set} />
          <TrialRow label={t.scores} value={scores} values={searchScores.values} labels={t.scoresValues} onChange={searchScores.set} />
          <TrialRow label={t.aiStates} value={aiStates} values={aiStatusPreview.values} labels={t.aiStatesValues} onChange={aiStatusPreview.set} />
          <TrialRow label={t.aiWhite} value={aiWhite} values={aiIconWhite.values} labels={t.aiWhiteValues} onChange={aiIconWhite.set} />
          <TrialRow label={t.topicLink} value={topicMode} values={topicLink.values} labels={t.topicLinkValues} onChange={topicLink.set} />
          {/* Not a design choice: shows the knowledge bulb lighting up. */}
          <TrialRow label={t.bulbDemo} value={demo} values={bulbDemo.values} labels={t.bulbDemoValues} onChange={bulbDemo.set} />
          {/* Not a design choice: shows or hides the map's test form (its own view over the 3D map, components/sailor/map3d/MapLab); shown, the map draws the route made in it. */}
          <TrialRow label={t.mapLab} value={mapTest} values={mapLab.values} labels={t.mapLabValues} onChange={mapLab.set} />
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
        className="mx-1.5 mb-1 flex flex-wrap gap-1 rounded-lg bg-surface-2 p-1"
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

