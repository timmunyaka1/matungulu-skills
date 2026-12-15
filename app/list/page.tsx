import type { Metadata } from "next";
import { ListingForm } from "@/components/ListingForm";
import { getLookups } from "@/lib/data";

export const metadata: Metadata = { title: "List my skill" };
export const revalidate = 300;

export default async function ListPage() {
  const lk = await getLookups();
  return (
    <div className="mx-auto max-w-2xl px-5 pt-6 sm:px-8">
      <h1 className="text-[clamp(34px,5.6vw,60px)] leading-[1] font-medium tracking-[-0.04em]">
        List my skill<span className="serif text-accent">, free.</span>
      </h1>
      <p className="mt-4 text-[17px] leading-[1.55] text-muted">
        Free. Fields marked <span className="text-red-700">*</span> are required; everything else is optional. Your listing appears after an
        admin checks it, usually within a day or two.
      </p>
      <ListingForm wards={lk.wards} domains={lk.domains} categories={lk.categories} />
    </div>
  );
}
