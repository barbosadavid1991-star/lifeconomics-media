import React from "react";
import { AbsoluteFill, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { Background, BitCorner, BitTalker, Captions, TopPill, SwapListProps } from "./SwapList";

/* Formato "história em mensagens" (sketch com lição de dinheiro): conversa de telemóvel que vai aparecendo,
   depois a conta animada (poupança + "match") e o crescimento com juros compostos. Bit narra num canto. */

export type Msg = { from: "them" | "me"; text: string };
export type ChatScene = { key: string; say: string; expr?: string; gesto?: string; start: number; dur: number; msgs?: Msg[] };
export type ChatLessonProps = Omit<SwapListProps, "swaps" | "scenes"> & {
  scenes: ChatScene[];
  contact: string;
  pill?: string;
  hookTag?: string;
  math: { weekly: number; weeks: number; matchPerDollar: number; goal: number };
  growth: { amount: number; rate: number; years: number };
  outroBig: string;
  outroSmall: string;
};

const NAVY = "#0b1b4d";
const GREEN = "#22c55e";
const BLUE = "#2563eb";
const YELLOW = "#facc15";
const RED = "#ef4444";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.16, 1, 0.3, 1);
const usd = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;

/* ---------- abertura ---------- */
const Hook: React.FC<{ p: ChatLessonProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = p.title.split(" ");
  const tag = spring({ frame: frame - 18, fps, config: { damping: 10 } });
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 230, left: 70, right: 70, textAlign: "center" }}>
        {words.map((w, i) => (
          <span
            key={i}
            style={{
              display: "inline-block",
              marginRight: 18,
              fontSize: 84,
              lineHeight: 1.1,
              fontWeight: 900,
              color: /\$/.test(w) ? YELLOW : "white",
              opacity: interpolate(frame, [i * 3, i * 3 + 8], [0, 1], clamp),
              translate: `0px ${interpolate(frame, [i * 3, i * 3 + 10], [40, 0], { ...clamp, easing: ease })}px`,
            }}
          >
            {w}
          </span>
        ))}
      </div>
      {p.hookTag && (
        <div style={{ position: "absolute", top: 760, width: "100%", display: "flex", justifyContent: "center" }}>
          <div
            style={{
              background: RED,
              color: "white",
              fontSize: 120,
              fontWeight: 900,
              padding: "20px 60px",
              borderRadius: 40,
              rotate: `${-6 + Math.sin(frame / 8) * 2}deg`,
              scale: String(tag),
              boxShadow: "0 30px 80px rgba(0,0,0,0.5)",
            }}
          >
            {p.hookTag}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ---------- conversa ---------- */
const Bubble: React.FC<{ m: Msg; t: number }> = ({ m, t }) => {
  const me = m.from === "me";
  return (
    <div style={{ display: "flex", justifyContent: me ? "flex-end" : "flex-start", opacity: t, translate: `0px ${(1 - t) * 30}px`, scale: String(0.9 + 0.1 * t) }}>
      <div
        style={{
          maxWidth: "78%",
          background: me ? BLUE : "#e5e7eb",
          color: me ? "white" : "#0f172a",
          fontSize: 44,
          fontWeight: 600,
          lineHeight: 1.25,
          padding: "20px 28px",
          borderRadius: 34,
          [me ? "borderBottomRightRadius" : "borderBottomLeftRadius"]: 8,
        }}
      >
        {m.text}
      </div>
    </div>
  );
};

const Phone: React.FC<{ p: ChatLessonProps; idx: number; dur: number }> = ({ p, idx, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const old: Msg[] = p.scenes.slice(0, idx).flatMap((s) => s.msgs ?? []);
  const cur = p.scenes[idx].msgs ?? [];
  const step = Math.max(12, Math.floor((dur * 0.75) / Math.max(1, cur.length)));
  const shown = [...old.map((m) => ({ m, t: 1 })), ...cur.map((m, i) => ({ m, t: spring({ frame: frame - 4 - i * step, fps, config: { damping: 14 } }) }))].slice(-((p as any).maxMsgs ?? 6));
  const typing = cur.length && frame < 4 + (cur.length - 1) * step;
  return (
    <div
      style={{
        position: "absolute",
        top: 190,
        left: 80,
        right: 80,
        height: 1010,
        background: "#f8fafc",
        borderRadius: 50,
        boxShadow: "0 30px 90px rgba(0,0,0,0.5)",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div style={{ padding: "26px 36px", borderBottom: "2px solid #e2e8f0", display: "flex", alignItems: "center", gap: 20 }}>
        <div style={{ width: 70, height: 70, borderRadius: 35, background: "#f59e0b", color: "white", fontSize: 38, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {p.contact.slice(0, 1)}
        </div>
        <div style={{ fontSize: 40, fontWeight: 800, color: "#0f172a" }}>{p.contact}</div>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: "hidden", padding: "30px 30px", display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 20 }}>
        {shown.map((x, i) => (
          <Bubble key={i} m={x.m} t={x.t} />
        ))}
        {typing ? (
          <div style={{ fontSize: 34, color: "#94a3b8", fontWeight: 700 }}>typing{".".repeat(1 + (Math.floor(frame / 6) % 3))}</div>
        ) : null}
      </div>
    </div>
  );
};

/* ---------- a conta: poupança + match ---------- */
const MathScene: React.FC<{ p: ChatLessonProps; dur: number }> = ({ p, dur }) => {
  const frame = useCurrentFrame();
  const { weekly, weeks, matchPerDollar, goal } = p.math;
  const k = interpolate(frame, [10, dur * 0.8], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const week = Math.min(weeks, Math.floor(k * weeks + 0.0001));
  const saved = week * weekly;
  const match = saved * matchPerDollar;
  const bar = (v: number) => `${Math.min(100, (v / goal) * 100)}%`;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 220, width: "100%", textAlign: "center", color: "white", fontSize: 52, fontWeight: 900 }}>
        WEEK <span style={{ color: YELLOW }}>{week}</span>/{weeks}
      </div>
      <div style={{ position: "absolute", top: 320, left: 90, right: 90, background: "rgba(15,23,42,0.85)", borderRadius: 40, padding: 44, border: "2px solid rgba(255,255,255,0.15)" }}>
        {[
          ["He saved", saved, GREEN, `${usd(weekly)}/week`],
          ["Dad's match", match, BLUE, `+${matchPerDollar * 100}c per $1`],
        ].map(([label, v, c, sub]) => (
          <div key={label as string} style={{ marginBottom: 40 }}>
            <div style={{ display: "flex", justifyContent: "space-between", color: "white", fontSize: 44, fontWeight: 800 }}>
              <span>{label as string}</span>
              <span style={{ color: c as string }}>{usd(v as number)}</span>
            </div>
            <div style={{ fontSize: 30, color: "#94a3b8", fontWeight: 600, marginBottom: 12 }}>{sub as string}</div>
            <div style={{ height: 36, borderRadius: 18, background: "rgba(255,255,255,0.12)", overflow: "hidden" }}>
              <div style={{ height: "100%", width: bar(v as number), background: c as string, borderRadius: 18 }} />
            </div>
          </div>
        ))}
        <div style={{ borderTop: "3px solid rgba(255,255,255,0.2)", paddingTop: 30, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ color: "white", fontSize: 50, fontWeight: 900 }}>Total</span>
          <span style={{ color: saved + match >= goal ? GREEN : "white", fontSize: 90, fontWeight: 900 }}>{usd(saved + match)}</span>
        </div>
        <div style={{ textAlign: "right", fontSize: 32, color: "#94a3b8", fontWeight: 700 }}>goal: {usd(goal)}</div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- crescimento (juros compostos) ---------- */
const GrowthScene: React.FC<{ p: ChatLessonProps; dur: number }> = ({ p, dur }) => {
  const frame = useCurrentFrame();
  const { amount, rate, years } = p.growth;
  const k = interpolate(frame, [12, dur * 0.75], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const yr = k * years;
  const val = amount * Math.pow(1 + rate, yr);
  const max = amount * Math.pow(1 + rate, years);
  const W = 820, H = 560;
  const pts: string[] = [];
  for (let i = 0; i <= 100 * k; i++) {
    const y = (i / 100) * years;
    pts.push(`${(i / 100) * W},${H - (amount * Math.pow(1 + rate, y) / max) * H}`);
  }
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 210, width: "100%", textAlign: "center", color: "#cbd5e1", fontSize: 40, fontWeight: 800, letterSpacing: 4 }}>
        {usd(amount)} AT {Math.round(rate * 100)}% A YEAR
      </div>
      <div style={{ position: "absolute", top: 270, width: "100%", textAlign: "center", color: GREEN, fontSize: 150, fontWeight: 900 }}>{usd(val)}</div>
      <div style={{ position: "absolute", top: 450, width: "100%", textAlign: "center", color: "white", fontSize: 48, fontWeight: 800 }}>
        after {Math.floor(yr)} years
      </div>
      <svg width={W} height={H + 40} style={{ position: "absolute", top: 560, left: 130 }}>
        <line x1={0} y1={H} x2={W} y2={H} stroke="rgba(255,255,255,0.3)" strokeWidth={4} />
        <polyline points={pts.join(" ")} fill="none" stroke={GREEN} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div style={{ position: "absolute", top: 1150, width: "100%", textAlign: "center", color: "#94a3b8", fontSize: 30, fontWeight: 600 }}>
        Example only. Returns are not guaranteed.
      </div>
    </AbsoluteFill>
  );
};

/* ---------- fecho ---------- */
const Outro: React.FC<{ p: ChatLessonProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ marginTop: 300, padding: "0 80px", textAlign: "center", fontSize: 100, lineHeight: 1.05, fontWeight: 900, color: "white", scale: String(spring({ frame, fps, config: { damping: 12 } })) }}>
        {p.outroBig}
      </div>
      <div style={{ marginTop: 40, padding: "0 100px", textAlign: "center", fontSize: 48, color: YELLOW, fontWeight: 800 }}>{p.outroSmall}</div>
      <div style={{ display: "flex", gap: 24, marginTop: 70, opacity: interpolate(frame, [25, 40], [0, 1], clamp) }}>
        {["Save this", "Follow @lifeconomicshq"].map((t) => (
          <div key={t} style={{ fontSize: 40, fontWeight: 800, color: NAVY, background: YELLOW, padding: "18px 30px", borderRadius: 22 }}>
            {t}
          </div>
        ))}
      </div>
      <div style={{ marginTop: 40, fontSize: 28, color: "#94a3b8" }}>{(p as any).footNote ?? "Skit · Not financial advice"}</div>
    </AbsoluteFill>
  );
};

