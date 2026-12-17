"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Close } from "./Icons";
import { normalizeKePhone } from "@/lib/phone";
import { isDemo, supabase } from "@/lib/supabase";
import type { BodaService, Ward } from "@/lib/types";

const MAX_ROUTES = 8;
const SERVICES: { id: BodaService; label: string }[] = [
  { id: "passengers", label: "Passengers" },
  { id: "parcels", label: "Parcels" },
  { id: "errands", label: "Errands / shopping" },
];

type RouteRow = { key: string; from: string; to: string; fare: string };
const newKey = () => Math.random().toString(36).slice(2);
const emptyRoute = (): RouteRow => ({ key: newKey(), from: "", to: "", fare: "" });

/** KMDA123B style plates; spaces and dashes are ignored. */
const cleanPlate = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

export function BodaForm({ wards }: { wards: Ward[] }) {
  const [sameWhatsapp, setSameWhatsapp] = useState(true);
  const [services, setServices] = useState<BodaService[]>(["passengers"]);
  const [routes, setRoutes] = useState<RouteRow[]>([emptyRoute()]);
  const [status, setStatus] = useState<{ kind: "idle" | "busy" | "error" | "done"; msg?: string }>({ kind: "idle" });

  const setRoute = (key: string, patch: Partial<RouteRow>) => setRoutes((all) => all.map((r) => (r.key === key ? { ...r, ...patch } : r)));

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
    const plate = cleanPlate(get("plate"));
    const filled = routes.filter((r) => r.from.trim() || r.to.trim());

    if (get("name").length < 2) return fail("Please enter your name.");
    if (!phone) return fail("Please enter a valid Kenyan phone number, e.g. 0712 345 678.");
    if (!sameWhatsapp && get("whatsapp") && !whatsapp) return fail("The WhatsApp number doesn't look right.");
    if (!get("ward_id")) return fail("Please choose your ward.");
    if (get("base_stage").length < 2) return fail("Please enter the stage where you usually wait.");
    if (!/^[A-Z0-9]{5,10}$/.test(plate)) return fail("Please enter your number plate, e.g. KMDA 123B.");
    if (services.length === 0) return fail("Please choose at least one thing you carry.");
    if (filled.length === 0) return fail("Please add at least one route.");
    if (filled.some((r) => r.from.trim().length < 2 || r.to.trim().length < 2)) return fail("Each route needs a 'from' and a 'to' place.");
    if (filled.some((r) => r.fare && (Number(r.fare) < 10 || Number(r.fare) > 5000))) return fail("Fares should be between KSh 10 and 5,000.");
    if (fd.get("consent") !== "on") return fail("Please tick the box to agree to your details being shown.");

    setStatus({ kind: "busy", msg: "Sending…" });
    try {
      const payload = {
        id: crypto.randomUUID(),
        name: get("name"),
        phone,
        whatsapp,
        ward_id: get("ward_id"),
        area: get("area"),
        bio: get("bio"),
        base_stage: get("base_stage"),
        hours: get("hours"),
        services,
        plate,
        passenger_helmet: fd.get("passenger_helmet") === "on",
        routes: filled.map((r) => ({ from: r.from.trim(), to: r.to.trim(), fare: r.fare })),
        consent: true,
      };
      if (!isDemo) {
        const { error } = await supabase().rpc("submit_boda", { p: payload });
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
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-ink">
          <Check className="h-7 w-7" />
        </span>
        <h2 className="mt-4 text-2xl font-medium tracking-[-0.03em]">Asante! Your details have been sent.</h2>
        <p className="mt-1 text-muted">
          Someone from Matungulu Skills will call you to meet at your stage. Bring your ID and your bike. Once you are verified, your routes
          appear on the site.
          {isDemo && " (Demo mode: nothing was actually saved.)"}
        </p>
        <Link href="/boda" className="btn-primary mt-4">
          See boda riders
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

      <fieldset className="card min-w-0 space-y-4 p-6">
        <legend className={legend}>About you</legend>
        <div>
          <label className="label" htmlFor="name">
            Your name {req}
          </label>
          <input id="name" name="name" required maxLength={80} className="field" autoComplete="name" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="phone">
              Phone number {req}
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
          <div>
            <label className="label" htmlFor="area">
              Village / market centre
            </label>
            <input id="area" name="area" maxLength={80} className="field" />
          </div>
        </div>
      </fieldset>

      <fieldset className="card min-w-0 space-y-4 p-6">
        <legend className={legend}>Your bike</legend>
        <div className="clear-both grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="base_stage">
              Stage where you wait {req}
            </label>
            <input id="base_stage" name="base_stage" required maxLength={80} className="field" placeholder="e.g. Tala Market stage" />
          </div>
          <div>
            <label className="label" htmlFor="plate">
              Number plate {req}
            </label>
            <input id="plate" name="plate" required maxLength={14} className="field uppercase" placeholder="KMDA 123B" autoCapitalize="characters" />
            <p className="mt-1 text-xs text-muted">Shown on your profile so passengers can check they have the right bike.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="hours">
              When you work
            </label>
            <select id="hours" name="hours" className="field" defaultValue="day">
              <option value="day">Daytime</option>
              <option value="night">Night</option>
              <option value="both">Day and night</option>
            </select>
          </div>
          <div>
            <span className="label">You carry {req}</span>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {SERVICES.map((s) => {
                const on = services.includes(s.id);
                return (
                  <button
                    type="button"
                    key={s.id}
                    aria-pressed={on}
                    onClick={() => setServices((all) => (on ? all.filter((x) => x !== s.id) : [...all, s.id]))}
                    className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${on ? "border-ink bg-ink text-paper" : "border-ink/15 bg-white hover:border-ink/45"}`}
                  >
                    {on && <Check className="mr-1 inline h-3.5 w-3.5" />}
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="passenger_helmet" className="h-4 w-4" />I carry a spare helmet for passengers
        </label>
      </fieldset>

      <fieldset className="card min-w-0 p-6">
        <legend className={legend}>
          Your routes {req}
        </legend>
        <p className="clear-both mb-3 text-sm text-muted">
          Where you usually go, e.g. from Tala to Kangundo. The fare is optional: your usual price, so passengers know what to expect.
        </p>
        <div className="space-y-3">
          {routes.map((r, i) => (
            <div key={r.key} className="grid grid-cols-[1fr_1fr] gap-2 rounded-lg border border-ink/10 p-3 sm:grid-cols-[1fr_1fr_8rem_auto] sm:items-center">
              <input value={r.from} onChange={(e) => setRoute(r.key, { from: e.target.value })} maxLength={60} className="field min-w-0" placeholder="From" aria-label={`Route ${i + 1} from`} />
              <input value={r.to} onChange={(e) => setRoute(r.key, { to: e.target.value })} maxLength={60} className="field min-w-0" placeholder="To" aria-label={`Route ${i + 1} to`} />
              <input
                value={r.fare}
                onChange={(e) => setRoute(r.key, { fare: e.target.value.replace(/\D/g, "").slice(0, 4) })}
                inputMode="numeric"
                className="field"
                placeholder="Fare, KSh"
                aria-label={`Route ${i + 1} usual fare in shillings`}
              />
              {routes.length > 1 ? (
                <button
                  type="button"
                  onClick={() => setRoutes((all) => all.filter((x) => x.key !== r.key))}
                  className="flex h-10 w-10 items-center justify-center justify-self-end rounded-full text-muted hover:bg-ink/5 hover:text-ink"
                  aria-label={`Remove route ${i + 1}`}
                >
                  <Close />
                </button>
              ) : (
                <span className="hidden sm:block sm:w-10" />
              )}
            </div>
          ))}
        </div>
        {routes.length < MAX_ROUTES && (
          <button type="button" onClick={() => setRoutes((all) => [...all, emptyRoute()])} className="btn-outline mt-3">
            + Add a route
          </button>
        )}
        <div className="mt-4">
          <label className="label" htmlFor="bio">
            Anything else passengers should know
          </label>
          <textarea id="bio" name="bio" rows={2} maxLength={600} className="field" placeholder="e.g. Long trips on request, call early for mornings…" />
        </div>
      </fieldset>

      <div className="card space-y-3 p-6">
        <p className="text-sm text-muted">
          <strong className="text-ink">How verification works:</strong> before your listing goes up, someone will meet you at your stage to see your
          national ID, your bike and its plate. Only verified riders are shown on the site.
        </p>
        <label className="flex items-start gap-3">
          <input type="checkbox" name="consent" required className="mt-1 h-5 w-5 shrink-0" />
          <span className="text-sm">
            I agree that my name, phone number, WhatsApp, stage, number plate and routes will be shown publicly on this site so passengers can contact
            me. I can ask for my listing to be removed at any time. {req}
          </span>
        </label>
      </div>

      <button className="btn-primary w-full py-3 text-lg" disabled={busy}>
        {busy ? status.msg : "Send my details"}
      </button>
    </form>
  );
}
