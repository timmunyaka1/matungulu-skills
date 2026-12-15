import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "About & privacy" };

export default function About() {
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold">About {site.name}</h1>
      <section className="card space-y-2 p-5 text-stone-700">
        <p>
          {site.name} is a free community directory of skilled people in Matungulu Sub-County: Tala, Matungulu North, Matungulu East, Matungulu West and
          Kyeleni wards.
        </p>
        <p>Nobody pays anything: not to search, not to list. We don&apos;t take commissions and we don&apos;t handle payments. You deal directly with the fundi.</p>
        <p>The project is open source, so anyone can help improve it.</p>
      </section>

      <section className="card space-y-2 p-5 text-stone-700">
        <h2 className="font-bold text-stone-900">What the badges mean</h2>
        <p>
          <strong>✓ Verified</strong>: a ward champion has met this person in person.
        </p>
        <p>
          <strong>🎓 Certified</strong>: an admin has seen a photo of their certificate.
        </p>
        <p>Listings without badges are still checked by an admin before they appear, but always agree on the price and check the work before you pay.</p>
      </section>

      <section className="card space-y-2 p-5 text-stone-700">
        <h2 className="font-bold text-stone-900">Your privacy</h2>
        <p>
          We only publish what a fundi chooses to share and agrees to show, in line with Kenya&apos;s Data Protection Act, 2019. We never ask for ID numbers and we
          never sell or share data.
        </p>
        <p>
          To change or remove your listing, contact the admin team
          {site.adminWhatsapp ? (
            <>
              {" "}
              on{" "}
              <a className="text-brand-700 underline" href={`https://wa.me/${site.adminWhatsapp}?text=${encodeURIComponent("Hello, please remove/update my listing:")}`}>
                WhatsApp
              </a>
            </>
          ) : null}
          . It will be taken down within 48 hours.
        </p>
      </section>

      <Link href="/list" className="btn-primary">
        List my skill
      </Link>
    </div>
  );
}
