import { muted } from "@/components/ui";

/** Shown by the loading.tsx files while a page's content is on its way. */
export function PageLoading() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-10">
      <p role="status" className={`${muted} animate-pulse`}>
        Loading…
      </p>
    </main>
  );
}
