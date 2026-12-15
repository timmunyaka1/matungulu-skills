import Link from "next/link";
import type { ProviderCard as Card } from "@/lib/types";
import { Badges } from "./Badges";
import { ArrowRight, Pin } from "./Icons";

function initials(name: string) {
  return name
    .replace(/^Sample:\s*/, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export function ProviderCard({ p }: { p: Card }) {
  return (
    <Link href={`/fundi/${p.id}`} className="card group flex min-w-0 gap-4 p-4 transition-colors hover:border-ink/30">
      {p.cover_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.cover_url} alt="" loading="lazy" className="h-20 w-20 shrink-0 rounded-2xl object-cover" />
      ) : (
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-sun text-2xl tracking-tight text-accent">
          <span className="serif">{initials(p.name)}</span>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate text-[17px] font-semibold tracking-[-0.02em]">{p.business_name ?? p.name}</h3>
          <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
        </div>
        {p.business_name && <p className="truncate text-sm text-muted">{p.name}</p>}
        <p className="truncate text-sm font-medium text-accent">{p.category_names.join(" · ")}</p>
        <p className="mt-0.5 flex items-center gap-1 text-sm text-muted">
          <Pin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">
            {p.area ? `${p.area}, ` : ""}
            {p.ward_name}
            {p.years_experience != null && ` · ${p.years_experience} yrs`}
          </span>
        </p>
        <div className="mt-2">
          <Badges verified={p.verified} certified={p.certified} available={p.available} />
        </div>
      </div>
    </Link>
  );
}
