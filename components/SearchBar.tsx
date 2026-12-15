import type { Ward } from "@/lib/types";

/** Plain GET form: works without JavaScript and on Opera Mini. */
export function SearchBar({ wards, q, ward, hidden }: { wards: Ward[]; q?: string; ward?: string; hidden?: Record<string, string | undefined> }) {
  return (
    <form action="/search" className="flex flex-col gap-2 sm:flex-row">
      {Object.entries(hidden ?? {}).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
      <input
        name="q"
        defaultValue={q}
        placeholder="What do you need? e.g. welder, Wi-Fi, fundi wa nguo"
        className="field flex-1"
        aria-label="Search for a skill"
      />
      <select name="ward" defaultValue={ward ?? ""} className="field sm:w-48" aria-label="Ward">
        <option value="">All of Matungulu</option>
        {wards.map((w) => (
          <option key={w.id} value={w.slug}>
            {w.name}
          </option>
        ))}
      </select>
      <button className="btn-primary">Search</button>
    </form>
  );
}
