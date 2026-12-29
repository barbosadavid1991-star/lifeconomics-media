import React from "react";
import { AbsoluteFill, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio, Video } from "@remotion/media";
import { Background, BitCorner, BitTalker, Captions, TopPill, SwapListProps } from "./SwapList";
import { TrackerData, TrackerGrid, money } from "./Tracker";

/* Formato "preços ENTÃO vs AGORA" (inflação): item a item com etiqueta de preço a subir, cesto total,
   poder de compra de uma nota de $10 a encolher e a lição. Dados verificados (BLS). Bit narra num canto. */

export type PriceItem = { name: string; unit: string; tag: string; color: string; then: number; now: number };
export type PriceScene = { key: string; say: string; expr?: string; gesto?: string; start: number; dur: number;
  /* montagem dinâmica: palavra gigante que "bate" no início da cena (ex.: "$2,594", "ZERO") */
  punch?: string; punchColor?: string };
export type PriceThenProps = Omit<SwapListProps, "swaps" | "scenes"> & {
  scenes: PriceScene[];
  pill?: string;
  hookTag?: string;
  yearThen: number;
  yearNow: number;
  items: PriceItem[];
  cpi: { amount: number; factor: number; avgRate: number };
  source: string;
  outroBig: string;
  outroSmall: string;
  hookLimit?: number;
  bars?: BarsBlock[];
  tracker?: TrackerData;
  tips?: { title: string; items: { head: string; sub: string; save?: string }[] };
  /* várias cenas de dicas: cenas 'tips', 'tips2'… usam tipsList[0], [1]… */
  tipsList?: { title: string; items: { head: string; sub: string; save?: string }[] }[];
  /* gravações reais de ecrã (gravar_ecra.py → video_prep copia para public/<id>/screenN.mp4); cenas "screen*" */
  screens?: { src: string; title?: string; label?: string }[];
  /* zoom curto em cada corte de cena (montagem dinâmica) */
  dynamicCuts?: boolean;
};
export type BarsBlock = { title: string; sub?: string; rows: { label: string; value: number; color?: string; note?: string }[]; badge?: string; suffix?: string; fmt?: "usd" | "usd0" | "pct" | "yrs" };

const NAVY = "#0b1b4d";
const GREEN = "#22c55e";
const YELLOW = "#facc15";
const RED = "#ef4444";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.16, 1, 0.3, 1);
const usd = (v: number) => `$${v.toFixed(2)}`;

const Icon: React.FC<{ it: PriceItem; size?: number }> = ({ it, size = 120 }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.28,
      background: it.color,
      color: "white",
      fontWeight: 900,
      fontSize: size * (it.tag.length > 4 ? 0.22 : 0.27),
      letterSpacing: 1,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
      boxShadow: "0 12px 30px rgba(0,0,0,0.35)",
    }}
  >
    {it.tag}
  </div>
);

const Source: React.FC<{ p: PriceThenProps }> = ({ p }) => (
  <div style={{ position: "absolute", top: 1180, width: "100%", textAlign: "center", color: "#94a3b8", fontSize: 26, fontWeight: 600 }}>{p.source}</div>
);

