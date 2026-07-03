import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4 text-center">
      <div className="font-mono text-6xl font-bold text-primary glow-cyan">404</div>
      <h1 className="mt-4 font-mono text-lg font-bold text-foreground">
        Page Not Found
      </h1>
      <p className="mt-2 max-w-md font-mono text-sm text-muted-foreground">
        The page you&apos;re looking for doesn&apos;t exist. Verve Trades uses a
        single-page architecture — all navigation happens within the main app.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-md bg-primary px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-primary-foreground transition-all hover:shadow-[0_0_16px_-2px_rgba(0,229,255,0.6)]"
      >
        Return to Verve Trades
      </Link>
    </div>
  );
}
