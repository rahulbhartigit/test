"use client";
import "./globals.css";
import { useEffect, useState, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  motion,
  useScroll,
  useTransform,
  useInView,
  AnimatePresence,
} from "framer-motion";
import { saveToken, saveSession, isLoggedIn, api } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// ── OAuth loading screen ──────────────────────────────────────────
function OAuthLoadingScreen() {
  const [step, setStep] = useState(0);
  const steps = [
    "Verifying identity",
    "Fetching channel data",
    "Loading analytics",
    "Preparing dashboard",
  ];
  useEffect(() => {
    const timers = steps.map((_, i) =>
      setTimeout(() => setStep(i + 1), i * 700 + 400),
    );
    return () => timers.forEach(clearTimeout);
  }, []);
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "fixed",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(255,59,48,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(255,59,48,0.03) 1px,transparent 1px)",
          backgroundSize: "60px 60px",
          animation: "gridMove 8s linear infinite",
        }}
      />
      <div
        style={{
          position: "fixed",
          top: "30%",
          left: "50%",
          transform: "translateX(-50%)",
          width: 600,
          height: 300,
          borderRadius: "50%",
          background:
            "radial-gradient(ellipse,rgba(255,59,48,0.12) 0%,transparent 70%)",
          filter: "blur(40px)",
          zIndex: 0,
          animation: "pulse 3s ease-in-out infinite",
        }}
      />
      <div
        style={{
          position: "relative",
          zIndex: 1,
          textAlign: "center",
          padding: "0 32px",
        }}
      >
        <div
          className="display"
          style={{
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: "0.3em",
            color: "var(--red)",
            marginBottom: 48,
            opacity: 0.7,
          }}
        >
          ARCHIVE
        </div>
        <div
          style={{
            position: "relative",
            width: 80,
            height: 80,
            margin: "0 auto 40px",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              border: "1px solid rgba(255,59,48,0.15)",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              border: "2px solid transparent",
              borderTopColor: "var(--red)",
              borderRightColor: "rgba(255,59,48,0.3)",
              animation: "spin 1s linear infinite",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%,-50%)",
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: "var(--red)",
              animation: "pulse 1.5s ease-in-out infinite",
              boxShadow: "0 0 12px var(--red)",
            }}
          />
        </div>
        <h2
          className="display"
          style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}
        >
          Connecting your channel
        </h2>
        <p style={{ fontSize: 13, color: "var(--text-3)", marginBottom: 40 }}>
          Syncing 90 days of analytics via YouTube API
        </p>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 10,
            alignItems: "flex-start",
            width: 240,
            margin: "0 auto",
          }}
        >
          {steps.map((s, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                opacity: step > i ? 1 : step === i ? 0.5 : 0.2,
                transition: "opacity 0.4s ease",
              }}
            >
              <div
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: "50%",
                  flexShrink: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background:
                    step > i ? "rgba(48,209,88,0.15)" : "rgba(255,59,48,0.08)",
                  border: `1px solid ${step > i ? "rgba(48,209,88,0.4)" : "rgba(255,59,48,0.2)"}`,
                  transition: "all 0.4s ease",
                  fontSize: 9,
                }}
              >
                {step > i ? (
                  <span style={{ color: "var(--green)" }}>✓</span>
                ) : (
                  <div
                    style={{
                      width: 5,
                      height: 5,
                      borderRadius: "50%",
                      background: step === i ? "var(--red)" : "var(--text-3)",
                      animation:
                        step === i ? "pulse 1s ease-in-out infinite" : "none",
                    }}
                  />
                )}
              </div>
              <span
                className="mono"
                style={{
                  fontSize: 11,
                  letterSpacing: "0.04em",
                  color: step > i ? "var(--text)" : "var(--text-3)",
                  transition: "color 0.4s ease",
                }}
              >
                {s}
              </span>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 48, width: 240, margin: "48px auto 0" }}>
          <div
            style={{ height: 1, background: "var(--border)", marginBottom: 14 }}
          />
          <div
            className="mono"
            style={{
              fontSize: 9,
              color: "var(--text-3)",
              letterSpacing: "0.1em",
            }}
          >
            READ-ONLY ACCESS · NO PASSWORDS STORED
          </div>
        </div>
      </div>
      <style>{`@keyframes gridMove{0%{transform:translate(0,0)}100%{transform:translate(60px,60px)}}@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.5}}`}</style>
    </div>
  );
}

