import React from "react";
import { AbsoluteFill, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { loadFont } from "@remotion/fonts";
import CAT from "./catalogo_bit.json";
import { Background, BitCorner, BitTalker, Captions, TopPill, SwapListProps } from "./SwapList";

loadFont({ family: "Inter", url: staticFile("fonts/Inter.ttf"), weight: "100 900" });

/* Formato "2 amigos, começos diferentes" (juros compostos): corrida de 2 linhas por idade + resultado.
   Props: friends[2] {name, color, startAge, stopAge, monthly, series[] (valor por idade, de ageFrom a ageTo)} */
export type Friend = { name: string; color: string; startAge: number; stopAge: number; monthly: number; series: number[]; invested: number };
export type TFScene = { key: string; say: string; expr?: string; gesto?: string; pose3d?: string; start: number; dur: number };
export type TwoFriendsProps = Omit<SwapListProps, "swaps" | "scenes"> & {
  scenes: TFScene[];
  pill?: string;
  hookBig: string;
  hookSmall: string;
  ageFrom: number;
  ageTo: number;
  rate: number;
  friends: Friend[];
  outroBig: string;
  outroSmall: string;
};

const NAVY = "#0b1b4d";
const YELLOW = "#facc15";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.16, 1, 0.3, 1);
const usd = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;

