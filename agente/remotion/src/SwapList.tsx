import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Audio } from "@remotion/media";
import { loadFont } from "@remotion/fonts";
import CAT from "./catalogo_bit.json";

loadFont({ family: "Inter", url: staticFile("fonts/Inter.ttf"), weight: "100 900" });

export type Swap = {
  paid: string;
  price: number; // USD por mês
  category: string;
  free: string;
  note: string;
  color?: string;
};
export type Scene = { key: string; say: string; pose?: string; expr?: string; gesto?: string; pose3d?: string; start: number; dur: number };
export type SwapListProps = {
  id: string;
  title: string;
  highlight?: string;
  swaps: Swap[];
  scenes: Scene[];
  captions: { start: number; end: number; text: string }[];
  amp: number[];
  audio: string;
  totalFrames: number;
  outroLine?: string;
  bitCorners?: ("bl" | "br")[];
  bitMode?: "talk" | "body";
  estilo?: "2d" | "3d";
};
export type SceneExtra = { expr?: string };

const NAVY = "#0b1b4d";
const NAVY2 = "#13296b";
const GREEN = "#22c55e";
const RED = "#ef4444";
const YELLOW = "#facc15";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.16, 1, 0.3, 1);
const money = (v: number) => `$${v.toFixed(2)}`;

const Tile: React.FC<{ name: string; color?: string; size?: number }> = ({ name, color, size = 84 }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.26,
      background: color ?? "#334155",
      color: "white",
      fontWeight: 900,
      fontSize: size * 0.5,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    }}
  >
    {name.replace(/[^A-Za-z0-9]/g, "").slice(0, 1).toUpperCase()}
  </div>
);

