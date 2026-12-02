import { cn } from '../../lib/utils';

// "12/40" as the page reads it: the value first on the reading side (on the
// right in Arabic), the slash, then the total. Three pieces in a row, so the
// order follows the page's direction (digits and a slash alone would stay
// left to right whatever the language). `spaced`: a space round the slash
// (a large score). Screen readers get the words from the caller.
export function Fraction({ value, total, spaced = false, className, valueClass, totalClass }: {
  value: number | string;
  total: number | string;
  spaced?: boolean;
  className?: string;
  valueClass?: string;
  totalClass?: string;
}) {
  return (
    <span className={cn('inline-flex items-baseline tabular-nums', spaced && 'gap-[0.25em]', className)}>
      <span className={valueClass}>{value}</span>
      <span className={totalClass}>/</span>
      <span className={totalClass}>{total}</span>
    </span>
  );
}
