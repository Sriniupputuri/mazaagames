import type { ReactNode } from "react";

/*
 * Profile icon: the anime face the player chose, or the first letter of their name.
 * The faces are drawn here from a few parts. To use pictures instead, return an <img> in Face.
 */

const FACE = {
  child: "M27 47C27 28 73 28 73 47C73 62 62 74 50 77C38 74 27 62 27 47Z",
  woman: "M29 45C29 27 71 27 71 45C71 61 61 74 50 79C39 74 29 61 29 45Z",
  man: "M29 44C29 27 71 27 71 44C71 60 67 69 58 77Q50 82 42 77C33 69 29 60 29 44Z",
};
const EYES = { child: [6.6, 8], woman: [6, 6.8], man: [5.2, 5] };

const BACK = {
  short: "M24 52C18 24 34 12 50 12C66 12 82 24 76 52L73 62L27 62Z",
  bob: "M20 46C15 20 33 9 50 9C67 9 85 20 80 46C84 58 84 68 79 76C72 72 28 72 21 76C16 68 16 58 20 46Z",
  long: "M20 44C17 18 35 8 50 8C65 8 83 18 80 44C81 66 88 80 91 100L9 100C12 80 19 66 20 44Z",
  tails: "M22 50C16 22 34 10 50 10C66 10 84 22 78 50L72 64L28 64ZM22 34C4 30 0 58 7 88C12 82 14 86 17 78C22 66 18 52 26 46ZM78 34C96 30 100 58 93 88C88 82 86 86 83 78C78 66 82 52 74 46Z",
  bun: "M24 52C18 24 34 14 50 14C66 14 82 24 76 52L73 62L27 62ZM50 1C62 1 66 9 62 17L38 17C34 9 38 1 50 1Z",
};
const FRONT = {
  spiky: "M23 52L17 42L22 40L12 29L23 28L18 14L32 18L36 5L47 13L59 3L63 15L78 10L77 23L90 26L80 35L85 44L77 52L74 41L68 47L64 35L57 46L51 34L44 46L39 35L32 47L27 41Z",
  swept: "M25 52C16 26 31 9 52 10C75 9 85 28 75 52L72 40L66 45C65 37 61 32 56 28C54 37 46 44 35 47L39 38L29 48Z",
  curly: "M25 51C18 48 17 41 21 37C15 31 19 22 27 23C27 13 38 10 44 14C50 7 61 9 64 15C73 13 81 20 78 28C85 33 83 43 78 45C79 49 77 51 75 51C74 45 72 42 69 41C65 44 61 42 60 38C56 42 51 41 49 37C46 42 40 42 38 38C36 42 32 43 30 41C27 43 26 47 25 51Z",
  parted: "M27 50C20 25 35 12 53 12C73 11 82 28 73 50L71 39C61 38 50 34 44 26C41 33 35 37 29 39Z",
  fringe: "M24 56C15 24 34 11 50 11C66 11 85 24 76 56L73 42L67 47L62 38L56 47L50 37L44 47L38 38L33 47L27 42Z",
  middle: "M25 60C16 26 34 11 50 11C66 11 84 26 75 60C75 44 65 34 51 23C41 35 27 43 25 60Z",
  side: "M25 60C15 25 33 10 52 11C70 11 85 26 75 60C76 47 71 39 64 33C54 43 38 45 30 43C27 48 26 53 25 60Z",
};

interface Look {
  bg: [string, string];
  kind: keyof typeof FACE;
  skin: string;
  hair: string;
  eye: string;
  shirt: string;
  back: keyof typeof BACK;
  front: keyof typeof FRONT;
  open?: boolean; // laughing
  extra?: ReactNode;
}

