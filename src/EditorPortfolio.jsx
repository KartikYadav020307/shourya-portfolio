import { useState, useRef, useCallback, useEffect, useMemo } from "react";

/* ─── Icon Components (inline SVG — zero dependencies) ─── */
const IconBack = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="15 18 9 12 15 6" />
  </svg>
);

const IconExport = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  </svg>
);

const IconUser = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const IconFilm = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" />
    <line x1="7" y1="2" x2="7" y2="22" />
    <line x1="17" y1="2" x2="17" y2="22" />
    <line x1="2" y1="12" x2="22" y2="12" />
    <line x1="2" y1="7" x2="7" y2="7" />
    <line x1="2" y1="17" x2="7" y2="17" />
    <line x1="17" y1="7" x2="22" y2="7" />
    <line x1="17" y1="17" x2="22" y2="17" />
  </svg>
);

const IconLayers = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12 2 2 7 12 12 22 7 12 2" />
    <polyline points="2 17 12 22 22 17" />
    <polyline points="2 12 12 17 22 12" />
  </svg>
);

const IconMail = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <polyline points="22,6 12,13 2,6" />
  </svg>
);

/* ─── Zone definitions ─── */
const ZONES = [
  { id: "intro",   label: "INTRO",       range: [0, 20]  },
  { id: "anime",   label: "ANIME EDITS", range: [20, 40] },
  { id: "bmw",     label: "BMW M4 EDIT", range: [40, 60] },
  { id: "skills",  label: "SKILLS",      range: [60, 80] },
  { id: "contact", label: "CONTACT",     range: [80, 100] },
];

/* ─── Timeline clips (one per zone) ─── */
const timelineClips = [
  { id: 0, title: "INTRO",       duration: "0:30", colorFrom: "#555",    colorTo: "#777"    },
  { id: 1, title: "ANIME EDITS", duration: "1:24", colorFrom: "#E8341A", colorTo: "#FF6B35" },
  { id: 2, title: "BMW M4 EDIT", duration: "0:58", colorFrom: "#1A1AE8", colorTo: "#6B35FF" },
  { id: 3, title: "SKILLS",      duration: "0:45", colorFrom: "#1AE8A0", colorTo: "#35B880" },
  { id: 4, title: "CONTACT",     duration: "0:25", colorFrom: "#E81A9A", colorTo: "#B835A0" },
];

/* ─── Skills data ─── */
const skills = [
  { name: "DaVinci Resolve",      level: 90 },
  { name: "Fast Cut Editing",     level: 95 },
  { name: "Color Grading",        level: 85 },
  { name: "Social Media Content", level: 88 },
  { name: "Motion Graphics",      level: 80 },
  { name: "YouTube Production",   level: 82 },
];

/* ─── Sidebar / tab-bar items (mapped to zone indices) ─── */
const sidebarDef = [
  { icon: "user",   label: "About",    zones: [0] },
  { icon: "film",   label: "Projects", zones: [1, 2] },
  { icon: "layers", label: "Skills",   zones: [3] },
  { icon: "mail",   label: "Contact",  zones: [4] },
];

/* ─── Helpers ─── */
function getZoneIndex(progress) {
  for (let i = ZONES.length - 1; i >= 0; i--) {
    if (progress >= ZONES[i].range[0]) return i;
  }
  return 0;
}

function formatTimecode(progress) {
  const totalSeconds = (progress / 100) * 142; // 2:22 = 142s
  const m = Math.floor(totalSeconds / 60);
  const s = Math.floor(totalSeconds % 60);
  const f = Math.floor((totalSeconds - Math.floor(totalSeconds)) * 24);
  return `00:0${m}:${s.toString().padStart(2, "0")}:${f.toString().padStart(2, "0")}`;
}

const IconMap = { user: IconUser, film: IconFilm, layers: IconLayers, mail: IconMail };

const WAVEFORM_COUNT = 120;

