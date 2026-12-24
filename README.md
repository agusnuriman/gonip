<p align="center"><img src="design/logo/final/gonip-symbol.svg" alt="GoNIP logo" width="96"></p>

# GoNIP: SKD CPNS practice exam

GoNIP is a web app for practising the SKD (Seleksi Kompetensi Dasar), the computer-based test every applicant takes to become an Indonesian civil servant (CPNS). One simulation has 110 questions in 100 minutes: 30 TWK (national insight), 35 TIU (general intelligence) and 45 TKP (personal character). After the timer ends you get a score per subtest, a pass or fail against the official thresholds for your applicant category, and an explanation for every question.

The exam format, scoring and thresholds follow KepmenPANRB No. 674/2026, the decree that sets the 2026 selection rules. A comparison of the decree with this project is in [docs/riset](docs/riset/2026-12-23-kisi-kisi-skd-2026.md) (Indonesian).

**GoNIP is an independent practice tool, not an official BKN application.** It contains no BKN branding and no official BKN questions. Every question was written for this project.

## Try it

**Live demo: https://gonip.vercel.app** (sign in with Google, or create an account with email and password).

**Android APK:** [download GoNIP.apk](https://github.com/agusnuriman/gonip/releases/latest/download/GoNIP.apk) (see the [release notes](https://github.com/agusnuriman/gonip/releases/latest)). Allow installs from unknown sources when Android asks.

Or, with no download and no address bar: open the link in Chrome, tap the menu, then **Install app**. Chrome installs it with its own icon and splash screen, with no address bar. On iPhone, use Safari, then Share, then **Add to Home Screen**.

## Screenshots

| Exam (desktop) | Exam (phone) |
| --- | --- |
| <img src="docs/screenshots/exam-figural.png" alt="A figural matrix question with the question navigator" width="520"> | <img src="docs/screenshots/exam-mobile.png" alt="A reading comprehension question on a phone" width="220"> |

| Home | Result |
| --- | --- |
| <img src="docs/screenshots/home.png" alt="Home page" width="380"> | <img src="docs/screenshots/result.png" alt="Result page with pass thresholds and score per subtest" width="380"> |

## Features

- Full 110-question simulation with a server-side timer. Closing or refreshing the tab does not pause the clock or lose answers.
- Answers save as you go. When the connection drops they queue on the device and are sent once it returns.
- Tabs for TWK, TIU and TKP, so you can choose which subtest to work on first, plus a numbered navigator that marks answered, empty and flagged questions.
- Scoring per the decree: TWK and TIU score 5 for a correct answer and 0 otherwise; each TKP option is worth 1 to 5. The maximum is 550.
- Pass rules for each applicant category: general (TWK 65, TIU 80, TKP 166), cum laude and diaspora (total 311 and TIU 85), and applicants with disabilities or from Papua (total 286 and TIU 60). Visually impaired applicants get 130 minutes.
- Results that open with a short evaluation (what fell short, what to fix, what to study), followed by a review of every question, ten at a time.
- Figural TIU questions drawn as SVG: series, analogies and 3 × 3 matrices.
- Sign in with email and password, or with Google when the OAuth keys are configured.
- Answer keys never reach the browser while an exam is running. After the exam, regular users see their own answer and the explanation; only the superadmin account sees the key and option points.
- Packs unlock one at a time: finishing pack 1 opens pack 2, and so on. Each account gets its own random mix.
- Clear your finished simulations and start over: packs lock again and their questions are reshuffled. A simulation in progress is never deleted.
- Installable as a web app (manifest, icons, shortcuts), with button micro-interactions that respect the reduced-motion setting.

## Tech stack

Next.js 16 (App Router), React 19, Tailwind CSS 4, PostgreSQL 16 (Neon in production), Drizzle ORM, Better Auth, Zod, GSAP, Vitest and Playwright, managed with pnpm. Hosted on Vercel.

## How it is built

- **Exam rules are pure functions** in `src/lib/exam/rules.ts`: quotas, durations, scoring and pass rules. They are unit-tested against the numbers in the decree.
- **The server owns the clock.** Each attempt stores `ends_at` in UTC. The browser only shows a countdown based on the server's time, so a wrong device clock changes nothing.
- **Concurrency is handled in the database.** A partial unique index allows one active simulation per user. Submitting and expiring lock the attempt row, so a double click produces one result. Each answer carries a revision number, so an old request cannot overwrite a newer answer.
- **Questions are snapshotted.** When a simulation starts, each question is copied into the attempt, so editing a question later never changes an old result.
- **Question content lives in JSON files**, one folder per pack (`content/questions/paket-N/`) and one file per topic, validated with Zod. Tests rebuild the answer to every figural question from its SVG, and check the logic and number questions from pack 2 on by trying every possible case, so each has exactly one correct option.
- **Packs are drawn per user.** All published questions form one pool per topic. Opening a new pack fills it with questions the user has not seen, repeating a finished pack reuses the same ones, and the number of packs follows the size of the pool.

## Running locally

1. Create two PostgreSQL 16 databases: `gonip` and `gonip_test`. The test database is wiped on every test run.
2. Copy `.env.example` to `.env` and fill in `DATABASE_URL`, `TEST_DATABASE_URL` (it must differ from `DATABASE_URL`), `BETTER_AUTH_SECRET` (at least 32 random characters) and `BETTER_AUTH_URL` (`http://localhost:3000`).
3. Install dependencies and run the migrations:
   ```bash
   pnpm install
   pnpm db:migrate
   ```
4. Load the questions. A simulation starts only when every topic has enough questions marked `published`. `pnpm seed:preview` also publishes files still marked `draft`, to your development database only:
   ```bash
   pnpm seed            # published questions only
   pnpm seed:preview    # every question, development database only
   ```
5. Start the app and open `http://localhost:3000/daftar` to create an account:
   ```bash
   pnpm dev
   ```

## Testing

```bash
pnpm vitest run     # unit and integration tests (uses TEST_DATABASE_URL)
pnpm e2e            # Playwright end-to-end tests on port 3100
pnpm tsc --noEmit   # type check
pnpm lint
pnpm build
```

## Deploying

The app runs on Vercel with a Neon PostgreSQL database, both on free plans. `vercel.json` pins the functions to Singapore (`sin1`); create the Neon project in Singapore too so each query stays in the same region.

1. Create a Neon project and copy its pooled connection string.
2. Put it in an untracked `.env.production.local` as `DATABASE_URL`, then create the tables and load the questions:
   ```bash
   pnpm prod:migrate
   pnpm prod:seed
   ```
3. Import the repository in Vercel and set `DATABASE_URL`, `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` (the site's https URL).
4. Optional: set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` to turn on Google sign-in (redirect URI: `<BETTER_AUTH_URL>/api/auth/callback/google`), and `SUPERADMIN_EMAIL` to choose the one account that can see answer keys. Create that account with `pnpm prod:superadmin`, which reads `SUPERADMIN_EMAIL` and `SUPERADMIN_PASSWORD` from `.env.production.local`.

The Google button is decided at build time, so redeploy after adding the keys.

## Project layout

| Path | Contents |
| --- | --- |
| `src/lib/exam/rules.ts` | quotas, durations, scoring, pass rules |
| `src/lib/exam/question.ts` | Zod schema for question files |
| `src/lib/exam/attempts.ts` | start, read, save, submit and score an attempt |
| `src/lib/exam/save-queue.ts` | offline-tolerant answer queue in the browser |
| `src/app/api/attempts/` | exam API routes |
| `content/questions/paket-N/` | question packs, 110 questions each, one JSON file per topic |
| `scripts/` | question generators and import scripts |
| `design/logo/` | logo files and usage notes |
| `src/app/manifest.ts` | web app manifest, used to install the app and build the Android APK |
| `docs/` | design notes, plans and research (Indonesian) |

## Status

Phase 1 is complete: accounts, the full simulation, results and explanations.

The question bank has 660 published questions in six packs. Pack 1 was checked against the 2026 decree: the exam format and scoring match, topic names use the decree's terms, and five topics were revised so the questions test what the decree asks for (applying the four national consensuses, reading comprehension, adapting to ICT, constrained reasoning and comparing three quantities). Planned next: history and charts, practice by topic, retrying wrong answers, and an admin page for questions.

## Disclaimer

The scoring, durations and thresholds are taken from KepmenPANRB No. 674/2026. Check them against official BKN and KemenPANRB announcements before relying on them. The TKP point values are the author's judgement, not an official answer key.

## License

MIT. See [LICENSE](LICENSE). The license covers the code and the questions written for this project. It does not cover the decree, which is a government document.
