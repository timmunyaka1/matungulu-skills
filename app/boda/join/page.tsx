import type { Metadata } from "next";
import { BodaForm } from "@/components/BodaForm";
import { getLookups } from "@/lib/data";

export const metadata: Metadata = { title: "Join as a boda rider" };
export const revalidate = 300;

export default async function BodaJoinPage() {
  const lk = await getLookups();
  return (
    <div className="mx-auto max-w-2xl px-5 pt-6 sm:px-8">
      <h1 className="text-[clamp(34px,5.6vw,60px)] leading-[1] font-medium tracking-[-0.04em]">
        Boda rider? <span className="serif text-accent">Get found, free.</span>
      </h1>
      <p className="mt-4 text-[17px] leading-[1.55] text-muted">
        List your stage and the routes you ride. Fields marked <span className="text-red-700">*</span> are required. You will be met in person to
        check your ID and bike before your listing appears.
      </p>
      <BodaForm wards={lk.wards} />
    </div>
  );
}
