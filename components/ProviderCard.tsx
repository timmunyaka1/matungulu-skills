import Link from "next/link";
import type { ProviderCard as Card } from "@/lib/types";
import { Badges } from "./Badges";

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
    <Link href={`/fundi/${p.id}`} className="card flex gap-3 p-3 transition-shadow hover:shadow-md">
      {p.cover_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.cover_url} alt="" loading="lazy" className="h-20 w-20 shrink-0 rounded-lg object-cover" />
      ) : (
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-2xl font-bold text-brand-800">
          {initials(p.name)}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-bold">{p.business_name ?? p.name}</h3>
        {p.business_name && <p className="truncate text-sm text-stone-600">{p.name}</p>}
        <p className="truncate text-sm text-brand-700">{p.category_names.join(" · ")}</p>
        <p className="text-sm text-stone-600">
          📍 {p.area ? `${p.area}, ` : ""}
          {p.ward_name}
          {p.years_experience != null && ` · ${p.years_experience} yrs experience`}
        </p>
        <div className="mt-1">
          <Badges verified={p.verified} certified={p.certified} available={p.available} />
        </div>
      </div>
    </Link>
  );
}
