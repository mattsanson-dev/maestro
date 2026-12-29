"use client";

export default function ErrorPage({
  retry,
  reset,
}: {
  error: Error & { digest?: string };
  retry?: () => void;
  reset?: () => void;
}) {
  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center bg-background px-4 py-24 text-center">
      <p className="text-sm font-semibold tracking-[0.18em] text-mint-foreground/70 uppercase">
        MAESTRO.ONLINE
      </p>
      <h1 className="mt-4 text-3xl font-semibold text-navy">
        This page could not load
      </h1>
      <p className="mt-3 max-w-md text-base leading-7 text-muted-foreground">
        The workspace hit a server error. Reload and try again. If you are
        logging in, confirm the teacher database is available on this server.
      </p>
      <button
        type="button"
        onClick={() => {
          retry?.();
          reset?.();
          window.location.reload();
        }}
        className="mt-8 inline-flex h-12 items-center justify-center rounded-lg bg-navy px-6 text-base font-medium text-white"
      >
        Reload
      </button>
    </main>
  );
}
