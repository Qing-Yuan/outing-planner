import NextAuth from "next-auth";
import type { Provider } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { DEV_LOGIN_ENABLED, DEV_LOGIN_PROVIDER_ID, findDevUser } from "@/lib/dev-users";

export const GOOGLE_LOGIN_ENABLED = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
);

const providers: Provider[] = [];

// Reads AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET from the environment.
if (GOOGLE_LOGIN_ENABLED) providers.push(Google);

// Local testing only: sign in as a fixed test user without Google.
if (DEV_LOGIN_ENABLED) {
  providers.push(
    Credentials({
      id: DEV_LOGIN_PROVIDER_ID,
      name: "Test user",
      credentials: { key: {} },
      async authorize(credentials) {
        const devUser = findDevUser(credentials?.key);
        if (!devUser) return null;
        return db.user.upsert({
          where: { email: devUser.email },
          update: {},
          create: { email: devUser.email, name: devUser.name },
        });
      },
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  providers,
  // JWT sessions: the Credentials (test login) provider doesn't support
  // database sessions. Users and Google accounts are still stored via the adapter.
  session: { strategy: "jwt" },
  pages: { signIn: "/" },
  callbacks: {
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});

/**
 * Reads the current session. Use this instead of calling `auth()` directly:
 * Auth.js uses crypto randomness, which Cache Components only allows after
 * `connection()` marks the render as request-time. Call it inside <Suspense>.
 */
export async function getSession() {
  await connection();
  return auth();
}

/** Returns the signed-in user's id, or sends them to the home page to sign in. */
export async function requireUserId(): Promise<string> {
  const session = await getSession();
  const id = session?.user?.id;
  if (!id) redirect("/");
  return id;
}
