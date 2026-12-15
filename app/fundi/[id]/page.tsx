import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badges } from "@/components/Badges";
import { Phone, Pin, WhatsApp } from "@/components/Icons";
import { ReportButton } from "@/components/ReportButton";
import { getProvider } from "@/lib/data";
import { displayPhone, whatsappLink } from "@/lib/phone";
import { site } from "@/lib/site";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProvider((await params).id);
  if (!p) return { title: "Not found" };
  return { title: `${p.business_name ?? p.name} – ${p.category_names.join(", ")}`, description: p.bio ?? undefined };
}

/**
 * Profile page. Every optional part (about, experience, work photos,
 * certifications) is only rendered when the fundi actually filled it in —
 * no "not provided" text and no empty boxes.
 */
export default async function ProfilePage({ params }: Props) {
  const p = await getProvider((await params).id);
  if (!p) notFound();

  const wa = p.whatsapp ?? null;
  const greeting = `Hello ${p.name.replace(/^Sample:\s*/, "")}, I found you on ${site.name}. `;
  const hasExperience = p.years_experience != null || !!p.experience_text;

  return (
    <article className="mx-auto max-w-3xl space-y-4 px-5 pt-6 sm:px-8">
      <header className="rounded-[20px] bg-ink p-6 text-paper sm:rounded-[28px] sm:p-9">
        <h1 className="text-[clamp(30px,5vw,52px)] leading-[1.02] font-medium tracking-[-0.04em]">{p.business_name ?? p.name}</h1>
        {p.business_name && <p className="serif mt-1 text-[20px] text-paper/70">{p.name}</p>}
        <p className="mt-4 font-medium text-accent-soft">{p.category_names.join(" · ")}</p>
        <p className="mt-1 flex items-center gap-1.5 text-paper/70">
          <Pin /> {p.area ? `${p.area}, ` : ""}
          {p.ward_name} ward
        </p>
        <div className="mt-4">
          <Badges verified={p.verified} certified={p.certified} available={p.available} />
        </div>

        <div className="mt-7 flex flex-col gap-2 sm:flex-row">
          <a href={`tel:${p.phone}`} className="btn-primary">
            <Phone /> Call {displayPhone(p.phone)}
          </a>
          {wa && (
            <a href={whatsappLink(wa, greeting)} target="_blank" rel="noopener" className="btn bg-[#25D366] text-white hover:bg-[#1ebe5b]">
              <WhatsApp /> WhatsApp
            </a>
          )}
        </div>
      </header>

      {p.bio && (
        <section className="card p-6 sm:p-8">
          <h2 className="eyebrow mb-3 text-muted">About</h2>
          <p className="whitespace-pre-line text-ink/80">{p.bio}</p>
        </section>
      )}

      {hasExperience && (
        <section className="card p-6 sm:p-8">
          <h2 className="eyebrow mb-3 text-muted">Experience</h2>
          {p.years_experience != null && (
            <p className="text-[22px] font-medium tracking-[-0.02em]">
              {p.years_experience} {p.years_experience === 1 ? "year" : "years"} in this work
            </p>
          )}
          {p.experience_text && <p className="mt-1 whitespace-pre-line text-ink/80">{p.experience_text}</p>}
        </section>
      )}

      {p.photos.length > 0 && (
        <section className="card p-6 sm:p-8">
          <h2 className="eyebrow mb-4 text-muted">Past work</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {p.photos.map((ph, i) => (
              <figure key={i}>
                <a href={ph.url} target="_blank" rel="noopener">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ph.url} alt={ph.caption ?? `Work photo ${i + 1}`} loading="lazy" className="aspect-[4/3] w-full rounded-2xl object-cover" />
                </a>
                {ph.caption && <figcaption className="mt-1 text-sm text-muted">{ph.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </section>
      )}

      {p.certifications.length > 0 && (
        <section className="card p-6 sm:p-8">
          <h2 className="eyebrow mb-3 text-muted">Certifications</h2>
          <ul className="space-y-2">
            {p.certifications.map((c, i) => (
              <li key={i} className="flex items-start justify-between gap-3 border-b border-ink/10 pb-2 last:border-0 last:pb-0">
                <div>
                  <p className="font-semibold">
                    {c.name} {c.admin_checked && <span className="text-sm text-accent" title="Checked by an admin">✓ checked</span>}
                  </p>
                  {(c.issuer || c.year) && <p className="text-sm text-muted">{[c.issuer, c.year].filter(Boolean).join(", ")}</p>}
                </div>
                {c.photo_url && (
                  <a href={c.photo_url} target="_blank" rel="noopener" className="shrink-0 text-sm text-accent underline">
                    View
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-2 px-1 pt-2 text-sm text-muted">
        <p>Agree on price and check the work before paying. {site.name} does not handle payments.</p>
        <ReportButton providerId={p.id} />
      </footer>
    </article>
  );
}
