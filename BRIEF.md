# Project 3 Brief: Group outing availability tracker

A small app that helps a friend group (up to 10 people) find dates to meet. Members mark the days they **can't** make it, and the app ranks the dates that work best.

## Product thinking

- **Audience:** friend groups of up to 10 who organise outings over WhatsApp.
- **Problem:** "When is everyone free?" in a group chat means scrolling, guessing, and chasing people who haven't replied.
- **Why this works:** most people are free on most days, so marking only the "no" days is quick. A "done" flag shows exactly who still needs a nudge.

## Brief requirements, mapped

| Requirement | This app |
| --- | --- |
| One main type of record | **Unavailable date**: one person's "can't make it" for one date, in one group |
| One shared action | Everyone marks unavailable dates for an opened month. The app ranks the best dates live |
| One rule about access | You see only groups you've joined. You can only add, edit or delete **your own** dates |
| Login | Google sign-in. Joining a group requires its invite code |
| Database | SQLite (local file) |

## Data model

- **User**: signed in with Google.
- **Group**: name, invite code (fixed), up to 10 members. A user can be in many groups.
- **Month**: a month opened for planning in a group (e.g. January 2027).
- **Unavailable date**: user + group + date.
- **Done flag**: user + month, meaning "I've finished marking my dates for this month".

## Behaviour

- **Groups:** any signed-in user can create a group. Others join with the invite code. The group is full at 10 members. All members are equal: no owner or admin role. Members can leave a group themselves. A group with no members is deleted.
- **Invite codes:** new codes are 10 characters (older 6-character codes still work). Wrong codes are rate-limited: 10 per user per 15 minutes, with one generic "didn't work" message. Members see each other's names, never email addresses.
- **Months:** any member can open a month for their group.
- **Marking dates:** members mark the dates they can't make. Unmarked dates count as free. Members tap "done" when finished. While marked done their dates are locked; to change them they first undo "done". Attempted edits while locked show a notification explaining this.
- **Response status:** each month shows who is done and who is still outstanding (e.g. "7/10 done: waiting on …").
- **Recommendations:** a live ranking of the month's dates, based only on members who are done. There is no locking; the group settles the final date in its chat. Ranking order:
  1. Fewest people unavailable.
  2. On a tie, non-holidays rank above Singapore public holidays (people often spend those with partners).
  3. On a further tie, the earliest date ranks first.
- Tapping a recommended date shows who can't make it.

## Tech stack

- Next.js + TypeScript (front end and back end in one project)
- Auth.js with Google sign-in (requires a Google Cloud OAuth client, works on `localhost`)
- SQLite via Prisma
- Runs locally. Mobile-first design, since people open it from WhatsApp links.

## Open points

- App name: not yet decided.
- Singapore public holidays: stored as a fixed list in the app. Needs updating each year.
