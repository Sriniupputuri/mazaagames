export interface GameEntry {
  title: string;
  reason: string;
}

export interface SubSection {
  title: string;
  description: string;
  games: GameEntry[];
}

export interface CategoryMeta {
  category: string;
  label: string;
  icon: string;
  description: string[];
  playCount: string;
  gameTypes: string;
  subSections: SubSection[];
}

export const CATEGORY_METAS: CategoryMeta[] = [
  {
    category: "Puzzle",
    label: "Puzzle Games",
    icon: "fluent-emoji:puzzle-piece",
    description: [
      "Puzzle games challenge your problem-solving skills. In these logic-based games, each challenge has one right answer — your job is to find it.",
      "Some challenge you to clear objects on a board before it fills up. Others give you a fixed set of rules or clues and ask you to work through them step by step until only one answer fits.",
    ],
    playCount: "250+",
    gameTypes: "block games, jigsaws, number puzzles and word games",
    subSections: [
      {
        title: "Relaxing puzzle games",
        description: "These games focus on simple puzzles that you can take your time to solve — no timer, no pressure.",
        games: [
          { title: "Mahjong Classic",   reason: "Match tiles at your own pace with no time limits" },
          { title: "Word Search",        reason: "Scan the grid slowly and find words without any pressure" },
          { title: "Bubble Shooter",     reason: "Aim and pop bubbles casually — no rush, just satisfaction" },
        ],
      },
      {
        title: "Challenging puzzle games",
        description: "These games use strict rules or hidden solutions that require careful planning before every move.",
        games: [
          { title: "Crossword Puzzle",   reason: "Requires broad vocabulary and lateral thinking across clues" },
          { title: "Block Puzzle",       reason: "Every piece must fit perfectly or the board fills up" },
          { title: "Chess",              reason: "Every move must anticipate several counter-moves ahead" },
        ],
      },
    ],
  },
  {
    category: "Action",
    label: "Action Games",
    icon: "fluent-emoji:boom",
    description: [
      "Action games put your reflexes to the test. You'll face fast enemies, tight timing windows, and situations where a single mistake ends your run.",
      "Whether you're fighting waves of enemies or surviving a single dangerous gauntlet, action games reward quick thinking and muscle memory built through practice.",
    ],
    playCount: "200+",
    gameTypes: "beat-em-ups, platformers, reflex games and combat games",
    subSections: [
      {
        title: "Fast-paced action games",
        description: "These games move at full speed from the start — blink and you'll miss your chance to react.",
        games: [
          { title: "Geometry Dash Lite", reason: "One wrong tap sends you back to the very beginning" },
          { title: "Stickman Fight",     reason: "Enemy attacks arrive instantly and punish hesitation" },
          { title: "Tank Battle",        reason: "Rapid-fire decisions determine who survives each round" },
        ],
      },
      {
        title: "Skill-based action games",
        description: "These games reward players who invest time learning the mechanics and building muscle memory.",
        games: [
          { title: "Geometry Dash Lite", reason: "Rhythm patterns must be memorised to progress past each section" },
          { title: "Stickman Fight",     reason: "Combo timing is essential to deal real damage to enemies" },
          { title: "Tank Battle",        reason: "Map awareness and positioning matter as much as aim" },
        ],
      },
    ],
  },
  {
    category: "Racing",
    label: "Racing Games",
    icon: "fluent-emoji:racing-car",
    description: [
      "Racing games put you behind the wheel and challenge you to cross the finish line first. Some require precise control, others just demand raw speed and nerve.",
      "From drifting on a closed circuit to surviving traffic on a highway, there's a racing game for every type of driver — from complete beginner to seasoned competitor.",
    ],
    playCount: "160+",
    gameTypes: "car games, bike games, drift games and stunt games",
    subSections: [
      {
        title: "Easy racing games",
        description: "Simple controls, clear tracks and forgiving crashes — perfect for getting started.",
        games: [
          { title: "Racing Fever",   reason: "Swipe to dodge traffic with a minimal learning curve" },
          { title: "Moto X3M",       reason: "Straightforward early levels let you focus on the fun jumps" },
          { title: "Drift Hunters",  reason: "Assist modes help beginners build drift confidence" },
        ],
      },
      {
        title: "Hard racing games",
        description: "These games punish bad lines and reward drivers who study every corner and brake point.",
        games: [
          { title: "Drift Hunters",  reason: "Manual tuning and precise angles separate good drivers from great ones" },
          { title: "Moto X3M",       reason: "Later levels require perfect flip timing to avoid crashing" },
          { title: "Racing Fever",   reason: "High-speed stages leave almost zero margin for error" },
        ],
      },
    ],
  },
  {
    category: "Shooting",
    label: "Shooting Games",
    icon: "fluent-emoji:pistol",
    description: [
      "Shooting games test your aim, reaction speed and ability to stay calm under pressure. Line up your shot, pull the trigger, and take down the target before it takes you down first.",
      "Some focus on precision sniping where one bullet decides the outcome. Others drop you into chaotic arenas where rapid fire and smart movement keep you alive.",
    ],
    playCount: "110+",
    gameTypes: "sniper games, arena shooters, zombie shooters and archery games",
    subSections: [
      {
        title: "Precision shooting games",
        description: "These games reward accuracy over speed — one clean shot beats a dozen misses every time.",
        games: [
          { title: "Stickman Archer",  reason: "Wind and distance require careful aim adjustment before each shot" },
          { title: "Zombie Shooter",   reason: "Headshots conserve ammo — spray and pray wastes resources fast" },
        ],
      },
      {
        title: "Survival shooting games",
        description: "Stay alive as long as possible while enemies close in from every direction.",
        games: [
          { title: "Zombie Shooter",   reason: "Wave survival requires managing your position and upgrades carefully" },
          { title: "Stickman Archer",  reason: "Enemies advance steadily — timing your shots is the only thing keeping them back" },
        ],
      },
    ],
  },
  {
    category: "Adventure",
    label: "Adventure Games",
    icon: "fluent-emoji:world-map",
    description: [
      "Adventure games take you to new worlds and let you explore at your own pace. Whether you're surviving in the wild, building a base or running from danger, every session tells a different story.",
      "The best adventure games mix exploration, light puzzle solving and just enough action to keep things exciting from start to finish.",
    ],
    playCount: "150+",
    gameTypes: "exploration games, survival games, runner games and sandbox games",
    subSections: [
      {
        title: "Exploration adventure games",
        description: "These games give you space to roam, build and discover at your own pace.",
        games: [
          { title: "Minecraft Classic", reason: "Infinite space to build and explore anything you can imagine" },
          { title: "Temple Run",        reason: "Each run reveals new track layouts and obstacles to navigate" },
        ],
      },
      {
        title: "Action adventure games",
        description: "Fast movement and danger around every corner — exploration with real, immediate stakes.",
        games: [
          { title: "Temple Run",        reason: "Split-second choices decide whether you escape or fall into the gap" },
          { title: "Minecraft Classic", reason: "Night brings enemies that punish players who aren't prepared" },
        ],
      },
    ],
  },
  {
    category: "Sports",
    label: "Sports Games",
    icon: "fluent-emoji:soccer-ball",
    description: [
      "Sports games bring the thrill of competition straight to your browser. Step onto the court, pitch or field and prove you have what it takes to win.",
      "From one-on-one basketball duels to full football matches, sports games capture the best moments of real sport — without leaving your seat.",
    ],
    playCount: "150+",
    gameTypes: "football games, basketball games, baseball games and athletics games",
    subSections: [
      {
        title: "Quick sports games",
        description: "Short matches you can finish in a few minutes — perfect for a break between other things.",
        games: [
          { title: "Basketball Stars", reason: "One-on-one matches are settled in under two minutes" },
          { title: "Football Stars",   reason: "Fast-paced goal opportunities make every minute exciting" },
        ],
      },
      {
        title: "Competitive sports games",
        description: "These games reward players who study the mechanics and improve their skills over time.",
        games: [
          { title: "Football Stars",   reason: "Dribbling skill and positioning separate good players from lucky ones" },
          { title: "Basketball Stars", reason: "Timing your shots perfectly beats button-mashing every time" },
        ],
      },
    ],
  },
  {
    category: "Arcade",
    label: "Arcade Games",
    icon: "fluent-emoji:joystick",
    description: [
      "Arcade games capture the spirit of classic coin-op gaming — simple to learn, hard to master, and endlessly replayable. Every session, you push for a higher score.",
      "Tap, swipe or press to react to an endless stream of obstacles. The controls are minimal but the challenge grows surprisingly fast.",
    ],
    playCount: "180+",
    gameTypes: "endless runners, classic games, high-score chasers and tap games",
    subSections: [
      {
        title: "Classic arcade games",
        description: "Old-school designs with timeless appeal — these games have been fun for decades.",
        games: [
          { title: "Snake",          reason: "A retro formula that still tests patience and spatial thinking" },
          { title: "Dinosaur Game",  reason: "One button, infinite challenge — the simplest idea done perfectly" },
          { title: "Flappy Bird",    reason: "Brutal precision in the purest arcade tradition" },
        ],
      },
      {
        title: "High-score arcade games",
        description: "Your personal best is the final boss — these endless games are built around beating your own record.",
        games: [
          { title: "Subway Surfers", reason: "Distance and coins combine into a score to beat each new run" },
          { title: "Dinosaur Game",  reason: "Survive longer to unlock higher speeds and beat your last record" },
          { title: "Flappy Bird",    reason: "One extra pipe cleared is reason enough to immediately try again" },
        ],
      },
    ],
  },
  {
    category: "Strategy",
    label: "Strategy Games",
    icon: "fluent-emoji:game-die",
    description: [
      "Strategy games reward careful planning and smart decision-making over quick reflexes. Every move you make shapes the outcome — think before you act.",
      "From managing a defence line to outsmarting an opponent on the chess board, strategy games test how well you can read a situation and react ahead of time.",
    ],
    playCount: "120+",
    gameTypes: "tower defence games, chess, card games and turn-based games",
    subSections: [
      {
        title: "Turn-based strategy games",
        description: "Take as long as you need — these games wait for your decision before anything happens.",
        games: [
          { title: "Chess",          reason: "Unlimited thinking time lets you plan as many moves ahead as you like" },
          { title: "Tower Defense",  reason: "Plan your tower layout before the wave starts — placement is everything" },
        ],
      },
      {
        title: "Real-time strategy games",
        description: "The clock doesn't stop — manage resources and make tactical calls on the fly.",
        games: [
          { title: "Tower Defense",  reason: "Waves don't wait — place and upgrade towers before enemies break through" },
          { title: "Tank Battle",    reason: "Rapid repositioning forces decisions under constant enemy pressure" },
        ],
      },
    ],
  },
];

export function getCategoryMeta(category: string): CategoryMeta | undefined {
  return CATEGORY_METAS.find((m) => m.category === category);
}
