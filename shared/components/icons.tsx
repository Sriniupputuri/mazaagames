// Small outline icons in the same style as the admin sidebar (24px grid, 2px round stroke).
// Size them with a className such as "w-4 h-4"; they take the current text colour.

type P = { className?: string };

function Svg({ className = "w-4 h-4", d }: P & { d: string }) {
  return (
    <svg className={`shrink-0 ${className}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={d} />
    </svg>
  );
}

export const ArrowLeftIcon = (p: P) => <Svg {...p} d="M19 12H5m0 0l6 6m-6-6l6-6" />;
export const ArrowRightIcon = (p: P) => <Svg {...p} d="M5 12h14m0 0l-6-6m6 6l-6 6" />;
export const ChevronLeftIcon = (p: P) => <Svg {...p} d="M15 18l-6-6 6-6" />;
export const ChevronRightIcon = (p: P) => <Svg {...p} d="M9 6l6 6-6 6" />;
export const ExternalLinkIcon = (p: P) => (
  <Svg {...p} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
);
