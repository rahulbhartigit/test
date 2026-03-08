const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const K_TOKEN = "yt_token";
const K_SESSION = "yt_session";

// ── Types ────────────────────────────────────────────────

export interface Channel {
  channel_id: string;
  title: string;
  description: string;
  thumbnail_url: string;
  subscriber_count: number;
  video_count: number;
  view_count: number;
  last_updated: string | null;
}

export interface MeResponse {
  user: {
    id: string;
    name: string;
    email: string;
    oauth_provider: string;
    created_at: string | null;
  };
  channels: Channel[];
}

export interface DailyStat {
  date: string;
  views: number;
  watch_time: number;
  subs_gained: number;
  subs_lost: number;
  net_subs: number;
  avg_watch_per_view: number;
  views_growth_rate: number;
}

export interface WeeklyStat {
  week: string;
  views: number;
  watch_time: number;
  net_subs: number;
}

export interface MonthlyStat {
  month: string;
  views: number;
  watch_time: number;
  net_subs: number;
}

export interface AnalyticsResponse {
  summary: {
    total_views: number;
    total_watch_time: number;
    total_subscribers_gained: number;
    total_subscribers_lost: number;
    net_subscribers: number;
    avg_watch_per_view: number;
  };
  highlights: {
    best_day_views: { date: string | null; views: number };
    worst_day_views: { date: string | null; views: number };
  };
  daily: DailyStat[];
  weekly: WeeklyStat[];
  monthly: MonthlyStat[];
}

export interface VideoOverview {
  video_id: string;
  start_date: string;
  end_date: string;
  total_views: number;
  avg_view_duration: number;
  total_likes: number;
  total_dislikes: number;
  total_comments: number;
  total_shares: number;
}

export interface ChannelDataResponse {
  channel: Channel;
  daily_stats: DailyStat[];
  video_overviews: VideoOverview[];
}

export interface Recommendation {
  id: string;
  title: string;
  description: string;
  rationale: string;
  confidence_score: number;
  video_type: string;
  status: "NEW" | "ACCEPTED" | "REJECTED";
  created_at: string;
  updated_at: string | null;
}

export interface RecommendationsResponse {
  channel_id: string;
  recommendations: Recommendation[];
}

export interface GenerateIdeasResponse {
  source: "cache" | "ai";
  recommendations: Recommendation[];
}

// ── Auth helpers ─────────────────────────────────────────

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(K_TOKEN);
}

export function saveToken(token: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(K_TOKEN, token);
}

export function getSession(): MeResponse | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(K_SESSION);
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSession(s: MeResponse): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(K_SESSION, JSON.stringify(s));
}

export function clearAuth(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(K_TOKEN);
  localStorage.removeItem(K_SESSION);
}

export function isLoggedIn(): boolean {
  return !!getToken();
}

export function decodeJwt(token: string): Record<string, any> | null {
  try {
    return JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
    );
  } catch {
    return null;
  }
}

// ── Fetch wrapper ────────────────────────────────────────

async function req<T>(path: string, opts?: RequestInit): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(opts?.headers ?? {}),
    },
  });
  if (!res.ok) throw new Error((await res.text()) || `HTTP ${res.status}`);
  return res.json();
}

// ── API calls ────────────────────────────────────────────

export const api = {
  youtubeAuthUrl: () => `${BASE}/auth/youtube`,
  getMe: () => req<MeResponse>("/me"),
  getAnalytics: (cid: string) => req<AnalyticsResponse>(`/analytics/${cid}`),
  getChannel: (cid: string) => req<ChannelDataResponse>(`/channel/${cid}`),
  generateIdeas: (cid: string) =>
    req<GenerateIdeasResponse>(`/generate-ideas/${cid}`, { method: "POST" }),
  getRecommendations: (cid: string) =>
    req<RecommendationsResponse>(`/recommendations/${cid}`),
  updateRecommendationStatus: (id: string, status: string) =>
    req<{ message: string; recommendation_id: string; status: string }>(
      `/recommendations/${id}/status?status=${status}`,
      { method: "PATCH" },
    ),
};
