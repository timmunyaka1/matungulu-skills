import Link from "next/link";
import { ProviderCard } from "@/components/ProviderCard";
import { SearchBar } from "@/components/SearchBar";
import { getLookups, searchProviders } from "@/lib/data";
import { site } from "@/lib/site";

export const revalidate = 60;

export default async function Home() {
  const [lk, recent] = await Promise.all([getLookups(), searchProviders({}, 6)]);

  return (
    <div className="space-y-10">
      <section className="rounded-2xl bg-brand-700 px-5 py-8 text-white sm:px-8">
        <h1 className="text-2xl font-bold sm:text-3xl">Find a fundi near you in Matungulu</h1>
        <p className="mt-1 text-brand-100">{site.tagline}. Free to use, free to list.</p>
        <div className="mt-5 rounded-xl bg-white p-3">
          <SearchBar wards={lk.wards} />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">Browse by type of work</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lk.domains.map((d) => (
            <div key={d.id} className="card p-4">
              <Link href={`/search?domain=${d.slug}`} className="group flex items-center gap-2">
                <span className="text-2xl" aria-hidden>
                  {d.icon}
                </span>
                <span>
                  <span className="block font-bold group-hover:underline">{d.name}</span>
                  <span className="block text-xs text-stone-500">{d.name_sw}</span>
                </span>
              </Link>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {lk.categories
                  .filter((c) => c.domain_id === d.id)
                  .map((c) => (
                    <li key={c.id}>
                      <Link
                        href={`/search?category=${c.slug}`}
                        className="inline-block rounded-full bg-stone-100 px-2.5 py-1 text-sm hover:bg-brand-100"
                      >
                        {c.name}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {recent.length > 0 && (
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-xl font-bold">Recently listed</h2>
            <Link href="/search" className="text-sm text-brand-700 hover:underline">
              See all →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {recent.map((p) => (
              <ProviderCard key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}

      <section className="card flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold">Do you have a skill?</h2>
          <p className="text-stone-600">Welder, tailor, Wi-Fi installer, mechanic… list yourself for free so people in Matungulu can find you.</p>
        </div>
        <Link href="/list" className="btn-primary shrink-0">
          List my skill
        </Link>
      </section>
    </div>
  );
}
