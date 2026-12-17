import type { Metadata } from "next";
import { ManageItem } from "@/components/ManageItem";

export const metadata: Metadata = { title: "Manage my item", robots: { index: false, follow: false } };

export default function ManagePage() {
  return (
    <div className="mx-auto max-w-xl px-5 pt-6 sm:px-8">
      <h1 className="text-[clamp(30px,5vw,48px)] leading-[1.02] font-medium tracking-[-0.04em]">
        Manage my item<span className="serif text-accent">.</span>
      </h1>
      <ManageItem />
    </div>
  );
}
