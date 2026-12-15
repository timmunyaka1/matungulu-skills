import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badges } from "@/components/Badges";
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
    <article className="mx-auto max-w-3xl space-y-5">
      <header className="card p-5">
        <h1 className="text-2xl font-bold">{p.business_name ?? p.name}</h1>
        {p.business_name && <p className="text-stone-600">{p.name}</p>}
        <p className="mt-1 font-semibold text-brand-700">{p.category_names.join(" · ")}</p>
        <p className="text-stone-600">
          📍 {p.area ? `${p.area}, ` : ""}
          {p.ward_name} ward
        </p>
        <div className="mt-2">
          <Badges verified={p.verified} certified={p.certified} available={p.available} />
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <a href={`tel:${p.phone}`} className="btn-primary">
            📞 Call {displayPhone(p.phone)}
          </a>
          {wa && (
            <a href={whatsappLink(wa, greeting)} target="_blank" rel="noopener" className="btn bg-[#25D366] text-white hover:bg-[#1ebe5b]">
              WhatsApp
            </a>
          )}
        </div>
      </header>

      {p.bio && (
        <section className="card p-5">
          <h2 className="mb-1 font-bold">About</h2>
          <p className="whitespace-pre-line text-stone-700">{p.bio}</p>
        </section>
      )}

      {hasExperience && (
        <section className="card p-5">
          <h2 className="mb-1 font-bold">Experience</h2>
          {p.years_experience != null && (
            <p className="font-semibold">
              {p.years_experience} {p.years_experience === 1 ? "year" : "years"} in this work
            </p>
          )}
          {p.experience_text && <p className="mt-1 whitespace-pre-line text-stone-700">{p.experience_text}</p>}
        </section>
      )}

      {p.photos.length > 0 && (
        <section className="card p-5">
          <h2 className="mb-3 font-bold">Past work</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {p.photos.map((ph, i) => (
              <figure key={i}>
                <a href={ph.url} target="_blank" rel="noopener">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ph.url} alt={ph.caption ?? `Work photo ${i + 1}`} loading="lazy" className="aspect-[4/3] w-full rounded-lg object-cover" />
                </a>
                {ph.caption && <figcaption className="mt-1 text-sm text-stone-600">{ph.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </section>
      )}

      {p.certifications.length > 0 && (
        <section className="card p-5">
          <h2 className="mb-2 font-bold">Certifications</h2>
          <ul className="space-y-2">
            {p.certifications.map((c, i) => (
              <li key={i} className="flex items-start justify-between gap-3 border-b border-stone-100 pb-2 last:border-0 last:pb-0">
                <div>
                  <p className="font-semibold">
                    {c.name} {c.admin_checked && <span className="text-sm text-sky-700" title="Checked by an admin">✓ checked</span>}
                  </p>
                  {(c.issuer || c.year) && <p className="text-sm text-stone-600">{[c.issuer, c.year].filter(Boolean).join(", ")}</p>}
                </div>
                {c.photo_url && (
                  <a href={c.photo_url} target="_blank" rel="noopener" className="shrink-0 text-sm text-brand-700 underline">
                    View
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-2 text-sm text-stone-500">
        <p>Agree on price and check the work before paying. {site.name} does not handle payments.</p>
        <ReportButton providerId={p.id} />
      </footer>
    </article>
  );
}
