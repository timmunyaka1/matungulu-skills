"use client";

import Link from "next/link";
import { useState } from "react";
import { Camera, Check, Close, FileIcon } from "./Icons";
import { compressImage, makeThumbnail } from "@/lib/image";
import { normalizeKePhone } from "@/lib/phone";
import { isDemo, PHOTO_BUCKET, supabase, thumbPath } from "@/lib/supabase";
import type { Category, Domain, Ward } from "@/lib/types";

const MAX_SKILLS = 5;
const MAX_PHOTOS = 6;
const MAX_CERTS = 5;

type Photo = { key: string; file: File; preview: string; caption: string };
type Cert = { key: string; name: string; issuer: string; year: string; file: File | null };

const newKey = () => Math.random().toString(36).slice(2);

export function ListingForm({ wards, domains, categories }: { wards: Ward[]; domains: Domain[]; categories: Category[] }) {
  const [skills, setSkills] = useState<number[]>([]);
  const [sameWhatsapp, setSameWhatsapp] = useState(true);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [certs, setCerts] = useState<Cert[]>([]);
  const [status, setStatus] = useState<{ kind: "idle" | "busy" | "error" | "done"; msg?: string }>({ kind: "idle" });

  function toggleSkill(id: number) {
    setSkills((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= MAX_SKILLS ? s : [...s, id]));
  }

  function addPhotos(files: FileList | null) {
    if (!files) return;
    const room = MAX_PHOTOS - photos.length;
    const added = Array.from(files)
      .slice(0, room)
      .map((file) => ({ key: newKey(), file, preview: URL.createObjectURL(file), caption: "" }));
    setPhotos((p) => [...p, ...added]);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) ?? "").trim();

    const phone = normalizeKePhone(get("phone"));
    const whatsapp = sameWhatsapp ? phone : get("whatsapp") ? normalizeKePhone(get("whatsapp")) : null;
    const fail = (msg: string) => {
      setStatus({ kind: "error", msg });
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    if (get("name").length < 2) return fail("Please enter your name.");
    if (!phone) return fail("Please enter a valid Kenyan phone number, e.g. 0712 345 678.");
    if (!sameWhatsapp && get("whatsapp") && !whatsapp) return fail("The WhatsApp number doesn't look right.");
    if (!get("ward_id")) return fail("Please choose your ward.");
    if (skills.length === 0) return fail("Please choose at least one skill.");
    if (certs.some((c) => c.name.trim().length < 2)) return fail("Each certification needs a name, or remove the empty one.");
    if (fd.get("consent") !== "on") return fail("Please tick the box to agree to your contacts being shown.");

    setStatus({ kind: "busy", msg: "Saving…" });
    try {
      const id = crypto.randomUUID();
      const upload = async (file: File, name: string, withThumb = false) => {
        const blob = await compressImage(file);
        const path = `listings/${id}/${name}.${blob.type === "image/webp" ? "webp" : "jpg"}`;
        if (isDemo) return path;
        const { error } = await supabase().storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: blob.type });
        if (error) throw new Error("Photo upload failed: " + error.message);
        if (withThumb) {
          // Small copy for the cards in search results. Optional: cards fall back to the full photo.
          const thumb = await makeThumbnail(file).catch(() => null);
          if (thumb && thumb.type === blob.type) await supabase().storage.from(PHOTO_BUCKET).upload(thumbPath(path), thumb, { contentType: thumb.type });
        }
        return path;
      };

      const photoRows = [];
      for (const [i, p] of photos.entries()) {
        setStatus({ kind: "busy", msg: `Uploading photo ${i + 1} of ${photos.length}…` });
        photoRows.push({ path: await upload(p.file, `work-${i + 1}`, i === 0), caption: p.caption });
      }
      const certRows = [];
      for (const [i, c] of certs.entries()) {
        if (c.file) setStatus({ kind: "busy", msg: `Uploading certificate ${i + 1}…` });
        certRows.push({
          name: c.name,
          issuer: c.issuer,
          year: c.year,
          photo_path: c.file ? await upload(c.file, `cert-${i + 1}`) : null,
        });
      }

      const payload = {
        id,
        name: get("name"),
        business_name: get("business_name"),
        phone,
        whatsapp,
        ward_id: get("ward_id"),
        area: get("area"),
        bio: get("bio"),
        years_experience: get("years_experience"),
        experience_text: get("experience_text"),
        category_ids: skills,
        photos: photoRows,
        certifications: certRows,
        consent: true,
      };

      setStatus({ kind: "busy", msg: "Sending your listing…" });
      if (!isDemo) {
        const { error } = await supabase().rpc("submit_listing", { p: payload });
        if (error) throw new Error(error.message);
      }
      setStatus({ kind: "done" });
      window.scrollTo({ top: 0 });
    } catch (err) {
      fail(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  if (status.kind === "done") {
    return (
      <div className="card mt-6 p-6 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-ink"><Check className="h-7 w-7" /></span>
        <h2 className="mt-4 text-2xl font-medium tracking-[-0.03em]">Asante! Your listing has been sent.</h2>
        <p className="mt-1 text-muted">
          An admin will check it and it will appear on the site soon.
          {isDemo && " (Demo mode: nothing was actually saved.)"}
        </p>
        <Link href="/" className="btn-primary mt-4">
          Back to home
        </Link>
      </div>
    );
  }

  const busy = status.kind === "busy";

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-6" noValidate>
      {status.kind === "error" && <p className="rounded-lg bg-red-50 p-3 font-semibold text-red-800">{status.msg}</p>}

      {/* ---------- About you ---------- */}
      <fieldset className="card space-y-4 p-6">
        <legend className="float-left mb-3 w-full text-[19px] font-medium tracking-[-0.02em]">About you</legend>
        <div>
          <label className="label" htmlFor="name">
            Your name <span className="text-red-700">*</span>
          </label>
          <input id="name" name="name" required maxLength={80} className="field" autoComplete="name" />
        </div>
        <div>
          <label className="label" htmlFor="business_name">
            Business name
          </label>
          <input id="business_name" name="business_name" maxLength={80} className="field" placeholder="e.g. Mutua Welding Works" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="phone">
              Phone number <span className="text-red-700">*</span>
            </label>
            <input id="phone" name="phone" type="tel" required inputMode="tel" className="field" placeholder="0712 345 678" autoComplete="tel" />
          </div>
          <div>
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
          <div>
            <label className="label" htmlFor="ward_id">
              Ward <span className="text-red-700">*</span>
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
          <div>
            <label className="label" htmlFor="area">
              Village / market centre
            </label>
            <input id="area" name="area" maxLength={80} className="field" />
          </div>
        </div>
      </fieldset>

      {/* ---------- Skills ---------- */}
      <fieldset className="card p-6">
        <legend className="float-left mb-3 w-full text-[19px] font-medium tracking-[-0.02em]">
          Your skills <span className="text-red-700">*</span>
        </legend>
        <p className="mb-3 text-sm text-muted">
          Choose up to {MAX_SKILLS}. Selected: {skills.length}/{MAX_SKILLS}
        </p>
        <div className="space-y-4">
          {domains.map((d) => (
            <div key={d.id}>
              <p className="mb-1.5 text-sm font-semibold text-ink/80">
                {d.name}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {categories
                  .filter((c) => c.domain_id === d.id)
                  .map((c) => {
                    const on = skills.includes(c.id);
                    return (
                      <button
                        type="button"
                        key={c.id}
                        onClick={() => toggleSkill(c.id)}
                        aria-pressed={on}
                        disabled={!on && skills.length >= MAX_SKILLS}
                        className={`rounded-full border px-3 py-1.5 text-sm transition-colors disabled:opacity-40 ${
                          on ? "border-ink bg-ink text-paper" : "border-ink/15 bg-white hover:border-ink/45"
                        }`}
                      >
                        {on && <Check className="mr-1 inline h-3.5 w-3.5" />}
                        {c.name}
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <label className="label" htmlFor="bio">
            Describe your services
          </label>
          <textarea id="bio" name="bio" rows={3} maxLength={600} className="field" placeholder="What you do, where you can travel to, when you are available…" />
        </div>
      </fieldset>

      {/* ---------- Experience (optional) ---------- */}
      <fieldset className="card space-y-4 p-6">
        <legend className="float-left mb-3 w-full text-[19px] font-medium tracking-[-0.02em]">
          Experience <span className="text-sm font-normal text-muted">(optional)</span>
        </legend>
        <div className="sm:w-48">
          <label className="label" htmlFor="years_experience">
            Years of experience
          </label>
          <input id="years_experience" name="years_experience" type="number" min={0} max={60} inputMode="numeric" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="experience_text">
            Training and past work
          </label>
          <textarea
            id="experience_text"
            name="experience_text"
            rows={3}
            maxLength={1000}
            className="field"
            placeholder="e.g. Trained at a polytechnic, worked 5 years at a workshop in Tala…"
          />
        </div>
      </fieldset>

      {/* ---------- Work photos (optional) ---------- */}
      <fieldset className="card p-6">
        <legend className="float-left mb-3 w-full text-[19px] font-medium tracking-[-0.02em]">
          Photos of your work <span className="text-sm font-normal text-muted">(optional, up to {MAX_PHOTOS})</span>
        </legend>
        <p className="clear-both mb-3 text-sm text-muted">Photos help people trust you. They are made smaller automatically to save data.</p>
        {photos.length > 0 && (
          <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((p) => (
              <div key={p.key} className="space-y-1">
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.preview} alt="" className="aspect-[4/3] w-full rounded-lg object-cover" />
                  <button
                    type="button"
                    onClick={() => (URL.revokeObjectURL(p.preview), setPhotos((all) => all.filter((x) => x.key !== p.key)))}
                    className="absolute top-1.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-ink/80 text-white"
                    aria-label="Remove photo"
                  >
                    <Close className="h-3.5 w-3.5" />
                  </button>
                </div>
                <input
                  value={p.caption}
                  maxLength={120}
                  onChange={(e) => setPhotos((all) => all.map((x) => (x.key === p.key ? { ...x, caption: e.target.value } : x)))}
                  className="field py-1.5 text-sm"
                  placeholder="Caption (optional)"
                  aria-label="Photo caption"
                />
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

      {/* ---------- Certifications (optional) ---------- */}
      <fieldset className="card p-6">
        <legend className="float-left mb-3 w-full text-[19px] font-medium tracking-[-0.02em]">
          Certificates <span className="text-sm font-normal text-muted">(optional)</span>
        </legend>
        <p className="mb-3 text-sm text-muted">
          NITA, TVET, polytechnic or any other training. Add a photo of the certificate if you can — an admin can then mark it as checked.
        </p>
        <div className="space-y-3">
          {certs.map((c, i) => {
            const set = (patch: Partial<Cert>) => setCerts((all) => all.map((x) => (x.key === c.key ? { ...x, ...patch } : x)));
            return (
              <div key={c.key} className="rounded-lg border border-ink/10 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-semibold">Certificate {i + 1}</p>
                  <button type="button" onClick={() => setCerts((all) => all.filter((x) => x.key !== c.key))} className="text-sm text-red-700 underline">
                    Remove
                  </button>
                </div>
                <div className="grid gap-2 sm:grid-cols-[2fr_2fr_1fr]">
                  <input value={c.name} onChange={(e) => set({ name: e.target.value })} maxLength={120} className="field" placeholder="Certificate name" aria-label="Certificate name" />
                  <input value={c.issuer} onChange={(e) => set({ issuer: e.target.value })} maxLength={120} className="field" placeholder="Issued by" aria-label="Issued by" />
                  <input value={c.year} onChange={(e) => set({ year: e.target.value.replace(/\D/g, "").slice(0, 4) })} inputMode="numeric" className="field" placeholder="Year" aria-label="Year" />
                </div>
                <label className="mt-2 flex items-center gap-2 text-sm">
                  <span className="btn-outline cursor-pointer py-1.5 text-sm">
                    <FileIcon /> {c.file ? "Change photo" : "Add photo of certificate"}
                    <input type="file" accept="image/*" className="sr-only" onChange={(e) => set({ file: e.target.files?.[0] ?? null })} />
                  </span>
                  {c.file && <span className="truncate text-muted">{c.file.name}</span>}
                </label>
              </div>
            );
          })}
        </div>
        {certs.length < MAX_CERTS && (
          <button
            type="button"
            onClick={() => setCerts((all) => [...all, { key: newKey(), name: "", issuer: "", year: "", file: null }])}
            className="btn-outline mt-3"
          >
            + Add a certificate
          </button>
        )}
      </fieldset>

      {/* ---------- Consent ---------- */}
      <div className="card p-6">
        <label className="flex items-start gap-3">
          <input type="checkbox" name="consent" required className="mt-1 h-5 w-5 shrink-0" />
          <span className="text-sm">
            I agree that my name, phone number, WhatsApp, ward and the details above will be shown publicly on this site so people can contact me. I can ask
            for my listing to be removed at any time. <span className="text-red-700">*</span>
          </span>
        </label>
      </div>

      <button className="btn-primary w-full py-3 text-lg" disabled={busy}>
        {busy ? status.msg : "Send my listing"}
      </button>
    </form>
  );
}
