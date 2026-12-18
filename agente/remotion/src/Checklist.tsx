import React from "react";
import { AbsoluteFill, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { loadFont } from "@remotion/fonts";
import { Background, BitCorner, BitTalker, Captions, TopPill, SwapListProps } from "./SwapList";

loadFont({ family: "Inter", url: staticFile("fonts/Inter.ttf"), weight: "100 900" });

/* Formato "checklist com pontuação" (ref. viral: «se fazes 3 destas 5 coisas estás a arrasar»).
   Gancho com a lista tapada → cada cena itemN revela e marca um ponto → contador SCORE x/N → fecho «comenta a tua pontuação».
   Cenas: hook, item1..itemN, outro. Props extra: pill, hookBig, hookSmall, items[{head, sub, why}], passMark, outroBig, outroSmall, source */
export type CheckItem = { head: string; sub: string; why?: string };
export type ChecklistProps = Omit<SwapListProps, "swaps"> & {
  pill?: string;
  hookBig: string;
  hookSmall?: string;
  items: CheckItem[];
  passMark: number;
  outroBig: string;
  outroSmall: string;
  source?: string;
};

const NAVY = "#0b1b4d";
const GREEN = "#22c55e";
const YELLOW = "#facc15";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.16, 1, 0.3, 1);