/* ---------- abertura ---------- */
const Hook: React.FC<{ p: PriceThenProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = p.title.split(" ");
  const tag = spring({ frame: frame - 14, fps, config: { damping: 10 } });
  const thenTotal = p.items.reduce((a, b) => a + b.then, 0);
  const nowTotal = p.items.reduce((a, b) => a + b.now, 0);
  const row = (label: string, total: number, ok: boolean, delay: number) => {
    const t = spring({ frame: frame - delay, fps, config: { damping: 14 } });
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(15,23,42,0.85)", border: `3px solid ${ok ? GREEN : RED}`, borderRadius: 30, padding: "22px 34px", opacity: t, translate: `${(1 - t) * 80}px 0px` }}>
        <span style={{ color: "white", fontSize: 50, fontWeight: 900 }}>{label}</span>
        <span style={{ color: ok ? GREEN : RED, fontSize: 56, fontWeight: 900 }}>
          {usd(total)} {ok ? "✓" : "✗"}
        </span>
      </div>
    );
  };
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 200, left: 60, right: 60, textAlign: "center" }}>
        {words.map((w, i) => (
          <span
            key={i}
            style={{
              display: "inline-block",
              marginRight: 18,
              fontSize: 92,
              lineHeight: 1.08,
              fontWeight: 900,
              color: /\$|\d{4}/.test(w) ? YELLOW : "white",
              opacity: p.tracker ? 1 : interpolate(frame, [i * 3, i * 3 + 8], [0, 1], clamp),
              translate: p.tracker ? "0px 0px" : `0px ${interpolate(frame, [i * 3, i * 3 + 10], [40, 0], { ...clamp, easing: ease })}px`,
            }}
          >
            {w}
          </span>
        ))}
      </div>
      {p.items.length > 0 && (<>
      <div style={{ position: "absolute", top: 520, width: "100%", display: "flex", justifyContent: "center", gap: 26 }}>
        {p.items.map((it, i) => (
          <div key={it.tag} style={{ scale: String(spring({ frame: frame - 20 - i * 5, fps, config: { damping: 12 } })) }}>
            <Icon it={it} size={150} />
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", top: 720, left: 90, right: 90, display: "flex", flexDirection: "column", gap: 26 }}>
        {row(`${p.yearThen}`, thenTotal, thenTotal <= (p.hookLimit ?? p.cpi.amount), 45)}
        {row(`${p.yearNow}`, nowTotal, nowTotal <= (p.hookLimit ?? p.cpi.amount), 70)}
      </div>
      </>)}
      {p.tracker && (
        <div style={{ position: "absolute", top: 580, width: "100%", display: "flex", justifyContent: "center" }}>
          <TrackerGrid t={p.tracker} filled={interpolate(frame, [6, 70], [0, 52], clamp)} width={940} box={64} numbers={false} labels={false} />
        </div>
      )}
      {p.hookTag && (
        <div style={{ position: "absolute", top: 1010, width: "100%", display: "flex", justifyContent: "center" }}>
          <div style={{ background: RED, color: "white", fontSize: 64, fontWeight: 900, padding: "12px 40px", borderRadius: 30, rotate: `${-4 + Math.sin(frame / 8) * 2}deg`, scale: String(tag) }}>
            {p.hookTag}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ---------- um item: etiqueta de preço a subir ---------- */
const ItemScene: React.FC<{ p: PriceThenProps; it: PriceItem; n: number; dur: number }> = ({ p, it, n, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 14 } });
  const k = interpolate(frame, [18, Math.min(dur * 0.6, 75)], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const price = it.then + (it.now - it.then) * k;
  const mult = it.now / it.then;
  const maxH = 430;
  const hThen = (it.then / it.now) * maxH;
  const hNow = hThen + (maxH - hThen) * k;
  const badge = spring({ frame: frame - Math.min(dur * 0.6, 75), fps, config: { damping: 9 } });
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 190, left: 80, right: 80, background: "rgba(15,23,42,0.88)", borderRadius: 44, padding: "34px 40px", border: "2px solid rgba(255,255,255,0.15)", scale: String(0.9 + 0.1 * enter), opacity: enter }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <Icon it={it} size={120} />
          <div style={{ flex: 1 }}>
            <div style={{ color: "white", fontSize: 58, fontWeight: 900, lineHeight: 1.05 }}>{it.name}</div>
            <div style={{ color: "#94a3b8", fontSize: 32, fontWeight: 700 }}>{it.unit}</div>
          </div>
          <div style={{ color: "#94a3b8", fontSize: 34, fontWeight: 800 }}>
            {n}/{p.items.length}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end", height: maxH + 150, marginTop: 30 }}>
          {[
            [p.yearThen, it.then, hThen, "#64748b", "white"],
            [p.yearNow, price, hNow, RED, k >= 1 ? YELLOW : "white"],
          ].map(([yr, v, h, c, tc]) => (
            <div key={yr as number} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 300 }}>
              <div style={{ color: tc as string, fontSize: 96, fontWeight: 900, marginBottom: 12 }}>{usd(v as number)}</div>
              <div style={{ width: 220, height: h as number, background: c as string, borderRadius: "24px 24px 0 0" }} />
              <div style={{ color: "white", fontSize: 46, fontWeight: 900, marginTop: 14 }}>{yr as number}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ position: "absolute", top: 230, right: 60, scale: String(badge), rotate: "8deg" }}>
        <div style={{ background: YELLOW, color: NAVY, fontSize: 70, fontWeight: 900, padding: "10px 30px", borderRadius: 26, boxShadow: "0 20px 50px rgba(0,0,0,0.5)" }}>
          x{mult.toFixed(1)}
        </div>
      </div>
      <Source p={p} />
    </AbsoluteFill>
  );
};

/* ---------- cesto total (recibo) ---------- */
const TotalScene: React.FC<{ p: PriceThenProps; dur: number }> = ({ p, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const thenTotal = p.items.reduce((a, b) => a + b.then, 0);
  const nowTotal = p.items.reduce((a, b) => a + b.now, 0);
  const k = interpolate(frame, [20 + p.items.length * 8, dur * 0.6], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const badge = spring({ frame: frame - dur * 0.6, fps, config: { damping: 9 } });
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 190, left: 110, right: 110, background: "#f8fafc", borderRadius: 24, padding: "40px 44px", boxShadow: "0 30px 90px rgba(0,0,0,0.5)", fontFamily: "Inter" }}>
        <div style={{ textAlign: "center", fontSize: 42, fontWeight: 900, color: "#0f172a", letterSpacing: 6 }}>RECEIPT</div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 32, fontWeight: 800, color: "#64748b", margin: "24px 0 10px" }}>
          <span>ITEM</span>
          <span style={{ display: "flex", gap: 50 }}>
            <span>{p.yearThen}</span>
            <span>{p.yearNow}</span>
          </span>
        </div>
        {p.items.map((it, i) => {
          const t = interpolate(frame, [8 + i * 8, 16 + i * 8], [0, 1], clamp);
          return (
            <div key={it.tag} style={{ display: "flex", justifyContent: "space-between", fontSize: 40, fontWeight: 700, color: "#0f172a", padding: "14px 0", borderBottom: "3px dashed #cbd5e1", opacity: t }}>
              <span>{it.name}</span>
              <span style={{ display: "flex", gap: 40 }}>
                <span style={{ width: 120, textAlign: "right" }}>{usd(it.then)}</span>
                <span style={{ width: 120, textAlign: "right", color: RED, fontWeight: 900 }}>{usd(it.now)}</span>
              </span>
            </div>
          );
        })}
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 50, fontWeight: 900, color: "#0f172a", paddingTop: 24 }}>
          <span>TOTAL</span>
          <span style={{ display: "flex", gap: 30 }}>
            <span style={{ width: 160, textAlign: "right" }}>{usd(thenTotal * Math.min(1, k * 3))}</span>
            <span style={{ width: 190, textAlign: "right", color: RED }}>{usd(nowTotal * k)}</span>
          </span>
        </div>
      </div>
      <div style={{ position: "absolute", top: 900, width: "100%", display: "flex", justifyContent: "center", scale: String(badge) }}>
        <div style={{ background: YELLOW, color: NAVY, fontSize: 64, fontWeight: 900, padding: "16px 40px", borderRadius: 28, rotate: "-3deg" }}>
          {(nowTotal / thenTotal).toFixed(1)}x the price
        </div>
      </div>
      <Source p={p} />
    </AbsoluteFill>
  );
};

