"use client";

import Link from "next/link";
import { useState } from "react";
import { Camera, Check, Close, WhatsApp } from "./Icons";
import { compressImage, makeThumbnail } from "@/lib/image";
import { normalizeKePhone, whatsappLink } from "@/lib/phone";
import { isDemo, PHOTO_BUCKET, supabase, thumbPath } from "@/lib/supabase";
import type { ProductCategory, Ward } from "@/lib/types";

const MAX_PHOTOS = 4;
type Photo = { key: string; file: File; preview: string };
const newKey = () => Math.random().toString(36).slice(2);

export function SellForm({ wards, categories }: { wards: Ward[]; categories: ProductCategory[] }) {
  const [sameWhatsapp, setSameWhatsapp] = useState(true);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [status, setStatus] = useState<{ kind: "idle" | "busy" | "error"; msg?: string }>({ kind: "idle" });
  const [done, setDone] = useState<{ link: string; whatsapp: string | null } | null>(null);
  const [copied, setCopied] = useState(false);

  function addPhotos(files: FileList | null) {
    if (!files) return;
    const added = Array.from(files)
      .slice(0, MAX_PHOTOS - photos.length)
      .map((file) => ({ key: newKey(), file, preview: URL.createObjectURL(file) }));
    setPhotos((p) => [...p, ...added]);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) ?? "").trim();
    const fail = (msg: string) => {
      setStatus({ kind: "error", msg });
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const phone = normalizeKePhone(get("phone"));
    const whatsapp = sameWhatsapp ? phone : get("whatsapp") ? normalizeKePhone(get("whatsapp")) : null;
    const price = get("price_kes").replace(/\D/g, "");

    if (get("title").length < 3) return fail("Please say what you are selling.");
    if (!get("category_id")) return fail("Please choose a category.");
    if (!price) return fail("Please enter a price in shillings.");
    if (photos.length === 0) return fail("Please add at least one photo of the item.");
    if (get("name").length < 2) return fail("Please enter your name.");
    if (!phone) return fail("Please enter a valid Kenyan phone number, e.g. 0712 345 678.");
    if (!sameWhatsapp && get("whatsapp") && !whatsapp) return fail("The WhatsApp number doesn't look right.");
    if (!get("ward_id")) return fail("Please choose your ward.");
    if (fd.get("consent") !== "on") return fail("Please tick the box to agree to your details being shown.");

    try {
      const id = crypto.randomUUID();
      const paths: string[] = [];
      for (const [i, p] of photos.entries()) {
        setStatus({ kind: "busy", msg: `Uploading photo ${i + 1} of ${photos.length}…` });
        const blob = await compressImage(p.file);
        const path = `products/${id}/photo-${i + 1}.${blob.type === "image/webp" ? "webp" : "jpg"}`;
        if (!isDemo) {
          const { error } = await supabase().storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: blob.type });
          if (error) throw new Error("Photo upload failed: " + error.message);
          // Small copy of the cover photo for the shop grid. Optional: cards fall back to the full photo.
          const thumb = i === 0 ? await makeThumbnail(p.file).catch(() => null) : null;
          if (thumb && thumb.type === blob.type) await supabase().storage.from(PHOTO_BUCKET).upload(thumbPath(path), thumb, { contentType: thumb.type });
        }
        paths.push(path);
      }

      setStatus({ kind: "busy", msg: "Sending your item…" });
      let token = "demo-link-nothing-was-saved";
      if (!isDemo) {
        const { data, error } = await supabase().rpc("submit_product", {
          p: {
            id,
            title: get("title"),
            category_id: get("category_id"),
            price_kes: price,
            negotiable: fd.get("negotiable") === "on",
            condition: get("condition"),
            description: get("description"),
            photos: paths,
            name: get("name"),
            phone,
            whatsapp,
            ward_id: get("ward_id"),
            area: get("area"),
            consent: true,
          },
        });
        if (error) throw new Error(error.message);
        token = (data as { token: string }).token;
      }
      setDone({ link: `${window.location.origin}/shop/manage#${token}`, whatsapp });
      window.scrollTo({ top: 0 });
    } catch (err) {
      fail(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  if (done) {
    const note = `My Matungulu Skills item link (keep it private). Use it to mark the item sold or remove it: ${done.link}`;
    return (
      <div className="card mt-6 space-y-4 p-6">
        <div className="text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-ink">
            <Check className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-2xl font-medium tracking-[-0.03em]">Asante! Your item has been sent.</h2>
          <p className="mt-1 text-muted">
            An admin will check it and it will appear in the shop soon.
            {isDemo && " (Demo mode: nothing was actually saved.)"}
          </p>
        </div>
        <div className="rounded-2xl bg-sun p-4">
          <p className="font-semibold">Save your private link</p>
          <p className="mt-1 text-sm text-ink/75">
            Use it to mark the item as sold, keep it up for longer, or remove it. Anyone with this link can change your item, so don&apos;t share it.
          </p>
          <p className="mt-3 break-all rounded-lg bg-white p-3 font-mono text-[13px]">{done.link}</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            {done.whatsapp && (
              <a href={whatsappLink(done.whatsapp, note)} target="_blank" rel="noopener" className="btn bg-[#25D366] text-white hover:bg-[#1ebe5b]">
                <WhatsApp /> Send it to my WhatsApp
              </a>
            )}
            <button
              type="button"
              className="btn-outline"
              onClick={() => navigator.clipboard?.writeText(done.link).then(() => setCopied(true))}
            >
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
        </div>
        <Link href="/shop" className="btn-primary w-full">
          Back to the shop
        </Link>
      </div>
    );
  }

  const busy = status.kind === "busy";
  const legend = "float-left mb-3 w-full text-[19px] font-medium tracking-[-0.02em]";
  const req = <span className="text-red-700">*</span>;

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-6" noValidate>
      {status.kind === "error" && <p className="rounded-lg bg-red-50 p-3 font-semibold text-red-800">{status.msg}</p>}

      <fieldset className="card min-w-0 p-6">
        <legend className={legend}>The item</legend>
        <div className="clear-both space-y-4">
          <div>
            <label className="label" htmlFor="title">
              What are you selling? {req}
            </label>
            <input id="title" name="title" required maxLength={100} className="field" placeholder="e.g. Black school shoes, size 38" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="label" htmlFor="category_id">
                Category {req}
              </label>
              <select id="category_id" name="category_id" required className="field" defaultValue="">
                <option value="" disabled>
                  Choose a category
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-0">
              <label className="label" htmlFor="condition">
                Condition
              </label>
              <select id="condition" name="condition" className="field" defaultValue="">
                <option value="">Not applicable</option>
                <option value="new">New</option>
                <option value="used">Used</option>
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
            <div className="min-w-0">
              <label className="label" htmlFor="price_kes">
                Price in KSh {req}
              </label>
              <input id="price_kes" name="price_kes" required inputMode="numeric" maxLength={9} className="field" placeholder="e.g. 1200" />
            </div>
            <label className="flex items-center gap-2 pb-3 text-sm">
              <input type="checkbox" name="negotiable" className="h-4 w-4" /> Price can be negotiated
            </label>
          </div>
          <div>
            <label className="label" htmlFor="description">
              Description
            </label>
            <textarea id="description" name="description" rows={3} maxLength={1000} className="field" placeholder="Size, colour, how old it is, delivery…" />
          </div>
        </div>
      </fieldset>

      <fieldset className="card min-w-0 p-6">
        <legend className={legend}>
          Photos {req} <span className="text-sm font-normal text-muted">(1 to {MAX_PHOTOS})</span>
        </legend>
        <p className="clear-both mb-3 text-sm text-muted">Clear photos sell faster. They are made smaller automatically to save data.</p>
        {photos.length > 0 && (
          <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photos.map((p) => (
              <div key={p.key} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.preview} alt="" className="aspect-square w-full rounded-lg object-cover" />
                <button
                  type="button"
                  onClick={() => (URL.revokeObjectURL(p.preview), setPhotos((all) => all.filter((x) => x.key !== p.key)))}
                  className="absolute top-1.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-ink/80 text-white"
                  aria-label="Remove photo"
                >
                  <Close className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
        {photos.length < MAX_PHOTOS && (
          <label className="btn-outline cursor-pointer">
            <Camera /> Add photos
            <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => (addPhotos(e.target.files), (e.target.value = ""))} />
          </label>
        )}
      </fieldset>

      <fieldset className="card min-w-0 p-6">
        <legend className={legend}>Your contacts</legend>
        <div className="clear-both space-y-4">
          <div>
            <label className="label" htmlFor="name">
              Your name or shop name {req}
            </label>
            <input id="name" name="name" required maxLength={80} className="field" autoComplete="name" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="label" htmlFor="phone">
                Phone number {req}
              </label>
              <input id="phone" name="phone" type="tel" required inputMode="tel" className="field" placeholder="0712 345 678" autoComplete="tel" />
            </div>
            <div className="min-w-0">
              <span className="label">WhatsApp</span>
              <label className="flex items-center gap-2 py-1 text-sm">
                <input type="checkbox" checked={sameWhatsapp} onChange={(e) => setSameWhatsapp(e.target.checked)} className="h-4 w-4" />
                Same as phone number
              </label>
              {!sameWhatsapp && (
                <input name="whatsapp" type="tel" inputMode="tel" className="field mt-1" placeholder="Leave empty if no WhatsApp" aria-label="WhatsApp number" />
              )}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="label" htmlFor="ward_id">
                Ward {req}
              </label>
              <select id="ward_id" name="ward_id" required className="field" defaultValue="">
                <option value="" disabled>
                  Choose your ward
                </option>
                {wards.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-0">
              <label className="label" htmlFor="area">
                Village / market
              </label>
              <input id="area" name="area" maxLength={80} className="field" />
            </div>
          </div>
        </div>
      </fieldset>

      <div className="card p-6">
        <label className="flex items-start gap-3">
          <input type="checkbox" name="consent" required className="mt-1 h-5 w-5 shrink-0" />
          <span className="text-sm">
            I agree that my name, phone number, WhatsApp, ward and this item will be shown publicly so buyers can contact me. The item is mine to
            sell and is legal to sell. It stays up for 60 days unless I renew it. {req}
          </span>
        </label>
      </div>

      <button className="btn-primary w-full py-3 text-lg" disabled={busy}>
        {busy ? status.msg : "Post my item"}
      </button>
    </form>
  );
}