/* ─────────────────────────────────────────────────────────── */
/*  EditorPortfolio — Main Component                          */
/* ─────────────────────────────────────────────────────────── */
export default function EditorPortfolio() {
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [bootPhase, setBootPhase] = useState(0);
  const [zoneGlow, setZoneGlow] = useState(null);
  const [showFlash, setShowFlash] = useState(false);

  const timelineRef = useRef(null);
  const grainRef = useRef(null);
  const prevZoneRef = useRef(0);

  const zoneIndex = getZoneIndex(progress);

  /* ── Pre-compute waveform bar heights (stable across renders) ── */
  const waveformBars = useMemo(
    () =>
      Array.from({ length: WAVEFORM_COUNT }, (_, i) => ({
        height: 4 + Math.sin(i * 0.3) * 10 + Math.random() * 8,
      })),
    []
  );

  /* ── 8. Boot sequence ── */
  useEffect(() => {
    const timers = [
      setTimeout(() => setBootPhase(1), 50),
      setTimeout(() => setBootPhase(2), 300),
      setTimeout(() => {
        setBootPhase(3);
        setShowFlash(true);
      }, 500),
      setTimeout(() => setShowFlash(false), 700),
      setTimeout(() => setBootPhase(4), 800),
      setTimeout(() => setBootPhase(5), 1000),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  /* ── 1. Film grain — animate feTurbulence seed + baseFrequency ── */
  useEffect(() => {
    const interval = setInterval(() => {
      if (grainRef.current) {
        grainRef.current.setAttribute(
          "seed",
          String(Math.floor(Math.random() * 100))
        );
        grainRef.current.setAttribute(
          "baseFrequency",
          String((0.65 + Math.random() * 0.1).toFixed(3))
        );
      }
    }, 200);
    return () => clearInterval(interval);
  }, []);

  /* ── 4. Zone transition glow ── */
  useEffect(() => {
    if (prevZoneRef.current !== zoneIndex) {
      setZoneGlow(timelineClips[zoneIndex].colorFrom);
      const timer = setTimeout(() => setZoneGlow(null), 800);
      prevZoneRef.current = zoneIndex;
      return () => clearTimeout(timer);
    }
  }, [zoneIndex]);

  /* ── Global drag listeners ── */
  useEffect(() => {
    if (!isDragging) return;
    const move = (e) => {
      if (!timelineRef.current) return;
      const rect = timelineRef.current.getBoundingClientRect();
      const clientX = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
      const pct = Math.max(
        0,
        Math.min(100, ((clientX - rect.left) / rect.width) * 100)
      );
      setProgress(pct);
    };
    const up = () => setIsDragging(false);
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    window.addEventListener("touchmove", move);
    window.addEventListener("touchend", up);
    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("touchend", up);
    };
  }, [isDragging]);

  /* ── Timeline pointer down ── */
  const handlePointerDown = useCallback((e) => {
    setIsDragging(true);
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const clientX = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
    const pct = Math.max(
      0,
      Math.min(100, ((clientX - rect.left) / rect.width) * 100)
    );
    setProgress(pct);
  }, []);

  /* ── Jump to zone centre ── */
  const jumpToZone = useCallback((idx) => {
    const z = ZONES[idx];
    setProgress((z.range[0] + z.range[1]) / 2);
  }, []);

  /* ─── Render ─── */
  return (
    <div
      className="h-screen w-screen flex flex-col overflow-hidden select-none"
      style={{ background: "#0a0a0a", fontFamily: '"DM Mono", monospace' }}
    >
      {/* ═══════════════ TOP BAR ═══════════════ */}
      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          width: "100%",
          height: 52,
          padding: "0 20px",
          background: "#111111",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
          flexShrink: 0,
          opacity: bootPhase >= 1 ? 1 : 0,
          transform: bootPhase >= 1 ? "translateY(0)" : "translateY(-100%)",
          transition: "opacity 0.3s ease, transform 0.3s ease",
        }}
      >
        {/* LEFT — normal flow */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, zIndex: 1 }}>
          <button className="flex items-center gap-2 text-neutral-400 hover:text-white transition-colors cursor-pointer">
            <IconBack />
            <span
              className="text-xs hidden sm:inline tracking-wider uppercase"
              style={{ letterSpacing: "0.12em" }}
            >
              Back
            </span>
          </button>
        </div>

        {/* CENTER — absolutely centered, ignores left/right weights */}
        <div
          style={{
            position: "absolute",
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            alignItems: "center",
            gap: 12,
            whiteSpace: "nowrap",
          }}
        >
          <div
            className="w-2 h-2 rounded-full"
            style={{ background: "#E8FF47", boxShadow: "0 0 6px #E8FF47" }}
          />
          <h1
            className="text-xs md:text-sm tracking-widest uppercase text-neutral-200"
            style={{ letterSpacing: "0.18em" }}
          >
            <span className="text-white font-medium">SHOURYA</span>
            <span className="text-neutral-500 mx-2 hidden sm:inline">—</span>
            <span className="text-neutral-400 hidden sm:inline">
              Cinematic Video Editor
            </span>
          </h1>
          <div className="flex items-center gap-1.5 ml-2">
            <div
              className="available-dot w-2 h-2 rounded-full"
              style={{ background: "#4ade80" }}
            />
            <span
              className="text-xs text-neutral-500 hidden md:inline"
              style={{ fontSize: 9, letterSpacing: "0.08em" }}
            >
              AVAILABLE
            </span>
          </div>
        </div>

        {/* RIGHT — pushed to far right */}
        <div style={{ marginLeft: "auto", zIndex: 1 }}>
          <a
            href="https://www.fiverr.com/s/BR4EZ71"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-3 py-1.5 rounded text-xs font-medium tracking-wider uppercase transition-all cursor-pointer no-underline"
            style={{
              background: "#E8FF47",
              color: "#0a0a0a",
              letterSpacing: "0.1em",
              textDecoration: "none",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.boxShadow =
                "0 0 18px rgba(232,255,71,0.5)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.boxShadow = "none";
            }}
          >
            <IconExport />
            <span className="hidden sm:inline">Hire Me</span>
          </a>
        </div>
      </div>

      {/* ═══════════════ MAIN BODY (Sidebar + Preview) ═══════════════ */}
      <div className="flex flex-1 min-h-0">
        {/* ─── LEFT SIDEBAR (desktop only) ─── */}
        <nav
          className="hidden md:flex flex-col items-center py-4 gap-1 shrink-0"
          style={{
            width: 56,
            background: "#111111",
            borderRight: "1px solid #222",
            opacity: bootPhase >= 2 ? 1 : 0,
            transform: bootPhase >= 2 ? "translateX(0)" : "translateX(-100%)",
            transition: "opacity 0.2s ease, transform 0.2s ease",
          }}
        >
          {sidebarDef.map((item) => {
            const Ico = IconMap[item.icon];
            const isActive = item.zones.includes(zoneIndex);
            return (
              <button
                key={item.label}
                className={`sidebar-icon flex items-center justify-center w-10 h-10 rounded-lg transition-all cursor-pointer ${
                  isActive ? "icon-active" : ""
                }`}
                style={{
                  color: isActive ? "#E8FF47" : "#666",
                  background: isActive
                    ? "rgba(232,255,71,0.08)"
                    : "transparent",
                }}
                onClick={() => jumpToZone(item.zones[0])}
                onMouseEnter={(e) => {
                  if (!isActive) e.currentTarget.style.color = "#aaa";
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.color = "#666";
                }}
              >
                <Ico />
                <span className="tooltip">{item.label}</span>
              </button>
            );
          })}

          <div className="flex-1" />
          <div className="w-6 h-px mb-2" style={{ background: "#333" }} />
          <span
            className="text-neutral-600"
            style={{
              fontSize: 9,
              writingMode: "vertical-rl",
              letterSpacing: "0.2em",
            }}
          >
            v1.0
          </span>
        </nav>

        {/* ─── MAIN PREVIEW + TIMELINE ─── */}
        <main className="flex-1 flex flex-col min-w-0">
          {/* Preview viewport */}
          <div
            className="film-grain flex-1 relative flex items-center justify-center overflow-hidden"
            style={{
              background:
                "radial-gradient(ellipse at center, #1a1a1a 0%, #0a0a0a 70%)",
              margin: 4,
              borderRadius: 6,
              border: "1px solid #1e1e1e",
              opacity: bootPhase >= 3 ? 1 : 0,
              boxShadow: zoneGlow
                ? `inset 0 0 60px ${zoneGlow}30, 0 0 20px ${zoneGlow}15`
                : "none",
              transition: [
                "opacity 0.3s ease",
                zoneGlow
                  ? "box-shadow 0.2s ease-in"
                  : "box-shadow 0.6s ease-out",
              ].join(", "),
            }}
          >
            {/* 1. SVG film grain filter (JS-animated feTurbulence) */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none z-[1]"
              style={{ opacity: 0.04 }}
            >
              <defs>
                <filter
                  id="grain-filter"
                  x="0%"
                  y="0%"
                  width="100%"
                  height="100%"
                >
                  <feTurbulence
                    ref={grainRef}
                    type="fractalNoise"
                    baseFrequency="0.65"
                    numOctaves="4"
                    seed="0"
                    stitchTiles="stitch"
                  />
                </filter>
              </defs>
              <rect
                width="100%"
                height="100%"
                filter="url(#grain-filter)"
              />
            </svg>

            {/* 2. Static scanlines */}
            <div
              className="absolute inset-0 pointer-events-none z-[5]"
              style={{
                background:
                  "repeating-linear-gradient(transparent 0px, transparent 2px, rgba(0,0,0,0.15) 2px, rgba(0,0,0,0.15) 4px)",
              }}
            />

            {/* Moving scanline sweep */}
            <div className="scanline-overlay" />

            {/* 3. Vignette */}
            <div
              className="absolute inset-0 pointer-events-none z-[4]"
              style={{
                background:
                  "radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.7) 100%)",
              }}
            />

            {/* Power-on flash (boot sequence) */}
            <div
              className="absolute inset-0 pointer-events-none z-[50]"
              style={{
                background: "rgba(200,230,255,0.4)",
                opacity: showFlash ? 1 : 0,
                transition: "opacity 0.2s ease-out",
              }}
            />

            {/* ── Zone content layers (grid-stacked cross-fade) ── */}
            <div
              className="relative z-10 w-full max-w-2xl mx-auto px-4"
              style={{ display: "grid" }}
            >
              {/* Zone 0 — INTRO */}
              <div
                className="flex items-center justify-center text-center"
                style={{
                  gridArea: "1/1",
                  opacity: zoneIndex === 0 ? 1 : 0,
                  transition: "opacity 0.5s ease",
                  pointerEvents: zoneIndex === 0 ? "auto" : "none",
                }}
              >
                <div>
                  <h2
                    className="leading-none tracking-tight"
                    style={{
                      fontFamily: '"Bebas Neue", cursive',
                      fontSize: "clamp(4rem, 14vw, 12rem)",
                      color: "#E8FF47",
                      textShadow: "0 0 60px rgba(232,255,71,0.15)",
                      lineHeight: 0.9,
                    }}
                  >
                    SHOURYA
                  </h2>
                  <p
                    className="mt-3 text-xs md:text-sm tracking-widest uppercase text-neutral-400"
                    style={{ letterSpacing: "0.35em" }}
                  >
                    Video Editor &amp; Motion Graphics Designer
                  </p>
                  <div
                    className="mx-auto mt-5"
                    style={{
                      width: 40,
                      height: 2,
                      background:
                        "linear-gradient(90deg, transparent, #E8FF47, transparent)",
                    }}
                  />
                  <p
                    className={`drag-hint mt-8 text-xs tracking-widest uppercase ${
                      bootPhase >= 5 ? "hint-pulse-once" : ""
                    }`}
                    style={{
                      color: "rgba(232,255,71,0.5)",
                      letterSpacing: "0.25em",
                    }}
                  >
                    DRAG TIMELINE TO EXPLORE ›
                  </p>
                </div>
              </div>

              {/* Zone 1 — ANIME EDITS */}
              <div
                className="flex items-center justify-center text-center"
                style={{
                  gridArea: "1/1",
                  opacity: zoneIndex === 1 ? 1 : 0,
                  transition: "opacity 0.5s ease",
                  pointerEvents: zoneIndex === 1 ? "auto" : "none",
                }}
              >
                <div>
                  <h2
                    className="leading-none tracking-tight"
                    style={{
                      fontFamily: '"Bebas Neue", cursive',
                      fontSize: "clamp(3rem, 10vw, 8rem)",
                      color: "#E8FF47",
                      textShadow: "0 0 60px rgba(232,255,71,0.15)",
                      lineHeight: 0.9,
                    }}
                  >
                    ANIME EDITS
                  </h2>
                  <p
                    className="mt-3 text-xs md:text-sm tracking-widest uppercase text-neutral-400"
                    style={{ letterSpacing: "0.35em" }}
                  >
                    MONTAGE · 1:24
                  </p>
                  <div
                    className="mx-auto mt-5"
                    style={{
                      width: 40,
                      height: 2,
                      background:
                        "linear-gradient(90deg, transparent, #E8341A, transparent)",
                    }}
                  />
                  <p
                    className="mt-4 text-sm text-neutral-300 max-w-md mx-auto"
                    style={{
                      letterSpacing: "0.04em",
                      lineHeight: 1.7,
                      fontStyle: "italic",
                    }}
                  >
                    "Fast cuts. Clean motion. Results that hit."
                  </p>
                  <p
                    className="mt-3 text-xs text-neutral-600 max-w-md mx-auto"
                    style={{ letterSpacing: "0.1em" }}
                  >
                    DaVinci Resolve · After Effects · Fast-Paced Editing
                  </p>
                </div>
              </div>

              {/* Zone 2 — BMW M4 EDIT */}
              <div
                className="flex items-center justify-center text-center"
                style={{
                  gridArea: "1/1",
                  opacity: zoneIndex === 2 ? 1 : 0,
                  transition: "opacity 0.5s ease",
                  pointerEvents: zoneIndex === 2 ? "auto" : "none",
                }}
              >
                <div>
                  <h2
                    className="leading-none tracking-tight"
                    style={{
                      fontFamily: '"Bebas Neue", cursive',
                      fontSize: "clamp(3rem, 10vw, 8rem)",
                      color: "#E8FF47",
                      textShadow: "0 0 60px rgba(232,255,71,0.15)",
                      lineHeight: 0.9,
                    }}
                  >
                    BMW M4 EDIT
                  </h2>
                  <p
                    className="mt-3 text-xs md:text-sm tracking-widest uppercase text-neutral-400"
                    style={{ letterSpacing: "0.35em" }}
                  >
                    CINEMATIC · 0:58
                  </p>
                  <div
                    className="mx-auto mt-5"
                    style={{
                      width: 40,
                      height: 2,
                      background:
                        "linear-gradient(90deg, transparent, #1A1AE8, transparent)",
                    }}
                  />
                  <p
                    className="mt-4 text-sm text-neutral-300 max-w-md mx-auto"
                    style={{
                      letterSpacing: "0.04em",
                      lineHeight: 1.7,
                      fontStyle: "italic",
                    }}
                  >
                    "Cinematic automotive storytelling — every frame
                    engineered."
                  </p>
                  <p
                    className="mt-3 text-xs text-neutral-600 max-w-md mx-auto"
                    style={{ letterSpacing: "0.1em" }}
                  >
                    Color Grading · Slow Motion · Sound Design
                  </p>
                </div>
              </div>

              {/* Zone 3 — SKILLS */}
              <div
                className="flex items-center justify-center"
                style={{
                  gridArea: "1/1",
                  opacity: zoneIndex === 3 ? 1 : 0,
                  transition: "opacity 0.5s ease",
                  pointerEvents: zoneIndex === 3 ? "auto" : "none",
                }}
              >
                <div className="w-full max-w-md mx-auto text-left">
                  <p
                    className="text-xs uppercase tracking-widest text-neutral-500 mb-5"
                    style={{ letterSpacing: "0.2em" }}
                  >
                    Color Grading Panel — Skill Levels
                  </p>
                  <div className="flex flex-col gap-3">
                    {skills.map((skill) => (
                      <div key={skill.name}>
                        <div className="flex items-center justify-between mb-1">
                          <span
                            className="text-xs text-neutral-300"
                            style={{ letterSpacing: "0.05em" }}
                          >
                            {skill.name}
                          </span>
                          <span
                            className="text-xs"
                            style={{ color: "#E8FF47", fontSize: 10 }}
                          >
                            {skill.level}%
                          </span>
                        </div>
                        <div
                          className="w-full rounded-full overflow-hidden"
                          style={{ height: 5, background: "#1e1e1e" }}
                        >
                          <div
                            className="h-full rounded-full"
                            style={{
                              width:
                                zoneIndex === 3 ? `${skill.level}%` : "0%",
                              background:
                                "linear-gradient(90deg, #E8FF47, rgba(232,255,71,0.5))",
                              boxShadow: "0 0 8px rgba(232,255,71,0.3)",
                              transition: "width 0.8s ease",
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Zone 4 — CONTACT */}
              <div
                className="flex items-center justify-center"
                style={{
                  gridArea: "1/1",
                  opacity: zoneIndex === 4 ? 1 : 0,
                  transition: "opacity 0.5s ease",
                  pointerEvents: zoneIndex === 4 ? "auto" : "none",
                }}
              >
                <div className="w-full max-w-md mx-auto">
                  <p
                    className="text-xs uppercase tracking-widest text-neutral-500 mb-6"
                    style={{ letterSpacing: "0.2em" }}
                  >
                    Get In Touch
                  </p>
                  <div className="flex flex-col gap-3 text-left">
                    {/* Instagram */}
                    <a
                      href="https://instagram.com/shouryaupadhyay07"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 px-4 py-3 rounded transition-colors"
                      style={{
                        background: "#161616",
                        border: "1px solid #222",
                        textDecoration: "none",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = "#E8FF47";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = "#222";
                      }}
                    >
                      <span style={{ fontSize: 14 }}>📸</span>
                      <div>
                        <span
                          className="text-xs text-neutral-300 block"
                          style={{ letterSpacing: "0.04em" }}
                        >
                          Instagram
                        </span>
                        <span
                          className="text-xs text-neutral-500"
                          style={{ fontSize: 10 }}
                        >
                          @shouryaupadhyay07
                        </span>
                      </div>
                    </a>
                    {/* Email */}
                    <a
                      href="mailto:shouryaupadhyay97@gmail.com"
                      className="flex items-center gap-3 px-4 py-3 rounded transition-colors"
                      style={{
                        background: "#161616",
                        border: "1px solid #222",
                        textDecoration: "none",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = "#E8FF47";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = "#222";
                      }}
                    >
                      <span style={{ fontSize: 14 }}>✉️</span>
                      <div>
                        <span
                          className="text-xs text-neutral-300 block"
                          style={{ letterSpacing: "0.04em" }}
                        >
                          Email
                        </span>
                        <span
                          className="text-xs text-neutral-500"
                          style={{ fontSize: 10 }}
                        >
                          shouryaupadhyay97@gmail.com
                        </span>
                      </div>
                    </a>
                    {/* Action buttons */}
                    <div className="flex gap-2 mt-2">
                      <a
                        href="https://www.fiverr.com/s/BR4EZ71"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 text-center py-2.5 rounded text-xs font-medium uppercase tracking-wider cursor-pointer"
                        style={{
                          background: "#E8FF47",
                          color: "#0a0a0a",
                          letterSpacing: "0.1em",
                          textDecoration: "none",
                        }}
                      >
                        Hire on Fiverr
                      </a>
                      <a
                        href="#showreel"
                        className="flex-1 text-center py-2.5 rounded text-xs font-medium uppercase tracking-wider cursor-pointer"
                        style={{
                          border: "1px solid #E8FF47",
                          color: "#E8FF47",
                          letterSpacing: "0.1em",
                          textDecoration: "none",
                        }}
                      >
                        Watch Showreel
                      </a>
                    </div>
                    <p
                      className="mt-4 text-center text-sm font-medium"
                      style={{ color: "#E8FF47", letterSpacing: "0.05em" }}
                    >
                      Available for freelance. Let&apos;s build something.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Frame counter (bottom-left) — blinking REC + live timecode */}
            <div
              className="absolute bottom-3 left-4 text-neutral-600 z-10 flex items-center gap-1"
              style={{ fontSize: 10, fontFamily: '"DM Mono", monospace' }}
            >
              <span className="rec-blink" style={{ color: "#ff3b3b" }}>
                ●
              </span>
              <span
                className="rec-blink"
                style={{ color: "#ff3b3b", fontWeight: 600 }}
              >
                REC
              </span>{" "}
              {formatTimecode(progress)} &nbsp; 24fps &nbsp; 4K
            </div>

            {/* Aspect badges (top-right) */}
            <div
              className="absolute top-3 right-4 text-neutral-600 z-10 flex items-center gap-2"
              style={{ fontSize: 10 }}
            >
              <span
                className="px-1.5 py-0.5 rounded text-neutral-400"
                style={{ border: "1px solid #333", fontSize: 9 }}
              >
                16:9
              </span>
              <span
                className="px-1.5 py-0.5 rounded text-neutral-400"
                style={{ border: "1px solid #333", fontSize: 9 }}
              >
                LOG
              </span>
            </div>

            {/* Safe-area corner brackets */}
            <div
              className="absolute inset-8 pointer-events-none z-10"
              style={{ opacity: 0.15 }}
            >
              <div className="absolute top-0 left-0 w-6 h-6 border-t border-l border-neutral-500" />
              <div className="absolute top-0 right-0 w-6 h-6 border-t border-r border-neutral-500" />
              <div className="absolute bottom-0 left-0 w-6 h-6 border-b border-l border-neutral-500" />
              <div className="absolute bottom-0 right-0 w-6 h-6 border-b border-r border-neutral-500" />
            </div>
          </div>

          {/* ── Progress bar (between preview & timeline) ── */}
          <div className="shrink-0" style={{ height: 3, background: "#111" }}>
            <div
              style={{
                width: `${progress}%`,
                height: "100%",
                background: "#E8FF47",
                transition: isDragging ? "none" : "width 0.15s ease",
                boxShadow: "0 0 8px rgba(232,255,71,0.4)",
              }}
            />
          </div>

          {/* ═══════════════ TIMELINE AREA ═══════════════ */}
          <div
            className="shrink-0"
            style={{
              background: "#111111",
              borderTop: "1px solid #222",
              opacity: bootPhase >= 4 ? 1 : 0,
              transform: bootPhase >= 4 ? "translateY(0)" : "translateY(100%)",
              transition: "opacity 0.2s ease, transform 0.2s ease",
            }}
          >
            {/* Timeline header */}
            <div
              className="flex items-center justify-between px-4"
              style={{ height: 32, borderBottom: "1px solid #1a1a1a" }}
            >
              <div className="flex items-center gap-3">
                <span
                  className="text-neutral-500"
                  style={{ fontSize: 10, letterSpacing: "0.15em" }}
                >
                  TIMELINE
                </span>
                <span className="text-neutral-600" style={{ fontSize: 10 }}>
                  V1
                </span>
              </div>
              <div className="flex items-center gap-4">
                <span
                  style={{
                    fontSize: 10,
                    color: "#E8FF47",
                    fontFamily: '"DM Mono", monospace',
                  }}
                >
                  {formatTimecode(progress)}
                </span>
                <span className="text-neutral-500" style={{ fontSize: 9 }}>
                  / 00:02:22:00
                </span>
              </div>
            </div>

            {/* Timeline tracks — interactive scrub area */}
            <div
              className="relative timeline-tracks"
              style={{ height: 130 }}
            >
              {/* Track labels */}
              <div
                className="absolute left-0 top-0 bottom-0 flex flex-col justify-center gap-1 px-2 z-10"
                style={{
                  width: 56,
                  borderRight: "1px solid #1a1a1a",
                  background: "#111111",
                }}
              >
                <span
                  className="text-neutral-600 text-center"
                  style={{ fontSize: 9, letterSpacing: "0.1em" }}
                >
                  V1
                </span>
                <span
                  className="text-neutral-700 text-center hidden md:block"
                  style={{ fontSize: 9, letterSpacing: "0.1em" }}
                >
                  A1
                </span>
              </div>

              {/* 6. Scrubable area — ew-resize cursor */}
              <div
                ref={timelineRef}
                className="timeline-scroll absolute top-0 bottom-0 right-0 overflow-hidden"
                style={{ left: 56, cursor: "ew-resize" }}
                onMouseDown={handlePointerDown}
                onTouchStart={handlePointerDown}
              >
                {/* Playhead */}
                <div
                  className="playhead-line absolute top-0 bottom-0 z-20 pointer-events-none"
                  style={{
                    left: `${progress}%`,
                    width: 2,
                    background: "#E8FF47",
                    transition: isDragging ? "none" : "left 0.15s ease",
                  }}
                >
                  <div
                    style={{
                      width: 10,
                      height: 14,
                      background: "#E8FF47",
                      position: "absolute",
                      top: 0,
                      left: -4,
                      borderRadius: "0 0 3px 3px",
                    }}
                  />
                </div>

                {/* Video track — clips */}
                <div
                  className="flex items-center gap-1 px-2 absolute top-2 clips-row"
                  style={{ height: 66, width: "100%" }}
                >
                  {timelineClips.map((clip, idx) => {
                    const isActive = zoneIndex === idx;
                    return (
                      <div
                        key={clip.id}
                        className="timeline-clip relative rounded overflow-hidden"
                        style={{
                          flex: 1,
                          height: 58,
                          background: `linear-gradient(135deg, ${clip.colorFrom}, ${clip.colorTo})`,
                          border: "1px solid rgba(255,255,255,0.06)",
                          borderTop: isActive
                            ? "2px solid #E8FF47"
                            : "1px solid rgba(255,255,255,0.06)",
                          opacity: isActive ? 1 : 0.6,
                          transition:
                            "opacity 0.3s ease, border 0.3s ease",
                        }}
                      >
                        <div className="absolute inset-0 flex flex-col justify-between p-2">
                          <span
                            className="text-white font-bold truncate uppercase"
                            style={{
                              fontSize: 9,
                              opacity: 0.9,
                              letterSpacing: "0.05em",
                            }}
                          >
                            {clip.title}
                          </span>
                          <span
                            className="text-white"
                            style={{ fontSize: 8, opacity: 0.5 }}
                          >
                            {clip.duration}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 7. Audio track (waveform) — reactive to playhead, hidden on mobile */}
                <div
                  className="hidden md:flex items-end gap-px px-2 absolute bottom-2 waveform-track"
                  style={{ height: 36, width: "100%" }}
                >
                  {waveformBars.map((bar, i) => {
                    const barPct = (i / WAVEFORM_COUNT) * 100;
                    const dist = Math.abs(barPct - progress);
                    let bg;
                    if (dist < 3) {
                      bg = "rgba(232,255,71,0.9)";
                    } else if (barPct < progress) {
                      bg = `rgba(232,255,71,${Math.max(
                        0.1,
                        0.5 - dist * 0.008
                      ).toFixed(2)})`;
                    } else {
                      bg = `rgba(100,100,100,${Math.max(
                        0.15,
                        0.4 - dist * 0.005
                      ).toFixed(2)})`;
                    }
                    return (
                      <div
                        key={i}
                        style={{
                          flex: 1,
                          maxWidth: 4,
                          height: bar.height,
                          background: bg,
                          borderRadius: 1,
                          transition: "background 0.15s ease",
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom status bar */}
            <div
              className="flex items-center justify-between px-4"
              style={{
                height: 24,
                borderTop: "1px solid #1a1a1a",
                background: "#0e0e0e",
              }}
            >
              <span
                className="text-neutral-600"
                style={{ fontSize: 9, letterSpacing: "0.1em" }}
              >
                5 CLIPS &nbsp;·&nbsp; 2:22 TOTAL
              </span>
              <span
                className="text-neutral-600"
                style={{ fontSize: 9, letterSpacing: "0.1em" }}
              >
                DAVINCI RESOLVE &nbsp;·&nbsp; GPU ACCELERATED
              </span>
            </div>
          </div>
        </main>
      </div>

      {/* ═══════════════ 9. MOBILE BOTTOM TAB BAR ═══════════════ */}
      <nav
        className="flex md:hidden items-center justify-around shrink-0"
        style={{
          height: 56,
          background: "#111111",
          borderTop: "1px solid #222",
          opacity: bootPhase >= 2 ? 1 : 0,
          transform:
            bootPhase >= 2 ? "translateY(0)" : "translateY(100%)",
          transition: "opacity 0.2s ease, transform 0.2s ease",
        }}
      >
        {sidebarDef.map((item) => {
          const Ico = IconMap[item.icon];
          const isActive = item.zones.includes(zoneIndex);
          return (
            <button
              key={item.label}
              className={`tabbar-icon flex items-center justify-center w-12 h-12 rounded-lg transition-all cursor-pointer ${
                isActive ? "icon-active" : ""
              }`}
              style={{
                color: isActive ? "#E8FF47" : "#666",
                background: isActive
                  ? "rgba(232,255,71,0.08)"
                  : "transparent",
              }}
              onClick={() => jumpToZone(item.zones[0])}
            >
              <Ico />
              <span className="tooltip">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