/* ---------- nota de $10 a encolher (poder de compra) ---------- */
const Bill: React.FC<{ value: number; scale: number }> = ({ value, scale }) => (
  <div style={{ width: 760, height: 340, scale: String(scale), background: "linear-gradient(135deg,#3f7d4e,#2f5d3a)", borderRadius: 26, border: "10px solid #a7d7a9", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 30px 80px rgba(0,0,0,0.5)", position: "relative" }}>
    <div style={{ position: "absolute", inset: 24, border: "4px solid rgba(255,255,255,0.35)", borderRadius: 16 }} />
    <div style={{ color: "white", fontSize: 170, fontWeight: 900, textShadow: "0 6px 0 rgba(0,0,0,0.3)" }}>{usd(value)}</div>
  </div>
);

const DrawerScene: React.FC<{ p: PriceThenProps; dur: number }> = ({ p, dur }) => {
  const frame = useCurrentFrame();
  const { amount, factor } = p.cpi;
  const k = interpolate(frame, [Math.min(40, dur * 0.25), dur * 0.75], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const worth = amount / (1 + (factor - 1) * k);
  const year = Math.round(p.yearThen + (p.yearNow - p.yearThen) * k);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 200, width: "100%", textAlign: "center", color: "white", fontSize: 54, fontWeight: 900, padding: "0 70px" }}>
        {usd(amount)} in {p.yearThen} = <span style={{ color: YELLOW }}>{usd(amount * factor)}</span> today
      </div>
      <div style={{ position: "absolute", top: 320, width: "100%", textAlign: "center", color: "#cbd5e1", fontSize: 36, fontWeight: 800, letterSpacing: 3 }}>
        BUYING POWER OF A {usd(amount).replace(".00", "")} BILL KEPT IN A DRAWER
      </div>
      <div style={{ position: "absolute", top: 420, width: "100%", display: "flex", justifyContent: "center" }}>
        <Bill value={worth} scale={0.55 + 0.45 * (worth / amount)} />
      </div>
      <div style={{ position: "absolute", top: 860, width: "100%", textAlign: "center", color: k >= 1 ? RED : "white", fontSize: 90, fontWeight: 900 }}>{year}</div>
      <Source p={p} />
    </AbsoluteFill>
  );
};

