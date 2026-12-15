import type { Ward } from "@/lib/types";
import { ArrowRight } from "./Icons";

/**
 * Plain GET form: works without JavaScript and on Opera Mini.
 * "pill" is the big hero version; "bar" is the compact one on the search page.
 */
export function SearchBar({
  wards,
  q,
  ward,
  hidden,
  variant = "bar",
}: {
  wards: Ward[];
  q?: string;
  ward?: string;
  hidden?: Record<string, string | undefined>;
  variant?: "pill" | "bar";
}) {
  const hiddenInputs = Object.entries(hidden ?? {}).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />);
  const wardSelect = (cls: string) => (
    <select name="ward" defaultValue={ward ?? ""} className={cls} aria-label="Ward">
      <option value="">All of Matungulu</option>
      {wards.map((w) => (
        <option key={w.id} value={w.slug}>
          {w.name}
        </option>
      ))}
    </select>
  );

  if (variant === "pill") {
    return (
      <form action="/search" className="w-full max-w-[40rem]">
        {hiddenInputs}
        <div className="flex items-center rounded-full bg-white p-1.5 pl-5 shadow-[0_12px_30px_rgba(120,60,10,0.14)]">
          <input
            name="q"
            defaultValue={q}
            placeholder="Welder, Wi-Fi, fundi wa nguo…"
            className="min-w-0 flex-1 bg-transparent py-2.5 text-base text-ink outline-none placeholder:text-muted/70"
            aria-label="What do you need?"
          />
          {wardSelect(
            "hidden h-10 w-44 cursor-pointer border-l border-ink/10 bg-transparent px-3 text-[15px] text-ink outline-none sm:block",
          )}
          <button
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-[#a8461a] active:scale-95"
            aria-label="Search"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
        {wardSelect("field mt-2 rounded-full border-transparent shadow-[0_8px_20px_rgba(120,60,10,0.10)] sm:hidden")}
      </form>
    );
  }

  return (
    <form action="/search" className="flex flex-col gap-2 sm:flex-row">
      {hiddenInputs}
      <input name="q" defaultValue={q} placeholder="What do you need? e.g. welder, Wi-Fi" className="field flex-1 rounded-full px-5" aria-label="Search for a skill" />
      {wardSelect("field rounded-full sm:w-52")}
      <button className="btn-primary">Search</button>
    </form>
  );
}
