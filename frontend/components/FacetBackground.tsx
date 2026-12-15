/*
 * Low-poly "faceted" background: large angular shapes in several shades of the
 * brand's peach/orange, overlapping so each overlap reads as a new shade.
 * Purely decorative; it fills its positioned parent and never takes input.
 */

const SHAPES: { points: string; fill: string; opacity: number }[] = [
  { points: "-100,-60 640,-90 360,540",            fill: "#fb923c", opacity: 0.29 },
  { points: "420,-60 1000,110 650,660",            fill: "#fdba74", opacity: 0.46 },
  { points: "900,-100 1720,-60 1520,430 1100,300", fill: "#f97316", opacity: 0.2 },
  { points: "1240,240 1720,170 1720,920 1380,720", fill: "#fb923c", opacity: 0.32 },
  { points: "-100,440 430,370 270,1120 -100,1100", fill: "#fdba74", opacity: 0.52 },
  { points: "300,610 920,480 770,1120 210,1120",   fill: "#f97316", opacity: 0.17 },
  { points: "700,340 1260,420 1010,900",           fill: "#fed7aa", opacity: 0.7 },
  { points: "900,700 1520,610 1700,1120 850,1120", fill: "#fb923c", opacity: 0.26 },
  { points: "-60,180 240,120 120,430",             fill: "#ffffff", opacity: 0.51 },
  { points: "520,180 830,250 600,470",             fill: "#ffffff", opacity: 0.55 },
  { points: "1140,70 1420,140 1210,340",           fill: "#ffffff", opacity: 0.46 },
  { points: "1300,520 1560,470 1480,760",          fill: "#ffffff", opacity: 0.41 },
  { points: "420,820 700,760 560,1040",            fill: "#ffffff", opacity: 0.43 },
];

export default function FacetBackground({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={`absolute inset-0 w-full h-full pointer-events-none ${className}`}
      viewBox="0 0 1600 1000"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="facet-base" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff4ec" />
          <stop offset="100%" stopColor="#ffe3cc" />
        </linearGradient>
      </defs>
      <rect width="1600" height="1000" fill="url(#facet-base)" />
      {SHAPES.map((s, i) => (
        <polygon key={i} points={s.points} fill={s.fill} opacity={s.opacity} />
      ))}
    </svg>
  );
}
