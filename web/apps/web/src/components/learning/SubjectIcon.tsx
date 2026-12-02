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
import { useSubjects } from '@edu-ai/core/api/subjects';
import { subjectIconName, type SubjectIconName } from '@edu-ai/core/lib/subjectIcon';
import { useSubjectInfo } from '../h/useSubjectInfo';
import { useDocumentLang } from '../../lib/useDocumentLang';
import { cn } from '../../lib/utils';

// The icons by the names core gives (lib/subjectIcon: listSubjects' name,
// else by the key), Lucide's own, imported one by one.
const ICONS: Record<SubjectIconName, LucideIcon> = {
  'book-open': BookOpen, languages: Languages, sigma: Sigma, 'flask-conical': FlaskConical, laptop: Laptop,
  'drafting-compass': DraftingCompass, users: Users, landmark: Landmark, 'moon-star': MoonStar, palette: Palette,
  'briefcase-business': BriefcaseBusiness, scale: Scale, 'heart-pulse': HeartPulse, dumbbell: Dumbbell, house: House,
  sprout: Sprout, wrench: Wrench, 'concierge-bell': ConciergeBell, shapes: Shapes, atom: Atom, dna: Dna, globe: Globe,
  music: Music, brain: Brain, 'book-a': BookA, 'book-marked': BookMarked,
};

// The subject's icon in its ink on its tint (look H; the phone's the same),
// a rounded square. `size`: its side in px (the icon about half). `onTint`:
// on the subject's own tint (its page's header): on the surface instead.
export function SubjectIcon({ subjectKey, size = 40, className, style, onTint = false }: { subjectKey: string; size?: number; className?: string; style?: React.CSSProperties; onTint?: boolean }) {
  const subjects = useSubjects();
  const lang = useDocumentLang();
  const tint = useSubjectInfo(lang).tint(subjectKey);
  const Icon = ICONS[subjectIconName(subjects, subjectKey)];
  const icon = Math.round(size * 0.5);
  return (
    <span
      aria-hidden="true"
      className={cn('flex shrink-0 items-center justify-center rounded-xl', onTint && 'bg-surface', className)}
      style={{ width: size, height: size, color: tint.ink, background: onTint ? undefined : tint.fill, ...style }}
    >
      <Icon style={{ width: icon, height: icon }} strokeWidth={2} />
    </span>
  );
}
