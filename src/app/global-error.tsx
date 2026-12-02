"use client"; // Error boundaries must be Client Components.

import { useEffect } from "react";
import { StatusPage } from "@/components/status-page";
import { primaryButton, secondaryButton } from "@/components/ui";
import "./globals.css";

// Last resort when the root layout itself fails. It replaces the root layout,
// so it renders its own <html> and <body> and loads the global styles itself.
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <title>Something went wrong · Outing Planner</title>
        <StatusPage
          title="Something went wrong"
          actions={
            <>
              <button type="button" onClick={() => retry()} className={primaryButton}>
                Try again
              </button>
              {/* A full page load, since the app's own layout is what broke. */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a href="/" className={`${secondaryButton} inline-flex items-center`}>
                Back to your groups
              </a>
            </>
          }
        >
          <p>Outing Planner couldn&apos;t load. Try again in a moment.</p>
        </StatusPage>
      </body>
    </html>
  );
}
