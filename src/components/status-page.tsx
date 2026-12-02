import type { ReactNode } from "react";
import { Tofu } from "@/components/tofu";
import { muted } from "@/components/ui";

/**
 * Full-page message with Tofu, used by the error, not-found and loading pages.
 * Has no hooks, so it works in both Server and Client Components.
 */
export function StatusPage({
  title,
  children,
  actions,
}: {
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-6 px-4 py-16 text-center">
      <Tofu size={120} />
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {children && <div className={muted}>{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap justify-center gap-3">{actions}</div>}
    </main>
  );
}