const INK = "#2a1238";
const BOW = <g fill="#ff2975" stroke="#b80f4c" strokeWidth=".8"><path d="M71 20L60 12Q57 20 61 27ZM71 20L83 13Q85 21 81 28Z" /><circle cx="71" cy="20" r="3.2" /></g>;
const GLASSES = <g fill="rgba(255,255,255,.15)" stroke={INK} strokeWidth="1.6"><rect x="30.5" y="47" width="16" height="13" rx="5" /><rect x="53.5" y="47" width="16" height="13" rx="5" /><path d="M46.5 52Q50 50 53.5 52" fill="none" /></g>;
const HEADPHONES = <g><path d="M22 50C14 8 86 8 78 50" fill="none" stroke="#fff" strokeWidth="5" /><rect x="16" y="43" width="11" height="20" rx="5.5" fill="#ff2975" /><rect x="73" y="43" width="11" height="20" rx="5.5" fill="#ff2975" /></g>;
const EARRINGS = <g fill="#ffd54a"><circle cx="28" cy="64" r="2.4" /><circle cx="72" cy="64" r="2.4" /></g>;
const FLOWER = <g><g fill="#fff"><circle cx="25" cy="27" r="4" /><circle cx="33" cy="27" r="4" /><circle cx="29" cy="22.5" r="4" /><circle cx="26.5" cy="31.5" r="4" /><circle cx="31.5" cy="31.5" r="4" /></g><circle cx="29" cy="27.5" r="2.8" fill="#ffb300" /></g>;
const BAND = <path d="M24 37Q50 25 76 37L75 43Q50 31 25 43Z" fill="#e53935" />;
const CLIPS = <g stroke="#ffd54a" strokeWidth="2.4" strokeLinecap="round"><path d="M27 34L34 30M28 39L35 35" /></g>;
const BEARD = <path d="M29.5 54C31 70 38 82 50 82C62 82 69 70 70.5 54C67 62 62 65 56 64.5Q50 62 44 64.5C38 65 33 62 29.5 54Z" fill="#3b2314" />;

const LOOKS: Record<string, Look> = {
  "boy-1": { bg: ["#ffcf5c", "#ff9800"], kind: "child", skin: "#ffdcc2", hair: "#2f3d8f", eye: "#2f7df6", shirt: "#e53935", back: "short", front: "spiky", open: true },
  "boy-2": { bg: ["#8fe3ff", "#3aa0ff"], kind: "child", skin: "#c98a5e", hair: "#33201c", eye: "#7a4320", shirt: "#ffc400", back: "short", front: "curly" },
  "boy-3": { bg: ["#c5f29b", "#4cb944"], kind: "child", skin: "#ffe0c9", hair: "#f2a413", eye: "#1f9d61", shirt: "#3949ab", back: "short", front: "swept", extra: HEADPHONES },
  "girl-1": { bg: ["#ffc6de", "#ff5c9a"], kind: "child", skin: "#ffe1cf", hair: "#ff7fb4", eye: "#a13bd6", shirt: "#fff3f8", back: "tails", front: "fringe", open: true },
  "girl-2": { bg: ["#d9c6ff", "#8b5cf6"], kind: "child", skin: "#d29a6c", hair: "#3a2230", eye: "#8a4a1c", shirt: "#ff9800", back: "bob", front: "fringe", extra: BOW },
  "girl-3": { bg: ["#a9f0e4", "#1fb8a6"], kind: "child", skin: "#ffe3d0", hair: "#8d63e8", eye: "#0e9c94", shirt: "#ffd54a", back: "long", front: "side", extra: CLIPS },
  "man-1": { bg: ["#9fb4ff", "#4757d6"], kind: "man", skin: "#f7cda9", hair: "#23212e", eye: "#4a5568", shirt: "#1d2440", back: "short", front: "parted", extra: GLASSES },
  "man-2": { bg: ["#ffb48f", "#e8562a"], kind: "man", skin: "#b97b50", hair: "#3b2314", eye: "#5b3216", shirt: "#0f766e", back: "short", front: "swept", extra: BEARD },
  "man-3": { bg: ["#d7dde8", "#7f8ea8"], kind: "man", skin: "#ffdcc0", hair: "#e9edf5", eye: "#d13b3b", shirt: "#3a1747", back: "short", front: "spiky", extra: BAND },
  "woman-1": { bg: ["#ffd9a8", "#ff8a3d"], kind: "woman", skin: "#c68a60", hair: "#2a1a22", eye: "#6b3a17", shirt: "#c2185b", back: "long", front: "middle", extra: EARRINGS },
  "woman-2": { bg: ["#bfe6ff", "#5b8def"], kind: "woman", skin: "#ffe0cd", hair: "#c8372d", eye: "#2c8f4e", shirt: "#26324f", back: "bun", front: "side", extra: EARRINGS },
  "woman-3": { bg: ["#f4c4ff", "#b14ad8"], kind: "woman", skin: "#ffe4d4", hair: "#3b63c9", eye: "#3556d8", shirt: "#ffffff", back: "long", front: "side", extra: FLOWER },
};