function OAuthHandler() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    const token = searchParams.get("token");
    if (!token) return;
    setLoading(true);
    saveToken(token);
    setTimeout(() => {
      api
        .getMe()
        .then((me) => {
          saveSession(me);
          router.replace("/dashboard");
        })
        .catch(() => router.replace("/dashboard"));
    }, 3200);
  }, [searchParams, router]);
  if (loading) return <OAuthLoadingScreen />;
  return null;
}

// ── Animated components ───────────────────────────────────────────
function FadeUp({ children, delay = 0, style = {} }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      style={style}
    >
      {children}
    </motion.div>
  );
}

function ScrollReveal({ children, style = {} }: any) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 32 }}
      animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 32 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      style={style}
    >
      {children}
    </motion.div>
  );
}

function YTIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.7 15.5V8.5l6.3 3.5-6.3 3.5z" />
    </svg>
  );
}

// Floating orb component
function Orb({ x, y, size, color, delay }: any) {
  return (
    <motion.div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: size,
        height: size,
        borderRadius: "50%",
        background: color,
        filter: "blur(60px)",
        pointerEvents: "none",
      }}
      animate={{ y: [0, -20, 0], opacity: [0.4, 0.7, 0.4] }}
      transition={{
        duration: 4 + delay,
        repeat: Infinity,
        ease: "easeInOut",
        delay,
      }}
    />
  );
}

// Marquee ticker
const TICKER_ITEMS = [
  "AI STRATEGIST",
  "RETENTION ANALYSIS",
  "CONTENT IDEAS",
  "GROWTH INTELLIGENCE",
  "VIDEO ANALYTICS",
  "CHANNEL INSIGHTS",
  "SUBSCRIBER TRENDS",
];

