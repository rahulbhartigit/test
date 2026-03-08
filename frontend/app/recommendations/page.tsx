"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getSession, isLoggedIn, type Recommendation } from "@/lib/api";

function statusTag(s: string) {
  if (s === "ACCEPTED") return <span className="tag tag-green">{s}</span>;
  if (s === "REJECTED") return <span className="tag tag-red">{s}</span>;
  return <span className="tag tag-amber">NEW</span>;
}

function RecCard({
  rec,
  onStatus,
}: {
  rec: Recommendation;
  onStatus: (id: string, status: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const act = async (status: string) => {
    setLoading(true);
    try {
      await api.updateRecommendationStatus(rec.id, status);
      onStatus(rec.id, status);
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ padding: "22px 26px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 12,
        }}
      >
        <div
          style={{ flex: 1, cursor: "pointer" }}
          onClick={() => setOpen(!open)}
        >
          <div
            style={{
              display: "flex",
              gap: 8,
              alignItems: "center",
              marginBottom: 8,
            }}
          >
            {statusTag(rec.status)}
            <span
              className="mono"
              style={{ fontSize: 9, color: "var(--text-3)" }}
            >
              {rec.video_type}
            </span>
            <span
              className="mono"
              style={{
                fontSize: 9,
                color: "var(--text-3)",
                marginLeft: "auto",
              }}
            >
              {new Date(rec.created_at).toLocaleDateString()}
            </span>
          </div>
          <h4
            style={{
              fontSize: 15,
              fontWeight: 700,
              lineHeight: 1.4,
              marginBottom: 6,
            }}
          >
            {rec.title}
          </h4>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div
              style={{
                flex: 1,
                height: 2,
                background: "var(--border-2)",
                borderRadius: 2,
              }}
            >
              <div
                style={{
                  width: `${rec.confidence_score}%`,
                  height: "100%",
                  background:
                    rec.confidence_score >= 80
                      ? "var(--green)"
                      : rec.confidence_score >= 60
                        ? "var(--amber)"
                        : "var(--red)",
                }}
              />
            </div>
            <span
              className="mono"
              style={{ fontSize: 9, color: "var(--text-3)" }}
            >
              {rec.confidence_score}%
            </span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
          {rec.status !== "ACCEPTED" && (
            <button
              onClick={() => act("ACCEPTED")}
              disabled={loading}
              className="btn"
              style={{
                padding: "6px 14px",
                fontSize: 11,
                background: "var(--green-soft)",
                color: "var(--green)",
                border: "1px solid rgba(48,209,88,0.2)",
              }}
            >
              ✓ Accept
            </button>
          )}
          {rec.status !== "REJECTED" && (
            <button
              onClick={() => act("REJECTED")}
              disabled={loading}
              className="btn"
              style={{
                padding: "6px 14px",
                fontSize: 11,
                background: "var(--red-soft)",
                color: "var(--red)",
                border: "1px solid var(--red-border)",
              }}
            >
              ✕ Reject
            </button>
          )}
        </div>
      </div>
      {open && (
        <div
          style={{
            marginTop: 16,
            borderTop: "1px solid var(--border)",
            paddingTop: 16,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <p style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.7 }}>
            {rec.description}
          </p>
          <div
            style={{
              background: "var(--surface-2)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              padding: "12px 14px",
            }}
          >
            <div
              className="mono"
              style={{ fontSize: 9, color: "var(--text-3)", marginBottom: 4 }}
            >
              RATIONALE
            </div>
            <p
              style={{ fontSize: 12, color: "var(--text-2)", lineHeight: 1.7 }}
            >
              {rec.rationale}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function RecommendationsPage() {
  const router = useRouter();
  const [recs, setRecs] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"ALL" | "NEW" | "ACCEPTED" | "REJECTED">(
    "ALL",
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
      .getRecommendations(ch.channel_id)
      .then((r) => setRecs(r.recommendations || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [router]);

  const handleStatus = (id: string, status: string) => {
    setRecs((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: status as any } : r)),
    );
  };

  const filtered =
    filter === "ALL" ? recs : recs.filter((r) => r.status === filter);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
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
          /RECOMMENDATIONS
        </div>
        <h1 className="display" style={{ fontSize: 32, fontWeight: 700 }}>
          Recommendations
        </h1>
        <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 4 }}>
          All AI-generated video concepts. Accept or reject each one.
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

      {/* Stats row */}
      {!loading && recs.length > 0 && (
        <div
          className="anim-fade-up anim-1"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4,1fr)",
            gap: 10,
          }}
        >
          {[
            { l: "TOTAL", v: recs.length, c: "var(--text)" },
            {
              l: "NEW",
              v: recs.filter((r) => r.status === "NEW").length,
              c: "var(--amber)",
            },
            {
              l: "ACCEPTED",
              v: recs.filter((r) => r.status === "ACCEPTED").length,
              c: "var(--green)",
            },
            {
              l: "REJECTED",
              v: recs.filter((r) => r.status === "REJECTED").length,
              c: "var(--red)",
            },
          ].map(({ l, v, c }) => (
            <div key={l} className="card" style={{ padding: "14px 18px" }}>
              <div
                className="mono"
                style={{ fontSize: 9, color: "var(--text-3)", marginBottom: 6 }}
              >
                {l}
              </div>
              <div
                className="display"
                style={{ fontSize: 22, fontWeight: 700, color: c }}
              >
                {v}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filter tabs */}
      <div className="anim-fade-up anim-2" style={{ display: "flex", gap: 4 }}>
        {(["ALL", "NEW", "ACCEPTED", "REJECTED"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className="mono"
            style={{
              padding: "6px 14px",
              borderRadius: 7,
              fontSize: 10,
              border: "none",
              cursor: "pointer",
              letterSpacing: "0.06em",
              background: filter === f ? "var(--surface-3)" : "var(--surface)",
              color: filter === f ? "var(--text)" : "var(--text-3)",
              border:
                filter === f
                  ? "1px solid var(--border-2)"
                  : "1px solid var(--border)",
            }}
          >
            {f}
          </button>
        ))}
      </div>

      {loading &&
        [0, 1, 2].map((i) => (
          <div
            key={i}
            className="skeleton"
            style={{ height: 100, borderRadius: 14 }}
          />
        ))}

      {!loading && filtered.length === 0 && (
        <div
          className="card"
          style={{
            padding: 40,
            textAlign: "center",
            color: "var(--text-3)",
            fontSize: 13,
          }}
        >
          {recs.length === 0
            ? "No recommendations yet. Go to AI Strategist to generate ideas."
            : "No recommendations in this category."}
        </div>
      )}

      {!loading &&
        filtered.map((r, i) => (
          <div
            key={r.id}
            style={{ animation: `fadeUp 0.4s ${i * 0.06}s ease both` }}
          >
            <RecCard rec={r} onStatus={handleStatus} />
          </div>
        ))}
    </div>
  );
}
