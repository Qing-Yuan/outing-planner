// Seeds a demo group for screenshots and screen recordings.
// Run with: npm run seed:demo   (safe to re-run: it rebuilds the demo group)
//
// Group "Weekend Kakis" (invite code PURR27) with February 2027 open.
// Alice (a dev-login test user) has marked nothing yet, so the demo can show
// her marking dates. Dinesh hasn't tapped "done", so he shows as outstanding.

import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const INVITE_CODE = "PURR27";
const MONTH = { year: 2027, month: 2 };

const people = [
  // email matches src/lib/dev-users.ts so these can be signed in to locally
  { email: "alice@test.localhost", name: "Alice Tan", busy: [], done: false },
  { email: "bala@test.localhost", name: "Bala Krishnan", busy: [1, 2, 3, 4, 5, 20, 21], done: true },
  { email: "chloe@test.localhost", name: "Chloe Lim", busy: [13, 14, 27, 28], done: true },
  { email: "dinesh@test.localhost", name: "Dinesh Kumar", busy: [20], done: false },
  // Demo-only friends (no login)
  { email: "farah@demo.localhost", name: "Farah Aziz", busy: [6, 7, 8, 19], done: true },
  { email: "gabriel@demo.localhost", name: "Gabriel Ong", busy: [12, 26], done: true },
];

const day = (d) => `${MONTH.year}-${String(MONTH.month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

async function main() {
  await db.group.deleteMany({ where: { inviteCode: INVITE_CODE } });

  const users = [];
  for (const p of people) {
    users.push(
      await db.user.upsert({
        where: { email: p.email },
        update: {},
        create: { email: p.email, name: p.name },
      }),
    );
  }

  const group = await db.group.create({
    data: {
      name: "Weekend Kakis",
      inviteCode: INVITE_CODE,
      members: { create: users.map((u) => ({ userId: u.id })) },
    },
  });

  const month = await db.planningMonth.create({
    data: { groupId: group.id, ...MONTH, openedById: users[1].id },
  });

  for (const [i, p] of people.entries()) {
    const userId = users[i].id;
    if (p.busy.length) {
      await db.unavailableDate.createMany({
        data: p.busy.map((d) => ({ groupId: group.id, userId, date: day(d) })),
      });
    }
    if (p.done) await db.monthResponse.create({ data: { monthId: month.id, userId } });
  }

  console.log(`Seeded "${group.name}" (code ${INVITE_CODE}): /groups/${group.id}/2027-02`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
