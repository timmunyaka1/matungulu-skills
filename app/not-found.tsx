import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card mx-5 mt-10 max-w-md p-8 text-center sm:mx-auto">
      <h1 className="text-[28px] font-medium tracking-[-0.03em]">Page not found</h1>
      <p className="mt-1 text-muted">This listing may have been removed or is still waiting for approval.</p>
      <Link href="/search" className="btn-primary mt-4">
        Browse fundis
      </Link>
    </div>
  );
}
