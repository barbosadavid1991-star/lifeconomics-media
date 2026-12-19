import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { loadFont } from "@remotion/fonts";
import CAT from "./catalogo_bit.json";
import type { ChatLessonProps, Msg } from "./ChatLesson";

loadFont({ family: "Inter", url: staticFile("fonts/Inter.ttf"), weight: "100 900" });

/* Versão imagem (1080x1350) do formato ChatLesson. slide = 0..4 */
const NAVY = "#0b1b4d";
const GREEN = "#22c55e";
const BLUE = "#2563eb";
const YELLOW = "#facc15";
const RED = "#ef4444";
const usd = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;

const Bit: React.FC<{ name: string; right?: boolean; h?: number }> = ({ name, right = true, h = 380 }) => {
  const src = (CAT as any).gestos[name] ?? (CAT as any).expressoes[name] ?? "bit/bit_feliz.png";
  return (
    <Img src={staticFile(src)} style={{ position: "absolute", bottom: 60, [right ? "right" : "left"]: 30, height: h, imageRendering: "pixelated", scale: right ? "-1 1" : "1 1" }} />
  );
};

const Frame: React.FC<{ n: number; of: number; children: React.ReactNode }> = ({ n, of, children }) => (
  <AbsoluteFill style={{ fontFamily: "Inter", background: `radial-gradient(circle at 50% 30%, #13296b 0%, ${NAVY} 70%)` }}>
    <AbsoluteFill
      style={{
        backgroundImage: "linear-gradient(rgba(255,255,255,0.06) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.06) 2px, transparent 2px)",
        backgroundSize: "72px 72px",
      }}
    />
    {children}
    <div style={{ position: "absolute", bottom: 26, left: 40, fontSize: 28, color: "rgba(255,255,255,0.6)", fontWeight: 700 }}>@lifeconomicshq</div>
    <div style={{ position: "absolute", top: 40, right: 44, fontSize: 28, color: "rgba(255,255,255,0.6)", fontWeight: 800 }}>
      {n}/{of}
    </div>
  </AbsoluteFill>
);

const Bubble: React.FC<{ m: Msg }> = ({ m }) => {
  const me = m.from === "me";
  return (
    <div style={{ display: "flex", justifyContent: me ? "flex-end" : "flex-start" }}>
      <div style={{ maxWidth: "80%", background: me ? BLUE : "#e5e7eb", color: me ? "white" : "#0f172a", fontSize: 36, fontWeight: 600, lineHeight: 1.25, padding: "16px 24px", borderRadius: 28 }}>
        {m.text}
      </div>
    </div>
  );
};

