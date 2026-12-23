/** A tiny line without axes: the shape of the last 30 days, beside the number. */
export default function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null; // one day has no shape yet
  const max = Math.max(...values, 1);
  const points = values.map((v, i) => `${(i / (values.length - 1)) * 80},${26 - (v / max) * 24}`).join(" ");
  return (
    <svg viewBox="0 0 80 28" width={80} height={28} className="shrink-0 overflow-visible" aria-hidden>
      <polyline points={points} fill="none" stroke="var(--dev-accent)" strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
