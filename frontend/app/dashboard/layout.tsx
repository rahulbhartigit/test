"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  getSession,
  clearAuth,
  isLoggedIn,
  api,
  saveSession,
  type MeResponse,
  type Channel,
} from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const NAV = [
  { href: "/dashboard", icon: "⬛", label: "Overview", num: "01" },
  { href: "/analytics", icon: "◈", label: "Analytics", num: "02" },
  { href: "/strategist", icon: "◎", label: "AI Strategist", num: "03" },
  { href: "/recommendations", icon: "◇", label: "Recommendations", num: "04" },
  { href: "/channel", icon: "◉", label: "Channel Data", num: "05" },
];

function fmtNum(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return String(n);
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [activeChannel, setActiveChannel] = useState<Channel | null>(null);

  useEffect(() => {
    if (!isLoggedIn()) {
      router.replace("/");
      return;
    }
    const cached = getSession();
    if (cached) {
      setMe(cached);
      setActiveChannel(cached.channels?.[0] ?? null);
    }
    // Refresh from backend
    api
      .getMe()
      .then((fresh) => {
        saveSession(fresh);
        setMe(fresh);
        setActiveChannel(fresh.channels?.[0] ?? null);
      })
      .catch(() => {});
  }, [router]);

  const disconnect = () => {
    clearAuth();
    router.replace("/");
  };

  return (
    <div
      style={{ display: "flex", minHeight: "100vh", background: "var(--bg)" }}
    >
      {/* ── Sidebar ── */}
      <aside
        style={{
          width: 240,
          borderRight: "1px solid var(--border)",
          display: "flex",
          flexDirection: "column",
          background: "var(--bg)",
          flexShrink: 0,
          position: "sticky",
          top: 0,
          height: "100vh",
          overflowY: "auto",
        }}
      >
        {/* Logo */}
        <div
          style={{
            padding: "28px 24px 24px",
            borderBottom: "1px solid var(--border)",
          }}
        >
          <div
            className="display"
            style={{
              fontSize: 18,
              fontWeight: 700,
              letterSpacing: "0.08em",
              color: "var(--red)",
            }}
          >
            ARCHIVE
          </div>
          <div
            className="mono"
            style={{
              fontSize: 9,
              color: "var(--text-3)",
              marginTop: 3,
              letterSpacing: "0.1em",
            }}
          >
            GROWTH INTELLIGENCE
          </div>
        </div>

        {/* Channel card */}
        {activeChannel ? (
          <div
            style={{
              margin: "16px 14px",
              padding: "14px",
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 12,
            }}
          >
            <div
              style={{
                display: "flex",
                gap: 10,
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              {activeChannel.thumbnail_url ? (
                <img
                  src={activeChannel.thumbnail_url}
                  alt=""
                  width={36}
                  height={36}
                  style={{
                    borderRadius: "50%",
                    objectFit: "cover",
                    flexShrink: 0,
                  }}
                />
              ) : (
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: "50%",
                    background: "var(--red)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 16,
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {activeChannel.title[0]}
                </div>
              )}
              <div style={{ overflow: "hidden" }}>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {activeChannel.title}
                </div>
                <div
                  className="mono"
                  style={{ fontSize: 9, color: "var(--green)", marginTop: 2 }}
                >
                  ● CONNECTED
                </div>
              </div>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr",
                gap: 6,
              }}
            >
              {[
                { l: "SUBS", v: fmtNum(activeChannel.subscriber_count) },
                { l: "VIDEOS", v: fmtNum(activeChannel.video_count) },
                { l: "VIEWS", v: fmtNum(activeChannel.view_count) },
              ].map(({ l, v }) => (
                <div
                  key={l}
                  style={{
                    background: "var(--surface-2)",
                    borderRadius: 7,
                    padding: "6px 8px",
                  }}
                >
                  <div
                    className="mono"
                    style={{ fontSize: 8, color: "var(--text-3)" }}
                  >
                    {l}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, marginTop: 1 }}>
                    {v}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div style={{ margin: "16px 14px" }}>
            <a
              href={`${API_URL}/auth/youtube`}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                background: "var(--red-soft)",
                border: "1px solid var(--red-border)",
                color: "var(--red)",
                borderRadius: 10,
                padding: "11px 0",
                fontSize: 12,
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.7 15.5V8.5l6.3 3.5-6.3 3.5z" />
              </svg>
              Connect YouTube
            </a>
          </div>
        )}

        {/* Nav links */}
        <nav style={{ flex: 1, paddingTop: 8 }}>
          {NAV.map(({ href, icon, label, num }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "12px 24px",
                  textDecoration: "none",
                  fontSize: 13,
                  fontWeight: active ? 600 : 400,
                  color: active ? "var(--text)" : "var(--text-3)",
                  background: active ? "var(--surface)" : "transparent",
                  borderLeft: active
                    ? "2px solid var(--red)"
                    : "2px solid transparent",
                  transition: "all 0.15s",
                }}
              >
                <span
                  style={{
                    fontSize: 10,
                    color: active ? "var(--red)" : "var(--text-3)",
                    fontFamily: "var(--mono)",
                  }}
                >
                  {num}
                </span>
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom: user + disconnect */}
        <div
          style={{ padding: "16px 14px", borderTop: "1px solid var(--border)" }}
        >
          {me && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 2 }}>
                {me.user.name}
              </div>
              <div
                className="mono"
                style={{ fontSize: 9, color: "var(--text-3)" }}
              >
                {me.user.email}
              </div>
            </div>
          )}
          <button
            onClick={disconnect}
            className="mono"
            style={{
              width: "100%",
              background: "var(--surface-2)",
              border: "1px solid var(--border-2)",
              color: "var(--text-3)",
              borderRadius: 8,
              padding: "8px 0",
              fontSize: 10,
              cursor: "pointer",
              letterSpacing: "0.08em",
            }}
          >
            DISCONNECT
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <main
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "40px 48px",
          minHeight: "100vh",
        }}
      >
        {children}
      </main>
    </div>
  );
}