function Eye({ x, look }: { x: number; look: Look }) {
  const [rx, ry] = EYES[look.kind];
  const out = x < 50 ? -1 : 1; // towards the ear
  const y = 54;
  return (
    <g>
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#fff" />
      <ellipse cx={x - out * 0.4} cy={y + 0.4} rx={rx * 0.76} ry={ry * 0.92} fill={look.eye} />
      <ellipse cx={x - out * 0.4} cy={y - ry * 0.12} rx={rx * 0.42} ry={ry * 0.55} fill="#1b0b26" />
      <ellipse cx={x - out * 0.4} cy={y + ry * 0.58} rx={rx * 0.48} ry={ry * 0.24} fill="#fff" opacity=".45" />
      <circle cx={x - 1.9} cy={y - ry * 0.42} r={rx * 0.31} fill="#fff" />
      <circle cx={x + 2} cy={y + ry * 0.3} r={rx * 0.16} fill="#fff" />
      <path
        d={`M${x - rx - 0.6} ${y - ry * 0.25}Q${x} ${y - ry * 1.55} ${x + rx + 0.6} ${y - ry * 0.25}`}
        fill="none" stroke={INK} strokeWidth={look.kind === "man" ? 1.9 : 2.4} strokeLinecap="round"
      />
      {(look.kind === "woman" || look.back === "tails" || look.back === "bob" || look.back === "long") && (
        <path d={`M${x + out * rx} ${y - ry * 0.4}l${out * 3.4} -2.6M${x + out * (rx + 0.3)} ${y - 0.4}l${out * 2.8} -.8`} stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
      )}
    </g>
  );
}

function Face({ id }: { id: string }) {
  const l = LOOKS[id];
  const line = { stroke: INK, strokeWidth: 1.1, strokeLinejoin: "round" as const };
  const browY = l.kind === "child" ? 43 : 45;
  return (
    <svg viewBox="0 0 100 100" className="block w-full h-full" aria-hidden>
      <rect width="100" height="100" fill={l.bg[1]} />
      <circle cx="50" cy="40" r="44" fill={l.bg[0]} opacity=".75" />
      <g transform="translate(0 5)">
        <path d={BACK[l.back]} fill={l.hair} {...line} />
        <path d={BACK[l.back]} fill={INK} opacity=".22" />
        <path d="M42 68H58V84Q50 90 42 84Z" fill={l.skin} />
        <path d="M42 74Q50 84 58 74V79Q50 87 42 79Z" fill={INK} opacity=".16" />
        <path d="M12 104C12 87 30 83 41 81Q50 91 59 81C70 83 88 87 88 104Z" fill={l.shirt} {...line} />
        <g fill={l.skin} {...line}><ellipse cx="27.5" cy="55" rx="4" ry="6" /><ellipse cx="72.5" cy="55" rx="4" ry="6" /></g>
        <path d={FACE[l.kind]} fill={l.skin} {...line} />
        {l.extra === BEARD && l.extra}
        <g fill="#ff5a6e" opacity={l.extra === BEARD ? 0 : 0.32}><ellipse cx="34" cy="64" rx="4.5" ry="2.3" /><ellipse cx="66" cy="64" rx="4.5" ry="2.3" /></g>
        <Eye x={39} look={l} />
        <Eye x={61} look={l} />
        <path d={`M33 ${browY}Q38 ${browY - 3} 44 ${browY}M56 ${browY}Q62 ${browY - 3} 67 ${browY}`} fill="none" stroke={INK} strokeWidth={l.kind === "man" ? 2.2 : 1.4} strokeLinecap="round" />
        <path d="M50 61.5l-1.2 1.8" stroke={INK} strokeWidth="1" strokeLinecap="round" opacity=".6" />
        {l.open ? (
          <path d="M44 67Q50 69 56 67Q55 74 50 74Q45 74 44 67Z" fill="#b3263f" {...line} />
        ) : (
          <path d="M45.5 69Q50 72.5 54.5 69" fill="none" stroke={l.kind === "woman" ? "#c2334d" : l.extra === BEARD ? "#e9a48f" : INK} strokeWidth={l.kind === "woman" || l.extra === BEARD ? 2.2 : 1.5} strokeLinecap="round" />
        )}
        <path d={FRONT[l.front]} fill={l.hair} {...line} />
        <path d="M33 25Q48 14 65 23Q49 19 33 25Z" fill="#fff" opacity=".45" />
        {l.extra !== BEARD && l.extra}
      </g>
    </svg>
  );
}

/** size and text size come from className, e.g. "w-10 h-10 text-lg" */
export default function Avatar({ id, name, className = "" }: { id?: string; name: string; className?: string }) {
  const face = !!id && Object.hasOwn(LOOKS, id);
  return (
    <span
      className={`shrink-0 inline-flex items-center justify-center rounded-full overflow-hidden font-extrabold text-white ${className}`}
      style={face ? undefined : { background: "linear-gradient(135deg,#ff9800,#ff2975)" }}
    >
      {face ? <Face id={id} /> : name.charAt(0).toUpperCase()}
    </span>
  );
}
