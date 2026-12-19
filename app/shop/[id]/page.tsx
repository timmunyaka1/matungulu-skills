import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Phone, Pin, WhatsApp } from "@/components/Icons";
import { ReportButton } from "@/components/ReportButton";
import { getProduct } from "@/lib/data";
import { ksh } from "@/lib/money";
import { displayPhone, whatsappLink } from "@/lib/phone";
import { site } from "@/lib/site";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const x = await getProduct((await params).id);
  if (!x) return { title: "Not found" };
  const title = `${x.title} – ${ksh(x.price_kes)}`;
  const description = x.description ?? `For sale in ${x.ward_name}. Call or WhatsApp the seller.`;
  return {
    title,
    description,
    // Shared on WhatsApp, the link shows the item's photo and price.
    openGraph: { type: "website", siteName: site.name, title, description, images: x.photos.slice(0, 1) },
  };
}

export default async function ProductPage({ params }: Props) {
  const x = await getProduct((await params).id);
  if (!x) notFound();
  const sold = x.status === "sold";
  const greeting = `Hello ${x.seller_name.replace(/^Sample:\s*/, "")}, I saw "${x.title.replace(/^Sample:\s*/, "")}" (${ksh(x.price_kes)}) on ${site.name}. Is it still available?`;

  return (
    <article className="mx-auto max-w-5xl px-5 pt-6 sm:px-8">
      <Link href={`/shop?category=${x.category_slug}`} className="link-grow text-sm text-muted hover:text-ink">
        ← {x.category_name}
      </Link>
      <div className="mt-3 grid gap-6 md:grid-cols-[1.25fr_1fr]">
        <div className="space-y-3">
          {x.photos.map((src, i) => (
            <a key={i} href={src} target="_blank" rel="noopener" className="block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={i === 0 ? x.title : `${x.title}, photo ${i + 1}`}
                loading={i === 0 ? "eager" : "lazy"}
                className={`w-full rounded-[20px] bg-white object-cover ${sold ? "opacity-60 grayscale" : ""}`}
              />
            </a>
          ))}
        </div>

        <div className="space-y-4 md:sticky md:top-6 md:self-start">
          <div className="card p-6">
            {sold && <span className="mb-3 inline-block rounded-full bg-ink px-3 py-1 text-xs font-semibold tracking-wide text-paper">SOLD</span>}
            <h1 className="text-[clamp(24px,3.2vw,34px)] leading-[1.1] font-medium tracking-[-0.03em]">{x.title}</h1>
            <p className="mt-3 text-[30px] font-semibold tracking-[-0.03em]">
              {ksh(x.price_kes)}
              {x.negotiable && <span className="ml-2 text-sm font-normal text-muted">negotiable</span>}
            </p>
            <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted">
              {x.condition && <span>{x.condition === "new" ? "New" : "Used"}</span>}
              <span className="inline-flex items-center gap-1">
                <Pin className="h-3.5 w-3.5" /> {x.area ? `${x.area}, ` : ""}
                {x.ward_name}
              </span>
            </p>
            {x.description && <p className="mt-4 whitespace-pre-line border-t border-ink/10 pt-4 text-ink/80">{x.description}</p>}
          </div>

          <div className="card p-6">
            <p className="eyebrow text-muted">Seller</p>
            <p className="mt-1 text-[19px] font-semibold tracking-[-0.02em]">{x.seller_name}</p>
            {sold ? (
              <p className="mt-3 text-muted">This item has been sold.</p>
            ) : (
              <div className="mt-4 flex flex-col gap-2">
                <a href={`tel:${x.seller_phone}`} className="btn-primary">
                  <Phone /> Call {displayPhone(x.seller_phone)}
                </a>
                {x.seller_whatsapp && (
                  <a href={whatsappLink(x.seller_whatsapp, greeting)} target="_blank" rel="noopener" className="btn bg-[#25D366] text-white hover:bg-[#1ebe5b]">
                    <WhatsApp /> WhatsApp the seller
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-sun p-5 text-sm">
            <p className="font-semibold">Buy safely</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-ink/80">
              <li>Meet in a public place, like the market.</li>
              <li>Check the item before you pay.</li>
              <li>Never send M-Pesa before you have seen the item.</li>
            </ul>
          </div>

          <div className="px-1 text-sm text-muted">
            <ReportButton providerId={x.seller_id} productId={x.id} />
          </div>
        </div>
      </div>
    </article>
  );
}
