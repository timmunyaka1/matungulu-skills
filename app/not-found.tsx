import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card mx-auto max-w-md p-6 text-center">
      <h1 className="text-xl font-bold">Page not found</h1>
      <p className="mt-1 text-stone-600">This listing may have been removed or is still waiting for approval.</p>
      <Link href="/search" className="btn-primary mt-4">
        Browse fundis
      </Link>
    </div>
  );
}
