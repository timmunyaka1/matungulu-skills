import Link from "next/link";
import type { Metadata } from "next";
import { BodaCard } from "@/components/BodaCard";
import { ArrowRight } from "@/components/Icons";
import { getLookups, searchBoda } from "@/lib/data";

export const metadata: Metadata = {
  title: "Boda boda riders",
  description: "Find a verified boda boda rider on your route in Matungulu Sub-County.",
};

type Params = { q?: string; ward?: string };

export default async function BodaPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const one = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
  const f = { q: one(sp.q), ward: one(sp.ward) };
  const [lk, riders] = await Promise.all([getLookups(), searchBoda(f)]);
  const ward = lk.wards.find((w) => w.slug === f.ward);
  const filtered = !!(f.q || f.ward);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-5 pt-6 sm:px-8">
      <section className="rounded-[20px] bg-sun px-6 py-10 sm:rounded-[32px] sm:px-12 sm:py-14">
        <p className="eyebrow mb-4 text-ink/60">Boda boda · Matungulu</p>
        <h1 className="text-[clamp(34px,6vw,72px)] leading-[1] font-medium tracking-[-0.045em]">
          Need a ride? <span className="serif text-accent">Find a rider on your route.</span>
        </h1>
        <p className="mt-4 max-w-[34rem] text-[17px] leading-[1.55] text-ink/75">
          Every rider here was met in person: ID, bike and plate checked. Call or WhatsApp them directly and agree the fare before you ride.
        </p>

        <form action="/boda" className="mt-7 w-full max-w-[40rem]">
          <div className="flex items-center rounded-full bg-white p-1.5 pl-5 shadow-[0_12px_30px_rgba(120,60,10,0.14)]">
            <input
              name="q"
              defaultValue={f.q}
              className="min-w-0 flex-1 bg-transparent py-2 text-[16px] text-ink outline-none placeholder:text-muted"
              placeholder="Where to? e.g. Tala Kangundo"
              aria-label="Place, stage or route"
            />
            <select name="ward" defaultValue={f.ward ?? ""} className="hidden border-l border-ink/10 bg-transparent px-3 py-2 text-sm text-ink outline-none sm:block" aria-label="Ward">
              <option value="">All wards</option>
              {lk.wards.map((w) => (
                <option key={w.id} value={w.slug}>
                  {w.name}
                </option>
              ))}
            </select>
            <button className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-ink" aria-label="Search riders">
              <ArrowRight />
            </button>
          </div>
        </form>
      </section>

      <div className="flex flex-wrap items-end justify-between gap-3 px-1">
        <div>
          <h2 className="text-[clamp(24px,3.4vw,36px)] leading-[1.05] font-medium tracking-[-0.035em]">
            {f.q ? `“${f.q}”` : "All riders"}
            {ward && <span className="serif text-muted"> in {ward.name}</span>}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {riders.length} {riders.length === 1 ? "rider" : "riders"}
            {filtered && (
              <>
                {" · "}
                <Link href="/boda" className="text-brand-700 hover:underline">
                  Clear
                </Link>
              </>
            )}
          </p>
        </div>
        <Link href="/boda/join" className="link-grow text-[15px] font-medium text-ink/80 hover:text-ink">
          Are you a rider? Join free →
        </Link>
      </div>

      {riders.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {riders.map((r) => (
            <BodaCard key={r.id} r={r} />
          ))}
        </div>
      ) : (
        <div className="card p-8 text-center">
          <p className="font-semibold">No verified riders {filtered ? "on this route" : ""} yet.</p>
          <p className="mt-1 text-muted">
            {filtered ? "Try just one place name, or all wards. " : ""}Know a good rider? Tell them they can join for free.
          </p>
          <Link href="/boda/join" className="btn-outline mt-4">
            Join as a rider
          </Link>
        </div>
      )}

      <p className="px-1 text-sm text-muted">
        Ride safe: wear a helmet, check the plate matches the one shown here, and share it with someone before a long trip.
      </p>
    </div>
  );
}