/* ---------- lição: curva do poder de compra ---------- */
const LessonScene: React.FC<{ p: PriceThenProps; dur: number }> = ({ p, dur }) => {
  const frame = useCurrentFrame();
  const { amount, factor, avgRate } = p.cpi;
  const k = interpolate(frame, [10, dur * 0.5], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const W = 820, H = 420, yrs = p.yearNow - p.yearThen;
  const pts: string[] = [];
  for (let i = 0; i <= 100 * k; i++) {
    const v = amount / Math.pow(factor, i / 100);
    pts.push(`${(i / 100) * W},${H - (v / amount) * H}`);
  }
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 200, width: "100%", textAlign: "center", color: "#cbd5e1", fontSize: 40, fontWeight: 800, letterSpacing: 4 }}>AVERAGE INFLATION</div>
      <div style={{ position: "absolute", top: 250, width: "100%", textAlign: "center", color: YELLOW, fontSize: 150, fontWeight: 900 }}>
        ~{(avgRate * 100).toFixed(1)}%
      </div>
      <div style={{ position: "absolute", top: 440, width: "100%", textAlign: "center", color: "white", fontSize: 44, fontWeight: 800 }}>
        a year, for {yrs} years
      </div>
      <svg width={W + 40} height={H + 80} style={{ position: "absolute", top: 540, left: 120, overflow: "visible" }}>
        <line x1={0} y1={H} x2={W} y2={H} stroke="rgba(255,255,255,0.3)" strokeWidth={4} />
        <polyline points={pts.join(" ")} fill="none" stroke={RED} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
        <text x={0} y={H + 50} fill="#cbd5e1" fontSize={32} fontWeight={800}>{p.yearThen}</text>
        <text x={W - 80} y={H + 50} fill="#cbd5e1" fontSize={32} fontWeight={800}>{p.yearNow}</text>
        <text x={10} y={-12} fill="white" fontSize={34} fontWeight={900}>{usd(amount)}</text>
        {k >= 1 && (
          <text x={W - 110} y={H - (1 / factor) * H - 24} fill={RED} fontSize={40} fontWeight={900}>{usd(amount / factor)}</text>
        )}
      </svg>
      <div style={{ position: "absolute", top: 1100, width: "100%", textAlign: "center", color: "#94a3b8", fontSize: 30, fontWeight: 600 }}>
        Education, not financial advice.
      </div>
    </AbsoluteFill>
  );
};

