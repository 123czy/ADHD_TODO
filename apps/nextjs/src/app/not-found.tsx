/**
 * @file not-found.tsx
 * @input Next.js not-found route rendering
 * @output Minimal 404 page without client hooks
 * @pos App / Nextjs Route
 * @invariant Remains server-renderable with no client-only dependencies
 */
export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.4em] text-muted-foreground">
          Focus Protocol
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-foreground">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you are looking for does not exist.
        </p>
      </div>
    </main>
  );
}
