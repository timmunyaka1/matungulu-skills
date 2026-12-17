import Link from "next/link";
import type { BodaRider } from "@/lib/types";
import { ArrowRight, Pin, Shield } from "./Icons";

export function RouteChip({ from, to, fare }: { from: string; to: string; fare: number | null }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-ink/12 bg-paper px-2.5 py-1 text-[13px]">
      {from} <ArrowRight className="h-3 w-3 text-muted" /> {to}
      {fare != null && <span className="text-muted">· KSh {fare}</span>}
    </span>
  );
}

export function BodaCard({ r }: { r: BodaRider }) {
  const shown = r.routes.slice(0, 3);
  return (
    <Link href={`/boda/${r.id}`} className="card group flex min-w-0 flex-col gap-3 p-4 transition-colors hover:border-ink/30">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-[17px] font-semibold tracking-[-0.02em]">{r.name}</h3>
          <p className="mt-0.5 flex items-center gap-1 text-sm text-muted">
            <Pin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {r.base_stage}, {r.ward_name}
            </span>
          </p>
        </div>
        <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {shown.map((x, i) => (
          <RouteChip key={i} {...x} />
        ))}
        {r.routes.length > shown.length && <span className="self-center text-[13px] text-muted">+{r.routes.length - shown.length} more</span>}
      </div>
      <div className="flex flex-wrap gap-1.5 text-xs font-medium">
        {r.verified && (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-2.5 py-1 text-ink" title="ID, bike and plate checked in person">
            <Shield className="h-3.5 w-3.5" /> Verified rider
          </span>
        )}
        {!r.available && <span className="rounded-full border border-ink/15 px-2.5 py-1 text-muted">Off duty</span>}
      </div>
    </Link>
  );
}
