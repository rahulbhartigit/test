"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getSession, isLoggedIn, type AnalyticsResponse } from "@/lib/api";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

function fmtNum(n: number): string {
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1) + "K";
  return n.toLocaleString();
}

function Tip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="card mono"
      style={{ padding: "10px 14px", fontSize: 11, minWidth: 130 }}
    >
      <div style={{ color: "var(--text-3)", marginBottom: 4 }}>{label}</div>
      {payload.map((p: any) => (
        <div
          key={p.name}
          style={{
            color: p.color,
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <span>{p.name}</span>
          <strong>{p.value?.toLocaleString()}</strong>
        </div>
      ))}
    </div>
  );
}

type Tab = "daily" | "weekly" | "monthly";

export default function AnalyticsPage() {
  const router = useRouter();
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("daily");

  useEffect(() => {
    if (!isLoggedIn()) {
      router.replace("/");
      return;
    }
    const ch = getSession()?.channels?.[0];
    if (!ch) {
      setLoading(false);
      return;
    }
    api
      .getAnalytics(ch.channel_id)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [router]);

  const s = data?.summary;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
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
          /ANALYTICS
        </div>
        <h1 className="display" style={{ fontSize: 32, fontWeight: 700 }}>
          Analytics
        </h1>
        <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 4 }}>
          90-day performance data from YouTube Analytics API
        </p>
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

      {/* Summary KPIs */}
      <div
        className="anim-fade-up anim-1"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3,1fr)",
          gap: 12,
        }}
      >
        {loading ? (
          [0, 1, 2].map((i) => (
            <div key={i} className="skeleton" style={{ height: 96 }} />
          ))
        ) : s ? (
          <>
            {[
              { l: "TOTAL VIEWS", v: fmtNum(s.total_views), c: "var(--text)" },
              {
                l: "WATCH TIME (MIN)",
                v: fmtNum(s.total_watch_time),
                c: "var(--blue)",
              },
              {
                l: "NET SUBSCRIBERS",
                v:
                  (s.net_subscribers >= 0 ? "+" : "") +
                  fmtNum(s.net_subscribers),
                c: s.net_subscribers >= 0 ? "var(--green)" : "var(--red)",
              },
            ].map(({ l, v, c }) => (
              <div key={l} className="card" style={{ padding: "20px 22px" }}>
                <div
                  className="mono"
                  style={{
                    fontSize: 9,
                    color: "var(--text-3)",
                    marginBottom: 8,
                  }}
                >
                  {l}
                </div>
                <div
                  className="display"
                  style={{ fontSize: 26, fontWeight: 700, color: c }}
                >
                  {v}
                </div>
              </div>
            ))}
          </>
        ) : null}
      </div>

      {/* Highlights */}
      {data?.highlights && (
        <div
          className="anim-fade-up anim-2"
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}
        >
          <div
            className="card"
            style={{
              padding: "18px 22px",
              borderLeft: "3px solid var(--green)",
            }}
          >
            <div
              className="mono"
              style={{ fontSize: 9, color: "var(--text-3)", marginBottom: 6 }}
            >
              BEST DAY · {data.highlights.best_day_views.date}
            </div>
            <div
              className="display"
              style={{ fontSize: 22, fontWeight: 700, color: "var(--green)" }}
            >
              {fmtNum(data.highlights.best_day_views.views)} views
            </div>
          </div>
          <div
            className="card"
            style={{ padding: "18px 22px", borderLeft: "3px solid var(--red)" }}
          >
            <div
              className="mono"
              style={{ fontSize: 9, color: "var(--text-3)", marginBottom: 6 }}
            >
              WORST DAY · {data.highlights.worst_day_views.date}
            </div>
            <div
              className="display"
              style={{ fontSize: 22, fontWeight: 700, color: "var(--red)" }}
            >
              {fmtNum(data.highlights.worst_day_views.views)} views
            </div>
          </div>
        </div>
      )}

      {/* Tab switcher */}
      <div className="anim-fade-up anim-2" style={{ display: "flex", gap: 4 }}>
        {(["daily", "weekly", "monthly"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="mono"
            style={{
              padding: "7px 16px",
              borderRadius: 8,
              fontSize: 10,
              letterSpacing: "0.08em",
              border: "none",
              cursor: "pointer",
              background: tab === t ? "var(--surface-3)" : "var(--surface)",
              color: tab === t ? "var(--text)" : "var(--text-3)",
              border:
                tab === t
                  ? "1px solid var(--border-2)"
                  : "1px solid var(--border)",
            }}
          >
            {t.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Charts */}
      {loading && (
        <div className="skeleton" style={{ height: 280, borderRadius: 14 }} />
      )}

      {!loading && data && tab === "daily" && (
        <>
          <div className="card anim-fade-up" style={{ padding: "24px 28px" }}>
            <div
              className="mono"
              style={{ fontSize: 10, color: "var(--text-3)", marginBottom: 16 }}
            >
              DAILY VIEWS
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={data.daily} margin={{ left: -10 }}>
                <defs>
                  <linearGradient id="vg" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor="var(--red)"
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--red)"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} />
                <YAxis />
                <Tooltip content={<Tip />} />
                <Area
                  type="monotone"
                  dataKey="views"
                  name="Views"
                  stroke="var(--red)"
                  fill="url(#vg)"
                  strokeWidth={2}
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}
          >
            <div className="card" style={{ padding: "24px 28px" }}>
              <div
                className="mono"
                style={{
                  fontSize: 10,
                  color: "var(--text-3)",
                  marginBottom: 16,
                }}
              >
                WATCH TIME (MIN)
              </div>
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={data.daily} margin={{ left: -10 }}>
                  <defs>
                    <linearGradient id="wg" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor="var(--blue)"
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="100%"
                        stopColor="var(--blue)"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} />
                  <YAxis />
                  <Tooltip content={<Tip />} />
                  <Area
                    type="monotone"
                    dataKey="watch_time"
                    name="Watch Time"
                    stroke="var(--blue)"
                    fill="url(#wg)"
                    strokeWidth={2}
                    dot={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="card" style={{ padding: "24px 28px" }}>
              <div
                className="mono"
                style={{
                  fontSize: 10,
                  color: "var(--text-3)",
                  marginBottom: 16,
                }}
              >
                SUBSCRIBER FLOW
              </div>
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={data.daily} margin={{ left: -10 }}>
                  <defs>
                    <linearGradient id="gg" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor="var(--green)"
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="100%"
                        stopColor="var(--green)"
                        stopOpacity={0}
                      />
                    </linearGradient>
                    <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor="var(--red)"
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="100%"
                        stopColor="var(--red)"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} />
                  <YAxis />
                  <Tooltip content={<Tip />} />
                  <Area
                    type="monotone"
                    dataKey="subs_gained"
                    name="Gained"
                    stroke="var(--green)"
                    fill="url(#gg)"
                    strokeWidth={1.5}
                    dot={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="subs_lost"
                    name="Lost"
                    stroke="var(--red)"
                    fill="url(#rg)"
                    strokeWidth={1.5}
                    dot={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}

      {!loading && data && tab === "weekly" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="card anim-fade-up" style={{ padding: "24px 28px" }}>
            <div
              className="mono"
              style={{ fontSize: 10, color: "var(--text-3)", marginBottom: 16 }}
            >
              WEEKLY VIEWS
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.weekly} margin={{ left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="week" tickFormatter={(w) => w.slice(5)} />
                <YAxis />
                <Tooltip content={<Tip />} />
                <Bar
                  dataKey="views"
                  name="Views"
                  fill="var(--red)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="card" style={{ padding: "24px 28px" }}>
            <div
              className="mono"
              style={{ fontSize: 10, color: "var(--text-3)", marginBottom: 16 }}
            >
              WEEKLY NET SUBSCRIBERS
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={data.weekly} margin={{ left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="week" tickFormatter={(w) => w.slice(5)} />
                <YAxis />
                <Tooltip content={<Tip />} />
                <Bar
                  dataKey="net_subs"
                  name="Net Subs"
                  fill="var(--green)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {!loading && data && tab === "monthly" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="card anim-fade-up" style={{ padding: "24px 28px" }}>
            <div
              className="mono"
              style={{ fontSize: 10, color: "var(--text-3)", marginBottom: 16 }}
            >
              MONTHLY VIEWS
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={data.monthly} margin={{ left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" tickFormatter={(m) => m.slice(0, 7)} />
                <YAxis />
                <Tooltip content={<Tip />} />
                <Line
                  type="monotone"
                  dataKey="views"
                  name="Views"
                  stroke="var(--red)"
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}
          >
            <div className="card" style={{ padding: "24px 28px" }}>
              <div
                className="mono"
                style={{
                  fontSize: 10,
                  color: "var(--text-3)",
                  marginBottom: 16,
                }}
              >
                MONTHLY WATCH TIME
              </div>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={data.monthly} margin={{ left: -10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="month" tickFormatter={(m) => m.slice(0, 7)} />
                  <YAxis />
                  <Tooltip content={<Tip />} />
                  <Line
                    type="monotone"
                    dataKey="watch_time"
                    name="Watch Time"
                    stroke="var(--amber)"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="card" style={{ padding: "24px 28px" }}>
              <div
                className="mono"
                style={{
                  fontSize: 10,
                  color: "var(--text-3)",
                  marginBottom: 16,
                }}
              >
                MONTHLY NET SUBS
              </div>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={data.monthly} margin={{ left: -10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="month" tickFormatter={(m) => m.slice(0, 7)} />
                  <YAxis />
                  <Tooltip content={<Tip />} />
                  <Bar
                    dataKey="net_subs"
                    name="Net Subs"
                    fill="var(--green)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