/* ---------- barras horizontais (comparações: inflação, custo anual) ---------- */
const BarsScene: React.FC<{ p: PriceThenProps; b: BarsBlock; dur: number }> = ({ p, b, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const max = Math.max(...b.rows.map((r) => r.value));
  const badge = spring({ frame: frame - Math.min(dur * 0.65, 20 + b.rows.length * 22 + 30), fps, config: { damping: 9 } });
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 190, left: 70, right: 70, textAlign: "center", color: "white", fontSize: 66, fontWeight: 900, lineHeight: 1.1 }}>{b.title}</div>
      {b.sub && <div style={{ position: "absolute", top: 380, left: 70, right: 70, textAlign: "center", color: "#cbd5e1", fontSize: 38, fontWeight: 700 }}>{b.sub}</div>}
      <div style={{ position: "absolute", top: b.rows.length > 3 ? 440 : 480, left: 70, right: 70, display: "flex", flexDirection: "column", gap: b.rows.length > 3 ? 22 : 40 }}>
        {b.rows.map((r, i) => {
          const t = interpolate(frame, [12 + i * 22, 40 + i * 22], [0, 1], { ...clamp, easing: ease });
          return (
            <div key={i} style={{ opacity: Math.min(1, t * 2) }}>
              <div style={{ display: "flex", justifyContent: "space-between", color: "white", fontSize: 40, fontWeight: 800, marginBottom: 10 }}>
                <span>{r.label}</span>
                <span style={{ color: r.color ?? YELLOW, fontWeight: 900, fontSize: 50 }}>{b.fmt === "pct" ? `${(r.value * t).toFixed(Number.isInteger(r.value) ? 0 : 2)}%` : b.fmt === "yrs" ? `${(r.value * t).toFixed(1)} yrs` : b.fmt === "usd0" ? money(r.value * t) : usd(r.value * t)}{b.suffix ?? ""}</span>
              </div>
              <div style={{ height: b.rows.length > 3 ? 48 : 64, background: "rgba(255,255,255,0.1)", borderRadius: 20 }}>
                <div style={{ width: `${(r.value / max) * 100 * t}%`, height: "100%", background: r.color ?? YELLOW, borderRadius: 20 }} />
              </div>
              {r.note && <div style={{ color: "#94a3b8", fontSize: 28, fontWeight: 700, marginTop: 8 }}>{r.note}</div>}
            </div>
          );
        })}
      </div>
      {b.badge && (
        <div style={{ position: "absolute", top: 1040, width: "100%", display: "flex", justifyContent: "center", scale: String(badge) }}>
          <div style={{ background: YELLOW, color: NAVY, fontSize: 60, fontWeight: 900, padding: "14px 38px", borderRadius: 28, rotate: "-3deg" }}>{b.badge}</div>
        </div>
      )}
      <Source p={p} />
    </AbsoluteFill>
  );
};

/* ---------- desafio de 52 semanas: grelha a encher + total ---------- */
const TrackerScene: React.FC<{ p: PriceThenProps; dur: number }> = ({ p, dur }) => {
  const frame = useCurrentFrame();
  const t = p.tracker!;
  const filled = interpolate(frame, (t.keys ?? [0.3, 0.45, 0.61, 0.92]).map((k) => k * dur), [0, 13, 26, 52], clamp);
  const whole = Math.floor(filled + 0.001);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 185, left: 60, right: 60, textAlign: "center", color: "white", fontSize: 60, fontWeight: 900, wordSpacing: 8, lineHeight: 1.1 }}>{t.title}</div>
      <div style={{ position: "absolute", top: 265, width: "100%", textAlign: "center", color: YELLOW, fontSize: 150, fontWeight: 900, fontVariantNumeric: "tabular-nums" }}>{money(whole * t.weekly)}</div>
      <div style={{ position: "absolute", top: 450, width: "100%", textAlign: "center", color: "#cbd5e1", fontSize: 38, fontWeight: 800 }}>week {whole} of 52 · {money(t.weekly)} a week</div>
      <div style={{ position: "absolute", top: 540, left: 70 }}>
        <TrackerGrid t={t} filled={filled} width={940} box={64} />
      </div>
      <Source p={p} />
    </AbsoluteFill>
  );
};

