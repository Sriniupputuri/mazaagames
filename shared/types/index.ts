export interface Game {
  _id?: string;
  id?: string;
  slug: string;
  title: string;
  description: string;
  thumbnail: string;
  embedUrl: string;
  embedWidth?: number;
  embedHeight?: number;
  category: string;
  tags: string[];
  featured: boolean;
  plays: number;
  rating: number;
  likes: number;
  dislikes: number;
  publisher: string;
  mobileCompatibility: string[];
  genders: string[];
  ageGroups: string[];
  previewVideo?: string;
  instructions?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface User {
  _id: string;
  username: string;
  email: string;
  googleId?: string;
  facebookId?: string;
  discordId?: string;
  role: "user" | "developer" | "admin";
  studioName?: string;
  avatar?: string;
  favorites: string[];
  likedGames: string[];
  dislikedGames: string[];
  playHistory: Array<{
    game: Game | string;
    playedAt: string;
    count: number;
  }>;
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface AdminStats {
  totalGames: number;
  totalUsers: number;
  totalCategories: number;
  totalPlays: number;
  pendingSubmissions?: number;
  openIssues?: number;
  totalLikes?: number;
  totalDevelopers?: number;
  newUsers7d?: number;
  newGames7d?: number;
  topGames?: Pick<Game, "_id" | "title" | "slug" | "thumbnail" | "plays" | "likes" | "category">[];
  playsByCategory?: { category: string; plays: number; games: number }[];
  recentUsers?: Pick<User, "_id" | "username" | "email" | "role" | "avatar" | "createdAt">[];
  queue?: Submission[];
  submissionCounts?: Partial<Record<SubmissionStatus, number>>;
}

export interface Category {
  _id?: string;
  id?: string;
  label: string;
  icon: string;
  filterType: "category" | "tag" | "all";
  filterValue: string;
  section: "featured" | "regular";
  order: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ── Developer submissions ─────────────────────────────────────────────

export type SubmissionStatus =
  | "draft" | "submitted" | "in_review" | "changes_requested" | "approved" | "rejected";

export type CheckStatus = "pass" | "warn" | "fail" | "info";

export interface CheckItem {
  id: string;
  label: string;
  status: CheckStatus;
  message: string;
}

export interface SubmissionBuild {
  folder: string;
  entry: string;
  url: string;
  originalName: string;
  sizeBytes: number;
  fileCount: number;
  uploadedAt: string;
  checks: CheckItem[];
  checkStatus: "pass" | "warn" | "fail";
}

export interface QaLogEntry {
  kind: string;
  message: string;
  t?: number;
}

export interface QaReport {
  buildFolder: string;
  status: "pass" | "warn" | "fail";
  testedAt: string;
  device: string;
  loadTimeMs?: number;
  readyTimeMs?: number;
  avgFps?: number;
  peakMemoryMb?: number;
  jsErrors: number;
  resourceErrors: number;
  consoleErrors: number;
  bridgeDetected: boolean;
  gameReadySignal: boolean;
  adCalls: string[];
  canvasCount: number;
  log: QaLogEntry[];
  findings: CheckItem[];
}

/** Raw measurements the QA tool sends; the server scores them. */
export interface QaRun {
  buildFolder: string;
  device: string;
  loaded: boolean;
  loadTimeMs?: number;
  readyTimeMs?: number;
  avgFps?: number;
  peakMemoryMb?: number;
  jsErrors: number;
  resourceErrors: number;
  consoleErrors: number;
  bridgeDetected: boolean;
  gameReadySignal: boolean;
  adCalls: string[];
  canvasCount: number;
  log: QaLogEntry[];
}

export interface SubmissionMessage {
  _id: string;
  authorName: string;
  authorRole: "developer" | "admin" | "system";
  text: string;
  createdAt: string;
}

export interface SubmissionHistory {
  status: SubmissionStatus;
  note?: string;
  at: string;
}

export interface Submission {
  _id: string;
  developer: string | { _id: string; username: string; email?: string; studioName?: string; createdAt?: string };
  title: string;
  description: string;
  instructions: string;
  engine: string;
  category: string;
  tags: string[];
  thumbnail: string;
  previewVideo?: string;
  supportedDevices: string[];
  languages: string[];
  orientation: string;
  features: string[];
  embedWidth?: number;
  embedHeight?: number;
  genders: string[];
  ageGroups: string[];
  publisher: string;
  build?: SubmissionBuild;
  qa?: QaReport;
  selfCheck: string[];
  status: SubmissionStatus;
  submittedAt?: string;
  reviewer?: string | { _id: string; username: string };
  /** null: it was live, but an admin has deleted it */
  game?: string | { _id: string; slug: string; plays?: number } | null;
  messages: SubmissionMessage[];
  history: SubmissionHistory[];
  blockers?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface DeveloperOptions {
  engines: string[];
  devices: string[];
  orientations: string[];
  features: string[];
  selfCheck: { id: string; label: string }[];
}

export interface SubmissionPage extends Paginated<Submission> {
  counts: Partial<Record<SubmissionStatus, number>>;
}

// ── Problems with live games ─────────────────────────────────────────
export const PLAYER_REPORT_REASONS = [
  "Game doesn't load",
  "Black or blank screen",
  "Crashes or freezes",
  "Controls don't work",
  "Sound problems",
  "Inappropriate content",
  "Other",
] as const;

export interface GameIssue {
  _id: string;
  game: { _id: string; title: string; slug: string; thumbnail: string; embedUrl: string } | null;
  source: "auto" | "player";
  kind: string;
  message: string;
  count: number;
  samples: { text: string; at: string }[];
  firstSeen: string;
  lastSeen: string;
  resolved: boolean;
  resolvedAt?: string;
}

export interface GameIssuePage extends Paginated<GameIssue> {
  open: number;
}

/** Result of the automated build check on an admin game upload. */
export interface AdminGameUpload {
  url: string;
  checks: CheckItem[];
  checkStatus: "pass" | "warn" | "fail";
}

// ── Developer earnings (all amounts are whole US cents) ──────────────
/** A live game's numbers. Days before recording started (`since`) are null: unknown, not zero. */
export interface GameStats {
  since: string | null;
  /** estimatedCents: the developer's part of the ad income, with fractions of a cent; null: not known */
  days: { day: string; plays: number | null; seconds: number | null; estimatedCents: number | null }[];
  total: { plays: number; seconds: number };
  previous: { plays: number; seconds: number } | null;
  earnedCents: number;
  /** Estimated for months that are not confirmed yet */
  pendingCents: number;
  months: { month: string; amountCents: number }[];
}

/** By game id: plays per day in the last 30 days, and the developer's earnings so far */
export type GamesSummary = Record<string, { plays: number[]; earnedCents: number }>;

export interface EarningsStatement {
  sharePercent: number;
  minPayoutCents: number;
  earnedCents: number;
  paidCents: number;
  balanceCents: number;
  earnings: {
    _id: string; game: string; gameTitle: string; month: string;
    netCents: number; sharePercent: number; amountCents: number;
  }[];
  /** Referral bonuses per month */
  bonuses: { month: string; amountCents: number }[];
  payouts: { _id: string; amountCents: number; paidAt: string; reference: string }[];
}

export interface Referrals {
  code: string;
  percent: number;
  months: number;
  earnedCents: number;
  /** until: the last month with a bonus */
  invited: { _id: string; name: string; joinedAt: string; until: string }[];
  earnings: { month: string; amountCents: number }[];
}

export interface EarningsOverview {
  sharePercent: number;
  minPayoutCents: number;
  developers: { _id: string; name: string; email: string; invitedBy: string | null; earnedCents: number; paidCents: number; balanceCents: number }[];
}

/** A month's ad income from AdSense, split over the games by ads seen. Before the developer's share. */
export interface MonthEstimate {
  connected: boolean;
  lastSync: string | null;
  error: string;
  days: number;
  totalCents: number;
  unsplitCents: number;
  games: Record<string, { ads: number; netCents: number }>;
}

export interface MonthEarningRow {
  game: string;
  title: string;
  thumbnail: string;
  publisher: string;
  netCents: number | null;
  sharePercent: number;
  /** Saved bonus of the developer who invited this one */
  referralCents: number;
}
