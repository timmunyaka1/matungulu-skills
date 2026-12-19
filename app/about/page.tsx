import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "About & privacy" };

export default function About() {
  return (
    <div className="mx-auto max-w-2xl space-y-4 px-5 pt-6 sm:px-8">
      <h1 className="mb-6 text-[clamp(34px,5.6vw,60px)] leading-[1] font-medium tracking-[-0.04em]">
        About <span className="serif text-accent">{site.name}</span>
      </h1>
      <section className="card space-y-2 p-6 leading-[1.6] text-ink/80 sm:p-8">
        <p>
          {site.name} is a free community directory of skilled people in Matungulu Sub-County: Tala, Matungulu North, Matungulu East, Matungulu West and
          Kyeleni wards.
        </p>
        <p>Nobody pays anything: not to search, not to list. We don&apos;t take commissions and we don&apos;t handle payments. You deal directly with the fundi.</p>
        <p>The project is open source, so anyone can help improve it.</p>
      </section>

      <section className="card space-y-2 p-6 leading-[1.6] text-ink/80 sm:p-8">
        <h2 className="eyebrow mb-3 text-muted">What the badges mean</h2>
        <p>
          <strong>Verified</strong>: a ward champion has met this person in person.
        </p>
        <p>
          <strong>Certified</strong>: an admin has seen a photo of their certificate.
        </p>
        <p>Listings without badges are still checked by an admin before they appear, but always agree on the price and check the work before you pay.</p>
      </section>

      <section className="card space-y-2 p-6 leading-[1.6] text-ink/80 sm:p-8">
        <h2 className="eyebrow mb-3 text-muted">Your privacy</h2>
        <p>
          We only publish what a fundi chooses to share and agrees to show, in line with Kenya&apos;s Data Protection Act, 2019. We never ask for ID numbers and we
          never sell or share data.
        </p>
        <p>
          {site.adminWhatsapp ? (
            <>
              To change or remove your listing, contact the admin team on{" "}
              <a className="text-accent underline" href={`https://wa.me/${site.adminWhatsapp}?text=${encodeURIComponent("Hello, please remove/update my listing:")}`}>
                WhatsApp
              </a>
              . It will be taken down within 48 hours.
            </>
          ) : (
            <>
              To change or remove your listing, open it and tap <strong>Report this listing</strong>, choose &ldquo;Something else&rdquo; and say what to
              change. The admin team reads every report and acts within 48 hours.
            </>
          )}
        </p>
      </section>

      <Link href="/list" className="btn-primary">
        List my skill
      </Link>
    </div>
  );
}