export const ChatLesson: React.FC<ChatLessonProps> = (p) => {
  const sp = p as unknown as SwapListProps;
  return (
    <AbsoluteFill style={{ fontFamily: "Inter", backgroundColor: NAVY }}>
      <Background />
      <TopPill text={p.pill ?? "MONEY LESSON"} />
      {p.scenes.map((sc, idx) => (
        <Sequence key={sc.key} from={sc.start} durationInFrames={sc.dur} name={sc.key}>
          {sc.key === "hook" ? (
            <Hook p={p} />
          ) : sc.key === "math" ? (
            <MathScene p={p} dur={sc.dur} />
          ) : sc.key === "growth" ? (
            <GrowthScene p={p} dur={sc.dur} />
          ) : sc.key === "outro" ? (
            <Outro p={p} />
          ) : (
            <Phone p={p} idx={idx} dur={sc.dur} />
          )}
        </Sequence>
      ))}
      <Captions p={sp} />
      {p.bitMode === "body" ? <BitCorner p={sp} /> : <BitTalker p={sp} />}
      <div style={{ position: "absolute", bottom: 40, width: "100%", textAlign: "center", fontSize: 30, color: "rgba(255,255,255,0.55)", fontWeight: 700 }}>
        @lifeconomicshq
      </div>
      <Audio src={staticFile(p.audio)} />
    </AbsoluteFill>
  );
};