const Hook: React.FC<{ p: TwoFriendsProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = p.hookBig.split(" ");
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 240, left: 70, right: 70, textAlign: "center" }}>
        {words.map((w, i) => (
          <span key={i} style={{ display: "inline-block", marginRight: 18, fontSize: 92, lineHeight: 1.08, fontWeight: 900, color: /\$|\d/.test(w) ? YELLOW : "white", opacity: interpolate(frame, [i * 3, i * 3 + 8], [0, 1], clamp), translate: `0px ${interpolate(frame, [i * 3, i * 3 + 10], [40, 0], { ...clamp, easing: ease })}px` }}>
            {w}
          </span>
        ))}
      </div>
      <div style={{ position: "absolute", top: 760, width: "100%", display: "flex", justifyContent: "center", gap: 40 }}>
        {p.friends.map((f, i) => (
          <div key={i} style={{ background: f.color, color: "white", fontSize: 64, fontWeight: 900, padding: "18px 40px", borderRadius: 30, scale: String(spring({ frame: frame - 14 - i * 6, fps, config: { damping: 10 } })), rotate: `${i ? 4 : -4}deg` }}>
            {f.name}
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", top: 930, left: 90, right: 90, textAlign: "center", fontSize: 48, fontWeight: 800, color: "#cbd5e1" }}>{p.hookSmall}</div>
    </AbsoluteFill>
  );
};

const Profile: React.FC<{ p: TwoFriendsProps; i: number }> = ({ p, i }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f = p.friends[i];
  const s = spring({ frame, fps, config: { damping: 13 } });
  const years = f.stopAge - f.startAge;
  const rows: [string, string][] = [
    ["Starts at", `age ${f.startAge}`],
    ["Invests", `${usd(f.monthly)}/month`],
    ["For", `${years} years${f.stopAge < p.ageTo ? ", then stops" : ", until " + p.ageTo}`],
    ["Total put in", usd(f.invested)],
  ];
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 260, left: 90, right: 90, background: "rgba(15,23,42,0.88)", borderRadius: 44, padding: 50, border: `5px solid ${f.color}`, scale: String(0.85 + 0.15 * s), opacity: s }}>
        <div style={{ fontSize: 96, fontWeight: 900, color: f.color, marginBottom: 30 }}>{f.name}</div>
        {rows.map(([a, b], k) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: 48, fontWeight: 800, color: "white", padding: "18px 0", borderTop: k ? "2px solid rgba(255,255,255,0.12)" : "none", opacity: interpolate(frame, [10 + k * 12, 20 + k * 12], [0, 1], clamp) }}>
            <span style={{ color: "#94a3b8" }}>{a}</span>
            <span style={{ color: k === 3 ? YELLOW : "white" }}>{b}</span>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const Race: React.FC<{ p: TwoFriendsProps; dur: number }> = ({ p, dur }) => {
  const frame = useCurrentFrame();
  const n = p.ageTo - p.ageFrom;
  const k = interpolate(frame, [10, dur * 0.85], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const pos = k * n;
  const age = p.ageFrom + Math.floor(pos);
  const max = Math.max(...p.friends.flatMap((f) => f.series));
  const W = 860, H = 700, X0 = 110, Y0 = 470;
  const at = (s: number[], x: number) => {
    const i = Math.floor(x), t = x - i;
    return s[Math.min(i, n)] * (1 - t) + s[Math.min(i + 1, n)] * t;
  };
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 210, width: "100%", textAlign: "center", color: "white", fontSize: 56, fontWeight: 900 }}>
        AGE <span style={{ color: YELLOW }}>{age}</span>
      </div>
      <div style={{ position: "absolute", top: 300, left: 80, right: 80, display: "flex", justifyContent: "space-between" }}>
        {p.friends.map((f, i) => (
          <div key={i} style={{ textAlign: i ? "right" : "left" }}>
            <div style={{ fontSize: 40, fontWeight: 800, color: f.color }}>{f.name}</div>
            <div style={{ fontSize: 70, fontWeight: 900, color: "white" }}>{usd(at(f.series, pos))}</div>
          </div>
        ))}
      </div>
      <svg width={W + 40} height={H + 80} style={{ position: "absolute", top: Y0, left: X0 - 20 }}>
        <line x1={20} y1={H} x2={W + 20} y2={H} stroke="rgba(255,255,255,0.3)" strokeWidth={4} />
        {[p.ageFrom, p.ageFrom + 10, p.ageFrom + 20, p.ageFrom + 30, p.ageTo].map((a) => (
          <text key={a} x={20 + ((a - p.ageFrom) / n) * W} y={H + 50} fill="#94a3b8" fontSize={32} fontWeight={700} textAnchor="middle" fontFamily="Inter">
            {a}
          </text>
        ))}
        {p.friends.map((f, i) => {
          const pts: string[] = [];
          for (let j = 0; j <= 200 * k; j++) {
            const x = (j / 200) * n;
            pts.push(`${20 + (x / n) * W},${H - (at(f.series, x) / max) * H}`);
          }
          return <polyline key={i} points={pts.join(" ")} fill="none" stroke={f.color} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

const Result: React.FC<{ p: TwoFriendsProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 220, width: "100%", textAlign: "center", color: "white", fontSize: 60, fontWeight: 900 }}>At {p.ageTo}:</div>
      {p.friends.map((f, i) => {
        const s = spring({ frame: frame - i * 14, fps, config: { damping: 12 } });
        const final = f.series[f.series.length - 1];
        return (
          <div key={i} style={{ position: "absolute", top: 330 + i * 400, left: 90, right: 90, background: "rgba(15,23,42,0.9)", border: `5px solid ${f.color}`, borderRadius: 40, padding: "36px 46px", scale: String(s) }}>
            <div style={{ fontSize: 50, fontWeight: 900, color: f.color }}>{f.name}</div>
            <div style={{ fontSize: 40, fontWeight: 700, color: "#cbd5e1" }}>put in {usd(f.invested)}</div>
            <div style={{ fontSize: 120, fontWeight: 900, color: "white" }}>{usd(final)}</div>
          </div>
        );
      })}
      <div style={{ position: "absolute", top: 1150, width: "100%", textAlign: "center", color: "#94a3b8", fontSize: 30, fontWeight: 600 }}>
        Example: {Math.round(p.rate * 100)}% average yearly return, compounded monthly. Not guaranteed.
      </div>
    </AbsoluteFill>
  );
};

