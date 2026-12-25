# Project Lucia

A minimal, modular starting point using Next.js App Router, React, strict TypeScript, and Tailwind CSS 4. The site is one page: a scroll intro that lands on a game-style main menu, and every section opens as a scene over it. `/leaderboard` is a page of its own and is not linked from the menu. `/about`, `/tracks` and `/contact` are plain pages for search engines and shared links; their menu items link to them, and a normal click still opens the scene.

## Getting started

Use Node.js 24 or newer.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. On Windows with PowerShell script restrictions, use `npm.cmd` in place of `npm`.

## Structure

```text
scripts/               Build scripts: cut the intro layers (npm run art), generate the campus map
src/
  app/                 Root layout, global styles, and the one page
    page.tsx           Home: scroll intro that lands on the game-style main menu
  components/
    ui/                Shared UI primitives (ui/letter: the letter pop-up animation, see its README)
    scene/             The layered city scene behind the intro and menu
  features/            Feature-specific components and logic, one folder per menu scene or easter egg
    intro/             Scroll-driven HACKNITR wordmark reveal
    main-menu/         Main menu, the shared scene transition, info scenes
    event-map/         Campus event map
    timeline/          Schedule as a winding road
    gallery/  about/  sponsors/  contact/
    coconut/  rickshaw/  train/  easter-eggs/
    hunt/  xori/  leaderboard/   Egg hunt: sign-in, sealed eggs, the mascot, /leaderboard
  config/              Site metadata
  content/             Static copy and content data (menu, events, contact details, generated campus map)
  hooks/               Reusable client-side hooks
  lib/                 Shared utilities and service integrations
  types/               Types shared across features
public/                Only what our own host serves: the SVGs and Xori. Keep large files out, anyone can download them from here
assets/                Originals of the images Cloudinary serves, one folder per scene (upload: scripts/upload-cloudinary.mjs)
  intro/               Cut scene layers (layers/), raw Gemini originals (raw/)
  about/  gallery/  sponsors/  tracks/
tests/                Future automated tests
```

Empty folders contain `.gitkeep` files so the structure survives a clone. Remove them when adding real files.

## Building on the starter

- There are no other pages: a new section is a menu item (`src/content/menu.ts`) that opens a scene in `src/features/main-menu/MainMenu.tsx`, and every scene gets the shared zoom transition.
- Contact details for the Contact phone are in `src/content/contact.ts`.
- Put feature-specific implementation in `src/features/<feature>/`, with its components, logic, and types together.
- Move code into shared folders only when multiple features need it. Import source files through the `@/` alias.
- Components are server components by default. Add `"use client"` only where browser APIs, state, or effects are required.
- Update site metadata in `src/config/site.ts` (see "Search engines"). Add design tokens and global styles in `src/app/globals.css`; Tailwind is already wired up.
- Keep secrets in `.env.local`, which Git ignores. Only use `NEXT_PUBLIC_` for values intended to be public.
- Add behavior-focused tests with new features and wire their runner into `npm run check` when introduced.

- The event schedule in `src/content/events.ts` is a placeholder. The intro scene and menu backdrop are stacked from the Gemini layers in `assets/intro/raw/`: positions are in `src/content/scene-layout.ts` (edit and save, the page updates). After adding or replacing a raw layer, run `npm run art -- --recut` to cut it out into `assets/intro/layers/`. Regenerate the campus map with `node scripts/build-map.mjs`; image prompts for missing art are in `IMAGE-PROMPTS.md`.

- The main menu hides an easter egg: tap the palm tree three times and a coconut falls, cracks open by the auto, and its letter opens a short puzzle. The letter animation is a shared component, `src/components/ui/letter` (usage in its README), for showing any message the same way. Its puzzles are in the database (see below).

## The egg hunt

Eight easter eggs (`src/content/eggs.ts`), one point each. An egg stays sealed until the visitor signs in with Google. Its card ends in a "Claim point" button, which then reads "Point claimed". `train`, `coconut` and `rickshaw` can have riddles: as soon as one is in the database, solving it replaces the button (points already claimed are kept). Whoever finds all eight is listed on `/leaderboard`, first to finish first. Without keys the site runs and the eggs say "sign-in opens soon".

Setup, once:

1. Supabase, SQL Editor: run the files in `supabase/migrations/` in order. Riddles are optional and can be added any time later (`supabase/riddles.example.sql` explains how). **This repository is public: never commit real riddles or answers.** `supabase/*.private.sql` is git-ignored for that.
2. Supabase, Authentication: turn on the Google provider (leave "Skip nonce check" off), and under Rate Limits turn on IP address forwarding.
3. Copy `.env.example` to `.env.local` and fill it in. On the host, set the same three variables, then redeploy.
4. Google Cloud, the OAuth client: add each site address to Authorized JavaScript origins.

How it stays safe:

- The browser never talks to Supabase and never gets an answer. The routes in `src/app/api` call the `hunt_*` database functions with the secret key; the tables are closed to every API key, and the database itself compares answers, limits guesses (5 a minute) and counts each egg once. `npm test` checks these rules.
- The session is a random token in an httpOnly cookie; the database keeps only its hash.
- An egg without a riddle counts when the browser claims it, so a script could claim it without finding it. Check finishers before giving out prizes: `select * from hunt.finds order by player_id, found_at;` shows when each egg was found.
- `src/lib/server/rate-limit.ts` allows 300 API calls a minute per address, counted per server instance. Add a rate limit on `/api/` in the host's firewall too: only that stops requests before they are billed.
- An outside script, image host or embed must be allowed in `next.config.ts` (Content-Security-Policy), or the browser blocks it.

To open an egg from new code, `await unlock("<id>")` (`src/features/hunt/hunt.ts`) and show its card only if that returns something. End the card with `<ClaimPoint egg="<id>" />`.

## Search engines

- `src/config/site.ts` holds the public address, title and description. Canonical links, `sitemap.xml`, `robots.txt` and share images use that address, so it must be the domain visitors end up on.
- Every Register button opens `registration.url` in that file. After registration closes, update `registration` and the answer in `src/content/about.ts`.
- If the dates change, update `dates` and `description` there, the text in `src/content/about.ts`, and the share image `src/app/opengraph-image.jpg`, which has the dates drawn in.
- A new public page needs its own `title`, `description` and `alternates.canonical`, and a line in `src/app/sitemap.ts`.

## Verification

```sh
npm run check
npm run build
npm start
```

`check` runs ESLint, TypeScript validation and the tests. GitHub Actions runs both checks and a production build on pushes and pull requests.

Read the installed Next.js guides in `node_modules/next/dist/docs/` before changing framework code, as required by `AGENTS.md`. Dependency versions and existing Babel overrides are retained from the foundation.
