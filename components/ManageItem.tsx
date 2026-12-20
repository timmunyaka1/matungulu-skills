"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ksh } from "@/lib/money";
import { isDemo, PHOTO_BUCKET, supabase, thumbPath } from "@/lib/supabase";

type Item = { id: string; title: string; price_kes: number; status: "pending" | "active" | "sold" | "expired" | "hidden"; expires_at: string };
type Action = "view" | "sold" | "available" | "renew" | "delete";

const STATUS: Record<Item["status"], string> = {
  pending: "Waiting for an admin to check it",
  active: "For sale, visible in the shop",
  sold: "Marked as sold",
  expired: "Expired, no longer shown",
  hidden: "Hidden by an admin",
};

const DEMO: Item = { id: "demo", title: "Sample: Black school shoes, sizes 32–40", price_kes: 1200, status: "active", expires_at: "2027-02-14T00:00:00Z" };

/**
 * The secret token travels in the URL fragment (#...), which browsers never
 * send to the server, so it doesn't end up in logs.
 */
export function ManageItem() {
  const [token, setToken] = useState<string | null>(null);
  const [item, setItem] = useState<Item | null>(null);
  const [state, setState] = useState<{ kind: "loading" | "ready" | "busy" | "error" | "deleted"; msg?: string }>({ kind: "loading" });

  async function run(action: Action, t = token) {
    if (!t) return;
    if (action === "delete" && !window.confirm("Remove this item from the shop for good?")) return;
    setState({ kind: action === "view" ? "loading" : "busy" });
    if (isDemo) {
      const next: Record<Action, Item["status"]> = { view: "active", sold: "sold", available: "active", renew: item?.status ?? "active", delete: "active" };
      if (action === "delete") return setState({ kind: "deleted" });
      setItem({ ...DEMO, status: next[action] });
      return setState({ kind: "ready" });
    }
    const { data, error } = await supabase().rpc("manage_product", { token: t, action });
    if (error) return setState({ kind: "error", msg: error.message });
    const res = data as { deleted?: boolean; photos?: string[] };
    if (res.deleted) {
      // Free the storage space too. Best effort: the item is already gone.
      if (res.photos?.length) await supabase().storage.from(PHOTO_BUCKET).remove([...res.photos, ...res.photos.map(thumbPath)]);
      return setState({ kind: "deleted" });
    }
    setItem(data as Item);
    setState({ kind: "ready" });
  }

  useEffect(() => {
    const t = window.location.hash.slice(1);
    if (!t) return setState({ kind: "error", msg: "This page needs the private link you got when you posted your item." });
    setToken(t);
    run("view", t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (state.kind === "loading") return <p className="mt-6 text-muted">Loading…</p>;
  if (state.kind === "deleted")
    return (
      <div className="card mt-6 p-6">
        <p className="font-semibold">Your item has been removed.</p>
        <Link href="/shop/sell" className="btn-outline mt-4">
          Post another item
        </Link>
      </div>
    );
  if (!item)
    return (
      <div className="card mt-6 p-6">
        <p className="font-semibold">{state.msg ?? "Something went wrong."}</p>
        <p className="mt-1 text-sm text-muted">Check that you opened the full link. If you lost it, open your item in the shop and use “Report this listing” (choose “Something else”) to ask for it to be removed.</p>
      </div>
    );

  const busy = state.kind === "busy";
  const expires = new Date(item.expires_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="card mt-6 space-y-5 p-6">
      {state.kind === "error" && <p className="rounded-lg bg-red-50 p-3 font-semibold text-red-800">{state.msg}</p>}
      <div>
        <p className="text-[19px] font-semibold tracking-[-0.02em]">{item.title}</p>
        <p className="text-muted">{ksh(item.price_kes)}</p>
      </div>
      <dl className="grid grid-cols-[7rem_1fr] gap-y-1 text-sm">
        <dt className="text-muted">Status</dt>
        <dd className="font-medium">{STATUS[item.status]}</dd>
        {item.status !== "pending" && item.status !== "hidden" && (
          <>
            <dt className="text-muted">{item.status === "expired" ? "Expired on" : "Shown until"}</dt>
            <dd>{expires}</dd>
          </>
        )}
      </dl>
      <div className="flex flex-col gap-2">
        {item.status === "active" && (
          <button className="btn-primary" disabled={busy} onClick={() => run("sold")}>
            Mark as sold
          </button>
        )}
        {item.status === "sold" && (
          <button className="btn-primary" disabled={busy} onClick={() => run("available")}>
            Still available? Put it back on sale
          </button>
        )}
        {(item.status === "active" || item.status === "sold" || item.status === "expired") && (
          <button className="btn-outline" disabled={busy} onClick={() => run("renew")}>
            Keep it up for 60 more days
          </button>
        )}
        {item.status !== "pending" && item.status !== "hidden" && item.status !== "expired" && (
          <Link href={`/shop/${item.id}`} className="btn-outline">
            View in the shop
          </Link>
        )}
        <button className="mt-2 text-sm text-red-700 underline" disabled={busy} onClick={() => run("delete")}>
          Remove this item
        </button>
      </div>
    </div>
  );
}