const Outro: React.FC<{ p: TwoFriendsProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ marginTop: 300, padding: "0 80px", textAlign: "center", fontSize: 100, lineHeight: 1.05, fontWeight: 900, color: "white", scale: String(spring({ frame, fps, config: { damping: 12 } })) }}>{p.outroBig}</div>
      <div style={{ marginTop: 40, padding: "0 100px", textAlign: "center", fontSize: 48, color: YELLOW, fontWeight: 800 }}>{p.outroSmall}</div>
      <div style={{ display: "flex", gap: 24, marginTop: 70, opacity: interpolate(frame, [25, 40], [0, 1], clamp) }}>
        {["Save this", "Follow @lifeconomicshq"].map((t) => (
          <div key={t} style={{ fontSize: 40, fontWeight: 800, color: NAVY, background: YELLOW, padding: "18px 30px", borderRadius: 22 }}>{t}</div>
        ))}
      </div>
      <div style={{ marginTop: 40, fontSize: 28, color: "#94a3b8" }}>Education, not financial advice</div>
    </AbsoluteFill>
  );
};

export const TwoFriends: React.FC<TwoFriendsProps> = (p) => {
  const sp = p as unknown as SwapListProps;
  return (
    <AbsoluteFill style={{ fontFamily: "Inter", backgroundColor: NAVY }}>
      <Background />
      <TopPill text={p.pill ?? "COMPOUND INTEREST"} />
      {p.scenes.map((sc, idx) => (
        <Sequence key={sc.key} from={sc.start} durationInFrames={sc.dur} name={sc.key}>
          {sc.key === "hook" ? <Hook p={p} /> : sc.key === "friendA" ? <Profile p={p} i={0} /> : sc.key === "friendB" ? <Profile p={p} i={1} /> : sc.key === "race" ? <Race p={p} dur={sc.dur} /> : sc.key === "result" ? <Result p={p} /> : <Outro p={p} />}
        </Sequence>
      ))}
      <Captions p={sp} />
      {p.bitMode === "body" ? <BitCorner p={sp} /> : <BitTalker p={sp} />}
      <div style={{ position: "absolute", bottom: 40, width: "100%", textAlign: "center", fontSize: 30, color: "rgba(255,255,255,0.55)", fontWeight: 700 }}>@lifeconomicshq</div>
      <Audio src={staticFile(p.audio)} />
    </AbsoluteFill>
  );
};

/* ---------- versão imagem 1080x1350, slide 0..4 ---------- */
const Bit: React.FC<{ name: string; h?: number }> = ({ name, h = 380 }) => {
  const src = (CAT as any).gestos[name] ?? (CAT as any).expressoes[name] ?? "bit/bit_feliz.png";
  return <Img src={staticFile(src)} style={{ position: "absolute", bottom: 60, right: 30, height: h, imageRendering: "pixelated", scale: "-1 1" }} />;
};
const Frame: React.FC<{ n: number; children: React.ReactNode }> = ({ n, children }) => (
  <AbsoluteFill style={{ fontFamily: "Inter", background: `radial-gradient(circle at 50% 30%, #13296b 0%, ${NAVY} 70%)` }}>
    <AbsoluteFill style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.06) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.06) 2px, transparent 2px)", backgroundSize: "72px 72px" }} />
    {children}
    <div style={{ position: "absolute", bottom: 26, left: 40, fontSize: 28, color: "rgba(255,255,255,0.6)", fontWeight: 700 }}>@lifeconomicshq</div>
    <div style={{ position: "absolute", top: 40, right: 44, fontSize: 28, color: "rgba(255,255,255,0.6)", fontWeight: 800 }}>{n}/5</div>
  </AbsoluteFill>
);

