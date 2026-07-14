import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a0a] p-4">
      <div className="text-center">
        <div className="text-8xl font-bold text-zinc-200 mb-4">404</div>
        <h1 className="text-2xl font-bold text-zinc-100 mb-2">Page not found</h1>
        <p className="text-zinc-400 mb-6 text-sm">
          Sorry, we couldn&apos;t find the page you&apos;re looking for.
        </p>
        <Link href="/" className="inline-flex items-center justify-center h-10 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">
          Go back home
        </Link>
      </div>
    </div>
  );
}
