export function Badges({ verified, certified, available }: { verified: boolean; certified: boolean; available?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
      {verified && (
        <span className="rounded-full bg-brand-100 px-2 py-0.5 text-brand-800" title="Met in person by a ward champion">
          ✓ Verified
        </span>
      )}
      {certified && (
        <span className="rounded-full bg-sky-100 px-2 py-0.5 text-sky-800" title="Certificate checked by an admin">
          🎓 Certified
        </span>
      )}
      {available === false && <span className="rounded-full bg-stone-200 px-2 py-0.5 text-stone-700">Busy for now</span>}
    </div>
  );
}
