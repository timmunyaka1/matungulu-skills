"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Ward } from "@/lib/types";
import { HERO_EVENT } from "./HeroQuestion";

/** Ward index on the right of the hero; highlights the ward the headline is asking about. */
export function HeroWards({ wards }: { wards: Ward[] }) {
  const [active, setActive] = useState("Tala");

  useEffect(() => {
    const on = (e: Event) => setActive((e as CustomEvent<string>).detail);
    window.addEventListener(HERO_EVENT, on);
    return () => window.removeEventListener(HERO_EVENT, on);
  }, []);

  return (
    <nav aria-label="Browse by ward" className="w-60">
      <p className="eyebrow mb-4 text-paper/45">Wards</p>
      <ol className="border-t border-paper/10">
        {wards.map((w, i) => {
          const on = w.name === active;
          return (
            <li key={w.id} className="border-b border-paper/10">
              <Link
                href={`/search?ward=${w.slug}`}
                className={`flex items-center gap-3 py-2.5 text-[15px] transition-colors duration-300 hover:text-paper ${on ? "text-paper" : "text-paper/45"}`}
              >
                <span className="w-5 text-[12px] text-paper/35 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <span className="flex-1">{w.name}</span>
                <span className={`h-1.5 w-1.5 rounded-full bg-accent-soft transition-opacity duration-300 ${on ? "opacity-100" : "opacity-0"}`} />
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
