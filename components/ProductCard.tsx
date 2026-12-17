import Link from "next/link";
import type { Product } from "@/lib/types";
import { ksh } from "@/lib/money";
import { Pin } from "./Icons";

export function ProductCard({ x }: { x: Product }) {
  const sold = x.status === "sold";
  return (
    <Link href={`/shop/${x.id}`} className="card group flex min-w-0 flex-col overflow-hidden transition-colors hover:border-ink/30">
      <div className="relative aspect-[4/3] bg-paper">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={x.photos[0]} alt={x.title} loading="lazy" className={`h-full w-full object-cover ${sold ? "opacity-60 grayscale" : ""}`} />
        {sold && <span className="absolute top-3 left-3 rounded-full bg-ink px-3 py-1 text-xs font-semibold tracking-wide text-paper">SOLD</span>}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 p-4">
        <p className="text-[17px] font-semibold tracking-[-0.02em] sm:text-[19px]">
          <span className="whitespace-nowrap">{ksh(x.price_kes)}</span>
          {x.negotiable && !sold && <span className="block text-xs font-normal text-muted sm:ml-1.5 sm:inline">negotiable</span>}
        </p>
        <h3 className="line-clamp-2 text-[15px] leading-snug text-ink/85">{x.title}</h3>
        <p className="mt-auto flex items-center gap-1 pt-1 text-sm text-muted">
          <Pin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{x.area ? `${x.area}, ${x.ward_name}` : x.ward_name}</span>
        </p>
      </div>
    </Link>
  );
}
