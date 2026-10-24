import {
  Atom,
  BookA,
  BookMarked,
  Brain,
  Dna,
  Dumbbell,
  FlaskConical,
  Globe,
  Landmark,
  Languages,
  Laptop,
  MoonStar,
  Music,
  Palette,
  Sigma,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { subjectColor } from '../../lib/learningLabels';
import { cn } from '../../lib/utils';

// An icon per subject key (as learningLabels names them); any other key the
// generic book.
const ICONS: Record<string, LucideIcon> = {
  math: Sigma,
  maths: Sigma,
  mathematics: Sigma,
  science: FlaskConical,
  physics: Atom,
  chemistry: FlaskConical,
  biology: Dna,
  arabic: BookA,
  english: BookA,
  languages: Languages,
  history: Landmark,
  geography: Globe,
  social: Users,
  islamic: MoonStar,
  computer: Laptop,
  art: Palette,
  music: Music,
  sport: Dumbbell,
  pe: Dumbbell,
  psychology: Brain,
};

// The subject's icon on a light tint of its colour (a rounded square).
// `size`: the square's side in px (the icon about half of it).
export function SubjectIcon({ subjectKey, size = 40, className }: { subjectKey: string; size?: number; className?: string }) {
  const Icon = ICONS[subjectKey.toLowerCase()] ?? BookMarked;
  const icon = Math.round(size * 0.5);
  return (
    <span
      aria-hidden="true"
      className={cn('flex shrink-0 items-center justify-center rounded-md text-text', className)}
      style={{ width: size, height: size, background: `color-mix(in oklch, ${subjectColor(subjectKey)} 22%, transparent)` }}
    >
      <Icon style={{ width: icon, height: icon }} strokeWidth={2} />
    </span>
  );
}