export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 30%, ${NAVY2} 0%, ${NAVY} 70%)`,
      }}
    >
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.06) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.06) 2px, transparent 2px)",
          backgroundSize: "72px 72px",
          backgroundPosition: `0px ${(frame * 0.6) % 72}px`,
        }}
      />
    </AbsoluteFill>
  );
};

export const TopPill: React.FC<{ text: React.ReactNode }> = ({ text }) => (
  <div style={{ position: "absolute", top: 90, width: "100%", display: "flex", justifyContent: "center" }}>
    <div
      style={{
        background: "rgba(0,0,0,0.35)",
        border: "2px solid rgba(255,255,255,0.18)",
        color: "white",
        letterSpacing: 8,
        fontSize: 34,
        fontWeight: 800,
        padding: "16px 36px",
        borderRadius: 999,
      }}
    >
      {text}
    </div>
  </div>
);

/* ---------- cena de abertura: lista de subscrições ---------- */
const Hook: React.FC<{ p: SwapListProps; dur: number }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const total = p.swaps.reduce((a, s) => a + s.price, 0);
  const words = p.title.split(" ");
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 200, left: 80, right: 80, textAlign: "center" }}>
        {words.map((w, i) => (
          <span
            key={i}
            style={{
              display: "inline-block",
              marginRight: 18,
              fontSize: 86,
              lineHeight: 1.08,
              fontWeight: 900,
              color: p.highlight && w.toLowerCase().includes(p.highlight.toLowerCase()) ? GREEN : "white",
              opacity: interpolate(frame, [i * 3, i * 3 + 8], [0, 1], clamp),
              translate: `0px ${interpolate(frame, [i * 3, i * 3 + 10], [40, 0], { ...clamp, easing: ease })}px`,
            }}
          >
            {w}
          </span>
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          top: 430,
          left: 150,
          right: 150,
          background: "#f8fafc",
          borderRadius: 36,
          padding: "34px 40px",
          boxShadow: "0 30px 80px rgba(0,0,0,0.45)",
          scale: String(spring({ frame: frame - 12, fps, config: { damping: 14 } })),
        }}
      >
        <div style={{ fontSize: 26, letterSpacing: 6, color: "#64748b", fontWeight: 800, marginBottom: 14 }}>
          MY SUBSCRIPTIONS
        </div>
        {p.swaps.map((s, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              padding: "9px 0",
              borderBottom: "2px solid #e2e8f0",
              opacity: interpolate(frame, [16 + i * 4, 22 + i * 4], [0, 1], clamp),
              translate: `${interpolate(frame, [16 + i * 4, 24 + i * 4], [-40, 0], { ...clamp, easing: ease })}px 0px`,
            }}
          >
            <Tile name={s.paid} color={s.color} size={46} />
            <div style={{ flex: 1, fontSize: 34, fontWeight: 700, color: "#0f172a" }}>{s.paid}</div>
            <div style={{ fontSize: 30, fontWeight: 700, color: "#475569" }}>{money(s.price)}</div>
          </div>
        ))}
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 18, alignItems: "center" }}>
          <div style={{ fontSize: 36, fontWeight: 900, color: "#0f172a" }}>Total / month</div>
          <div
            style={{
              fontSize: 48,
              fontWeight: 900,
              color: "white",
              background: RED,
              padding: "6px 20px",
              borderRadius: 16,
            }}
          >
            {money(interpolate(frame, [20, 60], [0, total], { ...clamp, easing: ease }))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- cena de cada troca ---------- */
const SwapScene: React.FC<{ s: Swap; n: number; of: number; dur: number }> = ({ s, n, of, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cut = Math.round(dur * 0.38);
  const inPaid = spring({ frame, fps, config: { damping: 15 } });
  const strike = interpolate(frame, [cut, cut + 10], [0, 1], { ...clamp, easing: ease });
  const inFree = spring({ frame: frame - cut - 6, fps, config: { damping: 12 } });
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 230, width: "100%", textAlign: "center", fontSize: 40, fontWeight: 900, letterSpacing: 10, color: "white" }}>
        SWAP <span style={{ color: RED }}>{n}</span>/{of}
      </div>
      {/* cartão pago */}
      <div
        style={{
          position: "absolute",
          top: 330,
          left: 90,
          right: 90,
          padding: "34px 40px",
          borderRadius: 34,
          background: "rgba(15,23,42,0.85)",
          border: "2px solid rgba(255,255,255,0.15)",
          display: "flex",
          alignItems: "center",
          gap: 30,
          opacity: interpolate(frame, [cut + 4, cut + 18], [1, 0.45], clamp),
          scale: String(interpolate(inPaid, [0, 1], [0.85, 1]) - strike * 0.06),
          translate: `0px ${interpolate(inPaid, [0, 1], [60, 0])}px`,
        }}
      >
        <Tile name={s.paid} color={s.color} size={110} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 62, fontWeight: 900, color: "white", position: "relative", display: "inline-block" }}>
            {s.paid}
            <div style={{ position: "absolute", left: -6, top: "52%", height: 8, borderRadius: 4, background: RED, width: `${strike * 104}%` }} />
          </div>
          <div style={{ fontSize: 32, color: "#94a3b8", fontWeight: 600 }}>{s.category}</div>
        </div>
        <div style={{ fontSize: 50, fontWeight: 900, color: RED }}>{money(s.price)}</div>
      </div>
      {/* seta */}
      <div
        style={{
          position: "absolute",
          top: 600,
          width: "100%",
          textAlign: "center",
          fontSize: 110,
          color: GREEN,
          fontWeight: 900,
          opacity: strike,
          translate: `0px ${interpolate(frame, [cut, cut + 14], [-30, 0], { ...clamp, easing: ease })}px`,
        }}
      >
        ↓
      </div>
      {/* cartão grátis */}
      <div
        style={{
          position: "absolute",
          top: 760,
          left: 90,
          right: 90,
          padding: "36px 40px",
          borderRadius: 34,
          background: "white",
          border: `6px solid ${GREEN}`,
          boxShadow: `0 0 80px rgba(34,197,94,${0.45 * inFree})`,
          opacity: inFree,
          scale: String(interpolate(inFree, [0, 1], [0.6, 1])),
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <Tile name={s.free} color={GREEN} size={110} />
          <div style={{ flex: 1, fontSize: 62, fontWeight: 900, color: "#0f172a" }}>{s.free}</div>
          <div style={{ fontSize: 46, fontWeight: 900, color: "white", background: GREEN, padding: "8px 22px", borderRadius: 18 }}>FREE</div>
        </div>
        <div style={{ fontSize: 36, color: "#334155", fontWeight: 600, marginTop: 18, lineHeight: 1.25 }}>{s.note}</div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- fecho ---------- */
const Outro: React.FC<{ p: SwapListProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const yearly = p.swaps.reduce((a, s) => a + s.price, 0) * 12;
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ marginTop: 300, fontSize: 46, color: "#cbd5e1", fontWeight: 800, letterSpacing: 6 }}>YOU KEEP</div>
      <div style={{ fontSize: 170, fontWeight: 900, color: GREEN, scale: String(spring({ frame, fps, config: { damping: 12 } })) }}>
        ${Math.round(interpolate(frame, [0, 40], [0, yearly], { ...clamp, easing: ease })).toLocaleString("en-US")}
      </div>
      <div style={{ fontSize: 54, color: "white", fontWeight: 900 }}>{p.outroLine ?? "a year. Every year."}</div>
      <div style={{ display: "flex", gap: 24, marginTop: 70, opacity: interpolate(frame, [25, 40], [0, 1], clamp) }}>
        {["💾 Save this", "➕ Follow @lifeconomicshq"].map((t) => (
          <div key={t} style={{ fontSize: 40, fontWeight: 800, color: NAVY, background: YELLOW, padding: "18px 30px", borderRadius: 22 }}>
            {t}
          </div>
        ))}
      </div>
      <div style={{ marginTop: 40, fontSize: 28, color: "#94a3b8" }}>Not financial advice · Not sponsored</div>
    </AbsoluteFill>
  );
};

/* ---------- elementos fixos ---------- */
const Ticker: React.FC<{ p: SwapListProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  let v = p.swaps.reduce((a, s) => a + s.price, 0);
  const swapScenes = p.scenes.filter((s) => s.key.startsWith("swap"));
  swapScenes.forEach((sc, i) => {
    const at = sc.start + Math.round(sc.dur * 0.38);
    v -= p.swaps[i].price * interpolate(frame, [at, at + 15], [0, 1], { ...clamp, easing: ease });
  });
  const first = swapScenes[0]?.start ?? 0;
  return (
    <div
      style={{
        position: "absolute",
        [cornerAt(p, frame) === "br" ? "left" : "right"]: 70,
        top: 1560,
        padding: "20px 30px",
        borderRadius: 26,
        background: "rgba(0,0,0,0.45)",
        border: "2px solid rgba(255,255,255,0.18)",
        opacity: interpolate(frame, [first, first + 10], [0, 1], clamp),
      }}
    >
      <div style={{ fontSize: 26, color: "#cbd5e1", fontWeight: 800, letterSpacing: 4 }}>YOU PAY / MONTH</div>
      <div style={{ fontSize: 76, fontWeight: 900, color: v < 0.5 ? GREEN : "white" }}>{money(Math.max(0, v))}</div>
    </div>
  );
};

export type Corner = "bl" | "br";
export const cornerAt = (p: SwapListProps, frame: number): Corner => {
  const i = Math.max(0, p.scenes.findIndex((s) => frame >= s.start && frame < s.start + s.dur));
  const seq = p.bitCorners && p.bitCorners.length ? p.bitCorners : (["br", "bl"] as Corner[]);
  return seq[i % seq.length];
};

/* Bit de corpo inteiro num canto (sem bola a cortar). Alterna de canto por cena (bitCorners). */
export const BitCorner: React.FC<{ p: SwapListProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const idx = Math.max(0, p.scenes.findIndex((s) => frame >= s.start && frame < s.start + s.dur));
  const scene = p.scenes[idx] ?? p.scenes[p.scenes.length - 1];
  const corner = cornerAt(p, frame);
  const local = frame - (scene?.start ?? 0);
  const a = p.amp[Math.min(frame, p.amp.length - 1)] ?? 0;
  const enter = spring({ frame: local, fps, config: { damping: 13 } });
  const right = corner === "br";
  const h = 500;
  return (
    <div
      style={{
        position: "absolute",
        bottom: 80,
        [right ? "right" : "left"]: 20,
        height: h,
        display: "flex",
        alignItems: "flex-end",
        translate: `${(right ? 1 : -1) * interpolate(enter, [0, 1], [380, 0])}px ${Math.sin(frame / 6) * 5 - a * 14}px`,
        rotate: `${Math.sin(frame / 9) * 1.5}deg`,
      }}
    >
      <div style={{ position: "absolute", bottom: -10, left: "10%", right: "10%", height: 30, borderRadius: "50%", background: "rgba(0,0,0,0.35)", filter: "blur(6px)" }} />
      <Img
        src={staticFile(`bit/bit_${scene?.pose ?? "feliz"}.png`)}
        style={{ height: h, imageRendering: "pixelated", scale: right ? "-1 1" : "1 1", position: "relative" }}
      />
    </div>
  );
};


/* Bit a falar (meio corpo): boca sincronizada com a voz (42 bocas do catálogo, por abertura) e expressão da cena nas pausas.
   Se a cena tiver "gesto", mostra o Bit de corpo inteiro nesse gesto (catálogo de 34 gestos). */
const LAB: Record<number, string[]> = { 0: [], 1: [], 2: [], 3: [] };
Object.values((CAT as any).labios).forEach((v: any) => LAB[v.abertura].push(v.src));
const exprSrc = (name?: string) =>
  name && (CAT as any).expressoes[name] ? (CAT as any).expressoes[name] : `bit/expr/${name ?? "sorriso"}.png`;
export const BitTalker: React.FC<{ p: SwapListProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const idx = Math.max(0, p.scenes.findIndex((s) => frame >= s.start && frame < s.start + s.dur));
  const scene = p.scenes[idx] ?? p.scenes[p.scenes.length - 1];
  const right = cornerAt(p, frame) === "br";
  const amp = (f: number) => p.amp[Math.max(0, Math.min(f, p.amp.length - 1))] ?? 0;
  const a = amp(frame);
  const local = frame - (scene?.start ?? 0);
  const enter = spring({ frame: local, fps, config: { damping: 14 } });
  const gesto = scene?.gesto && (CAT as any).gestos[scene.gesto];
  let src: string;
  let h = 400;
  let squash = 1;
  if (p.estilo === "3d") {
    // Bit Voxel 3D: pose de corpo inteiro por cena (pose3d), "respira" e reage à voz
    const P3 = (CAT as any).poses3d as Record<string, string>;
    const seq = ["explicar", "apresentar", "ideia", "apontar_dir", "a_pensar", "polegar_cima", "encolher_ombros", "grafico_subir"];
    src = P3[scene?.pose3d ?? ""] ?? P3[seq[idx % seq.length]];
    h = 470;
    squash = 1 + a * 0.035 + Math.sin(frame / 9) * 0.008;
  } else if (gesto) {
    src = gesto;
    h = 520;
  } else {
    const longPause = [0, 1, 2, 3, 4, 5, 6, 7, 8].every((d) => amp(frame - d) < 0.06);
    const lvl = a < 0.06 ? 0 : a < 0.2 ? 1 : a < 0.4 ? 2 : 3;
    const slot = Math.floor(frame / 3);
    const pool = lvl === 0 ? [LAB[0][0]] : LAB[lvl];
    src = longPause ? exprSrc(scene?.expr) : pool[(slot * 7 + idx * 3) % pool.length];
  }
  return (
    <div
      style={{
        position: "absolute",
        bottom: 78,
        [right ? "right" : "left"]: 10,
        height: h,
        translate: `${(right ? 1 : -1) * interpolate(enter, [0, 1], [300, 0])}px ${Math.sin(frame / 7) * 4 - a * 10}px`,
        rotate: `${Math.sin(frame / 11) * 2 + (a > 0.3 ? Math.sin(frame / 3) * 1.2 : 0)}deg`,
        transformOrigin: "bottom center",
      }}
    >
      <Img src={staticFile(src)} style={{ height: h, imageRendering: p.estilo === "3d" ? "auto" : "pixelated", scale: `${right ? -1 : 1} ${squash}`, transformOrigin: "bottom center" }} />
    </div>
  );
};

export const Captions: React.FC<{ p: SwapListProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const c = p.captions.find((x) => frame >= x.start && frame < x.end);
  if (!c) return null;
  const k = frame - c.start;
  return (
    <div style={{ position: "absolute", top: 1250, left: 60, right: 60, display: "flex", justifyContent: "center" }}>
      <div
        style={{
          fontSize: 60,
          fontWeight: 900,
          color: "white",
          textAlign: "center",
          textShadow: "0 6px 0 #000, 0 0 24px rgba(0,0,0,0.8)",
          scale: String(interpolate(k, [0, 5], [0.85, 1], clamp)),
        }}
      >
        {c.text}
      </div>
    </div>
  );
};

export const SwapList: React.FC<SwapListProps> = (p) => {
  const swapScenes = p.scenes.filter((s) => s.key.startsWith("swap"));
  return (
    <AbsoluteFill style={{ fontFamily: "Inter", backgroundColor: NAVY }}>
      <Background />
      <TopPill text={<>PAID <span style={{ color: RED }}>→</span> <span style={{ color: GREEN }}>FREE</span></>} />
      {p.scenes.map((sc) => {
        const i = swapScenes.indexOf(sc);
        return (
          <Sequence key={sc.key} from={sc.start} durationInFrames={sc.dur} name={sc.key}>
            {sc.key === "hook" ? (
              <Hook p={p} dur={sc.dur} />
            ) : sc.key === "outro" ? (
              <Outro p={p} />
            ) : (
              <SwapScene s={p.swaps[i]} n={i + 1} of={p.swaps.length} dur={sc.dur} />
            )}
          </Sequence>
        );
      })}
      <Ticker p={p} />
      <Captions p={p} />
      {p.bitMode === "body" ? <BitCorner p={p} /> : <BitTalker p={p} />}
      <div style={{ position: "absolute", bottom: 40, width: "100%", textAlign: "center", fontSize: 30, color: "rgba(255,255,255,0.55)", fontWeight: 700 }}>
        @lifeconomicshq
      </div>
      <Audio src={staticFile(p.audio)} />
    </AbsoluteFill>
  );
};
