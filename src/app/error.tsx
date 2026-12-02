"use client"; // Error boundaries must be Client Components.

import Link from "next/link";
import { useEffect } from "react";
import { StatusPage } from "@/components/status-page";
import { primaryButton, secondaryButton } from "@/components/ui";

// Catches unexpected errors in any page below the root layout. Errors a user
// can cause (e.g. a stale form) are returned from actions and shown as toasts
// instead; this is the fallback for everything else.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage
      title="Something went wrong"
      actions={
        <>
          <button type="button" onClick={() => retry()} className={primaryButton}>
            Try again
          </button>
          <Link href="/" className={`${secondaryButton} inline-flex items-center`}>
            Back to your groups
          </Link>
        </>
      }
    >
      <p>Tofu tripped over something. Try again, or head back to your groups.</p>
    </StatusPage>
  );
}