function Ticker() {
  return (
    <div
      style={{
        overflow: "hidden",
        borderTop: "1px solid var(--border)",
        borderBottom: "1px solid var(--border)",
        padding: "12px 0",
        background: "var(--surface)",
      }}
    >
      <motion.div
        style={{ display: "flex", gap: 48, whiteSpace: "nowrap" }}
        animate={{ x: ["0%", "-50%"] }}
        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
      >
        {[
          ...TICKER_ITEMS,
          ...TICKER_ITEMS,
          ...TICKER_ITEMS,
          ...TICKER_ITEMS,
        ].map((item, i) => (
          <span
            key={i}
            className="mono"
            style={{
              fontSize: 10,
              letterSpacing: "0.15em",
              color: "var(--text-3)",
              display: "flex",
              alignItems: "center",
              gap: 16,
            }}
          >
            <span style={{ color: "var(--red)", fontSize: 6 }}>◆</span>
            {item}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

// Stat counter
function Counter({ value, suffix = "" }: { value: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const step = value / 60;
    const timer = setInterval(() => {
      start += step;
      if (start >= value) {
        setCount(value);
        clearInterval(timer);
        return;
      }
      setCount(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [inView, value]);
  return (
    <span ref={ref}>
      {count.toLocaleString()}
      {suffix}
    </span>
  );
}

const FEATURES = [
  {
    num: "01",
    icon: "◈",
    title: "Retention X-Ray",
    desc: "Pinpoint exact drop-off moments. See where viewers leave and why — then fix it.",
    tag: "DIAGNOSTICS",
  },
  {
    num: "02",
    icon: "◎",
    title: "AI Strategist",
    desc: "Claude Sonnet analyses your top performers and generates 3 optimised video ideas.",
    tag: "BEDROCK AI",
  },
  {
    num: "03",
    icon: "◇",
    title: "Analytics Engine",
    desc: "Daily, weekly, monthly breakdowns of views, watch time, and subscriber velocity.",
    tag: "90 DAYS",
  },
  {
    num: "04",
    icon: "◉",
    title: "Recommendations",
    desc: "Accept or reject AI-generated concepts. Track what you've shipped vs what's pending.",
    tag: "WORKFLOW",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [hoveredFeature, setHoveredFeature] = useState<number | null>(null);
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 400], [0, -60]);
  const heroOpacity = useTransform(scrollY, [0, 300], [1, 0.3]);

  useEffect(() => {
    const hasTokenInUrl = window.location.search.includes("token=");
    if (hasTokenInUrl) {
      setChecking(false);
      return;
    }
    if (isLoggedIn()) {
      router.replace("/dashboard");
      return;
    }
    setChecking(false);
  }, [router]);

  if (checking)
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "var(--bg)",
        }}
      >
        <div
          style={{
            width: 32,
            height: 32,
            border: "2px solid var(--border-2)",
            borderTopColor: "var(--red)",
            borderRadius: "50%",
            animation: "spin 0.8s linear infinite",
          }}
        />
      </div>
    );

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg)",
        overflowX: "hidden",
      }}
    >
      <Suspense>
        <OAuthHandler />
      </Suspense>

      {/* ── Ambient orbs ── */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          pointerEvents: "none",
          zIndex: 0,
          overflow: "hidden",
        }}
      >
        <Orb
          x="10%"
          y="20%"
          size={400}
          color="rgba(255,59,48,0.06)"
          delay={0}
        />
        <Orb
          x="70%"
          y="60%"
          size={300}
          color="rgba(10,132,255,0.04)"
          delay={1.5}
        />
        <Orb
          x="50%"
          y="10%"
          size={500}
          color="rgba(255,59,48,0.04)"
          delay={0.8}
        />
      </div>

      {/* ── Subtle grid ── */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          pointerEvents: "none",
          zIndex: 0,
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.015) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.015) 1px,transparent 1px)",
          backgroundSize: "80px 80px",
        }}
      />

      {/* ── Nav ── */}
      <motion.nav
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          borderBottom: "1px solid var(--border)",
          background: "rgba(6,6,8,0.85)",
          backdropFilter: "blur(20px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 48px",
          height: 60,
        }}
      >
        <div
          className="display"
          style={{
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: "0.1em",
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
            letterSpacing: "0.15em",
          }}
        >
          YOUTUBE GROWTH INTELLIGENCE
        </div>
        <div style={{ fontSize: 11, color: "var(--text-3)" }}>
          ↓ scroll to explore
        </div>
      </motion.nav>

      {/* ── Hero ── */}
      <motion.section
        style={{
          y: heroY,
          opacity: heroOpacity,
          position: "relative",
          zIndex: 1,
          minHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: "80px 32px",
        }}
      >
        {/* Tag */}
        <FadeUp delay={0.1}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              border: "1px solid rgba(255,59,48,0.2)",
              borderRadius: 100,
              padding: "5px 14px",
              marginBottom: 40,
              background: "rgba(255,59,48,0.05)",
            }}
          >
            <motion.div
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: "var(--red)",
              }}
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
            <span
              className="mono"
              style={{
                fontSize: 9,
                color: "var(--red)",
                letterSpacing: "0.15em",
              }}
            >
              AI-POWERED · YOUTUBE GROWTH
            </span>
          </div>
        </FadeUp>

        {/* Headline */}
        <FadeUp delay={0.2}>
          <h1
            className="display"
            style={{
              fontSize: "clamp(48px,8vw,96px)",
              fontWeight: 700,
              lineHeight: 0.95,
              letterSpacing: "-0.03em",
              marginBottom: 32,
              maxWidth: 900,
            }}
          >
            <span style={{ display: "block", color: "var(--text)" }}>
              Grow your
            </span>
            <span
              style={{
                display: "block",
                background:
                  "linear-gradient(135deg,var(--red) 0%,#ff6b35 50%,#ff9a5c 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              channel
            </span>
            <span style={{ display: "block", color: "var(--text)" }}>
              with intelligence
            </span>
          </h1>
        </FadeUp>

        {/* Subtext */}
        <FadeUp delay={0.35}>
          <p
            style={{
              fontSize: 16,
              color: "var(--text-2)",
              lineHeight: 1.8,
              maxWidth: 520,
              margin: "0 auto 56px",
            }}
          >
            Connect once. Get AI-generated video ideas, deep analytics, and
            retention diagnostics — all powered by Claude Sonnet on AWS Bedrock.
          </p>
        </FadeUp>

        {/* CTA — single button, centred */}
        <FadeUp delay={0.5}>
          <motion.a
            href={`${API_URL}/auth/youtube`}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              background: "var(--red)",
              color: "#fff",
              borderRadius: 12,
              padding: "16px 36px",
              fontSize: 15,
              fontWeight: 600,
              textDecoration: "none",
              boxShadow: "0 0 40px rgba(255,59,48,0.3)",
              border: "1px solid rgba(255,59,48,0.5)",
            }}
          >
            <YTIcon size={18} />
            Connect YouTube — it&apos;s free
          </motion.a>
          <p
            className="mono"
            style={{
              fontSize: 10,
              color: "var(--text-3)",
              marginTop: 14,
              letterSpacing: "0.08em",
            }}
          >
            READ-ONLY OAUTH · NO CARD REQUIRED
          </p>
        </FadeUp>

        {/* Scroll hint */}
        <motion.div
          style={{
            position: "absolute",
            bottom: 40,
            left: "50%",
            translateX: "-50%",
          }}
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        >
          <div
            style={{
              width: 1,
              height: 40,
              background: "linear-gradient(to bottom,transparent,var(--red))",
              margin: "0 auto",
            }}
          />
        </motion.div>
      </motion.section>

      {/* ── Ticker ── */}
      <Ticker />

      {/* ── Stats ── */}
      <section
        style={{ position: "relative", zIndex: 1, padding: "80px 48px" }}
      >
        <div
          style={{
            maxWidth: 1000,
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(3,1fr)",
            gap: 1,
            border: "1px solid var(--border)",
            borderRadius: 16,
            overflow: "hidden",
          }}
        >
          {[
            {
              value: 90,
              suffix: " days",
              label: "Of analytics synced on connect",
              prefix: "",
            },
            {
              value: 3,
              suffix: "×",
              label: "Average growth with AI strategy",
              prefix: "up to ",
            },
            {
              value: 500,
              suffix: "hrs",
              label: "Video uploaded to YouTube per minute",
              prefix: "",
            },
          ].map((s, i) => (
            <ScrollReveal key={i}>
              <div
                style={{
                  padding: "40px 36px",
                  background: "var(--surface)",
                  borderRight: i < 2 ? "1px solid var(--border)" : "none",
                  textAlign: "center",
                }}
              >
                <div
                  className="display"
                  style={{
                    fontSize: 48,
                    fontWeight: 700,
                    marginBottom: 8,
                    color:
                      i === 0
                        ? "var(--red)"
                        : i === 1
                          ? "var(--green)"
                          : "var(--blue)",
                  }}
                >
                  {s.prefix}
                  <Counter value={s.value} suffix={s.suffix} />
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: "var(--text-3)",
                    lineHeight: 1.5,
                  }}
                >
                  {s.label}
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* ── Features ── */}
      <section
        style={{ position: "relative", zIndex: 1, padding: "40px 48px 80px" }}
      >
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <ScrollReveal>
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
                marginBottom: 48,
                borderBottom: "1px solid var(--border)",
                paddingBottom: 24,
              }}
            >
              <h2 className="display" style={{ fontSize: 36, fontWeight: 700 }}>
                What you get
              </h2>
              <span
                className="mono"
                style={{
                  fontSize: 10,
                  color: "var(--text-3)",
                  letterSpacing: "0.1em",
                }}
              >
                04 FEATURES
              </span>
            </div>
          </ScrollReveal>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2,1fr)",
              gap: 1,
              border: "1px solid var(--border)",
              borderRadius: 16,
              overflow: "hidden",
            }}
          >
            {FEATURES.map((f, i) => (
              <ScrollReveal key={i} style={{ height: "100%" }}>
                <motion.div
                  onHoverStart={() => setHoveredFeature(i)}
                  onHoverEnd={() => setHoveredFeature(null)}
                  style={{
                    padding: "36px 32px",
                    background:
                      hoveredFeature === i
                        ? "var(--surface-2)"
                        : "var(--surface)",
                    borderRight:
                      i % 2 === 0 ? "1px solid var(--border)" : "none",
                    borderBottom: i < 2 ? "1px solid var(--border)" : "none",
                    transition: "background 0.2s ease",
                    cursor: "default",
                    height: "100%",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      marginBottom: 20,
                    }}
                  >
                    <motion.div
                      style={{ fontSize: 32 }}
                      animate={
                        hoveredFeature === i
                          ? { rotate: 15, scale: 1.1 }
                          : { rotate: 0, scale: 1 }
                      }
                      transition={{ duration: 0.3 }}
                    >
                      {f.icon}
                    </motion.div>
                    <div
                      style={{ display: "flex", gap: 8, alignItems: "center" }}
                    >
                      <span
                        className="mono tag tag-muted"
                        style={{ fontSize: 8, letterSpacing: "0.1em" }}
                      >
                        {f.tag}
                      </span>
                      <span
                        className="mono"
                        style={{ fontSize: 11, color: "var(--text-3)" }}
                      >
                        {f.num}
                      </span>
                    </div>
                  </div>
                  <h3
                    className="display"
                    style={{ fontSize: 20, fontWeight: 700, marginBottom: 10 }}
                  >
                    {f.title}
                  </h3>
                  <p
                    style={{
                      fontSize: 13,
                      color: "var(--text-2)",
                      lineHeight: 1.75,
                    }}
                  >
                    {f.desc}
                  </p>
                  <motion.div
                    style={{
                      height: 2,
                      background: "var(--red)",
                      borderRadius: 1,
                      marginTop: 24,
                      originX: 0,
                    }}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: hoveredFeature === i ? 1 : 0 }}
                    transition={{ duration: 0.3 }}
                  />
                </motion.div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section
        style={{
          position: "relative",
          zIndex: 1,
          padding: "40px 48px 80px",
          borderTop: "1px solid var(--border)",
        }}
      >
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <ScrollReveal>
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
                marginBottom: 56,
                borderBottom: "1px solid var(--border)",
                paddingBottom: 24,
              }}
            >
              <h2 className="display" style={{ fontSize: 36, fontWeight: 700 }}>
                How it works
              </h2>
              <span
                className="mono"
                style={{
                  fontSize: 10,
                  color: "var(--text-3)",
                  letterSpacing: "0.1em",
                }}
              >
                30 SECONDS TO START
              </span>
            </div>
          </ScrollReveal>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4,1fr)",
              gap: 0,
              position: "relative",
            }}
          >
            {/* Connecting line */}
            <div
              style={{
                position: "absolute",
                top: 28,
                left: "12.5%",
                right: "12.5%",
                height: 1,
                background:
                  "linear-gradient(to right,var(--red),rgba(255,59,48,0.1))",
                zIndex: 0,
              }}
            />

            {[
              {
                n: "01",
                title: "Click Connect",
                desc: "One button. That's all.",
              },
              {
                n: "02",
                title: "Authorize Google",
                desc: "Read-only YouTube scopes.",
              },
              {
                n: "03",
                title: "Data syncs",
                desc: "90 days pulled instantly.",
              },
              {
                n: "04",
                title: "AI activates",
                desc: "Ideas ready in seconds.",
              },
            ].map((s, i) => (
              <ScrollReveal
                key={i}
                style={{ padding: "0 24px", textAlign: "center" }}
              >
                <motion.div
                  whileHover={{ y: -4 }}
                  style={{ position: "relative", zIndex: 1 }}
                >
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: "50%",
                      border: "1px solid var(--border)",
                      background: "var(--surface)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      margin: "0 auto 20px",
                      position: "relative",
                    }}
                  >
                    <span
                      className="mono display"
                      style={{
                        fontSize: 14,
                        fontWeight: 700,
                        color: "var(--red)",
                      }}
                    >
                      {s.n}
                    </span>
                  </div>
                  <div
                    style={{ fontWeight: 600, fontSize: 14, marginBottom: 6 }}
                  >
                    {s.title}
                  </div>
                  <div
                    className="mono"
                    style={{
                      fontSize: 10,
                      color: "var(--text-3)",
                      letterSpacing: "0.06em",
                    }}
                  >
                    {s.desc}
                  </div>
                </motion.div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA band ── */}
      <section
        style={{
          position: "relative",
          zIndex: 1,
          margin: "0 48px 80px",
          borderRadius: 20,
          border: "1px solid rgba(255,59,48,0.2)",
          background:
            "linear-gradient(135deg,rgba(255,59,48,0.06) 0%,rgba(255,59,48,0.02) 100%)",
          padding: "64px 48px",
          textAlign: "center",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%,-50%)",
            width: 400,
            height: 200,
            borderRadius: "50%",
            background:
              "radial-gradient(ellipse,rgba(255,59,48,0.1) 0%,transparent 70%)",
            filter: "blur(30px)",
            pointerEvents: "none",
          }}
        />
        <ScrollReveal>
          <div
            className="mono"
            style={{
              fontSize: 10,
              color: "var(--red)",
              letterSpacing: "0.2em",
              marginBottom: 16,
            }}
          >
            START NOW
          </div>
          <h2
            className="display"
            style={{
              fontSize: "clamp(32px,5vw,56px)",
              fontWeight: 700,
              marginBottom: 16,
              letterSpacing: "-0.02em",
            }}
          >
            Your channel data is waiting.
          </h2>
          <p
            style={{
              fontSize: 14,
              color: "var(--text-2)",
              marginBottom: 40,
              maxWidth: 400,
              margin: "0 auto 40px",
            }}
          >
            Connect once and get 90 days of insights, AI-generated ideas, and a
            full analytics breakdown.
          </p>
          <motion.a
            href={`${API_URL}/auth/youtube`}
            whileHover={{
              scale: 1.04,
              boxShadow: "0 0 60px rgba(255,59,48,0.4)",
            }}
            whileTap={{ scale: 0.97 }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              background: "var(--red)",
              color: "#fff",
              borderRadius: 12,
              padding: "16px 40px",
              fontSize: 15,
              fontWeight: 600,
              textDecoration: "none",
              boxShadow: "0 0 40px rgba(255,59,48,0.25)",
            }}
          >
            <YTIcon size={18} />
            Connect YouTube — free
          </motion.a>
        </ScrollReveal>
      </section>

      {/* ── Footer ── */}
      <footer
        style={{
          borderTop: "1px solid var(--border)",
          padding: "24px 48px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          position: "relative",
          zIndex: 1,
        }}
      >
        <div
          className="display"
          style={{
            fontSize: 14,
            fontWeight: 700,
            color: "var(--red)",
            letterSpacing: "0.08em",
          }}
        >
          ARCHIVE
        </div>
        <div
          className="mono"
          style={{
            fontSize: 9,
            color: "var(--text-3)",
            letterSpacing: "0.12em",
          }}
        >
          YOUTUBE GROWTH INTELLIGENCE · 2025
        </div>
        <div className="mono" style={{ fontSize: 9, color: "var(--text-3)" }}>
          READ-ONLY · SECURE
        </div>
      </footer>
    </div>
  );
}
