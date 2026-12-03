import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { loadFont } from "@remotion/fonts";
import CAT from "./catalogo_bit.json";
import type { PriceThenProps, PriceItem } from "./PriceThen";

loadFont({ family: "Inter", url: staticFile("fonts/Inter.ttf"), weight: "100 900" });

/* Versão imagem (1080x1350) do formato PriceThen. slide = 0..4 */
const NAVY = "#0b1b4d";
const GREEN = "#22c55e";
const YELLOW = "#facc15";
const RED = "#ef4444";
const usd = (v: number) => `$${v.toFixed(2)}`;

const Bit: React.FC<{ name: string; right?: boolean; h?: number }> = ({ name, right = true, h = 360 }) => {
  const src = (CAT as any).gestos[name] ?? (CAT as any).expressoes[name] ?? "bit/bit_feliz.png";
  return <Img src={staticFile(src)} style={{ position: "absolute", bottom: 60, [right ? "right" : "left"]: 30, height: h, imageRendering: "pixelated", scale: right ? "-1 1" : "1 1" }} />;
};

const Frame: React.FC<{ n: number; of: number; src?: string; children: React.ReactNode }> = ({ n, of, src, children }) => (
  <AbsoluteFill style={{ fontFamily: "Inter", background: `radial-gradient(circle at 50% 30%, #13296b 0%, ${NAVY} 70%)` }}>
    <AbsoluteFill style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.06) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.06) 2px, transparent 2px)", backgroundSize: "72px 72px" }} />
    {children}
    <div style={{ position: "absolute", bottom: 26, left: 40, fontSize: 28, color: "rgba(255,255,255,0.6)", fontWeight: 700 }}>@lifeconomicshq</div>
    {src && <div style={{ position: "absolute", bottom: 26, right: 40, fontSize: 22, color: "rgba(255,255,255,0.5)", fontWeight: 600 }}>{src}</div>}
    <div style={{ position: "absolute", top: 40, right: 44, fontSize: 28, color: "rgba(255,255,255,0.6)", fontWeight: 800 }}>
      {n}/{of}
    </div>
  </AbsoluteFill>
);

