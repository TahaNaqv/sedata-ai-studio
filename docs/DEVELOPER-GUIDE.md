# Developer guide

For engineers who will run, change or extend the frontend.

## 1. Set up

**Requirements:** Node.js 22 or newer and [Bun](https://bun.sh) 1.x. The lockfile is `bun.lock`, so use Bun for installs. (Verified from a clean clone: install, test, lint, build and dev server all work with Bun on Node 24.)

```sh
bun install
bun run dev        # http://localhost:8080
```

There are **no environment variables** and no secrets to configure. The app runs entirely in the browser plus the dev server.

| Command          | Purpose                                                                   |
| ---------------- | ------------------------------------------------------------------------- |
| `bun run dev`    | Dev server with hot reload, port 8080                                     |
| `bun run build`  | Production build into `.output/` (a Cloudflare Worker plus static assets) |
| `bun run test`   | Vitest unit tests; `bun run test:watch` re-runs on change                 |
| `bun run lint`   | ESLint, including Prettier formatting rules                               |
| `bun run format` | Apply Prettier to all files                                               |

`bun run preview` does not work locally with this build setup. To check the production build, deploy to a preview or use `bun run dev`.

`bunfig.toml` blocks package versions published in the last 24 hours (a supply-chain guard). Do not remove it, and do not add exclusions without a reason.

## 2. How the code is organised

```
src/
  routes/       one file per URL (TanStack Start file routes)
  features/     the screens that routes render
  components/   shared UI, plus ui/ (shadcn/Radix primitives) and workflow/ (canvas pieces)
  domain/       types and pure logic, no React and no storage
  services/     the mock backend (the swap point for a real API)
  mocks/        sample agents, apps, templates and scripted conversations
  hooks/        React Query hooks (use-data.ts) and small utilities
  lib/          theme, formatting, page metadata, error pages
  styles.css    design tokens, themes, animations
```

### The three rules the architecture depends on

1. **Screens never touch storage or sample data directly.** They call hooks in `src/hooks/use-data.ts`, which call services in `src/services`. This is what lets a real backend replace the simulation without changing screens.
2. **Pure logic lives in `src/domain`.** Validation, version comparison and the run simulation have no React in them, so they are easy to test and to move to a server.
3. **Every page is directly addressable** by its own URL and sets its own title and description (`pageMeta` in `src/lib/meta.ts`).

### Routing

TanStack Start uses file-based routing. Read [src/routes/README.md](../src/routes/README.md) before adding a page.

- `index.tsx`, `login.tsx`, `signup.tsx` are public.
- `_app.tsx` is a layout (sidebar and header) shared by every signed-in page. Files named `_app.*.tsx` render inside it.
- `_app.workflow.$id.tsx` is the workflow page with its Build, Run, Tests and Versions tabs. `_app.history_.$runId.tsx` is a run's detail page.
- `src/routeTree.gen.ts` is generated. Never edit it by hand.

### The simulated run engine

`src/domain/simulation.ts` plays a scripted conversation (from `src/mocks/scenarios.ts`) over a workflow's steps, producing events with realistic timing, tool calls, turn limits, stopping and failures. `src/features/workflow/use-run-player.ts` plays those events in the Run tab. When a real execution engine exists, it should emit the same kind of events (see [Backend integration](BACKEND-INTEGRATION.md)).

### Where demo data is stored

`src/services/mock-db.ts` keeps everything in `localStorage` under the key `sedata.demo.v4`.

- The stored shape has a `version`. If the stored version does not match `SCHEMA_VERSION`, the app **discards the stored data and re-seeds it**. If you change the shape of stored data, bump `SCHEMA_VERSION` and the key in `mock-db.ts`, and the version in `seed.ts`, or older browsers will show stale data.
- "Reset demo data" restores the seed but keeps the signed-in session and accounts.
- The theme preference is stored separately under `sedata.theme`, so a reset never changes it.
- Services add 160 to 380 ms of artificial latency (`latency()` in `mock-db.ts`) so loading states are real and visible.

## 3. Design system

All colours, radii, shadows and animations are defined in [src/styles.css](../src/styles.css).

### Brand and palette ("Purple Haze")

| Role                            | Light                            | Dark                    |
| ------------------------------- | -------------------------------- | ----------------------- |
| Page background                 | `#FAF9FD`                        | `#0E0B1D`               |
| Card                            | `#FFFFFF`                        | `#17122B`               |
| Raised and muted surface        | `#F3F0F9`                        | `#1F1838`               |
| Primary (buttons, links, focus) | `#5A3B8C` with white text        | `#9A8CDB` with ink text |
| Text                            | `#0E0B1D`                        | `#F1EEFA`               |
| Muted text                      | `#5B5775`                        | `#A9A3C4`               |
| Border                          | `#E6E1F1`                        | `#2C2350`               |
| Accent for "AI moments"         | coral `#F2643D` (used sparingly) | same                    |

Workflow step colours: Input sky, Agent violet, Tool teal, Condition amber, Output magenta. Statuses always combine an icon, text and colour: Waiting (grey), Running (amber), Completed (green), Failed (red).

Fonts: Plus Jakarta Sans for headings, Inter for interface text.

### Using colours

- **Use tokens, not fixed colours.** Write `bg-card`, `text-muted-foreground`, `border-border`, `bg-primary`. Add `dark:` variants only when a token cannot express the difference.
- **Both themes must meet WCAG AA** (4.5:1 for normal text). When you change a token, check the light and the dark value. The dark primary is lighter than the light primary on purpose.
- The always-dark panels (login side panel, landing call-to-action) use `--auth-panel` and `--auth-panel-foreground`.

### Themes

The theme (light, dark or system) is held in a shared provider (`src/components/theme-provider.tsx`) with helpers in `src/lib/theme.ts`. A small script in the document head sets the `dark` class before the first paint, so there is no flash of the wrong theme. Everything that needs the theme reads it from the provider, including the toast notifications and the workflow canvas (React Flow is told the theme through `forceColorMode`). Do not read the operating system's preference directly in a component.

### Reusable style classes

Defined in `src/styles.css` under `@layer components`: `hero-aura`, `hero-grid`, `hero-frame`, `chip-gradient`, `text-gradient-brand`, `panel-aurora`, `btn-sheen`, `badge-brand`, `step-number`, `motion-card`, `stat-tile`.

### Two CSS gotchas that have already cost time

1. **Tailwind utilities beat the components layer.** If an element has both `.hero-frame` and `border-border`, the utility wins and hides the gradient border. Leave the conflicting utility off the element.
2. **React Flow and the toast library inject unlayered CSS**, which beats anything inside `@layer`. The canvas edge styles and the toast colour overrides therefore sit **outside** any layer at the bottom of `styles.css`. Put new canvas or toast overrides there.

### Motion

Animations are defined as tokens and keyframes in `styles.css` and wrapped so they do not run when the visitor has "reduce motion" turned on. Keep that wrapper on anything new that moves.

## 4. Quality checks

| Check                                     | Command         |
| ----------------------------------------- | --------------- |
| Unit tests (domain logic, routing, theme) | `bun run test`  |
| Lint and formatting                       | `bun run lint`  |
| Production build                          | `bun run build` |

Run all three before every change. The delivery team also ran accessibility scans (axe-core, WCAG 2.2 AA), light/dark checks and phone-width checks with browser scripts. **Those scripts are not in the repository.** Recreate them (Playwright is a good fit) before large changes. The cases worth re-checking: no flash of the wrong theme, the canvas matching the page theme under each combination of system setting and chosen theme, no sideways scrolling on a 390 px wide screen, and zero axe violations in both themes.

## 5. Working with the repository

Rules for everyone who pushes to this repository:

- **Keep `main` working.** Run `bun run lint`, `bun run test` and `bun run build` first. All three must pass.
- **Never rewrite published history.** No force-pushing, and no rebasing, amending or squashing commits that are already pushed, because other people's copies depend on that history.
- **Never commit secrets.** Keys, tokens and passwords do not belong in the repository or in browser code. Model and app credentials belong on the server.
- **Do not edit generated files.** A file whose header says it is generated (for example `src/routeTree.gen.ts`) is rebuilt automatically.
- **Do not add database migrations or schema folders** until the backend design is agreed.
- Keep demo data behind the service layer, keep theme state in the shared provider, and keep using React Flow's built-in controls (zoom, fit view) so connections, movement and zoom stay reliable.

### Build configuration

`vite.config.ts` wraps a shared preset (listed in `package.json`) that already registers the framework, React, Tailwind, path alias, server build and development tooling plugins. **Do not add those plugins again by hand**, or the app breaks with duplicates. Pass any extra settings through the options that `vite.config.ts` already uses. The build targets Cloudflare Workers by default, so check the [Deployment guide](DEPLOYMENT.md) before changing the target.

`bunfig.toml` blocks package versions published in the last 24 hours, with a short list of exceptions for the preset's own packages. Leave it as it is unless you have a reason.

## 6. Troubleshooting

| Symptom                                              | Likely cause and fix                                                                                            |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Page shows old or empty data                         | Browser storage has an older shape. Use **Reset demo data**, or clear the site's data                           |
| Changes vanish on refresh                            | Some private-browsing modes block storage. The app keeps working in memory for that session only                |
| `bun run preview` fails                              | Known limitation of this build setup; use `bun run dev`                                                         |
| Port 8080 is busy                                    | Stop the other process, or run `bun run dev --port 5199`                                                        |
| Deploy fails with "compatibility date in the future" | See [Deployment](DEPLOYMENT.md#known-issue-compatibility-date)                                                  |
| A new colour looks wrong in dark mode                | A fixed colour was used instead of a token. Replace it with a token                                             |
| A style in `@layer components` has no effect         | A Tailwind utility on the same element overrides it, or React Flow or toast CSS does. See the two gotchas above |
