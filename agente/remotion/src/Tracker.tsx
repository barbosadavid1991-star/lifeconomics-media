import React from "react";
import { Easing, interpolate } from "remotion";

/* Grelha de 52 semanas (4 linhas de 13 = trimestres) para desafios de poupança. filled = 0..52 (pode ser fracionário). */
export type TrackerData = { weekly: number; rows: string[]; title: string; sub?: string; keys?: number[] /* fração da cena em que se chega à semana 0, 13, 26 e 52 */ };
const YELLOW = "#facc15";
const GREEN = "#22c55e";
export const money = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;

export const TrackerGrid: React.FC<{ t: TrackerData; filled: number; width: number; box?: number; numbers?: boolean; labels?: boolean }> = ({ t, filled, width, box = 60, numbers = true, labels = true }) => (
  <div style={{ width, display: "flex", flexDirection: "column", gap: labels ? 18 : 10 }}>
    {t.rows.map((label, r) => {
      const done = filled >= (r + 1) * 13;
      return (
        <div key={r}>
          {labels && (
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 34, fontWeight: 800, color: "white", marginBottom: 8 }}>
              <span>{label}</span>
              <span style={{ color: done ? GREEN : "#94a3b8", fontWeight: 900 }}>{money((r + 1) * 13 * t.weekly)}{done ? " ✓" : ""}</span>
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            {Array.from({ length: 13 }, (_, c) => {
              const n = r * 13 + c;
              const k = interpolate(filled - n, [0, 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.back(2)) });
              return (
                <div key={c} style={{ width: box, height: box, borderRadius: box * 0.24, border: `3px solid ${k > 0 ? GREEN : "rgba(255,255,255,0.45)"}`, background: k > 0 ? `rgba(34,197,94,${Math.min(1, k)})` : "rgba(15,23,42,0.7)", display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box", scale: String(k > 0 ? 0.8 + 0.2 * k : 1), color: k > 0 ? "white" : "#cbd5e1", fontSize: box * 0.42, fontWeight: 900 }}>
                  {k > 0 ? "✓" : numbers ? n + 1 : ""}
                </div>
              );
            })}
          </div>
        </div>
      );
    })}
  </div>
);
export { YELLOW as TRACKER_YELLOW };