export const TwoFriendsCarousel: React.FC<TwoFriendsProps & { slide: number }> = (p) => {
  const F = p.friends ?? [];
  if (p.slide === 0)
    return (
      <Frame n={1}>
        <div style={{ position: "absolute", top: 150, left: 70, right: 70, fontSize: 92, fontWeight: 900, color: "white", lineHeight: 1.08 }}>
          {p.hookBig.split(" ").map((w, i) => <span key={i} style={{ color: /\$|\d/.test(w) ? YELLOW : "white" }}>{w} </span>)}
        </div>
        <div style={{ position: "absolute", top: 720, left: 70, right: 420, fontSize: 44, color: "#cbd5e1", fontWeight: 700, lineHeight: 1.25 }}>{p.hookSmall}</div>
        <div style={{ position: "absolute", top: 980, left: 70, fontSize: 40, color: YELLOW, fontWeight: 800 }}>Swipe →</div>
        <Bit name="choque" h={420} />
      </Frame>
    );
  if (p.slide === 1 || p.slide === 2) {
    const f = F[p.slide - 1];
    if (!f) return <Frame n={p.slide + 1}>{null}</Frame>;
    const rows: [string, string][] = [["Starts at", `age ${f.startAge}`], ["Invests", `${usd(f.monthly)}/month`], ["For", `${f.stopAge - f.startAge} years${f.stopAge < p.ageTo ? ", then stops" : ""}`], ["Total put in", usd(f.invested)]];
    return (
      <Frame n={p.slide + 1}>
        <div style={{ position: "absolute", top: 120, left: 70, right: 70, background: "rgba(15,23,42,0.88)", borderRadius: 44, padding: 50, border: `5px solid ${f.color}` }}>
          <div style={{ fontSize: 96, fontWeight: 900, color: f.color, marginBottom: 20 }}>{f.name}</div>
          {rows.map(([a, b], k) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: 46, fontWeight: 800, color: "white", padding: "16px 0", borderTop: k ? "2px solid rgba(255,255,255,0.12)" : "none" }}>
              <span style={{ color: "#94a3b8" }}>{a}</span><span style={{ color: k === 3 ? YELLOW : "white" }}>{b}</span>
            </div>
          ))}
        </div>
        <Bit name={p.slide === 1 ? "contar_um" : "contar_dois"} h={380} />
      </Frame>
    );
  }
  if (p.slide === 3)
    return (
      <Frame n={4}>
        <div style={{ position: "absolute", top: 100, left: 70, color: "white", fontSize: 70, fontWeight: 900 }}>At {p.ageTo}:</div>
        {F.map((f, i) => (
          <div key={i} style={{ position: "absolute", top: 230 + i * 330, left: 70, right: 70, background: "rgba(15,23,42,0.9)", border: `5px solid ${f.color}`, borderRadius: 36, padding: "26px 40px" }}>
            <div style={{ fontSize: 44, fontWeight: 900, color: f.color }}>{f.name} · put in {usd(f.invested)}</div>
            <div style={{ fontSize: 120, fontWeight: 900, color: "white" }}>{usd(f.series[f.series.length - 1])}</div>
          </div>
        ))}
        <div style={{ position: "absolute", top: 940, left: 70, right: 70, color: "#94a3b8", fontSize: 30, fontWeight: 600 }}>Example: {Math.round((p.rate ?? 0) * 100)}% average yearly return, compounded monthly. Not guaranteed.</div>
      </Frame>
    );
  return (
    <Frame n={5}>
      <div style={{ position: "absolute", top: 160, left: 70, right: 70, color: "white", fontSize: 96, fontWeight: 900, lineHeight: 1.05 }}>{p.outroBig}</div>
      <div style={{ position: "absolute", top: 560, left: 70, right: 380, color: YELLOW, fontSize: 44, fontWeight: 800, lineHeight: 1.25 }}>{p.outroSmall}</div>
      <div style={{ position: "absolute", top: 900, left: 70, display: "flex", flexDirection: "column", gap: 20 }}>
        {["Save this", "Follow @lifeconomicshq"].map((t) => <div key={t} style={{ fontSize: 38, fontWeight: 800, color: NAVY, background: YELLOW, padding: "16px 28px", borderRadius: 20 }}>{t}</div>)}
      </div>
      <div style={{ position: "absolute", bottom: 26, right: 40, fontSize: 24, color: "#94a3b8" }}>Education, not financial advice</div>
      <Bit name="grafico_subir" h={400} />
    </Frame>
  );
};
