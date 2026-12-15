import Link from "next/link";
import type { Metadata } from "next";
import { ProviderCard } from "@/components/ProviderCard";
import { SearchBar } from "@/components/SearchBar";
import { getLookups, searchProviders } from "@/lib/data";

export const metadata: Metadata = { title: "Find a fundi" };

type Params = { q?: string; domain?: string; category?: string; ward?: string };

export default async function SearchPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const one = (v: unknown) => (typeof v === "string" && v ? v : undefined);
  const f = { q: one(sp.q), domain: one(sp.domain), category: one(sp.category), ward: one(sp.ward) };

  const [lk, results] = await Promise.all([getLookups(), searchProviders(f)]);
  const category = lk.categories.find((c) => c.slug === f.category);
  const domain = lk.domains.find((d) => d.slug === f.domain) ?? lk.domains.find((d) => d.id === category?.domain_id);
  const ward = lk.wards.find((w) => w.slug === f.ward);

  const title = category?.name ?? (f.domain && domain?.name) ?? (f.q ? `“${f.q}”` : "All fundis");
  const link = (patch: Partial<Params>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...f, ...patch })) if (v) u.set(k, v);
    return `/search?${u}`;
  };

  return (
    <div className="space-y-5">
      <SearchBar wards={lk.wards} q={f.q} ward={f.ward} hidden={{ domain: f.domain, category: f.category }} />

      {domain && (
        <div className="flex flex-wrap gap-1.5">
          <Link
            href={link({ category: undefined, domain: domain.slug })}
            className={`rounded-full px-2.5 py-1 text-sm ${!category ? "bg-brand-700 text-white" : "bg-stone-100 hover:bg-brand-100"}`}
          >
            All {domain.name}
          </Link>
          {lk.categories
            .filter((c) => c.domain_id === domain.id)
            .map((c) => (
              <Link
                key={c.id}
                href={link({ category: c.slug, domain: undefined })}
                className={`rounded-full px-2.5 py-1 text-sm ${c.id === category?.id ? "bg-brand-700 text-white" : "bg-stone-100 hover:bg-brand-100"}`}
              >
                {c.name}
              </Link>
            ))}
        </div>
      )}

      <div>
        <h1 className="text-xl font-bold">
          {title}
          {ward && <span className="font-normal text-stone-600"> in {ward.name}</span>}
        </h1>
        <p className="text-sm text-stone-600">
          {results.length} {results.length === 1 ? "result" : "results"}
          {(f.q || f.domain || f.category || f.ward) && (
            <>
              {" · "}
              <Link href="/search" className="text-brand-700 hover:underline">
                Clear filters
              </Link>
            </>
          )}
        </p>
      </div>

      {results.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {results.map((p) => (
            <ProviderCard key={p.id} p={p} />
          ))}
        </div>
      ) : (
        <div className="card p-6 text-center">
          <p className="font-semibold">No one listed here yet.</p>
          <p className="mt-1 text-stone-600">
            {ward ? (
              <>
                Try <Link href={link({ ward: undefined })} className="text-brand-700 underline">all of Matungulu</Link>, or
              </>
            ) : (
              "Try different words, or"
            )}{" "}
            tell someone with this skill to list themselves for free.
          </p>
          <Link href="/list" className="btn-outline mt-4">
            List my skill
          </Link>
        </div>
      )}
    </div>
  );
}
