"use client";
import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  api,
  getSession,
  isLoggedIn,
  saveToken,
  saveSession,
  type Channel,
  type AnalyticsResponse,
} from "@/lib/api";

// ── Reads ?token= from the OAuth redirect ───────────────
function TokenHandler() {
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    const token = searchParams.get("token");
    if (!token) return;
    // Save token first
    saveToken(token);
    // Fetch full session from /me
    api
      .getMe()
      .then((me) => {
        saveSession(me);
        // Clean URL without reloading
        router.replace("/dashboard");
      })
      .catch(() => {
        // Even if /me fails, stay on dashboard with the token saved
        router.replace("/dashboard");
      });
  }, [searchParams, router]);

  return null;
}

function fmtNum(n: number): string {
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1) + "K";
  return n.toLocaleString();
}

function KpiCard({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color?: string;
}) {
  return (
    <div className="card" style={{ padding: "24px 28px" }}>
      <div
        className="mono"
        style={{
          fontSize: 9,
          color: "var(--text-3)",
          letterSpacing: "0.1em",
          marginBottom: 12,
        }}
      >
        {label}
      </div>
      <div
        className="display"
        style={{
          fontSize: 30,
          fontWeight: 700,
          lineHeight: 1,
          color: color ?? "var(--text)",
        }}
      >
        {value}
      </div>
    </div>
  );
}

const QUICK = [
  {
    href: "/analytics",
    label: "View full analytics",
    icon: "◈",
    desc: "Daily · weekly · monthly charts",
  },
  {
    href: "/strategist",
    label: "Generate AI ideas",
    icon: "◎",
    desc: "Claude Sonnet · AWS Bedrock",
  },
  {
    href: "/recommendations",
    label: "Browse recommendations",
    icon: "◇",
    desc: "Accept or reject AI concepts",
  },
  {
    href: "/channel",
    label: "Channel deep-dive",
    icon: "◉",
    desc: "Videos · overviews · top stats",
  },
];

