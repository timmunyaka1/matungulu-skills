"use client";

import { useState } from "react";
import { isDemo, supabase } from "@/lib/supabase";

const reasons = [
  ["wrong_number", "Wrong or dead phone number"],
  ["fake", "Fake listing / not a real person"],
  ["bad_service", "Bad service or cheated me"],
  ["inappropriate", "Inappropriate content"],
  ["other", "Something else"],
] as const;

export function ReportButton({ providerId, productId }: { providerId: string; productId?: string }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setState("sending");
    if (isDemo) return setState("done");
    const { error } = await supabase()
      .from("reports")
      .insert({ provider_id: providerId, ...(productId ? { product_id: productId } : {}), reason: fd.get("reason"), details: String(fd.get("details") || "").slice(0, 500) || null });
    setState(error ? "error" : "done");
  }

  if (state === "done") return <p className="text-ink">Thank you. An admin will look into it.</p>;
  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="underline hover:text-red-700">
        Report this listing
      </button>
    );

  return (
    <form onSubmit={submit} className="card w-full space-y-2 p-4 text-ink">
      <p className="font-semibold">What is wrong with this listing?</p>
      <select name="reason" required className="field" defaultValue="">
        <option value="" disabled>
          Choose a reason
        </option>
        {reasons.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      <textarea name="details" maxLength={500} rows={2} className="field" placeholder="More details (optional)" />
      {state === "error" && <p className="text-red-700">Could not send. Please try again.</p>}
      <div className="flex gap-2">
        <button className="btn-primary" disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : "Send report"}
        </button>
        <button type="button" className="btn-outline" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}
