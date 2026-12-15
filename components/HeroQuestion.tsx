"use client";

import { useEffect, useState } from "react";

// The signature line: skill and ward rotate together.
const PAIRS: [string, string][] = [
  ["welder", "Tala"],
  ["Wi-Fi installer", "Kyeleni"],
  ["tailor", "Matungulu East"],
  ["mechanic", "Matungulu North"],
  ["painter", "Matungulu West"],
];
const EVERY_MS = 2800;
export const HERO_EVENT = "hero-rotate";

function Rot({ words, index, className, style }: { words: string[]; index: number; className?: string; style?: React.CSSProperties }) {
  const prev = (index - 1 + words.length) % words.length;
  return (
    <span className={`rot ${className ?? ""}`} style={style} aria-hidden>
      {words.map((w, i) => (
        <span key={w} data-state={i === index ? "in" : i === prev ? "out" : undefined}>
          {w}
        </span>
      ))}
    </span>
  );
}

export function HeroQuestion() {
  const [i, setI] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let id: number | undefined;
    const start = () =>
(id = window.setInterval(() => setI((n) => (n + 1) % PAIRS.length), EVERY_MS));
    const stop = () => window.clearInterval(id);
    const onVis = () => (document.hidden ? stop() : start());
    // First change waits for the entrance animation to finish.
    const t = window.setTimeout(start, 1200);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearTimeout(t);
      stop();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // Tell the ward index which ward the headline is asking about.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent(HERO_EVENT, { detail: PAIRS[i][1] }));
  }, [i]);

  const skills = PAIRS.map((p) => p[0]);
  const wards = PAIRS.map((p) => `${p[1]}?`);

  return (
    <h1
      aria-label="Need a fundi in Matungulu?"
      className="text-[clamp(34px,8.4vw,112px)] leading-[1] font-medium tracking-[-0.045em] text-paper"
    >
      <span className="block overflow-hidden pb-[0.06em]">
        <span className="enter-line block" style={{ animationDelay: "0.12s" }} aria-hidden>
          Need a
        </span>
      </span>
      <span className="block overflow-hidden">
        <span className="enter-line block" style={{ animationDelay: "0.22s" }}>
          <Rot words={skills} index={i} className="serif text-accent-soft" />
        </span>
      </span>
      <span className="block overflow-hidden">
        <span className="enter-line flex gap-[0.25em]" style={{ animationDelay: "0.32s" }}>
          <span aria-hidden className="pt-[0.02em]">in</span>
          <Rot words={wards} index={i} className="serif text-accent-soft" style={{ flex: 1, minWidth: 0 }} />
        </span>
      </span>
    </h1>
  );
}