const Icon: React.FC<{ it: PriceItem; size?: number }> = ({ it, size = 96 }) => (
  <div style={{ width: size, height: size, borderRadius: size * 0.28, background: it.color, color: "white", fontWeight: 900, fontSize: size * (it.tag.length > 4 ? 0.22 : 0.27), display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{it.tag}</div>
);

export const PriceCarousel: React.FC<PriceThenProps & { slide: number }> = (p) => {
  const of = 5;
  const items = p.items ?? [];
  const thenT = items.reduce((a, b) => a + b.then, 0);
  const nowT = items.reduce((a, b) => a + b.now, 0);
  const cpi = p.cpi ?? { amount: 10, factor: 1, avgRate: 0 };
  const src = "Source: BLS average prices & CPI-U, Oct " + p.yearThen + " vs Oct " + p.yearNow;
  if (p.slide === 0)
    return (
      <Frame n={1} of={of}>
        <div style={{ position: "absolute", top: 140, left: 70, right: 70, fontSize: 100, fontWeight: 900, color: "white", lineHeight: 1.05 }}>
          {p.title.split(" ").map((w, i) => (
            <span key={i} style={{ color: /\$|\d{4}/.test(w) ? YELLOW : "white" }}>{w} </span>
          ))}
        </div>
        <div style={{ position: "absolute", top: 520, left: 70, right: 70, display: "flex", flexDirection: "column", gap: 24 }}>
          {[[p.yearThen, thenT], [p.yearNow, nowT]].map(([y, t]) => {
            const ok = (t as number) * 1 <= cpi.amount;
            return (
              <div key={y} style={{ display: "flex", justifyContent: "space-between", background: "rgba(15,23,42,0.85)", border: `3px solid ${ok ? GREEN : RED}`, borderRadius: 28, padding: "22px 34px", color: "white", fontSize: 50, fontWeight: 900 }}>
                <span>{y}: 4 groceries</span>
                <span style={{ color: ok ? GREEN : RED }}>{usd(t as number)}</span>
              </div>
            );
          })}
        </div>
        <div style={{ position: "absolute", top: 820, left: 70, right: 420, color: "#cbd5e1", fontSize: 42, fontWeight: 700, lineHeight: 1.25 }}>
          Same {usd(cpi.amount).replace(".00", "")}. Swipe to see what happened →
        </div>
        <Bit name="choque" />
      </Frame>
    );
  if (p.slide === 1)
    return (
      <Frame n={2} of={of} src={src}>
        <div style={{ position: "absolute", top: 110, left: 70, right: 70, fontSize: 70, fontWeight: 900, color: "white" }}>
          Item by item <span style={{ color: YELLOW }}>{p.yearThen} → {p.yearNow}</span>
        </div>
        <div style={{ position: "absolute", top: 260, left: 70, right: 70, display: "flex", flexDirection: "column", gap: 26 }}>
          {items.map((it) => (
            <div key={it.tag} style={{ display: "flex", alignItems: "center", gap: 26, background: "rgba(15,23,42,0.85)", borderRadius: 30, padding: "20px 26px" }}>
              <Icon it={it} />
              <div style={{ flex: 1 }}>
                <div style={{ color: "white", fontSize: 44, fontWeight: 900 }}>{it.name}</div>
                <div style={{ color: "#94a3b8", fontSize: 28, fontWeight: 700 }}>{it.unit}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 40, fontWeight: 900, color: "white" }}>
                  {usd(it.then)} → <span style={{ color: RED }}>{usd(it.now)}</span>
                </div>
                <div style={{ fontSize: 34, fontWeight: 900, color: YELLOW }}>x{(it.now / it.then).toFixed(1)}</div>
              </div>
            </div>
          ))}
        </div>
      </Frame>
    );
  if (p.slide === 2)
    return (
      <Frame n={3} of={of} src={src}>
        <div style={{ position: "absolute", top: 110, left: 90, right: 90, background: "#f8fafc", borderRadius: 24, padding: "36px 40px" }}>
          <div style={{ textAlign: "center", fontSize: 40, fontWeight: 900, color: "#0f172a", letterSpacing: 6 }}>RECEIPT</div>
          {items.map((it) => (
            <div key={it.tag} style={{ display: "flex", justifyContent: "space-between", fontSize: 38, fontWeight: 700, color: "#0f172a", padding: "14px 0", borderBottom: "3px dashed #cbd5e1" }}>
              <span>{it.name}</span>
              <span style={{ display: "flex", gap: 36 }}>
                <span>{usd(it.then)}</span>
                <span style={{ color: RED, fontWeight: 900 }}>{usd(it.now)}</span>
              </span>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 50, fontWeight: 900, color: "#0f172a", paddingTop: 20 }}>
            <span>TOTAL</span>
            <span style={{ display: "flex", gap: 30 }}>
              <span>{usd(thenT)}</span>
              <span style={{ color: RED }}>{usd(nowT)}</span>
            </span>
          </div>
        </div>
        <div style={{ position: "absolute", top: 820, left: 90, background: YELLOW, color: NAVY, fontSize: 64, fontWeight: 900, padding: "16px 40px", borderRadius: 28, rotate: "-3deg" }}>
          {(nowT / thenT).toFixed(1)}x the price
        </div>
        <Bit name="facepalm" />
      </Frame>
    );
  if (p.slide === 3)
    return (
      <Frame n={4} of={of} src={"Source: BLS CPI-U, Oct " + p.yearThen + " vs Oct " + p.yearNow}>
        <div style={{ position: "absolute", top: 120, left: 70, right: 70, fontSize: 66, fontWeight: 900, color: "white", lineHeight: 1.1 }}>
          {usd(cpi.amount)} in {p.yearThen} = <span style={{ color: YELLOW }}>{usd(cpi.amount * cpi.factor)}</span> today
        </div>
        <div style={{ position: "absolute", top: 360, left: 70, right: 70, color: "#cbd5e1", fontSize: 40, fontWeight: 700, lineHeight: 1.3 }}>
          Flip it: a {usd(cpi.amount).replace(".00", "")} bill left in a drawer since {p.yearThen} now buys what
        </div>
        <div style={{ position: "absolute", top: 520, left: 70, width: 640, height: 290, background: "linear-gradient(135deg,#3f7d4e,#2f5d3a)", borderRadius: 24, border: "10px solid #a7d7a9", display: "flex", alignItems: "center", justifyContent: "center", rotate: "-4deg" }}>
          <div style={{ color: "white", fontSize: 150, fontWeight: 900 }}>{usd(cpi.amount / cpi.factor)}</div>
        </div>
        <div style={{ position: "absolute", top: 860, left: 70, color: "#cbd5e1", fontSize: 40, fontWeight: 700 }}>bought back then.</div>
        <Bit name="triste_lagrima" />
      </Frame>
    );
  return (
    <Frame n={5} of={of}>
      <div style={{ position: "absolute", top: 120, left: 70, right: 70, color: "#cbd5e1", fontSize: 40, fontWeight: 800, letterSpacing: 3 }}>AVERAGE INFLATION</div>
      <div style={{ position: "absolute", top: 170, left: 70, color: YELLOW, fontSize: 170, fontWeight: 900 }}>~{(cpi.avgRate * 100).toFixed(1)}%</div>
      <div style={{ position: "absolute", top: 380, left: 70, right: 70, color: "white", fontSize: 46, fontWeight: 800, lineHeight: 1.25 }}>
        a year since {p.yearThen}. Cash earning 0% quietly loses value every year.
      </div>
      <div style={{ position: "absolute", top: 600, left: 70, right: 400, color: "#cbd5e1", fontSize: 38, fontWeight: 700, lineHeight: 1.3 }}>
        That's why people learn about high-yield savings, bonds and index funds.
      </div>
      <div style={{ position: "absolute", top: 900, left: 70, display: "flex", gap: 20 }}>
        {["Save this", "Follow @lifeconomicshq"].map((t) => (
          <div key={t} style={{ fontSize: 36, fontWeight: 800, color: NAVY, background: YELLOW, padding: "16px 26px", borderRadius: 20 }}>{t}</div>
        ))}
      </div>
      <div style={{ position: "absolute", top: 1010, left: 70, fontSize: 26, color: "#94a3b8" }}>Education, not financial advice.</div>
      <Bit name="explicar" />
    </Frame>
  );
};
