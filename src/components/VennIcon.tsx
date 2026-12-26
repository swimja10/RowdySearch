import { useId } from "react";

type VennIconProps = {
  className?: string;
};

// Every number here is a position or size in the icon's drawing area, which is 48 wide and 32 tall
// (the viewBox below). cx and cy are a circle's middle, r is its radius.
const RIGHT_CIRCLE = { cx: 31, cy: 16, r: 12.5 };
// How far down the middle of each stripe is.
const STRIPE_MIDDLES = [8, 12, 16, 20, 24];

// Analytical Mode's icon: two overlapping circles, with stripes where they overlap.
// It's drawn in `currentColor`, so a Tailwind text color like text-orange-500 colors it.
// The left circle is filled and the right one is only a ring. Two SVG tools cut pieces out of the
// left circle: a <mask> hides whatever it paints black, and a <clipPath> keeps drawing inside a
// shape.
export function VennIcon({ className }: VennIconProps) {
  // Every icon on the page needs its own ids, or they'd share one mask.
  const id = useId();
  const maskId = `${id}-mask`;
  const overlapId = `${id}-overlap`;

  return (
    // width and height give it a size even if the stylesheet doesn't load (then it would shrink to
    // nothing, and the Analytical Mode button with it). The className's sizes override them.
    <svg viewBox="0 0 48 32" width="48" height="32" className={className} aria-hidden="true">
      <defs>
        <clipPath id={overlapId}>
          <circle {...RIGHT_CIRCLE} />
        </clipPath>
        <mask id={maskId}>
          <rect width="48" height="32" fill="white" />
          {/* A gap around the right circle's ring... (5.5 is its 2.5 width plus 1.5 on each
              side) */}
          <circle {...RIGHT_CIRCLE} fill="none" stroke="black" strokeWidth="5.5" />
          {/* ...and stripes, only where the two circles overlap. */}
          <g clipPath={`url(#${overlapId})`}>
            {STRIPE_MIDDLES.map((middle) => (
              <rect key={middle} x="0" y={middle - 1} width="48" height="2" fill="black" />
            ))}
          </g>
        </mask>
      </defs>
      <circle cx="16" cy="16" r="14" fill="currentColor" mask={`url(#${maskId})`} />
      <circle {...RIGHT_CIRCLE} fill="none" stroke="currentColor" strokeWidth="2.5" />
    </svg>
  );
}