/* ---------- dicas (cartões numerados que entram um a um) ---------- */
const TipsScene: React.FC<{ p: PriceThenProps; dur: number; tips?: PriceThenProps["tips"]; off?: number }> = ({ p, dur, tips: tb, off = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tips = tb ?? p.tips!;
  const step = (dur * 0.8) / tips.items.length;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 190, width: "100%", textAlign: "center", color: YELLOW, fontSize: 72, fontWeight: 900 }}>{tips.title}</div>
      <div style={{ position: "absolute", top: 320, left: 70, right: 70, display: "flex", flexDirection: "column", gap: 30 }}>
        {tips.items.map((it, i) => {
          const t = spring({ frame: frame - i * step, fps, config: { damping: 14 } });
          const active = frame >= i * step && frame < (i + 1) * step;
          return (
            <div key={i} style={{ display: "flex", gap: 26, alignItems: "center", background: "rgba(15,23,42,0.9)", border: `3px solid ${active ? YELLOW : "rgba(255,255,255,0.15)"}`, borderRadius: 34, padding: "26px 30px", opacity: t, translate: `${(1 - t) * 120}px 0px` }}>
              <div style={{ width: 90, height: 90, borderRadius: 45, background: YELLOW, color: NAVY, fontSize: 56, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{(tips as any).icon ?? off + i + 1}</div>
              <div style={{ flex: 1 }}>
                <div style={{ color: "white", fontSize: 44, fontWeight: 900, lineHeight: 1.1 }}>{it.head}</div>
                <div style={{ color: "#cbd5e1", fontSize: 30, fontWeight: 700, marginTop: 6 }}>{it.sub}</div>
              </div>
              {it.save && <div style={{ color: GREEN, fontSize: 40, fontWeight: 900, textAlign: "right", width: 190 }}>{it.save}</div>}
            </div>
          );
        })}
      </div>
      <Source p={p} />
    </AbsoluteFill>
  );
};

/* ---------- gravação real de ecrã num telemóvel (entra com mola, zoom lento, etiqueta "REAL SCREEN") ---------- */
const ScreenScene: React.FC<{ p: PriceThenProps; s: { src: string; title?: string; label?: string }; dur: number }> = ({ p, s, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = spring({ frame, fps, config: { damping: 15 } });
  const zoom = interpolate(frame, [0, dur], [1, 1.06], clamp);
  return (
    <AbsoluteFill>
      {s.title && <div style={{ position: "absolute", top: 175, left: 60, right: 60, textAlign: "center", color: "white", fontSize: 58, fontWeight: 900, lineHeight: 1.1 }}>{s.title}</div>}
      <div style={{ position: "absolute", top: s.title ? 300 : 220, left: 260, width: 560, height: 996, borderRadius: 50, border: "14px solid #0f172a", overflow: "hidden", boxShadow: "0 30px 80px rgba(0,0,0,0.55)", background: "black", translate: `0px ${(1 - t) * 900}px`, scale: String(zoom) }}>
        <Video src={staticFile(s.src)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
      <div style={{ position: "absolute", top: s.title ? 275 : 195, left: 220, background: RED, color: "white", fontSize: 30, fontWeight: 900, padding: "10px 22px", borderRadius: 16, rotate: "-4deg", opacity: t }}>{s.label ?? "REAL SCREEN"}</div>
    </AbsoluteFill>
  );
};

/* ---------- fecho ---------- */
const Outro: React.FC<{ p: PriceThenProps }> = ({ p }) => {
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
      <div style={{ marginTop: 40, fontSize: 28, color: "#94a3b8" }}>Not financial advice</div>
    </AbsoluteFill>
  );
};

/* ---------- montagem dinâmica: palavra-soco + zoom de corte ---------- */
const PUNCH_LEN = 26;
const PunchWord: React.FC<{ text: string; color?: string }> = ({ text, color }) => {
  const frame = useCurrentFrame();
  if (frame > PUNCH_LEN) return null;
  const sc = interpolate(frame, [0, 6, PUNCH_LEN], [2.2, 1, 0.92], { ...clamp, easing: ease });
  const op = interpolate(frame, [0, 3, PUNCH_LEN - 7, PUNCH_LEN], [0, 1, 1, 0], clamp);
  const flash = interpolate(frame, [0, 4], [0.55, 0], clamp);
  const size = text.length > 9 ? 150 : text.length > 6 ? 190 : 240;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: "white", opacity: flash }} />
      <AbsoluteFill style={{ background: "rgba(5,12,40,0.78)", opacity: op }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: op }}>
        <div style={{ fontSize: size, fontWeight: 900, color: color ?? YELLOW, scale: String(sc), rotate: "-3deg", textAlign: "center", padding: "0 40px", lineHeight: 1, textShadow: "0 14px 0 rgba(0,0,0,0.35)", letterSpacing: -4 }}>
          {text}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
