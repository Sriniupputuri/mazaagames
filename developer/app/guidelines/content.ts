import { DEVELOPER_SHARE_PERCENT, MIN_PAYOUT_USD, REFERRAL_MONTHS, REFERRAL_PERCENT } from "@mazaa/shared/data/earnings";

/*
 * The developer guidelines. They follow what Playgama, Poki, CrazyGames and GameDistribution ask for.
 * The limits below are the ones the portal enforces; keep them in step with
 *   backend/src/utils/buildCheck.ts    (automatic checks on the ZIP)
 *   backend/src/utils/submissions.ts   (game test results, what a submission needs)
 *   backend/src/models/Submission.ts   (the self-check list)
 */

export interface Rule {
  text: string;
  /** The portal won't let the game be submitted until this is fixed. */
  blocks?: boolean;
  /** Advice: a game can be approved without it. */
  tip?: boolean;
}

export interface Section {
  id: string;
  title: string;
  intro: string;
  groups: { title: string; rules: Rule[] }[];
}

export const STEPS = [
  { title: "Prepare the ZIP", body: "Export your game for the web and zip it with index.html at the root. Read the rules below first." },
  { title: "Add your game", body: "In My Games, add the title, description, how to play, engine, category, devices, languages and a thumbnail." },
  { title: "Upload the build", body: "Automatic checks run on the ZIP right away and tell you what to fix." },
  { title: "Test it", body: "Play the build in the QA tool on desktop and phone sizes. Errors, failed files and frame rate are recorded." },
  { title: "Self-check and submit", body: "Confirm the self-check list and send the game to moderation." },
  { title: "Moderation", body: "A moderator plays the game and answers in the messages: approved, changes requested or rejected." },
];

