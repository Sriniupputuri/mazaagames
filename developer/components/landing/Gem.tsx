/** A cut crystal in one of the logo's colours. Purely decorative. */
const COLORS = {
  pink: ["#ff9cc0", "#ff5c95", "#ff2975", "#d4105a", "#ffd3e2"],
  purple: ["#a57bff", "#7d47f0", "#5a2bb8", "#3d1a8a", "#d3bdff"],
  gold: ["#ffe08a", "#ffc93d", "#ffab0f", "#ec8400", "#fff3cc"],
} as const;

export type GemColor = keyof typeof COLORS;

export default function Gem({ color }: { color: GemColor }) {
  const [light, mid, base, dark, shine] = COLORS[color];
  return (
    <svg viewBox="0 0 100 140" className="block w-full h-auto" aria-hidden>
      <polygon points="50,0 92,30 100,88 62,140 22,128 0,70 12,22" fill={base} />
      <polygon points="50,0 12,22 34,38" fill={light} />
      <polygon points="50,0 92,30 68,36 34,38" fill={mid} />
      <polygon points="12,22 0,70 24,84 34,38" fill={mid} />
      <polygon points="92,30 100,88 78,86 68,36" fill={dark} />
      <polygon points="34,38 68,36 78,86 56,108 24,84" fill={light} />
      <polygon points="34,38 68,36 50,60" fill={shine} />
      <polygon points="0,70 22,128 24,84" fill={base} />
      <polygon points="24,84 56,108 62,140 22,128" fill={mid} />
      <polygon points="78,86 100,88 62,140 56,108" fill={dark} />
    </svg>
  );
}
