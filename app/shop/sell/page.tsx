import type { Metadata } from "next";
import { SellForm } from "@/components/SellForm";
import { getLookups, getProductCategories } from "@/lib/data";

export const metadata: Metadata = { title: "Sell something" };
export const revalidate = 300;

export default async function SellPage() {
  const [lk, cats] = await Promise.all([getLookups(), getProductCategories()]);
  return (
    <div className="mx-auto max-w-2xl px-5 pt-6 sm:px-8">
      <h1 className="text-[clamp(34px,5.6vw,60px)] leading-[1] font-medium tracking-[-0.04em]">
        Sell something<span className="serif text-accent">, free.</span>
      </h1>
      <p className="mt-4 text-[17px] leading-[1.55] text-muted">
        No fees and no payments through the site: buyers call or WhatsApp you directly. Fields marked <span className="text-red-700">*</span> are
        required. Your item appears after an admin checks it.
      </p>
      <SellForm wards={lk.wards} categories={cats} />
    </div>
  );
}
