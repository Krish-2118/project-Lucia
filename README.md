# Project Lucia

A minimal, modular starting point using Next.js App Router, React, strict TypeScript, and Tailwind CSS 4. The whole site is one page: a scroll intro that lands on a game-style main menu, and every section opens as a scene over it.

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
  config/              Site metadata
  content/             Static copy and content data (menu, events, contact details, generated campus map)
  hooks/               Reusable client-side hooks
  lib/                 Shared utilities and service integrations
  types/               Types shared across features
public/                Every image the site uses, one folder per scene
  intro/               Wordmark, cut scene layers (layers/), raw Gemini originals (raw/)
  about/  gallery/  sponsors/
tests/                Future automated tests
```

Empty folders contain `.gitkeep` files so the structure survives a clone. Remove them when adding real files.

## Building on the starter

- There are no other pages: a new section is a menu item (`src/content/menu.ts`) that opens a scene in `src/features/main-menu/MainMenu.tsx`, and every scene gets the shared zoom transition.
- Contact details for the Contact phone are in `src/content/contact.ts`.
- Put feature-specific implementation in `src/features/<feature>/`, with its components, logic, and types together.
- Move code into shared folders only when multiple features need it. Import source files through the `@/` alias.
- Components are server components by default. Add `"use client"` only where browser APIs, state, or effects are required.
- Update site metadata in `src/config/site.ts`. Add design tokens and global styles in `src/app/globals.css`; Tailwind is already wired up.
- Keep secrets in `.env.local`, which Git ignores. Only use `NEXT_PUBLIC_` for values intended to be public.
- Add behavior-focused tests with new features and wire their runner into `npm run check` when introduced.

- The event schedule in `src/content/events.ts` is a placeholder. The intro scene and menu backdrop are stacked from the Gemini layers in `public/intro/raw/`: positions are in `src/content/scene-layout.ts` (edit and save, the page updates). After adding or replacing a raw layer, run `npm run art -- --recut` to cut it out into `public/intro/layers/`. Regenerate the campus map with `node scripts/build-map.mjs`; image prompts for missing art are in `IMAGE-PROMPTS.md`.

- The main menu hides an easter egg: tap the palm tree three times and a coconut falls, cracks open by the auto, and its letter opens a short puzzle. The letter animation is a shared component, `src/components/ui/letter` (usage in its README), for showing any message the same way. The puzzle questions are in `src/content/coconut-puzzles.ts`; anyone can add, edit or remove them there (instructions and a template are at the top of the file), and `npm run check` catches a question without answers.

No backend services or authentication are included.

## Verification

```sh
npm run check
npm run build
npm start
```

`check` runs ESLint and TypeScript validation. GitHub Actions runs both checks and a production build on pushes and pull requests.

Read the installed Next.js guides in `node_modules/next/dist/docs/` before changing framework code, as required by `AGENTS.md`. Dependency versions and existing Babel overrides are retained from the foundation.
