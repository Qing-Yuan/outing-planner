// Fixed test users for signing in locally without Google.
// Only available when running `npm run dev`, never in a production build.

export const DEV_LOGIN_ENABLED = process.env.NODE_ENV === "development";

export const DEV_LOGIN_PROVIDER_ID = "dev-login";

export const DEV_USERS = [
  { key: "alice", name: "Alice Tan", email: "alice@test.localhost" },
  { key: "bala", name: "Bala Krishnan", email: "bala@test.localhost" },
  { key: "chloe", name: "Chloe Lim", email: "chloe@test.localhost" },
  { key: "dinesh", name: "Dinesh Kumar", email: "dinesh@test.localhost" },
] as const;

export function findDevUser(key: unknown) {
  return DEV_USERS.find((u) => u.key === key);
}
