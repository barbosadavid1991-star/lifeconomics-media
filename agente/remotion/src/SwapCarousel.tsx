import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { loadFont } from "@remotion/fonts";
import type { Swap } from "./SwapList";

loadFont({ family: "Inter", url: staticFile("fonts/Inter.ttf"), weight: "100 900" });

/* Versão em imagem (carrossel 1080x1350) da mesma mensagem do vídeo SwapList.
   props: { title, highlight, swaps, slide: 0..N, pose? }  slide 0 = capa, 1..k = 3 trocas por slide, último = total */
export type SwapCarouselProps = { title: string; highlight?: string; swaps: Swap[]; slide: number; footnote?: string };
const NAVY = "#0b1b4d", GREEN = "#22c55e", RED = "#ef4444", YELLOW = "#facc15";
const money = (v: number) => `$${v.toFixed(2)}`;
export const slidesCount = (n: number) => 2 + Math.ceil(n / 3);

const Tile: React.FC<{ name: string; color?: string; size?: number }> = ({ name, color, size = 70 }) => (
  <div style={{ width: size, height: size, borderRadius: size * 0.26, background: color ?? "#334155", color: "white", fontWeight: 900, fontSize: size * 0.5, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
    {name.replace(/[^A-Za-z0-9]/g, "").slice(0, 1).toUpperCase()}
  </div>
);

const Frame: React.FC<{ children: React.ReactNode; page: string; pose: string; corner: "bl" | "br" }> = ({ children, page, pose, corner }) => (
  <AbsoluteFill style={{ fontFamily: "Inter", background: `radial-gradient(circle at 50% 30%, #13296b 0%, ${NAVY} 70%)` }}>
    <AbsoluteFill style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.06) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.06) 2px, transparent 2px)", backgroundSize: "72px 72px" }} />
    <div style={{ position: "absolute", top: 50, width: "100%", display: "flex", justifyContent: "center" }}>
      <div style={{ background: "rgba(0,0,0,0.35)", border: "2px solid rgba(255,255,255,0.18)", color: "white", letterSpacing: 8, fontSize: 30, fontWeight: 800, padding: "12px 30px", borderRadius: 999 }}>
        PAID <span style={{ color: RED }}>→</span> <span style={{ color: GREEN }}>FREE</span>
      </div>
    </div>
    {children}
    <Img src={staticFile(`bit/bit_${pose}.png`)} style={{ position: "absolute", bottom: 70, [corner === "br" ? "right" : "left"]: 30, height: 330, imageRendering: "pixelated", scale: corner === "br" ? "-1 1" : "1 1" }} />
    <div style={{ position: "absolute", bottom: 0, height: 70, width: "100%", background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 50px", color: "white", fontWeight: 800, fontSize: 30 }}>
      <span>@lifeconomicshq</span><span style={{ color: "#bbf7d0" }}>{page}</span>
    </div>
  </AbsoluteFill>
);

export const SwapCarousel: React.FC<SwapCarouselProps> = ({ title, highlight, swaps, slide, footnote }) => {
  const total = swaps.reduce((a, s) => a + s.price, 0);
  const n = slidesCount(swaps.length);
  const page = `${slide + 1}/${n}${slide === 0 ? "  swipe →" : ""}`;
  if (slide === 0) {
    return (
      <Frame page={page} pose="chocado" corner="br">
        <div style={{ position: "absolute", top: 140, left: 70, right: 70, textAlign: "center", fontSize: 84, fontWeight: 900, lineHeight: 1.08, color: "white" }}>
          {title.split(" ").map((w, i) => (
            <span key={i} style={{ color: highlight && w.toLowerCase().includes(highlight.toLowerCase()) ? GREEN : "white" }}>{w} </span>
          ))}
        </div>
        <div style={{ position: "absolute", top: 400, left: 70, width: 640, background: "#f8fafc", borderRadius: 30, padding: "26px 32px", boxShadow: "0 30px 80px rgba(0,0,0,0.45)" }}>
          <div style={{ fontSize: 22, letterSpacing: 6, color: "#64748b", fontWeight: 800, marginBottom: 8 }}>MY SUBSCRIPTIONS</div>
          {swaps.map((s, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, padding: "6px 0", borderBottom: "2px solid #e2e8f0" }}>
              <Tile name={s.paid} color={s.color} size={36} />
              <div style={{ flex: 1, fontSize: 28, fontWeight: 700, color: "#0f172a" }}>{s.paid}</div>
              <div style={{ fontSize: 26, fontWeight: 700, color: "#475569" }}>{money(s.price)}</div>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, alignItems: "center" }}>
            <div style={{ fontSize: 30, fontWeight: 900, color: "#0f172a" }}>Total / month</div>
            <div style={{ fontSize: 40, fontWeight: 900, color: "white", background: RED, padding: "4px 16px", borderRadius: 14 }}>{money(total)}</div>
          </div>
        </div>
      </Frame>
    );
  }
  if (slide === n - 1) {
    return (
      <Frame page={page} pose="a_celebrar" corner="bl">
        <div style={{ position: "absolute", top: 230, width: "100%", textAlign: "center" }}>
          <div style={{ fontSize: 44, color: "#cbd5e1", fontWeight: 800, letterSpacing: 6 }}>YOU KEEP</div>
          <div style={{ fontSize: 170, fontWeight: 900, color: GREEN }}>${Math.round(total * 12).toLocaleString("en-US")}</div>
          <div style={{ fontSize: 52, color: "white", fontWeight: 900 }}>a year, back in your pocket.</div>
          <div style={{ display: "flex", gap: 20, justifyContent: "center", marginTop: 60 }}>
            {["💾 Save this", "➕ Follow for more"].map((t) => (
              <div key={t} style={{ fontSize: 38, fontWeight: 800, color: NAVY, background: YELLOW, padding: "16px 28px", borderRadius: 20 }}>{t}</div>
            ))}
          </div>
          <div style={{ marginTop: 34, fontSize: 26, color: "#94a3b8" }}>{footnote ?? "Official US prices, billed annually where shown · Not financial advice · Not sponsored"}</div>
        </div>
      </Frame>
    );
  }
  const part = swaps.slice((slide - 1) * 3, slide * 3);
  return (
    <Frame page={page} pose={slide % 2 ? "a_apontar" : "a_pensar"} corner={slide % 2 ? "bl" : "br"}>
      <div style={{ position: "absolute", top: 150, left: 60, right: 60, display: "flex", flexDirection: "column", gap: 34 }}>
        {part.map((s, i) => (
          <div key={i} style={{ background: "rgba(15,23,42,0.7)", border: "2px solid rgba(255,255,255,0.15)", borderRadius: 30, padding: 26 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <span style={{ fontSize: 26, fontWeight: 900, color: "#cbd5e1", letterSpacing: 4 }}>#{(slide - 1) * 3 + i + 1}</span>
              <Tile name={s.paid} color={s.color} size={56} />
              <span style={{ flex: 1, fontSize: 40, fontWeight: 900, color: "white", textDecoration: `line-through ${RED} 6px` }}>{s.paid}</span>
              <span style={{ fontSize: 34, fontWeight: 900, color: RED }}>{money(s.price)}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 16, background: "white", borderRadius: 22, padding: "16px 20px", border: `5px solid ${GREEN}` }}>
              <Tile name={s.free} color={GREEN} size={56} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 40, fontWeight: 900, color: "#0f172a" }}>{s.free}</div>
                <div style={{ fontSize: 26, color: "#334155", fontWeight: 600 }}>{s.note}</div>
              </div>
              <span style={{ fontSize: 32, fontWeight: 900, color: "white", background: GREEN, padding: "6px 16px", borderRadius: 14 }}>FREE</span>
            </div>
          </div>
        ))}
      </div>
    </Frame>
  );
};
