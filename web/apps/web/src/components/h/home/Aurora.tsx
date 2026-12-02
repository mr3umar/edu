import { useScheme } from '../useScheme';

// Look H's aurora, reserved for the companion (design-system.md: behind its
// banner): two soft blobs, teal and violet (half in dark), in the box's top
// start corner, behind its content (the phone's ui/aurora).
export function Aurora() {
  const k = useScheme() === 'dark' ? 0.5 : 1;
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0"
      style={{
        backgroundImage: [
          `radial-gradient(200px 150px at 12% -5%, rgba(96,225,210,${0.26 * k}), transparent 70%)`,
          `radial-gradient(200px 150px at 45% 0%, rgba(168,150,255,${0.28 * k}), transparent 70%)`,
        ].join(', '),
      }}
    />
  );
}
