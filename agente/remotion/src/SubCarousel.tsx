import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { loadFont } from "@remotion/fonts";
import CAT from "./catalogo_bit.json";
import type { PriceThenProps } from "./PriceThen";
import { TrackerGrid, money } from "./Tracker";

loadFont({ family: "Inter", url: staticFile("fonts/Inter.ttf"), weight: "100 900" });

/* Versão imagem (1080x1350) do PriceThen com "bars" + "tips" (ex.: subida de preço de uma subscrição).
   slide 0 = gancho (então vs agora), 1..N = cada bloco de barras, N+1 = dicas, N+2 = fecho. */
const NAVY = "#0b1b4d";
const GREEN = "#22c55e";
const YELLOW = "#facc15";
const RED = "#ef4444";
const usd = (v: number) => `$${v.toFixed(2)}`;

const Bit: React.FC<{ name: string; right?: boolean; h?: number }> = ({ name, right = true, h = 340 }) => {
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

type SubProps = PriceThenProps & { slide: number; slideBits?: string[]; swipe?: string };
/* Com "tracker", o slide 1 é a grelha de 52 semanas em branco (para guardar e riscar) e o resto avança um. */
export const SubCarousel: React.FC<SubProps> = (props) => {
  const extra = props.tracker ? 1 : 0;
  const bars = props.bars ?? [];
  const tl = props.tipsList ?? (props.tips ? [props.tips] : []);
  const of = bars.length + tl.length + 2 + extra;
  const num = props.slide + 1;
  if (extra && props.slide === 1) {
    const t = props.tracker!;
    return (
      <Frame n={2} of={of}>
        <div style={{ position: "absolute", top: 100, left: 70, right: 70, fontSize: 64, fontWeight: 900, wordSpacing: 8, color: "white", lineHeight: 1.1 }}>{t.title}</div>
        {t.sub && <div style={{ position: "absolute", top: 255, left: 70, right: 70, color: YELLOW, fontSize: 38, fontWeight: 800 }}>{t.sub}</div>}
        <div style={{ position: "absolute", top: 350, left: 70 }}>
          <TrackerGrid t={t} filled={0} width={940} box={66} />
        </div>
        <div style={{ position: "absolute", top: 950, left: 70, right: 420, color: "#cbd5e1", fontSize: 42, fontWeight: 800, lineHeight: 1.25 }}>Screenshot this. Cross off one box every Friday.</div>
        <Bit name={props.slideBits?.[1] ?? "calendario"} />
      </Frame>
    );
  }
  const p = { ...props, slide: props.slide > 1 ? props.slide - extra : props.slide };
  const bit = (i: number, d: string) => p.slideBits?.[i] ?? d;
  const it = p.items[0];
  if (p.slide === 0)
    return (
      <Frame n={1} of={of}>
        <div style={{ position: "absolute", top: 130, left: 70, right: 70, fontSize: 96, fontWeight: 900, color: "white", lineHeight: 1.05 }}>
          {p.title.split(" ").map((w, i) => (
            <span key={i} style={{ color: /\$|\d{4}/.test(w) ? YELLOW : "white" }}>{w} </span>
          ))}
        </div>
        {it ? (<div style={{ position: "absolute", top: 560, left: 70, right: 70, display: "flex", flexDirection: "column", gap: 24 }}>
          {[[p.yearThen, it.then], [p.yearNow, it.now]].map(([y, t]) => {
            const ok = (t as number) <= (p.hookLimit ?? p.cpi.amount);
            return (
              <div key={y} style={{ display: "flex", justifyContent: "space-between", background: "rgba(15,23,42,0.85)", border: `3px solid ${ok ? GREEN : RED}`, borderRadius: 28, padding: "22px 34px", color: "white", fontSize: 50, fontWeight: 900 }}>
                <span>{y}</span>
                <span style={{ color: ok ? GREEN : RED }}>{usd(t as number)}/mo</span>
              </div>
            );
          })}
        </div>) : p.hookTag ? (
          <div style={{ position: "absolute", top: 600, left: 70, background: RED, color: "white", fontSize: 70, fontWeight: 900, padding: "14px 40px", borderRadius: 30, rotate: "-4deg" }}>{p.hookTag}</div>
        ) : null}
        <div style={{ position: "absolute", top: 860, left: 70, right: 420, color: "#cbd5e1", fontSize: 42, fontWeight: 700, lineHeight: 1.25 }}>
          {p.swipe ?? "Swipe to see what it really costs →"}
        </div>
        <Bit name={bit(0, "choque")} />
      </Frame>
    );
  if (p.slide >= 1 && p.slide <= bars.length) {
    const b = bars[p.slide - 1];
    const max = Math.max(...b.rows.map((r) => r.value));
    return (
      <Frame n={num} of={of} src={p.source}>
        <div style={{ position: "absolute", top: 110, left: 70, right: 70, fontSize: 64, fontWeight: 900, color: "white", lineHeight: 1.1 }}>{b.title}</div>
        {b.sub && <div style={{ position: "absolute", top: 300, left: 70, right: 70, color: "#cbd5e1", fontSize: 36, fontWeight: 700 }}>{b.sub}</div>}
        <div style={{ position: "absolute", top: 390, left: 70, right: 70, display: "flex", flexDirection: "column", gap: 30 }}>
          {b.rows.map((r, i) => (
            <div key={i}>
              <div style={{ display: "flex", justifyContent: "space-between", color: "white", fontSize: 38, fontWeight: 800, marginBottom: 8 }}>
                <span>{r.label}</span>
                <span style={{ color: r.color ?? YELLOW, fontWeight: 900, fontSize: 46 }}>{b.fmt === "pct" ? `${r.value.toFixed(Number.isInteger(r.value) ? 0 : 2)}%` : b.fmt === "yrs" ? `${r.value.toFixed(1)} yrs` : b.fmt === "usd0" ? money(r.value) : usd(r.value)}{b.suffix ?? ""}</span>
              </div>
              <div style={{ height: 52, background: "rgba(255,255,255,0.1)", borderRadius: 18 }}>
                <div style={{ width: `${(r.value / max) * 100}%`, height: "100%", background: r.color ?? YELLOW, borderRadius: 18 }} />
              </div>
            </div>
          ))}
        </div>
        {b.badge && (
          <div style={{ position: "absolute", top: Math.max(880, 390 + b.rows.length * 146 + 20), left: 70, background: YELLOW, color: NAVY, fontSize: 54, fontWeight: 900, padding: "14px 34px", borderRadius: 26, rotate: "-3deg" }}>{b.badge}</div>
        )}
        <Bit name={bit(num - 1, p.slide === 1 ? "desconfiado" : "facepalm")} h={300} />
      </Frame>
    );
  }
  const tk = p.slide - bars.length - 1;
  if (tk >= 0 && tk < tl.length) {
    const tp = tl[tk];
    const off = (tp as any).restart ? 0 : tl.slice(0, tk).reduce((a, x) => a + x.items.length, 0);
    return (
      <Frame n={num} of={of} src={p.source}>
        <div style={{ position: "absolute", top: 100, left: 70, right: 70, fontSize: 70, fontWeight: 900, color: YELLOW }}>{tp.title}</div>
        <div style={{ position: "absolute", top: 230, left: 60, right: 60, display: "flex", flexDirection: "column", gap: 24 }}>
          {tp.items.map((t, i) => (
            <div key={i} style={{ display: "flex", gap: 22, alignItems: "center", background: "rgba(15,23,42,0.9)", borderRadius: 30, padding: "22px 26px" }}>
              <div style={{ width: 76, height: 76, borderRadius: 38, background: YELLOW, color: NAVY, fontSize: 46, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{(tp as any).icon ?? off + i + 1}</div>
              <div style={{ flex: 1 }}>
                <div style={{ color: "white", fontSize: 38, fontWeight: 900, lineHeight: 1.1 }}>{t.head}</div>
                <div style={{ color: "#cbd5e1", fontSize: 27, fontWeight: 700, marginTop: 4 }}>{t.sub}</div>
              </div>
              {t.save && <div style={{ color: GREEN, fontSize: 34, fontWeight: 900, width: 170, textAlign: "right" }}>{t.save}</div>}
            </div>
          ))}
        </div>
        <Bit name={bit(num - 1, "explicar")} />
      </Frame>
    );
  }
  return (
    <Frame n={of} of={of}>
      <div style={{ position: "absolute", top: 160, left: 70, right: 70, color: "white", fontSize: 92, fontWeight: 900, lineHeight: 1.05 }}>{p.outroBig}</div>
      <div style={{ position: "absolute", top: 520, left: 70, right: 400, color: YELLOW, fontSize: 46, fontWeight: 800, lineHeight: 1.2 }}>{p.outroSmall}</div>
      <div style={{ position: "absolute", top: 860, left: 70, display: "flex", gap: 20 }}>
        {["Save this", "Follow @lifeconomicshq"].map((t) => (
          <div key={t} style={{ fontSize: 36, fontWeight: 800, color: NAVY, background: YELLOW, padding: "16px 26px", borderRadius: 20 }}>{t}</div>
        ))}
      </div>
      <div style={{ position: "absolute", top: 970, left: 70, width: 580, fontSize: 26, color: "#94a3b8" }}>{p.source}. Not financial advice.</div>
      <Bit name={bit(of - 1, "explicar")} />
    </Frame>
  );
};
