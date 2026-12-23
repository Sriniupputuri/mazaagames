import Gem, { GemColor } from "./Gem";

/** Position, size (rem), tilt and distance of a crystal. Far ones are blurred. `show`: classes for the screens it appears on. */
export interface FloatingGem { color: GemColor; at: string; size: number; tilt: number; blur?: number; show?: string }

/** The landing page's scene: the corner of an orange room with a lilac floor, and crystals floating in it. */
export default function Room({ gems }: { gems: FloatingGem[] }) {
  return (
    <>
      <svg className="absolute inset-0 -z-20 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <polygon points="57,0 100,0 100,100 57,100" fill="#ff9d0f" />
        <polygon points="0,97 57,85 100,94 100,101 0,101" fill="#dcc7ff" />
      </svg>
      <div className="absolute inset-0 -z-10" aria-hidden>
        {gems.map((g, i) => (
          <div key={i} className={`absolute ${g.at} ${g.show ?? ""}`} style={{ width: `${g.size}rem`, rotate: `${g.tilt}deg`, filter: g.blur ? `blur(${g.blur}px)` : undefined }}>
            <div className="landing-float" style={{ animationDuration: `${7 + (i % 4) * 1.6}s`, animationDelay: `${-i * 1.7}s` }}>
              <Gem color={g.color} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
