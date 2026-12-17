import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RouteChip } from "@/components/BodaCard";
import { Phone, Pin, Shield, WhatsApp } from "@/components/Icons";
import { ReportButton } from "@/components/ReportButton";
import { getBoda } from "@/lib/data";
import { displayPhone, whatsappLink } from "@/lib/phone";
import { site } from "@/lib/site";

type Props = { params: Promise<{ id: string }> };

const HOURS = { day: "Daytime", night: "Night", both: "Day and night" } as const;
const SERVICES = { passengers: "Passengers", parcels: "Parcels", errands: "Errands" } as const;

/** KMDA123B -> KMDA 123B, the way plates are painted. */
function prettyPlate(p: string) {
  const m = p.match(/^([A-Z]+)(\d+)([A-Z]?)$/);
  return m ? `${m[1]} ${m[2]}${m[3]}` : p;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await getBoda((await params).id);
  if (!r) return { title: "Not found" };
  return { title: `${r.name} – boda boda, ${r.base_stage}`, description: r.routes.map((x) => `${x.from} to ${x.to}`).join(", ") };
}

export default async function BodaProfile({ params }: Props) {
  const r = await getBoda((await params).id);
  if (!r) notFound();

  const greeting = `Hello ${r.name.replace(/^Sample:\s*/, "")}, I found you on ${site.name}. I need a ride `;
  const facts = [
    r.hours && { k: "Works", v: HOURS[r.hours] },
    r.services.length > 0 && { k: "Carries", v: r.services.map((s) => SERVICES[s]).join(", ") },
    { k: "Spare helmet", v: r.passenger_helmet ? "Yes, for passengers" : "No, bring your own" },
  ].filter(Boolean) as { k: string; v: string }[];

  return (
    <article className="mx-auto max-w-3xl space-y-4 px-5 pt-6 sm:px-8">
      <header className="rounded-[20px] bg-ink p-6 text-paper sm:rounded-[28px] sm:p-9">
        <p className="eyebrow mb-3 text-paper/55">Boda boda rider</p>
        <h1 className="text-[clamp(30px,5vw,52px)] leading-[1.02] font-medium tracking-[-0.04em]">{r.name}</h1>
        <p className="mt-3 flex items-center gap-1.5 text-paper/75">
          <Pin /> {r.base_stage}, {r.ward_name} ward
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-medium">
          {r.verified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-2.5 py-1 text-ink" title="ID, bike and plate checked in person">
              <Shield className="h-3.5 w-3.5" /> Verified rider
            </span>
          )}
          {!r.available && <span className="rounded-full border border-paper/25 px-2.5 py-1 text-paper/70">Off duty for now</span>}
          <span className="rounded-md border-2 border-paper/80 bg-[#f4d03f] px-2 py-0.5 font-mono text-[13px] font-bold tracking-wider text-ink" title="Number plate">
            {prettyPlate(r.plate)}
          </span>
        </div>

        <div className="mt-7 flex flex-col gap-2 sm:flex-row">
          <a href={`tel:${r.phone}`} className="btn-primary">
            <Phone /> Call {displayPhone(r.phone)}
          </a>
          {r.whatsapp && (
            <a href={whatsappLink(r.whatsapp, greeting)} target="_blank" rel="noopener" className="btn bg-[#25D366] text-white hover:bg-[#1ebe5b]">
              <WhatsApp /> WhatsApp
            </a>
          )}
        </div>
      </header>

      <section className="card p-6 sm:p-8">
        <h2 className="eyebrow mb-4 text-muted">Routes</h2>
        <ul className="divide-y divide-ink/10">
          {r.routes.map((x, i) => (
            <li key={i} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
              <RouteChip from={x.from} to={x.to} fare={null} />
              {x.fare != null && <span className="shrink-0 text-sm text-muted">usually KSh {x.fare}</span>}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted">Other places on request. Agree the fare before you ride.</p>
      </section>

      <section className="card p-6 sm:p-8">
        <h2 className="eyebrow mb-3 text-muted">Details</h2>
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[10rem_1fr]">
          {facts.map((f) => (
            <div key={f.k} className="contents">
              <dt className="text-sm text-muted">{f.k}</dt>
              <dd className="mb-2 sm:mb-0">{f.v}</dd>
            </div>
          ))}
        </dl>
        {r.bio && <p className="mt-4 whitespace-pre-line border-t border-ink/10 pt-4 text-ink/80">{r.bio}</p>}
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-2 px-1 pt-2 text-sm text-muted">
        <p>Check the plate matches before you get on, and wear a helmet. {site.name} does not handle payments.</p>
        <ReportButton providerId={r.id} />
      </footer>
    </article>
  );
}
