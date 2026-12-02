import Link from "next/link";
import { Suspense } from "react";
import { CreateGroupForm, JoinGroupForm } from "@/app/group-forms";
import { Tofu } from "@/components/tofu";
import { card, muted, secondaryButton } from "@/components/ui";
import { getMyGroups } from "@/lib/groups";
import { MAX_MEMBERS } from "@/lib/limits";
import { GOOGLE_LOGIN_ENABLED, getSession, signIn, signOut } from "@/auth";
import { DEV_LOGIN_ENABLED, DEV_LOGIN_PROVIDER_ID, DEV_USERS } from "@/lib/dev-users";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-10">
      {/* Static, so it prerenders into the shell */}
      <header className="flex items-center gap-4">
        <Tofu size={88} className="shrink-0" />
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-semibold tracking-tight">Outing Planner</h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            Mark the days you can&apos;t make it. See the dates that work for
            everyone.
          </p>
        </div>
      </header>

      {/* Reads the session cookie, so it streams in behind a boundary */}
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <Account />
      </Suspense>
    </main>
  );
}

async function Account() {
  const session = await getSession();

  if (!session?.user) {
    return (
      <section className="flex flex-col gap-6">
        {GOOGLE_LOGIN_ENABLED && (
          <form
            action={async () => {
              "use server";
              await signIn("google", { redirectTo: "/" });
            }}
          >
            <button
              type="submit"
              className="h-12 w-full rounded-full bg-foreground px-5 font-medium text-background"
            >
              Sign in with Google
            </button>
          </form>
        )}
        {DEV_LOGIN_ENABLED && <DevLogin />}
        {!GOOGLE_LOGIN_ENABLED && !DEV_LOGIN_ENABLED && (
          <p className="text-red-600">
            Sign-in isn&apos;t configured. Set AUTH_GOOGLE_ID and
            AUTH_GOOGLE_SECRET in .env.
          </p>
        )}
      </section>
    );
  }

  const groups = session.user.id ? await getMyGroups(session.user.id) : [];

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Your groups</h2>
        {groups.length === 0 ? (
          <p className={muted}>
            You&apos;re not in any groups yet. Create one, or join with a code a
            friend sent you.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {groups.map((group) => (
              <li key={group.id}>
                <Link
                  href={`/groups/${group.id}`}
                  className={`${card} flex items-center justify-between hover:bg-zinc-50 dark:hover:bg-zinc-900`}
                >
                  <span className="font-medium">{group.name}</span>
                  <span className={muted}>
                    {group._count.members}/{MAX_MEMBERS} members
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-6">
        <CreateGroupForm />
        <JoinGroupForm />
      </section>

      <footer className="flex items-center justify-between border-t border-zinc-200 pt-4 dark:border-zinc-800">
        <p className={muted}>
          Signed in as{" "}
          <strong className="text-foreground">
            {session.user.name ?? session.user.email}
          </strong>
        </p>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/" });
          }}
        >
          <button type="submit" className={secondaryButton}>
            Sign out
          </button>
        </form>
      </footer>
    </div>
  );
}

// Local testing only: sign in as a fixed test user. Use a different browser
// (or a private window) per user to test several friends at once.
function DevLogin() {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-amber-500 p-4">
      <p className="text-sm text-amber-700 dark:text-amber-400">
        Dev only: sign in as a test user
      </p>
      <div className="grid grid-cols-2 gap-2">
        {DEV_USERS.map((user) => (
          <form
            key={user.key}
            action={async () => {
              "use server";
              await signIn(DEV_LOGIN_PROVIDER_ID, {
                key: user.key,
                redirectTo: "/",
              });
            }}
          >
            <button
              type="submit"
              className="h-11 w-full rounded-full border border-zinc-300 px-3 text-sm dark:border-zinc-700"
            >
              {user.name}
            </button>
          </form>
        ))}
      </div>
    </div>
  );
}
