import Svg, { Circle, Path, Rect } from 'react-native-svg';

// The companion panel's icons, as drawn in look H's mocks (HPanelBar,
// HPanelConv): 24-unit strokes, 2.1 wide, round ends.
type IconProps = { color: string; size?: number };
const stroke = (color: string) => ({ fill: 'none', stroke: color, strokeWidth: 2.1, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const });

export function ChatIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z" {...stroke(color)} />
    </Svg>
  );
}

export function BoardIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={3} y={4} width={18} height={13} rx={2} {...stroke(color)} />
      <Path d="M7 13c2-3 4 1 6-2s3-1 4-2" {...stroke(color)} />
      <Path d="M9 21l3-4 3 4" {...stroke(color)} />
    </Svg>
  );
}

export function MicIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={9} y={3} width={6} height={11} rx={3} {...stroke(color)} />
      <Path d="M5 11a7 7 0 0 0 14 0" {...stroke(color)} />
      <Path d="M12 18v3" {...stroke(color)} />
    </Svg>
  );
}

export function SpeakerIcon({ color, size = 20, muted = false }: IconProps & { muted?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 9v6h4l5 4V5L8 9z" {...stroke(color)} />
      {muted ? <Path d="m17 9 4 6M21 9l-4 6" {...stroke(color)} /> : <Path d="M16.5 8.5a5 5 0 0 1 0 7" {...stroke(color)} />}
    </Svg>
  );
}

export function StopIcon({ color, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={6} y={6} width={12} height={12} rx={2.5} fill={color} />
    </Svg>
  );
}

// Points the way back in the reading direction: in Arabic, to the right.
export function BackIcon({ color, size = 20, rtl }: IconProps & { rtl: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={rtl ? 'm9 6 6 6-6 6' : 'm15 6-6 6 6 6'} {...stroke(color)} />
    </Svg>
  );
}

// Sending, pointing the way the text goes.
export function SendIcon({ color, size = 18, rtl }: IconProps & { rtl: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={rtl ? { transform: [{ scaleX: -1 }] } : undefined}>
      <Path d="M5 12h14M13 6l6 6-6 6" {...stroke(color)} />
    </Svg>
  );
}

export function CloseIcon({ color, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M6 6l12 12M18 6 6 18" {...stroke(color)} />
    </Svg>
  );
}

export function PlayIcon({ color, size = 12 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M8 5.6c0-1 1.1-1.6 2-1.1l9.2 6.1c.8.5.8 1.7 0 2.2L10 18.9c-.9.5-2-.1-2-1.1z" fill={color} />
    </Svg>
  );
}

export function DotIcon({ color, size = 8 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 8 8">
      <Circle cx={4} cy={4} r={4} fill={color} />
    </Svg>
  );
}

// A part's marker and its menu's actions (the web's sparkle).
export function SparkleIcon({ color, size = 14 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 3.5c.5 3.9 2.6 6 6.5 6.5-3.9.5-6 2.6-6.5 6.5-.5-3.9-2.6-6-6.5-6.5 3.9-.5 6-2.6 6.5-6.5z" fill={color} />
      <Path d="M18.5 15.5c.2 1.4.9 2.1 2.3 2.3-1.4.2-2.1.9-2.3 2.3-.2-1.4-.9-2.1-2.3-2.3 1.4-.2 2.1-.9 2.3-2.3z" fill={color} />
    </Svg>
  );
}

export function MoreIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={5.5} cy={12} r={1.7} fill={color} />
      <Circle cx={12} cy={12} r={1.7} fill={color} />
      <Circle cx={18.5} cy={12} r={1.7} fill={color} />
    </Svg>
  );
}

export function CheckIcon({ color, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="m5 12.5 4.5 4.5L19 7.5" {...stroke(color)} />
    </Svg>
  );
}


export function PauseIcon({ color, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={6.5} y={5} width={4} height={14} rx={1.5} fill={color} />
      <Rect x={13.5} y={5} width={4} height={14} rx={1.5} fill={color} />
    </Svg>
  );
}

// The speed button's gauge (HPanelBar).
export function SpeedIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 16a8 8 0 1 1 16 0" {...stroke(color)} />
      <Path d="m12 16 4-5" {...stroke(color)} />
    </Svg>
  );
}

export function PlusIcon({ color, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 5v14M5 12h14" {...stroke(color)} />
    </Svg>
  );
}

