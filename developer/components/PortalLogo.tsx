/** The full Mazaa Games logo with "for Developers" under it, ending where the logo ends. Give it a width. */
export default function PortalLogo({ className = "" }: { className?: string }) {
  return (
    <span className={`flex flex-col ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/mazaa-games-full-logo.gif" alt="Mazaa Games" width={1500} height={500} draggable={false} className="w-full h-auto select-none" />
      <span className="self-end pr-2 -mt-1 text-xs leading-tight font-extrabold whitespace-nowrap">for Developers</span>
    </span>
  );
}
