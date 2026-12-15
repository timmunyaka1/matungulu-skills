import { Award, Check } from "./Icons";

export function Badges({ verified, certified, available }: { verified: boolean; certified: boolean; available?: boolean }) {
  if (!verified && !certified && available !== false) return null;
  return (
    <div className="flex flex-wrap gap-1.5 text-xs font-medium">
      {verified && (
        <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-2.5 py-1 text-ink" title="Met in person by a ward champion">
          <Check /> Verified
        </span>
      )}
      {certified && (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#f6e6da] px-2.5 py-1 text-[#8a3a12]" title="Certificate checked by an admin">
          <Award /> Certified
        </span>
      )}
      {available === false && <span className="rounded-full border border-ink/15 px-2.5 py-1 text-muted">Busy for now</span>}
    </div>
  );
}
