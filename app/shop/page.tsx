import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "@/components/Icons";
import { ProductCard } from "@/components/ProductCard";
import { getLookups, getProductCategories, searchProducts } from "@/lib/data";

export const metadata: Metadata = {
  title: "Soko: buy and sell in Matungulu",
  description: "Clothes, shoes, phones, furniture, farm produce and more from sellers in Matungulu Sub-County. Call or WhatsApp the seller.",
};

type Params = { q?: string; category?: string; ward?: string };

export default async function ShopPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const one = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
  const f = { q: one(sp.q), category: one(sp.category), ward: one(sp.ward) };
  const [lk, cats, items] = await Promise.all([getLookups(), getProductCategories(), searchProducts(f)]);
  const cat = cats.find((c) => c.slug === f.category);
  const ward = lk.wards.find((w) => w.slug === f.ward);
  const link = (patch: Partial<Params>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...f, ...patch })) if (v) u.set(k, v);
    const s = u.toString();
    return s ? `/shop?${s}` : "/shop";
  };
  const chip = (on: boolean) =>
    `inline-flex min-h-9 shrink-0 items-center rounded-full border px-3.5 text-sm transition-colors ${on ? "border-ink bg-ink text-paper" : "border-ink/12 bg-white hover:border-ink/45"}`;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-5 pt-6 sm:px-8">
      <section className="rounded-[20px] bg-sun px-6 py-10 sm:rounded-[32px] sm:px-12 sm:py-14">
        <p className="eyebrow mb-4 text-ink/60">Soko · Matungulu</p>
        <h1 className="text-[clamp(34px,6vw,72px)] leading-[1] font-medium tracking-[-0.045em]">
          Buy local. <span className="serif text-accent">Sell free.</span>
        </h1>
        <p className="mt-4 max-w-[34rem] text-[17px] leading-[1.55] text-ink/75">
          Clothes, shoes, phones, furniture and fresh produce from people near you. Call or WhatsApp the seller and see the item before you pay.
        </p>
        <form action="/shop" className="mt-7 w-full max-w-[40rem]">
          {f.category && <input type="hidden" name="category" value={f.category} />}
          <div className="flex items-center rounded-full bg-white p-1.5 pl-5 shadow-[0_12px_30px_rgba(120,60,10,0.14)]">
            <input
              name="q"
              defaultValue={f.q}
              className="min-w-0 flex-1 bg-transparent py-2 text-[16px] text-ink outline-none placeholder:text-muted"
              placeholder="Search, e.g. shoes, sofa, viatu"
              aria-label="Search items"
            />
            <select name="ward" defaultValue={f.ward ?? ""} className="hidden border-l border-ink/10 bg-transparent px-3 py-2 text-sm text-ink outline-none sm:block" aria-label="Ward">
              <option value="">All wards</option>
              {lk.wards.map((w) => (
                <option key={w.id} value={w.slug}>
                  {w.name}
                </option>
              ))}
            </select>
            <button className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-ink" aria-label="Search">
              <ArrowRight />
            </button>
          </div>
        </form>
      </section>

      <nav aria-label="Categories" className="-mx-5 flex gap-1.5 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Link href={link({ category: undefined })} className={chip(!cat)}>
          Everything
        </Link>
        {cats.map((c) => (
          <Link key={c.id} href={link({ category: c.slug })} className={chip(c.id === cat?.id)}>
            {c.name}
          </Link>
        ))}
      </nav>

      <div className="flex flex-wrap items-end justify-between gap-3 px-1">
        <div>
          <h2 className="text-[clamp(24px,3.4vw,36px)] leading-[1.05] font-medium tracking-[-0.035em]">
            {f.q ? `“${f.q}”` : (cat?.name ?? "Everything for sale")}
            {ward && <span className="serif text-muted"> in {ward.name}</span>}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {items.length} {items.length === 1 ? "item" : "items"}
            {(f.q || f.category || f.ward) && (
              <>
                {" · "}
                <Link href="/shop" className="text-brand-700 hover:underline">
                  Clear
                </Link>
              </>
            )}
          </p>
        </div>
        <Link href="/shop/sell" className="btn-ink min-h-10 px-4 py-2 text-sm">
          Sell something
        </Link>
      </div>

      {items.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {items.map((x) => (
            <ProductCard key={x.id} x={x} />
          ))}
        </div>
      ) : (
        <div className="card p-8 text-center">
          <p className="font-semibold">Nothing here yet.</p>
          <p className="mt-1 text-muted">Try other words or another category. Selling something? Posting is free.</p>
          <Link href="/shop/sell" className="btn-outline mt-4">
            Sell something
          </Link>
        </div>
      )}

      <p className="px-1 text-sm text-muted">
        Stay safe: meet in a public place, check the item before paying, and never send money to someone you have not met.
      </p>
    </div>
  );
}