const CutZoom: React.FC<{ on: boolean; children: React.ReactNode }> = ({ on, children }) => {
  const frame = useCurrentFrame();
  const z = on ? interpolate(frame, [0, 14], [1.06, 1], { ...clamp, easing: ease }) : 1;
  return <AbsoluteFill style={{ scale: String(z) }}>{children}</AbsoluteFill>;
};

export const PriceThen: React.FC<PriceThenProps> = (p) => {
  const sp = p as unknown as SwapListProps;
  const itemScenes = p.scenes.filter((s) => s.key.startsWith("item"));
  const barScenes = p.scenes.filter((s) => s.key.startsWith("bars"));
  const screenScenes = p.scenes.filter((s) => s.key.startsWith("screen"));
  const tipScenes = p.scenes.filter((s) => s.key.startsWith("tips"));
  return (
    <AbsoluteFill style={{ fontFamily: "Inter", backgroundColor: NAVY }}>
      <Background />
      <TopPill text={p.pill ?? "THEN vs NOW"} />
      {p.scenes.map((sc) => {
        const i = itemScenes.indexOf(sc);
        return (
          <Sequence key={sc.key} from={sc.start} durationInFrames={sc.dur} name={sc.key}>
            <CutZoom on={!!p.dynamicCuts && sc.key !== "hook"}>
            {sc.key === "hook" ? (
              <Hook p={p} />
            ) : sc.key === "total" ? (
              <TotalScene p={p} dur={sc.dur} />
            ) : sc.key === "drawer" ? (
              <DrawerScene p={p} dur={sc.dur} />
            ) : sc.key === "lesson" ? (
              <LessonScene p={p} dur={sc.dur} />
            ) : sc.key === "outro" ? (
              <Outro p={p} />
            ) : sc.key.startsWith("bars") && p.bars ? (
              <BarsScene p={p} b={p.bars[barScenes.indexOf(sc)]} dur={sc.dur} />
            ) : sc.key === "tracker" && p.tracker ? (
              <TrackerScene p={p} dur={sc.dur} />
            ) : sc.key.startsWith("screen") && p.screens ? (
              <ScreenScene p={p} s={p.screens[screenScenes.indexOf(sc)]} dur={sc.dur} />
            ) : sc.key.startsWith("tips") && (p.tipsList || p.tips) ? (
              <TipsScene p={p} dur={sc.dur} tips={(p.tipsList ?? [p.tips!])[tipScenes.indexOf(sc)]} off={(p.tipsList ?? []).slice(0, tipScenes.indexOf(sc)).reduce((a, x) => a + x.items.length, 0)} />
            ) : (
              <ItemScene p={p} it={p.items[i]} n={i + 1} dur={sc.dur} />
            )}
            </CutZoom>
          </Sequence>
        );
      })}
      {p.scenes.filter((sc) => sc.punch).map((sc) => (
        <Sequence key={`punch-${sc.key}`} from={sc.start} durationInFrames={PUNCH_LEN + 1} name={`punch-${sc.key}`}>
          <PunchWord text={sc.punch!} color={sc.punchColor} />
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