// lucide's RotateCcw and RotateCw: the web's Previous and Next over the board.
export function RotateBackIcon({ color, size = 19 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" {...stroke(color)} strokeWidth={2.25} />
      <Path d="M3 3v5h5" {...stroke(color)} strokeWidth={2.25} />
    </Svg>
  );
}
export function RotateForwardIcon({ color, size = 19 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" {...stroke(color)} strokeWidth={2.25} />
      <Path d="M21 3v5h-5" {...stroke(color)} strokeWidth={2.25} />
    </Svg>
  );
}
// lucide's Play and Pause (the web's board buttons).
export function LucidePlayIcon({ color, size = 26 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M6 3l14 9-14 9V3z" fill={color} stroke={color} strokeWidth={2.25} strokeLinejoin="round" />
    </Svg>
  );
}
// lucide's Camera and Image (the web's attach menu).
export function CameraIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" {...stroke(color)} strokeWidth={2} />
      <Circle cx={12} cy={13} r={3} {...stroke(color)} strokeWidth={2} />
    </Svg>
  );
}
export function ImageIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={3} y={3} width={18} height={18} rx={2} {...stroke(color)} strokeWidth={2} />
      <Circle cx={9} cy={9} r={2} {...stroke(color)} strokeWidth={2} />
      <Path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" {...stroke(color)} strokeWidth={2} />
    </Svg>
  );
}

// lucide's BookOpen (the web's "Go to the page").
export function BookOpenIcon({ color, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 7v14" {...stroke(color)} strokeWidth={2} />
      <Path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" {...stroke(color)} strokeWidth={2} />
    </Svg>
  );
}

// A task that failed (lucide's TriangleAlert).
export function AlertIcon({ color, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" {...stroke(color)} />
      <Path d="M12 9v4M12 17h.01" {...stroke(color)} />
    </Svg>
  );
}

// The plan sheets' icons (lucide's: Hourglass, CalendarRange, Gauge, Pencil,
// Trash2, ChevronDown, Minus).
export function HourglassIcon({ color, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M5 22h14M5 2h14M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2" {...stroke(color)} />
    </Svg>
  );
}
export function CalendarIcon({ color, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={3} y={4} width={18} height={18} rx={2} {...stroke(color)} />
      <Path d="M16 2v4M3 10h18M8 2v4M17 14h-6M13 18H7M7 14h.01M17 18h.01" {...stroke(color)} />
    </Svg>
  );
}
export function GaugeIcon({ color, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="m12 14 4-4M3.34 19a10 10 0 1 1 17.32 0" {...stroke(color)} />
    </Svg>
  );
}
export function PencilIcon({ color, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497zM15 5l4 4" {...stroke(color)} />
    </Svg>
  );
}
export function TrashIcon({ color, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2M10 11v6M14 11v6" {...stroke(color)} />
    </Svg>
  );
}
export function ChevronDownIcon({ color, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="m6 9 6 6 6-6" {...stroke(color)} />
    </Svg>
  );
}
export function MinusIcon({ color, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M5 12h14" {...stroke(color)} />
    </Svg>
  );
}

// Change password (lucide's KeyRound).
export function KeyIcon({ color, size = 17 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z" {...stroke(color)} />
      <Circle cx={16.5} cy={7.5} r={0.5} fill={color} stroke={color} strokeWidth={2.1} />
    </Svg>
  );
}

// Practice's (docs/practice.md): the hint, the two kinds, moving a step.
export function LightbulbIcon({ color, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" {...stroke(color)} />
      <Path d="M9 18h6M10 22h4" {...stroke(color)} />
    </Svg>
  );
}

export function QuestionIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={10} {...stroke(color)} />
      <Path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01" {...stroke(color)} />
    </Svg>
  );
}

export function CardsIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" {...stroke(color)} />
      <Path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65M22 12.65l-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" {...stroke(color)} />
    </Svg>
  );
}

// Energy: a battery, part full.
export function BatteryIcon({ color, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={2} y={7} width={16} height={10} rx={2} {...stroke(color)} />
      <Path d="M22 11v2M6 11v2M10 11v2" {...stroke(color)} />
    </Svg>
  );
}

// A handle to drag by: two columns of three dots.
export function GripIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {[5, 12, 19].flatMap(y => [9, 15].map(x => <Circle key={`${x}-${y}`} cx={x} cy={y} r={1.6} fill={color} />))}
    </Svg>
  );
}

export function ChevronUpIcon({ color, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="m18 15-6-6-6 6" {...stroke(color)} />
    </Svg>
  );
}
