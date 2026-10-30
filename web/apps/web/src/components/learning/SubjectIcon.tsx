import {
  Atom,
  BookA,
  BookMarked,
  BookOpen,
  Brain,
  BriefcaseBusiness,
  ConciergeBell,
  Dna,
  DraftingCompass,
  Dumbbell,
  FlaskConical,
  Globe,
  HeartPulse,
  House,
  Landmark,
  Languages,
  Laptop,
  MoonStar,
  Music,
  Palette,
  Scale,
  Shapes,
  Sigma,
  Sprout,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { subjectOf, useSubjects } from '@edu-ai/core/api/subjects';
import { subjectColor } from '../../lib/learningLabels';
import { cn } from '../../lib/utils';

// The icons listSubjects names (Lucide's names), imported one by one rather
// than all of Lucide; a name not here falls back to the key's icon below.
const NAMED: Record<string, LucideIcon> = {
  'book-open': BookOpen,
  languages: Languages,
  sigma: Sigma,
  'flask-conical': FlaskConical,
  laptop: Laptop,
  'drafting-compass': DraftingCompass,
  users: Users,
  landmark: Landmark,
  'moon-star': MoonStar,
  palette: Palette,
  'briefcase-business': BriefcaseBusiness,
  scale: Scale,
  'heart-pulse': HeartPulse,
  dumbbell: Dumbbell,
  house: House,
  sprout: Sprout,
  wrench: Wrench,
  'concierge-bell': ConciergeBell,
  shapes: Shapes,
  atom: Atom,
  dna: Dna,
  globe: Globe,
  music: Music,
  brain: Brain,
  'book-a': BookA,
};

// For a subject listSubjects doesn't give an icon: one per key (as
// learningNames names them); any other key the generic book.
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
  const subjects = useSubjects();
  const named = subjectOf(subjects, subjectKey)?.icon;
  const Icon = (named && NAMED[named]) || ICONS[subjectKey.toLowerCase()] || BookMarked;
  const icon = Math.round(size * 0.5);
  return (
    <span
      aria-hidden="true"
      className={cn('flex shrink-0 items-center justify-center rounded-md text-text', className)}
      style={{ width: size, height: size, background: `color-mix(in oklch, ${subjectColor(subjectKey, subjects)} 22%, transparent)` }}
    >
      <Icon style={{ width: icon, height: icon }} strokeWidth={2} />
    </span>
  );
}
