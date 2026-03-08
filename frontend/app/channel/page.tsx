"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  api,
  getSession,
  isLoggedIn,
  type ChannelDataResponse,
} from "@/lib/api";

function fmtNum(n: number): string {
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1) + "K";
  return n.toLocaleString();
}
function fmtDur(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.round(s % 60);
  return `${m}:${String(sec).padStart(2, "0")}`;
}

export default function ChannelPage() {
  const router = useRouter();
  const [data, setData] = useState<ChannelDataResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [videoTab, setVideoTab] = useState<"views" | "likes" | "comments">(
    "views",
  );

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
      .getChannel(ch.channel_id)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [router]);

  const sortedVideos =
    data?.video_overviews?.slice().sort((a, b) => {
      if (videoTab === "views") return b.total_views - a.total_views;
      if (videoTab === "likes") return b.total_likes - a.total_likes;
      return b.total_comments - a.total_comments;
    }) || [];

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
          /CHANNEL
        </div>
        <h1 className="display" style={{ fontSize: 32, fontWeight: 700 }}>
          Channel Data
        </h1>
        <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 4 }}>
          Full channel info and video performance from the last 90 days.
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
      {loading && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {[200, 120, 300].map((h, i) => (
            <div
              key={i}
              className="skeleton"
              style={{ height: h, borderRadius: 14 }}
            />
          ))}
        </div>
      )}

      {!loading && data && (
        <>
          {/* Channel hero */}
          <div
            className="card anim-fade-up anim-1"
            style={{
              padding: "28px 32px",
              display: "flex",
              alignItems: "center",
              gap: 24,
            }}
          >
            {data.channel.thumbnail_url ? (
              <img
                src={data.channel.thumbnail_url}
                alt=""
                width={72}
                height={72}
                style={{
                  borderRadius: "50%",
                  objectFit: "cover",
                  flexShrink: 0,
                }}
              />
            ) : (
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: "50%",
                  background: "var(--red)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 28,
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                {data.channel.title[0]}
              </div>
            )}
            <div style={{ flex: 1 }}>
              <h2
                className="display"
                style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}
              >
                {data.channel.title}
              </h2>
              <p
                style={{
                  fontSize: 12,
                  color: "var(--text-2)",
                  lineHeight: 1.6,
                  maxWidth: 600,
                }}
              >
                {data.channel.description?.slice(0, 180)}
                {(data.channel.description?.length || 0) > 180 ? "…" : ""}
              </p>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
                flexShrink: 0,
              }}
            >
              {[
                { l: "SUBSCRIBERS", v: fmtNum(data.channel.subscriber_count) },
                { l: "TOTAL VIDEOS", v: fmtNum(data.channel.video_count) },
                { l: "TOTAL VIEWS", v: fmtNum(data.channel.view_count) },
                {
                  l: "LAST SYNC",
                  v: data.channel.last_updated
                    ? new Date(data.channel.last_updated).toLocaleDateString()
                    : "—",
                },
              ].map(({ l, v }) => (
                <div
                  key={l}
                  style={{
                    background: "var(--surface-2)",
                    borderRadius: 8,
                    padding: "10px 14px",
                  }}
                >
                  <div
                    className="mono"
                    style={{
                      fontSize: 9,
                      color: "var(--text-3)",
                      marginBottom: 4,
                    }}
                  >
                    {l}
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 700 }}>{v}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Video table */}
          <div
            className="card anim-fade-up anim-2"
            style={{ padding: "24px 28px" }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 18,
              }}
            >
              <div
                className="mono"
                style={{ fontSize: 10, color: "var(--text-3)" }}
              >
                VIDEO OVERVIEWS · {data.video_overviews.length} VIDEOS
              </div>
              <div style={{ display: "flex", gap: 4 }}>
                {(["views", "likes", "comments"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setVideoTab(t)}
                    className="mono"
                    style={{
                      padding: "5px 12px",
                      borderRadius: 6,
                      fontSize: 10,
                      border: "none",
                      cursor: "pointer",
                      background:
                        videoTab === t
                          ? "var(--surface-3)"
                          : "var(--surface-2)",
                      color: videoTab === t ? "var(--text)" : "var(--text-3)",
                      border:
                        videoTab === t
                          ? "1px solid var(--border-2)"
                          : "1px solid var(--border)",
                    }}
                  >
                    {t.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {sortedVideos.length === 0 ? (
              <div
                style={{
                  padding: 32,
                  textAlign: "center",
                  color: "var(--text-3)",
                  fontSize: 13,
                }}
              >
                No video data available.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                {/* Header */}
                <div
                  className="mono"
                  style={{
                    display: "grid",
                    gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 1fr",
                    gap: 12,
                    padding: "8px 14px",
                    fontSize: 9,
                    color: "var(--text-3)",
                    borderBottom: "1px solid var(--border)",
                  }}
                >
                  <span>VIDEO ID</span>
                  <span>VIEWS</span>
                  <span>AVG DURATION</span>
                  <span>LIKES</span>
                  <span>COMMENTS</span>
                  <span>SHARES</span>
                </div>
                {sortedVideos.slice(0, 20).map((v, i) => (
                  <div
                    key={v.video_id}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 1fr",
                      gap: 12,
                      padding: "11px 14px",
                      fontSize: 13,
                      background:
                        i % 2 === 0 ? "transparent" : "var(--surface-2)",
                      borderRadius: 6,
                      alignItems: "center",
                    }}
                  >
                    <a
                      href={`https://youtube.com/watch?v=${v.video_id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mono"
                      style={{
                        fontSize: 11,
                        color: "var(--blue)",
                        textDecoration: "none",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {v.video_id}
                    </a>
                    <span style={{ fontWeight: 600 }}>
                      {fmtNum(v.total_views)}
                    </span>
                    <span className="mono" style={{ fontSize: 11 }}>
                      {fmtDur(v.avg_view_duration)}
                    </span>
                    <span>{fmtNum(v.total_likes)}</span>
                    <span>{fmtNum(v.total_comments)}</span>
                    <span>{fmtNum(v.total_shares)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent daily stats */}
          {data.daily_stats.length > 0 && (
            <div
              className="card anim-fade-up anim-3"
              style={{ padding: "24px 28px" }}
            >
              <div
                className="mono"
                style={{
                  fontSize: 10,
                  color: "var(--text-3)",
                  marginBottom: 16,
                }}
              >
                LAST 7 DAYS SNAPSHOT
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <div
                  className="mono"
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr",
                    gap: 12,
                    padding: "8px 12px",
                    fontSize: 9,
                    color: "var(--text-3)",
                    borderBottom: "1px solid var(--border)",
                  }}
                >
                  <span>DATE</span>
                  <span>VIEWS</span>
                  <span>WATCH TIME</span>
                  <span>SUBS +</span>
                  <span>SUBS −</span>
                </div>
                {data.daily_stats
                  .slice(-7)
                  .reverse()
                  .map((d, i) => (
                    <div
                      key={d.date}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr",
                        gap: 12,
                        padding: "10px 12px",
                        fontSize: 13,
                        background:
                          i % 2 === 0 ? "transparent" : "var(--surface-2)",
                        borderRadius: 6,
                      }}
                    >
                      <span
                        className="mono"
                        style={{ fontSize: 11, color: "var(--text-2)" }}
                      >
                        {d.date}
                      </span>
                      <span style={{ fontWeight: 600 }}>{fmtNum(d.views)}</span>
                      <span style={{ color: "var(--blue)" }}>
                        {fmtNum(Math.round(d.watch_time))}
                      </span>
                      <span style={{ color: "var(--green)" }}>
                        {d.subs_gained}
                      </span>
                      <span style={{ color: "var(--red)" }}>{d.subs_lost}</span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
