import Link from "next/link";
import { HeroQuestion } from "@/components/HeroQuestion";
import { HeroWards } from "@/components/HeroWards";
import { ArrowRight } from "@/components/Icons";
import { ProductCard } from "@/components/ProductCard";
import { ProviderCard } from "@/components/ProviderCard";
import { SearchBar } from "@/components/SearchBar";
import { getLookups, searchProducts, searchProviders } from "@/lib/data";

export const revalidate = 60;

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const word = (n: number) => WORDS[n] ?? String(n);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function SectionLabel({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <p className="eyebrow mb-4 text-muted">
      <span className="tabular-nums">[ {n} ]</span>
      <span className="ml-3">{children}</span>
    </p>
  );
}

export default async function Home() {
  const [lk, recent, forSale] = await Promise.all([getLookups(), searchProviders({}, 6), searchProducts({}, 8).catch(() => [])]);
  const items = forSale.filter((x) => x.status === "active").slice(0, 4);

  return (
    <>
      {/* ---------- Hero: inset dark panel ---------- */}
      <section className="relative mx-3 overflow-hidden rounded-[20px] bg-sun sm:mx-4 sm:rounded-[32px]">
        <div className="relative z-10 mx-auto flex min-h-[min(86vh,760px)] max-w-6xl flex-col justify-end px-6 pt-16 pb-10 sm:px-10 sm:pb-14 lg:px-14">
          <p className="enter eyebrow mb-6 flex items-center gap-2.5 text-ink/60" style={{ animationDelay: "0.05s" }}>
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            Matungulu Sub-County · Machakos
          </p>

          <HeroQuestion />

          <p className="enter mt-6 max-w-[34rem] text-[17px] leading-[1.55] text-ink/75" style={{ animationDelay: "0.45s" }}>
            Welders, tailors, Wi-Fi installers, mechanics: find skilled people near you and call or WhatsApp them directly. No fees,
            no middlemen.
          </p>

          <div className="enter mt-8" style={{ animationDelay: "0.55s" }}>
            <SearchBar wards={lk.wards} variant="pill" />
          </div>

          <Link
            href="/list"
            className="enter link-grow mt-5 inline-flex w-fit items-center gap-1.5 text-[15px] font-medium text-ink/80 hover:text-ink"
            style={{ animationDelay: "0.62s" }}
          >
            Have a skill? List it free <ArrowRight className="h-4 w-4" />
          </Link>

          <ul
            className="enter mt-12 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink/60 tabular-nums sm:mt-16"
            style={{ animationDelay: "0.7s" }}
          >
            {[`${lk.categories.length} skills`, `${lk.domains.length} kinds of work`, `${lk.wards.length} wards`, "KSh 0 to use"].map((s, i) => (
              <li key={s} className="flex items-center gap-4">
                {i > 0 && <span className="hidden text-ink/25 sm:inline">|</span>}
                {s}
              </li>
            ))}
          </ul>
        </div>

        <div className="enter absolute right-14 bottom-14 z-10 hidden lg:block" style={{ animationDelay: "0.75s" }}>
          <HeroWards wards={lk.wards} />
        </div>

        {/* Ghost word for depth */}
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-[-0.26em] left-[-0.04em] text-[19vw] leading-none font-semibold tracking-[-0.06em] whitespace-nowrap text-white/30 select-none"
        >
          MATUNGULU
        </span>
      </section>

      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* ---------- Kinds of work ---------- */}
        <section className="pt-24 sm:pt-32">
          <SectionLabel n="01">Kinds of work</SectionLabel>
          <h2 className="max-w-3xl text-[clamp(30px,4.4vw,52px)] leading-[1.05] font-medium tracking-[-0.035em]">
            {cap(word(lk.domains.length))} kinds of work, <span className="serif text-muted">{lk.categories.length} skills.</span>
          </h2>

          <ol className="mt-12 border-t border-ink/10">
            {lk.domains.map((d, i) => (
              <li key={d.id} className="grid gap-4 border-b border-ink/10 py-7 md:grid-cols-[64px_1fr_1.6fr] md:gap-6">
                <span className="text-[13px] text-muted tabular-nums md:pt-1.5">{String(i + 1).padStart(2, "0")}</span>
                <Link href={`/search?domain=${d.slug}`} className="group w-fit">
                  <span className="block text-[22px] font-medium tracking-[-0.025em] group-hover:text-accent">
                    {d.name}
                    <ArrowRight className="ml-1.5 inline h-4 w-4 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                  </span>
                  {d.name_sw && <span className="serif block text-[17px] text-muted">{d.name_sw}</span>}
                </Link>
                <ul className="flex flex-wrap content-start gap-2">
                  {lk.categories
                    .filter((c) => c.domain_id === d.id)
                    .map((c) => (
                      <li key={c.id}>
                        <Link
                          href={`/search?category=${c.slug}`}
                          className="inline-flex min-h-9 items-center rounded-full border border-ink/12 bg-white px-3.5 text-sm transition-colors hover:border-ink/45"
                        >
                          {c.name}
                        </Link>
                      </li>
                    ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>

        {/* ---------- Recently listed ---------- */}
        {recent.length > 0 && (
          <section className="pt-24 sm:pt-32">
            <SectionLabel n="02">Recently listed</SectionLabel>
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-[clamp(30px,4.4vw,52px)] leading-[1.05] font-medium tracking-[-0.035em]">
                New faces <span className="serif text-muted">this week.</span>
              </h2>
              <Link href="/search" className="link-grow inline-flex items-center gap-1.5 text-[15px] font-medium">
                See everyone <ArrowRight />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {recent.map((p) => (
                <ProviderCard key={p.id} p={p} />
              ))}
            </div>
          </section>
        )}

        {/* ---------- Boda boda ---------- */}
        <section className="pt-24 sm:pt-32">
          <SectionLabel n={recent.length > 0 ? "03" : "02"}>Boda boda</SectionLabel>
          <div className="grid gap-8 rounded-[20px] bg-ink p-6 text-paper sm:rounded-[32px] sm:p-12 md:grid-cols-[1.2fr_1fr] md:items-end">
            <div>
              <h2 className="text-[clamp(30px,4.4vw,52px)] leading-[1.05] font-medium tracking-[-0.035em]">
                Need a ride? <span className="serif text-sun">Find a boda on your route.</span>
              </h2>
              <p className="mt-4 max-w-md text-[17px] leading-[1.55] text-paper/75">
                Riders list their stage and the routes they ride. Every one is met in person: ID, bike and plate checked.
              </p>
            </div>
            <div>
              <form action="/boda" className="flex items-center rounded-full bg-white p-1.5 pl-5">
                <input
                  name="q"
                  className="min-w-0 flex-1 bg-transparent py-2 text-[16px] text-ink outline-none placeholder:text-muted"
                  placeholder="Where to? e.g. Kangundo"
                  aria-label="Where are you going?"
                />
                <button className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-ink" aria-label="Find riders">
                  <ArrowRight />
                </button>
              </form>
              <Link href="/boda/join" className="link-grow mt-4 inline-block text-[15px] text-paper/80 hover:text-paper">
                Are you a rider? Join free →
              </Link>
            </div>
          </div>
        </section>

        {/* ---------- Soko ---------- */}
        {items.length > 0 && (
          <section className="pt-24 sm:pt-32">
            <SectionLabel n={recent.length > 0 ? "04" : "03"}>Soko</SectionLabel>
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-[clamp(30px,4.4vw,52px)] leading-[1.05] font-medium tracking-[-0.035em]">
                Buy local. <span className="serif text-muted">Sell free.</span>
              </h2>
              <Link href="/shop" className="link-grow inline-flex items-center gap-1.5 text-[15px] font-medium">
                See the soko <ArrowRight />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {items.map((x) => (
                <ProductCard key={x.id} x={x} />
              ))}
            </div>
          </section>
        )}

        {/* ---------- CTA band ---------- */}
        <section className="relative mt-24 overflow-hidden rounded-[20px] bg-accent px-6 py-14 sm:mt-32 sm:rounded-[32px] sm:px-14 sm:py-20">
          <h2 className="text-[clamp(34px,5.6vw,72px)] leading-[1] font-medium tracking-[-0.04em] text-paper">
            Got a skill? <span className="serif text-sun">List it free.</span>
          </h2>
          <p className="mt-4 max-w-md text-[17px] leading-[1.55] text-paper/85">
            It takes five minutes. Photos of your work and certificates are optional, but they help people choose you.
          </p>
          <Link href="/list" className="btn mt-8 bg-paper px-6 text-ink hover:bg-white">
            List my skill <ArrowRight />
          </Link>
        </section>
      </div>
    </>
  );
}
