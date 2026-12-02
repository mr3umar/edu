import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { useAppScheme, useThemeColors } from '../../lib/theme';

// The kids' theme «البحّار»'s small drawings for practice (docs/kids-theme.md; the web's components/sailor/SeaMarks):
// the boat (where the learner is on a route) and the flag (its end). Drawn for right to left; mirrored in English by
// the caller.
export function Boat({ width = 30 }: { width?: number }) {
  const dark = useAppScheme() === 'dark';
  const [hull, sail, edge] = dark ? ['#A9784A', '#EEF1FA', '#7FD3F5'] : ['#C98F55', '#FFFFFF', '#5CC3EE'];
  return (
    <Svg width={width} height={Math.round(width * 0.87)} viewBox="0 0 30 26">
      <Path d="M16 2 V17 H5 Z" fill={sail} stroke={edge} strokeWidth={1.6} strokeLinejoin="round" />
      <Path d="M18 5 V17 H25 Z" fill={sail} stroke={edge} strokeWidth={1.6} strokeLinejoin="round" opacity={0.9} />
      <Path d="M16 2 L20 3.5 L16 5z" fill="#8E78FF" />
      <Path d="M2 18 H28 L24 24 H7 Z" fill={hull} />
    </Svg>
  );
}

export function Flag({ height = 22 }: { height?: number }) {
  const dark = useAppScheme() === 'dark', colors = useThemeColors();
  return (
    <Svg width={Math.round((height * 18) / 22)} height={height} viewBox="0 0 18 22">
      {/* The pennant flies toward the leading side (the user, 2026-11-25, the web's): drawn for Arabic, pointing
          right; a caller mirrors the mark in English, which turns it left — leading there too. */}
      <Path d="M3 3 V21" stroke={dark ? '#A9784A' : '#7A4E29'} strokeWidth={2.2} strokeLinecap="round" />
      <Path d="M3 3 L16 7 L3 11z" fill="#8E78FF" stroke={colors.surface} strokeWidth={1.6} strokeLinejoin="round" />
      <Circle cx={3} cy={2.5} r={1.8} fill="#FFC93D" />
    </Svg>
  );
}

// The companion's face, still (its live self is the AI icon): the sun's colours by day, the moon's by night.
export function CompanionFace({ size = 26 }: { size?: number }) {
  const dark = useAppScheme() === 'dark';
  const [centre, edge, face] = dark ? ['#ECEDF0', '#C9D0D8', '#1E3F7A'] : ['#FFE08A', '#F2BE45', '#7A4A12'];
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs><RadialGradient id="cf" cx="40%" cy="35%" r="70%"><Stop offset="0" stopColor={centre} /><Stop offset="1" stopColor={edge} /></RadialGradient></Defs>
      <Circle cx={32} cy={32} r={28} fill="url(#cf)" />
      <Circle cx={24} cy={30} r={3} fill={face} /><Circle cx={40} cy={30} r={3} fill={face} />
      <Path d="M24 39 Q32 45 40 39" stroke={face} strokeWidth={3} fill="none" strokeLinecap="round" />
    </Svg>
  );
}
