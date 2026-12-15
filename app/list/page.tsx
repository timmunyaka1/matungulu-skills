import type { Metadata } from "next";
import { ListingForm } from "@/components/ListingForm";
import { getLookups } from "@/lib/data";

export const metadata: Metadata = { title: "List my skill" };
export const revalidate = 300;

export default async function ListPage() {
  const lk = await getLookups();
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">List my skill</h1>
      <p className="mt-1 text-stone-600">
        Free. Fields marked <span className="text-red-700">*</span> are required; everything else is optional. Your listing appears after an
        admin checks it, usually within a day or two.
      </p>
      <ListingForm wards={lk.wards} domains={lk.domains} categories={lk.categories} />
    </div>
  );
}
