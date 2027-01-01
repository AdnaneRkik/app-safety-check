# App Safety Check

[![Tests](https://github.com/AdnaneRkik/app-safety-check/actions/workflows/tests.yml/badge.svg)](https://github.com/AdnaneRkik/app-safety-check/actions/workflows/tests.yml)

A holiday-home booking app that was built fast, on a Supabase-style PostgreSQL database. Every button works, and there are 15 ways in. This repository attacks it, repairs it and proves both.

**Try it:** https://adnaneautomations.com/demos/app-safety-check/ ([sample report](https://adnaneautomations.com/demos/app-safety-check/report.html))

The app is an example with sample guests and data, and the holes were put in on purpose.

| | Open version | Repaired version |
|---|---|---|
| Attacks that get in | 15 of 15 | 0 of 15 |
| Normal actions that work | 20 of 20 | 20 of 20 |

[Supabase's own automatic check](https://github.com/supabase/splinter) points at 7 of the 15 holes. Run it first, it is free and good at what it does. It reads how the tables are set up, so it cannot know that a guest must not choose the price, or that a door code is private.

## The 15 holes

| Without an account | With a normal guest account |
|---|---|
| Read every private message | Make yourself an admin |
| Copy the guest list | Become an admin through the account settings |
| Get the door codes | Open another guest's invoice |
| List the passport scans | Pay $1 for a week |
| Cancel someone else's holiday | Mark your own booking as paid |
| Use the secret key from the page | Write a bad review as someone else |
| Find the staff discount | Book a home that is already taken |
| Send a fake payment notice | |

## How it works

- `db/app.sql` is the open app, and `db/repairs/` has one small repair for each hole, plus one file for what a second look found.
- `checks/attacks.mjs` and `checks/normal.mjs` are lists of real requests. Each one looks at what came back, not at a list of expected answers.
- `lib/app.mjs` runs a request the way Supabase does: with the role and the sign-in details of the person who sends it. Every visit is undone at the end.
- The page runs the same files on [PGlite](https://github.com/electric-sql/pglite), which is PostgreSQL inside the browser. Nothing is sent anywhere.

## Run it

```
npm install
npm test
npm run build   # runs everything once more and writes the page and the report
```

The tests also leave out each repair once. Every time exactly its own attack works again. Another 52 requests try to get around the repairs, and all are refused. Twelve of them come from a second AI review that attacked the repaired app and found four smaller holes, closed in `db/repairs/16-second-look.sql`.

## Limits

- It runs on PostgreSQL with Supabase's roles, sign-in functions and storage tables copied in small. It is not connected to a Supabase project.
- Since October 30, 2026 Supabase no longer opens new tables to its API by itself ([changelog](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically)). Tables from before keep the access they had. This app gives the access on purpose, as older apps still have it.
- A door code stays the same after a stay. A real rental needs a new code for each booking, and it should count the days in the time zone of the home. Here they are counted in UTC.
- "Two bookings at the same moment" is stopped by a rule of the database. The tests send them one after the other.
- Unpaid bookings do not expire by themselves here. A real app needs a small job for that.
- Passwords, reset emails and heavy traffic are not part of it.
- A check finds what it looks for. Nobody can promise that an app has no other holes.

## Licenses

The code is under the MIT license. `db/supabase-lints.sql` is from Supabase's splinter (PostgreSQL License), and `public/pglite` is from ElectricSQL's PGlite (Apache License 2.0). This project is not affiliated with either.