type Card = { title: string; lines: string[]; bit?: string; note?: string };
export const ChatCarousel: React.FC<ChatLessonProps & { slide: number; cards?: Card[]; swipeText?: string; footNote?: string; bit3d?: string }> = (p) => {
  const cards = p.cards;
  const of = cards ? cards.length + 3 : 5;
  if (cards && p.slide >= 2 && p.slide < 2 + cards.length) {
    const c = cards[p.slide - 2];
    return (
      <Frame n={p.slide + 1} of={of}>
        <div style={{ position: "absolute", top: 100, left: 70, right: 70, color: "white", fontSize: 68, fontWeight: 900, lineHeight: 1.1 }}>{c.title}</div>
        <div style={{ position: "absolute", top: 300, left: 70, right: 70, background: "rgba(15,23,42,0.85)", borderRadius: 36, padding: 44, color: "white", fontSize: 42, fontWeight: 700, lineHeight: 1.45, display: "flex", flexDirection: "column", gap: 14 }}>
          {c.lines.map((l, i) => <div key={i} dangerouslySetInnerHTML={{ __html: l }} />)}
        </div>
        {c.note ? <div style={{ position: "absolute", bottom: 90, left: 70, right: 420, color: "#94a3b8", fontSize: 30, fontWeight: 600 }}>{c.note}</div> : null}
        <Bit name={c.bit ?? "explicar"} h={340} />
      </Frame>
    );
  }
  const msgs = (p.scenes ?? []).flatMap((s) => s.msgs ?? []);
  const { weekly, weeks, matchPerDollar, goal } = p.math ?? { weekly: 0, weeks: 0, matchPerDollar: 0, goal: 0 };
  const g = p.growth ?? { amount: 0, rate: 0, years: 0 };
  if (p.slide === 0)
    return (
      <Frame n={1} of={of}>
        <div style={{ position: "absolute", top: 150, left: 70, right: 70, fontSize: 88, fontWeight: 900, color: "white", lineHeight: 1.08 }}>
          {p.title.split(" ").map((w, i) => (
            <span key={i} style={{ color: /\$/.test(w) ? YELLOW : "white" }}>{w} </span>
          ))}
        </div>
        <div style={{ position: "absolute", top: 700, left: 80, background: RED, color: "white", fontSize: 100, fontWeight: 900, padding: "14px 46px", borderRadius: 34, rotate: "-6deg" }}>{p.hookTag}</div>
        <div style={{ position: "absolute", top: 930, left: 80, fontSize: 40, color: "#cbd5e1", fontWeight: 700 }}>{p.swipeText ?? "Swipe for the deal →"}</div>
        <Bit name="choque" h={420} />
      </Frame>
    );
  if (p.slide === 1)
    return (
      <Frame n={2} of={of}>
        <div style={{ position: "absolute", top: 90, left: 60, right: 60, bottom: 90, background: "#f8fafc", borderRadius: 44, padding: 34, display: "flex", flexDirection: "column", gap: 16, justifyContent: "flex-end" }}>
          <div style={{ position: "absolute", top: 26, left: 34, fontSize: 36, fontWeight: 800, color: "#0f172a" }}>{p.contact}</div>
          {msgs.map((m, i) => (
            <Bubble key={i} m={m} />
          ))}
        </div>
      </Frame>
    );
  if (p.slide === 2)
    return (
      <Frame n={3} of={of}>
        <div style={{ position: "absolute", top: 110, left: 70, right: 70, color: "white", fontSize: 70, fontWeight: 900 }}>The math</div>
        <div style={{ position: "absolute", top: 240, left: 70, right: 70, background: "rgba(15,23,42,0.85)", borderRadius: 36, padding: 44, color: "white", fontSize: 46, fontWeight: 800, lineHeight: 1.7 }}>
          <div>He saves {usd(weekly)} a week</div>
          <div>× {weeks} weeks = <span style={{ color: GREEN }}>{usd(weekly * weeks)}</span></div>
          <div>Dad adds {Math.round(matchPerDollar * 100)}c per $1 = <span style={{ color: "#60a5fa" }}>{usd(weekly * weeks * matchPerDollar)}</span></div>
          <div style={{ borderTop: "3px solid rgba(255,255,255,0.2)", marginTop: 14, paddingTop: 14, fontSize: 64 }}>
            Total: <span style={{ color: GREEN }}>{usd(weekly * weeks * (1 + matchPerDollar))}</span> / {usd(goal)}
          </div>
        </div>
        <Bit name="contar_um" h={360} />
      </Frame>
    );
  if (p.slide === 3)
    return (
      <Frame n={4} of={of}>
        <div style={{ position: "absolute", top: 110, left: 70, right: 70, color: "white", fontSize: 64, fontWeight: 900, lineHeight: 1.1 }}>The twist: he kept the money.</div>
        <div style={{ position: "absolute", top: 330, left: 70, right: 70, color: "#cbd5e1", fontSize: 42, fontWeight: 700 }}>
          {usd(g.amount)} growing at {Math.round(g.rate * 100)}% a year for {g.years} years:
        </div>
        <div style={{ position: "absolute", top: 420, left: 70, color: GREEN, fontSize: 170, fontWeight: 900 }}>{usd(g.amount * Math.pow(1 + g.rate, g.years))}</div>
        <div style={{ position: "absolute", top: 640, left: 70, right: 400, color: "#94a3b8", fontSize: 30, fontWeight: 600 }}>Example only. Returns are not guaranteed.</div>
        <Bit name="grafico_subir" h={420} />
      </Frame>
    );
  return (
    <Frame n={of} of={of}>
      <div style={{ position: "absolute", top: 160, left: 70, right: 70, color: "white", fontSize: 96, fontWeight: 900, lineHeight: 1.05 }}>{p.outroBig}</div>
      <div style={{ position: "absolute", top: 560, left: 70, right: 380, color: YELLOW, fontSize: 44, fontWeight: 800, lineHeight: 1.25 }}>{p.outroSmall}</div>
      <div style={{ position: "absolute", top: 900, left: 70, display: "flex", flexDirection: "column", gap: 20 }}>
        {[cards ? "Save this prompt" : "Save this for your family", "Follow @lifeconomicshq"].map((t) => (
          <div key={t} style={{ fontSize: 38, fontWeight: 800, color: NAVY, background: YELLOW, padding: "16px 28px", borderRadius: 20 }}>{t}</div>
        ))}
      </div>
      <div style={{ position: "absolute", bottom: 26, right: 40, fontSize: 24, color: "#94a3b8" }}>{p.footNote ?? "Skit · Not financial advice"}</div>
      <Bit name="polegar_cima" h={400} />
    </Frame>
  );
};