export const SECTIONS: Section[] = [
  {
    id: "technical",
    title: "Technical requirements",
    intro: "How the build has to be packed, and how it should run.",
    groups: [
      {
        title: "Build",
        rules: [
          { text: "All game files together are 300 MB or less. Over 100 MB you get a warning, because big games load slowly on phones.", blocks: true },
          { text: "index.html is at the root of the ZIP, not inside a folder." },
          { text: "Paths to your files are relative, such as ./assets/hero.png. Paths that start with / don't work here.", blocks: true },
          { text: "Every script and stylesheet your HTML uses is in the ZIP.", blocks: true },
          { text: "File and folder names use Latin characters, without spaces." },
          { text: "Source maps, node_modules, .git and other development files are left out." },
          { text: "Keep the first download small: under 50 MB, and under 20 MB for phones. Load the rest while the player is playing.", tip: true },
        ],
      },
      {
        title: "External services",
        rules: [
          { text: "Everything the game needs is in the ZIP. Only a game SDK, such as Playgama Bridge, may load from its own server." },
          { text: "No third-party analytics or trackers, such as Google Analytics or Facebook Pixel." },
          { text: "If you use Playgama Bridge, playgama-bridge-config.json is next to index.html and the game sends game_ready." },
          { text: "Players can start without signing in or registering anywhere." },
          { text: "The game isn't locked to another website's address." },
          { text: "No links or ads that send players to other game sites. Your studio name and logo are welcome." },
        ],
      },
      {
        title: "Performance and stability",
        rules: [
          { text: "The game loads in under 10 seconds on a normal connection. Over 30 seconds fails the game test.", blocks: true },
          { text: "No uncaught JavaScript errors, crashes or freezes.", blocks: true },
          { text: "The game uses less than 2 GB of memory.", blocks: true },
          { text: "The frame rate stays smooth. The game test warns below 20 frames per second." },
          { text: "The game runs at the same speed on every screen, including 120 Hz and 144 Hz ones." },
          { text: "The game still works in a private window, where saving can be blocked, and with an ad blocker on." },
        ],
      },
      {
        title: "Devices and browsers",
        rules: [
          { text: "The game runs inside a frame in current Chrome, Firefox, Safari and Edge." },
          { text: "Controls work on every device you select: touch on phones and tablets, keyboard or mouse on desktop." },
          { text: "index.html has a viewport meta tag, so the game isn't tiny or zoomed in on phones." },
          { text: "Phones and tablets get touch controls and touch hints. Desktop gets keyboard and mouse hints, without on-screen buttons." },
        ],
      },
      {
        title: "Display",
        rules: [
          { text: "The game fills the space it gets at any size, without stretching. Test it at 16:9 on desktop and in full screen on phones." },
          { text: "Text is easy to read on small screens, and buttons and text don't cover each other." },
          { text: "The page around the game doesn't scroll while playing, and a long press doesn't select text or open a menu." },
        ],
      },
    ],
  },
  {
    id: "ads",
    title: "Advertising",
    intro: "If your game shows ads.",
    groups: [
      {
        title: "Ads in the game",
        rules: [
          { text: "Ads appear only at natural pauses, such as between levels, and never during gameplay." },
          { text: "The game is paused and muted while an ad plays, and continues afterwards." },
          { text: "If an ad doesn't load or is blocked, the game goes on as normal." },
          { text: "Players see one ad at a time, never several in a row." },
          { text: "The build has no third-party ad networks, such as AdSense or Google IMA. A moderator looks at every build where one is found." },
        ],
      },
      {
        title: "Rewarded ads",
        rules: [
          { text: "The player chooses to watch. The button says that an ad will play and what the reward is." },
          { text: "There is always a way to continue without watching." },
          { text: "The reward is given only after the ad was watched to the end, and is what the button promised." },
        ],
      },
    ],
  },
  {
    id: "experience",
    title: "Player experience",
    intro: "What a moderator looks at while playing.",
    groups: [
      {
        title: "Playing",
        rules: [
          { text: "The goal and controls are clear from the start, or shown in a short tutorial." },
          { text: "Sound stops and the game pauses when the browser tab is hidden." },
          { text: "No debug screens, placeholder art, broken links or test text." },
          { text: "Give players a reason to come back: levels, high scores, unlocks or rising difficulty.", tip: true },
          { text: "Save progress or the best score, so it's still there after a reload.", tip: true },
        ],
      },
      {
        title: "Sound and language",
        rules: [
          { text: "The game has sound, and a button to mute it." },
          { text: "The game is available in English. Other languages are welcome, fully translated." },
        ],
      },
      {
        title: "Game page",
        rules: [
          { text: "The title, a description of at least 20 characters and how to play are filled in.", blocks: true },
          { text: "The title is the same as the one shown in the game." },
          { text: "The engine, category, supported devices and languages are selected.", blocks: true },
          { text: "There is a thumbnail: JPG, PNG, WebP or GIF, up to 5 MB.", blocks: true },
        ],
      },
    ],
  },
  {
    id: "content",
    title: "Content and rights",
    intro: "Games that break these rules are not published.",
    groups: [
      {
        title: "Not allowed",
        rules: [
          { text: "Adult, hateful, gambling or illegal content." },
          { text: "Realistic or excessive violence, or promotion of alcohol, drugs or tobacco." },
          { text: "Political propaganda, or content that insults a religion or a group of people." },
          { text: "Real-money prizes, betting or cash withdrawals." },
          { text: "Crypto miners or other malicious code.", blocks: true },
          { text: "Executable files, such as .exe, .apk or .bat.", blocks: true },
        ],
      },
      {
        title: "Rights and originality",
        rules: [
          { text: "You own the game, or have permission to distribute it." },
          { text: "No names, characters, logos or music that belong to someone else, in the game or in its title." },
          { text: "The game is your own work, not a copy of another game with new colors or a new name." },
        ],
      },
      {
        title: "Players' safety",
        rules: [
          { text: "If players can write names or chat messages, bad words are filtered." },
          { text: "If the game collects personal data, it asks for permission first and has a privacy policy." },
        ],
      },
    ],
  },
  {
    id: "earnings",
    title: "Earnings",
    intro: "How you earn money with a published game.",
    groups: [
      {
        title: "Your share",
        rules: [
          { text: `You get ${DEVELOPER_SHARE_PERCENT}% of the net revenue from the ads Mazaa Games shows on your game's page.` },
          { text: "Net revenue is what the ad networks pay us for those ads, after they take off invalid clicks and their own fees." },
          { text: "The ad network tells us what the ads on all game pages earned together. We split that every day by how many ads were seen on each game's page, so the amount for one game is an estimate." },
          { text: "Earnings depend on the ads shown, so a game can have many plays and still earn little." },
          { text: "Publishing a game is free." },
        ],
      },
      {
        title: "Payouts",
        rules: [
          { text: "Amounts are added to your Earnings page once a month, after we check and confirm them. Until then your game's statistics show an estimate, which can still change." },
          { text: `Payouts are made monthly when your balance is $${MIN_PAYOUT_USD} or more. A smaller balance carries over to the next month.` },
          { text: "Before your first payout, we email the address on your account to ask how you want to be paid." },
          { text: "Don't click ads on your own game or ask others to. That revenue is taken back by the ad networks and isn't paid." },
        ],
      },
      {
        title: "Refer & Earn",
        rules: [
          { text: `Invite a developer with the link on your Refer & Earn page and get ${REFERRAL_PERCENT}% of the net revenue of their games, on top of your own earnings. It comes from our part: they keep their full ${DEVELOPER_SHARE_PERCENT}%.` },
          { text: `The bonus counts for ${REFERRAL_MONTHS} calendar months. The month they join is the first.` },
          { text: "It only counts for people who open your link and become a developer for the first time. Your own other accounts, or accounts made only for the bonus, don't count, and we remove those invitations." },
          { text: "Bonuses are added to your balance and paid with it. The person who invited you sees your studio name and their bonus." },
        ],
      },
    ],
  },
];

export const AFTER = [
  { title: "Changes requested", body: "Read the moderator's message, fix the game and submit it again. You can answer in the same place." },
  { title: "Approved", body: "The game is published on Mazaa Games under your studio name." },
  { title: "Updating a live game", body: "Edit it or upload a new build at any time. Players keep the current version until the update is approved." },
];

export const NAV = [
  { id: "how-it-works", label: "How it works" },
  ...SECTIONS.map((s, i) => ({ id: s.id, label: `${i + 1}. ${s.title}` })),
  { id: "after", label: "After you submit" },
];
