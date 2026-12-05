import type { CSSProperties } from "react";

// Stagger the paths across the viewport so the sky is already in motion on first paint.
const meteors = [
  { figure: "pixel", color: "var(--purple)", lane: 4, duration: 8, delay: -1.1 },
  { figure: "coin", color: "var(--gold)", lane: 12, duration: 6.8, delay: -2.5 },
  { figure: "pixel", color: "var(--mint)", lane: 23, duration: 8.6, delay: -6.4 },
  { figure: "chest", color: "#ed9e52", lane: 32, duration: 8.2, delay: -1.7 },
  { figure: "pixel", color: "var(--coral)", lane: 40, duration: 6.2, delay: -3.1 },
  { figure: "coin", color: "var(--gold)", lane: 49, duration: 7.4, delay: -5.3 },
  { figure: "pixel", color: "var(--purple)", lane: 58, duration: 6.5, delay: -0.8 },
  { figure: "pixel", color: "var(--mint)", lane: 67, duration: 8.4, delay: -4.2 },
  { figure: "chest", color: "#ed9e52", lane: 76, duration: 7.8, delay: -6.7 },
  { figure: "pixel", color: "var(--coral)", lane: 85, duration: 7.2, delay: -2.9 },
  { figure: "coin", color: "var(--gold)", lane: 96, duration: 8.8, delay: -7.8 },
];

export function PixelSky() {
  return <div className="pixel-sky" aria-hidden="true">
    {meteors.map(({ figure, color, lane, duration, delay }) => (
      <span key={lane} className={`meteor meteor-${figure}`} style={{
        "--lane": lane / 100, color, animationDuration: `${duration}s`, animationDelay: `${delay}s`,
      } as CSSProperties} />
    ))}
  </div>;
}
