import {
  Game, User, AuthResponse, AdminStats, Paginated, Category,
  Submission, SubmissionPage, DeveloperOptions, QaRun,
  GameIssuePage, GameIssue, AdminGameUpload,
  EarningsStatement, EarningsOverview, MonthEarningRow, GameStats, GamesSummary, Referrals, MonthEstimate,
} from "../types";

const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

/** An API error that keeps the response body, for endpoints that return details with an error. */
export class ApiError extends Error {
  constructor(message: string, public status: number, public data: unknown) {
    super(message);
  }
}

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("mg_token");
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers as Record<string, string>),
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error((err as { message?: string }).message ?? "Request failed");
  }
  return res.json() as Promise<T>;
}

export const api = {
  // Auth
  register: (body: { username: string; email: string; password: string }) =>
    request<AuthResponse>("/api/auth/register", { method: "POST", body: JSON.stringify(body) }),

  login: (body: { email: string; password: string }) =>
    request<AuthResponse>("/api/auth/login", { method: "POST", body: JSON.stringify(body) }),

  adminLogin: (body: { email: string; password: string }) =>
    request<AuthResponse>("/api/auth/admin-login", { method: "POST", body: JSON.stringify(body) }),

  googleAuth: (accessToken: string) =>
    request<AuthResponse>("/api/auth/google", { method: "POST", body: JSON.stringify({ accessToken }) }),

  facebookAuth: (accessToken: string) =>
    request<AuthResponse>("/api/auth/facebook", { method: "POST", body: JSON.stringify({ accessToken }) }),

  discordAuth: (code: string, redirectUri: string) =>
    request<AuthResponse>("/api/auth/discord", { method: "POST", body: JSON.stringify({ code, redirectUri }) }),

  me: () => request<User>("/api/auth/me"),

  // Games
  getGames: (params?: { category?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.category && params.category !== "All") qs.set("category", params.category);
    if (params?.search) qs.set("search", params.search);
    return request<Game[]>(`/api/games?${qs.toString()}`);
  },

  getGameBySlug: (slug: string) => request<Game>(`/api/games/${slug}`),

  createGame: (data: Partial<Game>) =>
    request<Game>("/api/games", { method: "POST", body: JSON.stringify(data) }),

  updateGame: (id: string, data: Partial<Game>) =>
    request<Game>(`/api/games/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  deleteGame: (id: string) =>
    request<{ message: string }>(`/api/games/${id}`, { method: "DELETE" }),

  likeGame: (gameId: string) =>
    request<{ likes: number; dislikes: number; liked: boolean; disliked: boolean }>(
      `/api/games/${gameId}/like`,
      { method: "POST" }
    ),

  dislikeGame: (gameId: string) =>
    request<{ likes: number; dislikes: number; liked: boolean; disliked: boolean }>(
      `/api/games/${gameId}/dislike`,
      { method: "POST" }
    ),

  // Categories
  getCategories: () => request<Category[]>("/api/categories"),

  createCategory: (data: Partial<Category>) =>
    request<Category>("/api/categories", { method: "POST", body: JSON.stringify(data) }),

  updateCategory: (id: string, data: Partial<Category>) =>
    request<Category>(`/api/categories/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  deleteCategory: (id: string) =>
    request<{ message: string }>(`/api/categories/${id}`, { method: "DELETE" }),

  // Users
  getProfile: () => request<User>("/api/users/profile"),

  setAvatar: (avatar: string | null) =>
    request<{ avatar: string | null }>("/api/users/avatar", { method: "PATCH", body: JSON.stringify({ avatar }) }),

  getFavorites: () => request<Game[]>("/api/users/favorites"),

  addFavorite: (gameId: string) =>
    request<{ message: string }>(`/api/users/favorites/${gameId}`, { method: "POST" }),

  removeFavorite: (gameId: string) =>
    request<{ message: string }>(`/api/users/favorites/${gameId}`, { method: "DELETE" }),

  /** Reports a problem with a live game. Works without logging in. */
  reportGameIssue: (gameId: string, body: { source: "auto" | "player"; kind: string; message?: string; details?: string }) =>
    request<{ message: string }>(`/api/games/${gameId}/issues`, { method: "POST", body: JSON.stringify(body) }),

  /** "Play Now" was pressed: counts the play, signed in or not */
  startPlay: (gameId: string) =>
    request<{ play: string }>(`/api/games/${gameId}/play`, { method: "POST" }),

  /** Adds time to that play. A beacon, so it also arrives while the page is closing. */
  sendPlayTime: (play: string, seconds: number) =>
    navigator.sendBeacon(`${BASE}/api/games/plays/${play}/time/${seconds}`),

  /** An ad was seen on this game's page */
  adSeen: (gameId: string) => navigator.sendBeacon(`${BASE}/api/games/${gameId}/ad-seen`),

  /** Adds the game to the signed-in player's history */
  recordPlay: (gameId: string) =>
    request<{ message: string }>(`/api/users/history/${gameId}`, { method: "POST" }),

  // Admin
  getAdminStats: () => request<AdminStats>("/api/admin/stats"),

  getAdminGames: (params?: { page?: number; limit?: number; search?: string; category?: string }) => {
    const qs = new URLSearchParams();
    qs.set("page", String(params?.page ?? 1));
    qs.set("limit", String(params?.limit ?? 10));
    if (params?.search) qs.set("search", params.search);
    if (params?.category && params.category !== "All") qs.set("category", params.category);
    return request<Paginated<Game>>(`/api/admin/games?${qs.toString()}`);
  },

  getAdminCategories: (params?: { page?: number; limit?: number; search?: string; section?: string }) => {
    const qs = new URLSearchParams();
    qs.set("page", String(params?.page ?? 1));
    qs.set("limit", String(params?.limit ?? 20));
    if (params?.search) qs.set("search", params.search);
    if (params?.section && params.section !== "all") qs.set("section", params.section);
    return request<Paginated<Category>>(`/api/admin/categories?${qs.toString()}`);
  },

  getAdminUsers: (params?: { page?: number; limit?: number; search?: string }) => {
    const qs = new URLSearchParams();
    qs.set("page", String(params?.page ?? 1));
    qs.set("limit", String(params?.limit ?? 10));
    if (params?.search) qs.set("search", params.search);
    return request<Paginated<User>>(`/api/admin/users?${qs.toString()}`);
  },

  updateUserRole: (userId: string, role: "user" | "developer" | "admin") =>
    request<User>(`/api/admin/users/${userId}/role`, {
      method: "PATCH",
      body: JSON.stringify({ role }),
    }),

  uploadImage: async (file: File): Promise<{ url: string }> => {
    const token = getToken();
    const formData = new FormData();
    formData.append("image", file);
    const res = await fetch(`${BASE}/api/admin/upload`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: res.statusText }));
      throw new Error((err as { message?: string }).message ?? "Upload failed");
    }
    return res.json();
  },

  uploadVideo: (file: File, onProgress?: (percent: number) => void) =>
    uploadWithProgress<{ url: string }>("/api/admin/upload-video", "video", file, onProgress),

  /** Uploads a game ZIP and runs the build checks. Rejects with ApiError (status 422,
   *  data: AdminGameUpload without url) when checks fail; pass force to keep it anyway. */
  uploadGameZip: (file: File, onProgress?: (percent: number) => void, force = false) =>
    uploadWithProgress<AdminGameUpload>(`/api/admin/upload-game${force ? "?force=1" : ""}`, "game", file, onProgress),

  getAdminIssues: (params: { status?: "open" | "resolved"; source?: string; page?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    qs.set("status", params.status ?? "open");
    if (params.source) qs.set("source", params.source);
    qs.set("page", String(params.page ?? 1));
    qs.set("limit", String(params.limit ?? 20));
    return request<GameIssuePage>(`/api/admin/issues?${qs.toString()}`);
  },

  setIssueResolved: (id: string, resolved: boolean) =>
    request<GameIssue>(`/api/admin/issues/${id}`, { method: "PATCH", body: JSON.stringify({ resolved }) }),

  // ── Developer portal ──────────────────────────────────────────────
  developerOptions: () => request<DeveloperOptions>("/api/developer/options"),

  invitedBy: (code: string) => request<{ name: string }>(`/api/developer/invite/${encodeURIComponent(code)}`),

  myReferrals: () => request<Referrals>("/api/developer/referrals"),

  becomeDeveloper: (studioName: string, ref?: string) =>
    request<User>("/api/developer/become", { method: "POST", body: JSON.stringify({ studioName, ref }) }),

  developerUploadImage: (file: File) =>
    uploadWithProgress<{ url: string }>("/api/developer/upload-image", "image", file),

  myGamesSummary: () => request<GamesSummary>("/api/developer/stats"),

  getGameStats: (submissionId: string, days: number) =>
    request<GameStats>(`/api/developer/submissions/${submissionId}/stats?days=${days}`),

  myEarnings: () => request<EarningsStatement>("/api/developer/earnings"),

  mySubmissions: () => request<Submission[]>("/api/developer/submissions"),

  createSubmission: (body: Partial<Submission>) =>
    request<Submission>("/api/developer/submissions", { method: "POST", body: JSON.stringify(body) }),

  getSubmission: (id: string) => request<Submission>(`/api/developer/submissions/${id}`),

  updateSubmission: (id: string, body: Partial<Submission>) =>
    request<Submission>(`/api/developer/submissions/${id}`, { method: "PUT", body: JSON.stringify(body) }),

  deleteSubmission: (id: string) =>
    request<{ message: string }>(`/api/developer/submissions/${id}`, { method: "DELETE" }),

  uploadSubmissionBuild: (id: string, file: File, onProgress?: (percent: number) => void) =>
    uploadWithProgress<Submission>(`/api/developer/submissions/${id}/build`, "game", file, onProgress),

  recheckSubmission: (id: string) =>
    request<Submission>(`/api/developer/submissions/${id}/recheck`, { method: "POST" }),

  saveQaRun: (id: string, run: QaRun) =>
    request<Submission>(`/api/developer/submissions/${id}/qa`, { method: "POST", body: JSON.stringify(run) }),

  submitSubmission: (id: string, note?: string) =>
    request<Submission>(`/api/developer/submissions/${id}/submit`, { method: "POST", body: JSON.stringify({ note }) }),

  withdrawSubmission: (id: string) =>
    request<Submission>(`/api/developer/submissions/${id}/withdraw`, { method: "POST" }),

  sendDeveloperMessage: (id: string, text: string) =>
    request<Submission>(`/api/developer/submissions/${id}/messages`, { method: "POST", body: JSON.stringify({ text }) }),

  // ── Admin: developer earnings (amounts are whole US cents) ────────
  getEarningsOverview: () => request<EarningsOverview>("/api/admin/earnings"),

  getMonthEarnings: (month: string) => request<MonthEarningRow[]>(`/api/admin/earnings/months/${month}`),

  getMonthEstimate: (month: string) => request<MonthEstimate>(`/api/admin/earnings/months/${month}/estimate`),

  syncAdIncome: () => request<{ message: string }>("/api/admin/earnings/sync", { method: "POST" }),

  /** Sets what a game earned in a month, before the split; null removes the amount. */
  setGameEarning: (month: string, gameId: string, netCents: number | null) =>
    request<{ netCents: number | null; sharePercent: number; referralCents: number }>(`/api/admin/earnings/months/${month}/${gameId}`, {
      method: "PUT", body: JSON.stringify({ netCents }),
    }),

  removeReferral: (id: string) =>
    request<{ message: string }>(`/api/admin/earnings/developers/${id}/referral`, { method: "DELETE" }),

  getDeveloperStatement: (id: string) => request<EarningsStatement>(`/api/admin/earnings/developers/${id}`),

  recordPayout: (body: { developer: string; amountCents: number; paidAt: string; reference: string }) =>
    request<unknown>("/api/admin/earnings/payouts", { method: "POST", body: JSON.stringify(body) }),

  deletePayout: (id: string) =>
    request<{ message: string }>(`/api/admin/earnings/payouts/${id}`, { method: "DELETE" }),

  // ── Admin moderation ──────────────────────────────────────────────
  getAdminSubmissions: (params: { status?: string; page?: number; limit?: number; search?: string }) => {
    const qs = new URLSearchParams();
    if (params.status) qs.set("status", params.status);
    qs.set("page", String(params.page ?? 1));
    qs.set("limit", String(params.limit ?? 20));
    if (params.search) qs.set("search", params.search);
    return request<SubmissionPage>(`/api/admin/submissions?${qs.toString()}`);
  },

  getAdminSubmission: (id: string) => request<Submission>(`/api/admin/submissions/${id}`),

  moderateSubmission: (
    id: string,
    action: "review" | "approve" | "request-changes" | "reject" | "recheck" | "messages",
    body: Record<string, unknown> = {}
  ) =>
    request<Submission>(`/api/admin/submissions/${id}/${action}`, { method: "POST", body: JSON.stringify(body) }),
};

// Multipart upload via XHR (not fetch) so large uploads can report progress (0–100).
function uploadWithProgress<T>(
  path: string, field: string, file: File, onProgress?: (percent: number) => void
): Promise<T> {
  return new Promise((resolve, reject) => {
    const token = getToken();
    const formData = new FormData();
    formData.append(field, file);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${BASE}${path}`);
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      let body: unknown = {};
      try { body = JSON.parse(xhr.responseText); } catch { /* non-JSON response */ }
      if (xhr.status >= 200 && xhr.status < 300) resolve(body as T);
      else reject(new ApiError((body as { message?: string }).message ?? `Upload failed (${xhr.status})`, xhr.status, body));
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.send(formData);
  });
}
