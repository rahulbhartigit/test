"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getSession, isLoggedIn, type Recommendation } from "@/lib/api";

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function ConfidenceBar({ score }: { score: number }) {
  const color =
    score >= 80 ? "var(--green)" : score >= 60 ? "var(--amber)" : "var(--red)";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div
        style={{
          flex: 1,
          height: 4,
          background: "var(--border-2)",
          borderRadius: 2,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${score}%`,
            height: "100%",
            background: color,
            borderRadius: 2,
            transition: "width 0.8s ease",
          }}
        />
      </div>
      <span
        className="mono"
        style={{ fontSize: 11, color, minWidth: 32, textAlign: "right" }}
      >
        {score}%
      </span>
    </div>
  );
}

function IdeaCard({ rec, index }: { rec: Recommendation; index: number }) {
  const [open, setOpen] = useState(index === 0);

  const statusColor =
    rec.status === "ACCEPTED"
      ? "var(--green)"
      : rec.status === "REJECTED"
        ? "var(--red)"
        : "var(--amber)";

  const statusBg =
    rec.status === "ACCEPTED"
      ? "rgba(48,209,88,0.08)"
      : rec.status === "REJECTED"
        ? "rgba(255,59,48,0.08)"
        : "rgba(255,214,10,0.08)";

  return (
    <div
      className="card anim-fade-up"
      style={{ animationDelay: `${index * 0.08}s`, overflow: "hidden" }}
    >
      {/* Header — always visible */}
      <div
        onClick={() => setOpen((o) => !o)}
        style={{
          padding: "22px 26px",
          cursor: "pointer",
          display: "flex",
          alignItems: "flex-start",
          gap: 16,
        }}
      >
        {/* Index */}
        <div
          className="mono display"
          style={{
            fontSize: 13,
            color: "var(--red)",
            flexShrink: 0,
            paddingTop: 2,
          }}
        >
          {String(index + 1).padStart(2, "0")}
        </div>

        {/* Main */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 8,
              flexWrap: "wrap",
            }}
          >
            <h3
              style={{
                fontSize: 16,
                fontWeight: 700,
                lineHeight: 1.3,
                margin: 0,
              }}
            >
              {rec.title}
            </h3>
          </div>
          <div style={{ marginBottom: 10 }}>
            <ConfidenceBar score={rec.confidence_score} />
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <span
              className="tag tag-muted mono"
              style={{ fontSize: 9, letterSpacing: "0.08em" }}
            >
              {rec.video_type}
            </span>
            <span
              className="tag mono"
              style={{
                fontSize: 9,
                letterSpacing: "0.08em",
                color: statusColor,
                background: statusBg,
                border: `1px solid ${statusColor}30`,
              }}
            >
              {rec.status}
            </span>
            <span className="tag tag-muted mono" style={{ fontSize: 9 }}>
              {fmtDate(rec.created_at)}
            </span>
          </div>
        </div>

        {/* Chevron */}
        <div
          style={{
            color: "var(--text-3)",
            fontSize: 18,
            transition: "transform 0.2s",
            transform: open ? "rotate(90deg)" : "rotate(0deg)",
            flexShrink: 0,
          }}
        >
          ›
        </div>
      </div>

      {/* Expanded body */}
      {open && (
        <div
          style={{
            borderTop: "1px solid var(--border)",
            padding: "22px 26px 26px",
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          {/* Description */}
          <div>
            <div
              className="mono"
              style={{
                fontSize: 9,
                color: "var(--text-3)",
                letterSpacing: "0.1em",
                marginBottom: 8,
              }}
            >
              CONCEPT
            </div>
            <p
              style={{
                fontSize: 14,
                color: "var(--text-2)",
                lineHeight: 1.75,
                margin: 0,
              }}
            >
              {rec.description}
            </p>
          </div>

          {/* Rationale */}
          {rec.rationale && (
            <div
              style={{
                background: "rgba(255,59,48,0.04)",
                border: "1px solid rgba(255,59,48,0.12)",
                borderRadius: 8,
                padding: "16px 18px",
              }}
            >
              <div
                className="mono"
                style={{
                  fontSize: 9,
                  color: "var(--red)",
                  letterSpacing: "0.1em",
                  marginBottom: 8,
                }}
              >
                AI RATIONALE
              </div>
              <p
                style={{
                  fontSize: 13,
                  color: "var(--text-2)",
                  lineHeight: 1.75,
                  margin: 0,
                }}
              >
                {rec.rationale}
              </p>
            </div>
          )}

          {/* Confidence breakdown */}
          <div>
            <div
              className="mono"
              style={{
                fontSize: 9,
                color: "var(--text-3)",
                letterSpacing: "0.1em",
                marginBottom: 10,
              }}
            >
              CONFIDENCE SCORE
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                style={{
                  flex: 1,
                  height: 8,
                  background: "var(--border-2)",
                  borderRadius: 4,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${rec.confidence_score}%`,
                    height: "100%",
                    borderRadius: 4,
                    background:
                      rec.confidence_score >= 80
                        ? "linear-gradient(90deg,var(--green),#28c76f)"
                        : rec.confidence_score >= 60
                          ? "linear-gradient(90deg,var(--amber),#ffb300)"
                          : "linear-gradient(90deg,var(--red),#ff6b35)",
                    transition: "width 1s ease",
                  }}
                />
              </div>
              <span
                className="mono display"
                style={{
                  fontSize: 22,
                  fontWeight: 700,
                  color:
                    rec.confidence_score >= 80
                      ? "var(--green)"
                      : rec.confidence_score >= 60
                        ? "var(--amber)"
                        : "var(--red)",
                }}
              >
                {rec.confidence_score}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

type Source = "ai" | "cache" | null;

export default function StrategistPage() {
  const router = useRouter();
  const [recs, setRecs] = useState<Recommendation[]>([]);
  const [source, setSource] = useState<Source>(null);
  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [channelId, setChannelId] = useState<string | null>(null);
  const [channelName, setChannelName] = useState<string>("");

  useEffect(() => {
    if (!isLoggedIn()) {
      router.replace("/");
      return;
    }
    const s = getSession();
    const ch = s?.channels?.[0];
    if (ch) {
      setChannelId(ch.channel_id);
      setChannelName(ch.title);
    }
  }, [router]);

  async function generate() {
    if (!channelId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.generateIdeas(channelId);
      setRecs(res.recommendations ?? []);
      setSource(res.source);
      setGenerated(true);
    } catch (e: any) {
      setError(e.message || "Failed to generate ideas");
    } finally {
      setLoading(false);
    }
  }

  const avgConfidence = recs.length
    ? Math.round(recs.reduce((s, r) => s + r.confidence_score, 0) / recs.length)
    : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
      {/* Header */}
      <div
        className="anim-fade-up"
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <div>
          <div
            className="mono"
            style={{
              fontSize: 10,
              color: "var(--text-3)",
              letterSpacing: "0.1em",
              marginBottom: 8,
            }}
          >
            /AI STRATEGIST
          </div>
          <h1
            className="display"
            style={{ fontSize: 32, fontWeight: 700, marginBottom: 6 }}
          >
            Content Ideas
          </h1>
          <p style={{ fontSize: 13, color: "var(--text-2)" }}>
            Claude Sonnet analyses your top videos and generates data-backed
            ideas.
          </p>
        </div>
        {generated && (
          <button
            onClick={generate}
            disabled={loading}
            className="btn btn-ghost"
            style={{ fontSize: 12, gap: 8, flexShrink: 0 }}
          >
            <span
              style={{
                display: "inline-block",
                animation: loading ? "spin 0.8s linear infinite" : "none",
              }}
            >
              ↻
            </span>
            {loading ? "Generating…" : "Regenerate"}
          </button>
        )}
      </div>

      {/* Error */}
      {error && (
        <div
          className="card"
          style={{
            padding: "14px 20px",
            borderColor: "rgba(255,59,48,0.4)",
            color: "var(--red)",
            fontSize: 13,
          }}
        >
          ⚠ {error}
        </div>
      )}

      {/* Pre-generate state */}
      {!generated && !loading && (
        <div
          className="card anim-fade-up anim-1"
          style={{ padding: "56px 40px", textAlign: "center" }}
        >
          <div style={{ fontSize: 48, marginBottom: 20 }}>◎</div>
          <h2
            className="display"
            style={{ fontSize: 22, fontWeight: 700, marginBottom: 10 }}
          >
            Ready to generate ideas
          </h2>
          <p
            style={{
              fontSize: 14,
              color: "var(--text-2)",
              marginBottom: 8,
              maxWidth: 440,
              margin: "0 auto 8px",
            }}
          >
            Claude will analyse your top performing videos on{" "}
            <strong>{channelName || "your channel"}</strong> and generate 3
            optimised video ideas.
          </p>
          <p
            className="mono"
            style={{ fontSize: 10, color: "var(--text-3)", marginBottom: 32 }}
          >
            Results are cached for 3 days · Powered by AWS Bedrock
          </p>
          <button
            onClick={generate}
            className="btn btn-primary"
            style={{ padding: "14px 36px", fontSize: 15 }}
          >
            ◎ Generate AI Ideas
          </button>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div
            className="card"
            style={{
              padding: "28px 26px",
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  border: "2px solid var(--border-2)",
                  borderTopColor: "var(--red)",
                  borderRadius: "50%",
                  animation: "spin 0.8s linear infinite",
                  flexShrink: 0,
                }}
              />
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>
                  Claude is analysing your channel…
                </div>
                <div
                  className="mono"
                  style={{ fontSize: 11, color: "var(--text-3)" }}
                >
                  Reviewing top videos · Finding patterns · Generating ideas
                </div>
              </div>
            </div>
          </div>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="skeleton"
              style={{ height: 90, borderRadius: 12 }}
            />
          ))}
        </div>
      )}

      {/* Results */}
      {generated && !loading && recs.length > 0 && (
        <>
          {/* Meta row */}
          <div
            className="anim-fade-up"
            style={{ display: "flex", gap: 12, flexWrap: "wrap" }}
          >
            <div
              className="card"
              style={{
                padding: "14px 20px",
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              <span style={{ fontSize: 18 }}>◈</span>
              <div>
                <div
                  className="mono"
                  style={{
                    fontSize: 9,
                    color: "var(--text-3)",
                    marginBottom: 2,
                  }}
                >
                  IDEAS GENERATED
                </div>
                <div
                  className="display"
                  style={{ fontSize: 22, fontWeight: 700 }}
                >
                  {recs.length}
                </div>
              </div>
            </div>
            <div
              className="card"
              style={{
                padding: "14px 20px",
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              <span style={{ fontSize: 18 }}>◎</span>
              <div>
                <div
                  className="mono"
                  style={{
                    fontSize: 9,
                    color: "var(--text-3)",
                    marginBottom: 2,
                  }}
                >
                  AVG CONFIDENCE
                </div>
                <div
                  className="display"
                  style={{
                    fontSize: 22,
                    fontWeight: 700,
                    color:
                      avgConfidence >= 75 ? "var(--green)" : "var(--amber)",
                  }}
                >
                  {avgConfidence}%
                </div>
              </div>
            </div>
            <div
              className="card"
              style={{
                padding: "14px 20px",
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              <span style={{ fontSize: 18 }}>◇</span>
              <div>
                <div
                  className="mono"
                  style={{
                    fontSize: 9,
                    color: "var(--text-3)",
                    marginBottom: 2,
                  }}
                >
                  SOURCE
                </div>
                <div
                  className="display"
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: source === "cache" ? "var(--amber)" : "var(--green)",
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                  }}
                >
                  {source === "cache" ? "⚡ Cached" : "✦ Fresh AI"}
                </div>
              </div>
            </div>
          </div>

          {/* Idea cards */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {recs.map((rec, i) => (
              <IdeaCard key={rec.id} rec={rec} index={i} />
            ))}
          </div>

          {/* Footer note */}
          <div
            className="card"
            style={{
              padding: "14px 20px",
              display: "flex",
              gap: 10,
              alignItems: "center",
            }}
          >
            <span
              style={{ color: "var(--amber)", fontSize: 16, flexShrink: 0 }}
            >
              ◈
            </span>
            <p
              className="mono"
              style={{
                fontSize: 10,
                color: "var(--text-3)",
                margin: 0,
                lineHeight: 1.6,
              }}
            >
              Ideas are cached for 3 days. To accept or reject them, head to the{" "}
              <a
                href="/recommendations"
                style={{ color: "var(--red)", textDecoration: "none" }}
              >
                Recommendations
              </a>{" "}
              page. Regenerate to get fresh ideas from AWS Bedrock.
            </p>
          </div>
        </>
      )}

      {/* No results after generation */}
      {generated && !loading && recs.length === 0 && (
        <div className="card" style={{ padding: 40, textAlign: "center" }}>
          <p style={{ color: "var(--text-2)", marginBottom: 16 }}>
            No ideas were generated. This may be due to insufficient channel
            data.
          </p>
          <button onClick={generate} className="btn btn-primary">
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
