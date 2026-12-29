"use client";

export default function GlobalError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Inter, sans-serif",
          background: "#F3F6FA",
          color: "#26364D",
          textAlign: "center",
          padding: 24,
        }}
      >
        <main>
          <p style={{ letterSpacing: "0.18em", fontSize: 12, fontWeight: 600 }}>
            MAESTRO.ONLINE
          </p>
          <h1>This page could not load</h1>
          <p>Reload the page and try again.</p>
          <button
            type="button"
            onClick={() => {
              retry();
              window.location.reload();
            }}
            style={{
              marginTop: 24,
              height: 48,
              padding: "0 24px",
              border: 0,
              borderRadius: 8,
              background: "#101C32",
              color: "white",
              fontSize: 16,
            }}
          >
            Reload
          </button>
        </main>
      </body>
    </html>
  );
}