const Box: React.FC<{ on: number; size?: number }> = ({ on, size = 70 }) => (
  <div style={{ width: size, height: size, borderRadius: size * 0.22, border: `5px solid ${on > 0.5 ? GREEN : "rgba(255,255,255,0.5)"}`, background: on > 0.5 ? GREEN : "transparent", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
    <div style={{ color: NAVY, fontSize: size * 0.75, fontWeight: 900, scale: String(on), lineHeight: 1 }}>✓</div>
  </div>
);

const Row: React.FC<{ it: CheckItem; n: number; on: number; active: boolean; hidden?: boolean; big?: boolean }> = ({ it, n, on, active, hidden, big }) => (
  <div style={{ display: "flex", gap: 24, alignItems: "center", background: active ? "rgba(250,204,21,0.12)" : "rgba(15,23,42,0.85)", border: `3px solid ${active ? YELLOW : "rgba(255,255,255,0.15)"}`, borderRadius: 30, padding: big ? "30px 30px" : "20px 26px" }}>
    <Box on={on} size={big ? 84 : 64} />
    <div style={{ flex: 1, filter: hidden ? "blur(14px)" : "none" }}>
      <div style={{ color: "white", fontSize: big ? 50 : 38, fontWeight: 900, lineHeight: 1.1 }}>{it.head}</div>
      {big && <div style={{ color: "#cbd5e1", fontSize: 32, fontWeight: 700, marginTop: 8 }}>{it.sub}</div>}
    </div>
  </div>
);

const Hook: React.FC<{ p: ChecklistProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = spring({ frame, fps, config: { damping: 12 } });
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 180, left: 60, right: 60, textAlign: "center", fontSize: 92, lineHeight: 1.05, fontWeight: 900, color: "white", scale: String(interpolate(t, [0, 1], [0.6, 1])) }}>
        {p.hookBig.split(" ").map((w, i) => (
          <span key={i} style={{ color: /\d/.test(w) ? YELLOW : "white" }}>{w} </span>
        ))}
      </div>
      {p.hookSmall && <div style={{ position: "absolute", top: 500, width: "100%", textAlign: "center", fontSize: 46, color: GREEN, fontWeight: 900, opacity: interpolate(frame, [12, 24], [0, 1], clamp) }}>{p.hookSmall}</div>}
      <div style={{ position: "absolute", top: 590, left: 70, right: 70, display: "flex", flexDirection: "column", gap: 14 }}>
        {p.items.map((it, i) => {
          const s = spring({ frame: frame - 10 - i * 4, fps, config: { damping: 14 } });
          return (
            <div key={i} style={{ opacity: s, translate: `${(1 - s) * 140}px 0px` }}>
              <Row it={it} n={i + 1} on={0} active={false} hidden />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const ItemScene: React.FC<{ p: ChecklistProps; i: number; dur: number }> = ({ p, i, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const it = p.items[i];
  const pop = spring({ frame, fps, config: { damping: 13 } });
  const tick = interpolate(frame, [Math.round(dur * 0.45), Math.round(dur * 0.45) + 8], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 200, width: "100%", textAlign: "center", color: YELLOW, fontSize: 40, fontWeight: 900, letterSpacing: 6 }}>
        {i + 1} / {p.items.length}
      </div>
      <div style={{ position: "absolute", top: 270, left: 70, right: 70, scale: String(interpolate(pop, [0, 1], [0.7, 1])), opacity: pop }}>
        <Row it={it} n={i + 1} on={tick} active big />
        {it.why && (
          <div style={{ marginTop: 26, background: "rgba(0,0,0,0.35)", borderRadius: 24, padding: "20px 28px", color: "#e2e8f0", fontSize: 34, fontWeight: 700, lineHeight: 1.3, opacity: interpolate(frame, [15, 30], [0, 1], clamp) }}>
            💡 {it.why}
          </div>
        )}
      </div>
      <div style={{ position: "absolute", top: 760, left: 110, right: 110, display: "flex", flexDirection: "column", gap: 10, opacity: 0.75 }}>
        {p.items.map((x, j) => (
          <div key={j} style={{ display: "flex", gap: 16, alignItems: "center", color: j === i ? YELLOW : j < i ? "#bbf7d0" : "rgba(255,255,255,0.35)", fontSize: 30, fontWeight: 800 }}>
            <Box on={j < i ? 1 : j === i ? tick : 0} size={38} />
            <span style={{ filter: j > i ? "blur(8px)" : "none" }}>{x.head}</span>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const Score: React.FC<{ p: ChecklistProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const items = p.scenes.filter((s) => s.key.startsWith("item"));
  let n = 0;
  items.forEach((sc) => {
    if (frame >= sc.start + Math.round(sc.dur * 0.45)) n++;
  });
  const first = items[0]?.start ?? 0;
  const last = p.scenes.find((s) => s.key === "outro")?.start ?? 1e9;
  const pulse = items.some((sc) => Math.abs(frame - (sc.start + Math.round(sc.dur * 0.45))) < 6) ? 1.12 : 1;
  return (
    <div style={{ position: "absolute", top: 1080, width: "100%", display: "flex", justifyContent: "center", opacity: interpolate(frame, [first, first + 10, last, last + 8], [0, 1, 1, 0], clamp) }}>
      <div style={{ background: "rgba(0,0,0,0.5)", border: `3px solid ${n >= p.passMark ? GREEN : "rgba(255,255,255,0.2)"}`, borderRadius: 26, padding: "12px 34px", display: "flex", gap: 20, alignItems: "baseline", scale: String(pulse) }}>
        <span style={{ color: "#cbd5e1", fontSize: 30, fontWeight: 800, letterSpacing: 4 }}>SCORE</span>
        <span style={{ color: n >= p.passMark ? GREEN : "white", fontSize: 72, fontWeight: 900 }}>{n}/{p.items.length}</span>
      </div>
    </div>
  );
};

const Outro: React.FC<{ p: ChecklistProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ marginTop: 260, padding: "0 70px", textAlign: "center", fontSize: 96, lineHeight: 1.05, fontWeight: 900, color: "white", scale: String(spring({ frame, fps, config: { damping: 12 } })) }}>
        {p.outroBig}
      </div>
      <div style={{ marginTop: 36, padding: "0 90px", textAlign: "center", fontSize: 50, color: YELLOW, fontWeight: 800 }}>{p.outroSmall}</div>
      <div style={{ display: "flex", gap: 24, marginTop: 60, opacity: interpolate(frame, [25, 40], [0, 1], clamp) }}>
        {["Save this", "Follow @lifeconomicshq"].map((t) => (
          <div key={t} style={{ fontSize: 40, fontWeight: 800, color: NAVY, background: YELLOW, padding: "18px 30px", borderRadius: 22 }}>{t}</div>
        ))}
      </div>
      <div style={{ marginTop: 36, fontSize: 28, color: "#94a3b8" }}>Education, not financial advice</div>
    </AbsoluteFill>
  );
};

export const Checklist: React.FC<ChecklistProps> = (p) => {
  const sp = p as unknown as SwapListProps;
  const itemScenes = p.scenes.filter((s) => s.key.startsWith("item"));
  return (
    <AbsoluteFill style={{ fontFamily: "Inter", backgroundColor: NAVY }}>
      <Background />
      <TopPill text={p.pill ?? "MONEY CHECK"} />
      {p.scenes.map((sc) => (
        <Sequence key={sc.key} from={sc.start} durationInFrames={sc.dur} name={sc.key}>
          {sc.key === "hook" ? <Hook p={p} /> : sc.key === "outro" ? <Outro p={p} /> : <ItemScene p={p} i={itemScenes.indexOf(sc)} dur={sc.dur} />}
        </Sequence>
      ))}
      <Score p={p} />
      <Captions p={sp} />
      {p.bitMode === "body" ? <BitCorner p={sp} /> : <BitTalker p={sp} />}
      <div style={{ position: "absolute", bottom: 40, width: "100%", textAlign: "center", fontSize: 30, color: "rgba(255,255,255,0.55)", fontWeight: 700 }}>@lifeconomicshq</div>
      <Audio src={staticFile(p.audio)} />
    </AbsoluteFill>
  );
};

/* Versão imagem 1080x1350: slide 0 = capa, 1..N = um ponto por slide, N+1 = pontuação + «comenta». */
export type ChecklistCarouselProps = { hookBig: string; hookSmall?: string; items: CheckItem[]; passMark: number; outroBig: string; outroSmall: string; slide: number; pill?: string };
export const ChecklistCarousel: React.FC<ChecklistCarouselProps> = (p) => {
  const n = p.items.length + 2;
  const s = p.slide;
  const corner = s % 2 === 0 ? "br" : "bl";
  const pose = s === 0 ? "chocado" : s === n - 1 ? "a_celebrar" : s % 2 ? "a_apontar" : "a_pensar";
  return (
    <AbsoluteFill style={{ fontFamily: "Inter", background: `radial-gradient(circle at 50% 30%, #13296b 0%, ${NAVY} 70%)` }}>
      <AbsoluteFill style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.06) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.06) 2px, transparent 2px)", backgroundSize: "72px 72px" }} />
      <div style={{ position: "absolute", top: 50, width: "100%", display: "flex", justifyContent: "center" }}>
        <div style={{ background: "rgba(0,0,0,0.35)", border: "2px solid rgba(255,255,255,0.18)", color: "white", letterSpacing: 8, fontSize: 30, fontWeight: 800, padding: "12px 30px", borderRadius: 999 }}>{p.pill ?? "MONEY CHECK"}</div>
      </div>
      {s === 0 ? (
        <>
          <div style={{ position: "absolute", top: 150, left: 60, right: 60, textAlign: "center", fontSize: 80, lineHeight: 1.06, fontWeight: 900, color: "white" }}>
            {p.hookBig.split(" ").map((w, i) => <span key={i} style={{ color: /\d/.test(w) ? YELLOW : "white" }}>{w} </span>)}
          </div>
          {p.hookSmall && <div style={{ position: "absolute", top: 470, width: "100%", textAlign: "center", fontSize: 42, color: GREEN, fontWeight: 900 }}>{p.hookSmall}</div>}
          <div style={{ position: "absolute", top: 560, left: 70, width: 700, display: "flex", flexDirection: "column", gap: 12 }}>
            {p.items.map((it, i) => <Row key={i} it={it} n={i + 1} on={0} active={false} hidden />)}
          </div>
        </>
      ) : s === n - 1 ? (
        <>
          <div style={{ position: "absolute", top: 170, left: 60, right: 60, textAlign: "center", fontSize: 84, lineHeight: 1.06, fontWeight: 900, color: "white" }}>{p.outroBig}</div>
          <div style={{ position: "absolute", top: 420, left: 70, width: 680, display: "flex", flexDirection: "column", gap: 14 }}>
            {p.items.map((it, i) => (
              <div key={i} style={{ display: "flex", gap: 16, alignItems: "center", color: "white", fontSize: 32, fontWeight: 800 }}><Box on={1} size={44} />{it.head}</div>
            ))}
          </div>
          <div style={{ position: "absolute", top: 860, left: 70, width: 640, color: YELLOW, fontSize: 46, fontWeight: 900, lineHeight: 1.15 }}>{p.outroSmall}</div>
        </>
      ) : (
        <>
          <div style={{ position: "absolute", top: 150, width: "100%", textAlign: "center", color: YELLOW, fontSize: 40, fontWeight: 900, letterSpacing: 6 }}>{s} / {p.items.length}</div>
          <div style={{ position: "absolute", top: 220, left: 60, right: 60 }}>
            <Row it={p.items[s - 1]} n={s} on={1} active big />
            {p.items[s - 1].why && <div style={{ marginTop: 26, background: "rgba(0,0,0,0.35)", borderRadius: 24, padding: "22px 28px", color: "#e2e8f0", fontSize: 36, fontWeight: 700, lineHeight: 1.3, width: corner === "br" ? 640 : "auto", marginLeft: corner === "bl" ? 320 : 0 }}>💡 {p.items[s - 1].why}</div>}
          </div>
        </>
      )}
      <Img src={staticFile(`bit/bit_${pose}.png`)} style={{ position: "absolute", bottom: 70, [corner === "br" ? "right" : "left"]: 30, height: 330, imageRendering: "pixelated", scale: corner === "br" ? "-1 1" : "1 1" }} />
      <div style={{ position: "absolute", bottom: 0, height: 70, width: "100%", background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 50px", color: "white", fontWeight: 800, fontSize: 30 }}>
        <span>@lifeconomicshq</span><span style={{ color: "#bbf7d0" }}>{s + 1}/{n}{s === 0 ? "  swipe →" : ""}</span>
      </div>
    </AbsoluteFill>
  );
};