export default function DashboardPage() {
  const router = useRouter();
  const [channel, setChannel] = useState<Channel | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Wait a tick so TokenHandler can save the token first
    const timer = setTimeout(() => {
      if (!isLoggedIn()) {
        router.replace("/");
        return;
      }
      const s = getSession();
      const ch = s?.channels?.[0];
      if (!ch) {
        setLoading(false);
        return;
      }
      setChannel(ch);
      api
        .getAnalytics(ch.channel_id)
        .then(setAnalytics)
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [router]);

  const s = analytics?.summary;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 36 }}>
      {/* Handles ?token= in URL after OAuth */}
      <Suspense>
        <TokenHandler />
      </Suspense>

      {/* Header */}
      <div className="anim-fade-up">
        <div
          className="mono"
          style={{
            fontSize: 10,
            color: "var(--text-3)",
            letterSpacing: "0.1em",
            marginBottom: 8,
          }}
        >
          /OVERVIEW
        </div>
        <h1 className="display" style={{ fontSize: 32, fontWeight: 700 }}>
          {channel ? `Welcome back` : "Dashboard"}
        </h1>
        {channel && (
          <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 4 }}>
            {channel.title}
          </p>
        )}
      </div>

      {error && (
        <div
          className="card"
          style={{
            padding: "14px 20px",
            borderColor: "var(--red-border)",
            color: "var(--red)",
            fontSize: 13,
          }}
        >
          ⚠ {error}
        </div>
      )}

      {!channel && !loading && (
        <div className="card" style={{ padding: 40, textAlign: "center" }}>
          <p style={{ color: "var(--text-2)", marginBottom: 20 }}>
            No channel connected yet.
          </p>
          <a
            href={`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/auth/youtube`}
            className="btn btn-primary"
          >
            Connect YouTube
          </a>
        </div>
      )}

      {/* KPI row 1 */}
      <div
        className="anim-fade-up anim-1"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3,1fr)",
          gap: 14,
        }}
      >
        {loading ? (
          [0, 1, 2].map((i) => (
            <div key={i} className="skeleton" style={{ height: 110 }} />
          ))
        ) : s ? (
          <>
            <KpiCard label="TOTAL VIEWS" value={fmtNum(s.total_views)} />
            <KpiCard
              label="WATCH TIME (MIN)"
              value={fmtNum(s.total_watch_time)}
            />
            <KpiCard
              label="NET SUBSCRIBERS"
              value={
                (s.net_subscribers >= 0 ? "+" : "") + fmtNum(s.net_subscribers)
              }
              color={s.net_subscribers >= 0 ? "var(--green)" : "var(--red)"}
            />
          </>
        ) : null}
      </div>

      {/* KPI row 2 */}
      <div
        className="anim-fade-up anim-2"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3,1fr)",
          gap: 14,
        }}
      >
        {loading ? (
          [0, 1, 2].map((i) => (
            <div key={i} className="skeleton" style={{ height: 110 }} />
          ))
        ) : s ? (
          <>
            <KpiCard
              label="SUBS GAINED"
              value={fmtNum(s.total_subscribers_gained)}
              color="var(--green)"
            />
            <KpiCard
              label="SUBS LOST"
              value={fmtNum(s.total_subscribers_lost)}
              color="var(--red)"
            />
            <KpiCard
              label="AVG WATCH/VIEW (MIN)"
              value={s.avg_watch_per_view?.toFixed(2) ?? "—"}
            />
          </>
        ) : null}
      </div>

      {/* Highlights */}
      {analytics?.highlights && (
        <div
          className="anim-fade-up anim-3"
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}
        >
          <div
            className="card"
            style={{
              padding: "22px 26px",
              borderLeft: "3px solid var(--green)",
            }}
          >
            <div
              className="mono"
              style={{ fontSize: 9, color: "var(--text-3)", marginBottom: 8 }}
            >
              BEST DAY
            </div>
            <div
              className="display"
              style={{ fontSize: 24, fontWeight: 700, color: "var(--green)" }}
            >
              {fmtNum(analytics.highlights.best_day_views.views)} views
            </div>
            <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 4 }}>
              {analytics.highlights.best_day_views.date}
            </div>
          </div>
          <div
            className="card"
            style={{ padding: "22px 26px", borderLeft: "3px solid var(--red)" }}
          >
            <div
              className="mono"
              style={{ fontSize: 9, color: "var(--text-3)", marginBottom: 8 }}
            >
              WORST DAY
            </div>
            <div
              className="display"
              style={{ fontSize: 24, fontWeight: 700, color: "var(--red)" }}
            >
              {fmtNum(analytics.highlights.worst_day_views.views)} views
            </div>
            <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 4 }}>
              {analytics.highlights.worst_day_views.date}
            </div>
          </div>
        </div>
      )}

      {/* Quick links */}
      <div className="anim-fade-up anim-4">
        <div
          className="mono"
          style={{
            fontSize: 10,
            color: "var(--text-3)",
            letterSpacing: "0.1em",
            marginBottom: 14,
          }}
        >
          QUICK ACCESS
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2,1fr)",
            gap: 12,
          }}
        >
          {QUICK.map(({ href, label, icon, desc }) => (
            <Link
              key={href}
              href={href}
              style={{
                textDecoration: "none",
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: "20px 24px",
              }}
              className="card"
            >
              <div style={{ fontSize: 24, color: "var(--red)", flexShrink: 0 }}>
                {icon}
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 3 }}>
                  {label}
                </div>
                <div
                  className="mono"
                  style={{ fontSize: 10, color: "var(--text-3)" }}
                >
                  {desc}
                </div>
              </div>
              <div
                style={{
                  marginLeft: "auto",
                  color: "var(--text-3)",
                  fontSize: 18,
                }}
              >
                →
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
