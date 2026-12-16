# Sedata Ai Studio

Build the Sedata.AI frontend completely (Phase 1, frontend only, completely demoable / presentable). The full requirements document is attached: implement ALL functional requirements FR-01 to FR-20 (Must and Should) and all non-functional requirements NFR-01 to NFR-08. Do NOT build anything on the document's deferred list (password recovery, profile editing, advanced search/filters, prompt history, follow-up chat, undo/redo, mini-map, custom templates, import/export, log downloads, theme switching, guided tours, help center). All AI generation, login, workflow execution, tool connections and run data are simulated with sample data.

Agreed plan:

Screens
1. Landing page (bonus, not in the doc): short single page. Hero where a sample prompt types itself and turns into a small animated workflow; "How it works" in 3 steps; audience tabs (Students / Teachers / Small business / Office) each showing its own example; feature grid; "Try the demo" CTA to login.
2. Login / Sign up (FR-01, NFR-05): validation, clear errors, masked password, dummy credentials with a demo login hint.
3. Dashboard (FR-02, FR-03): workflows with name, last edited date, status badge; create, open, rename, delete with confirmation; loading and empty states (empty state: "Describe your first task" with example chips).
4. New workflow prompt (FR-04, FR-05): large text box with example prompts; Generate shows 3–4 simulated steps ("Understanding your task… Choosing agents… Connecting steps…"), then nodes appear one by one on the canvas — the key "wow" moment.
5. Workflow builder (FR-06 to FR-09): palette with Input, Agent, Tool, Condition, Output nodes; drag-and-drop canvas; connect, disconnect, move, edit, delete; side panel to edit selected node; zoom + fit-view controls (no mini-map, no undo/redo); Saved / Unsaved changes chip; warn before leaving with unsaved work; warnings panel for unconnected nodes and missing start/end nodes. Node cards read like sentences: icon, name, one-line plain summary; agent nodes show avatar + model name. Inside a workflow, tabs: Build · Run · Versions.
6. Run tab (FR-14 to FR-17): input form, Start/Stop; per-node status ring (waiting, running, completed, failed) and animated edges; side panel of agent messages as chat bubbles with avatars and timestamps in chronological order; formatted final output card; a "Simulate a failure" switch that makes one agent fail on purpose with a plain-language error and next step (e.g. "The Email Tool couldn't connect: Gmail isn't connected yet. Connect it in Integrations and try again."). Errors never crash or erase the workflow.
7. Agent library + editor (FR-10, FR-11): cards with name, role, description; create/edit role, instructions, model, tool selections.
8. Integrations (FR-12): sample app cards (Gmail, Slack, Google Sheets, Notion, etc.) with simulated Connect.
9. Templates (FR-13): ready-made workflows; "Use template" opens a copy in the builder.
10. Run history + run detail (FR-18, FR-19): table with date, duration, status; detail shows each agent's steps on a vertical timeline, failed steps highlighted with clear error details.
11. Versions tab (FR-20): version list, side-by-side compare (nodes added/removed/changed), restore with confirmation.
App shell: sidebar (Dashboard, Templates, Agents, Integrations, Run History) + header. Toast confirmations.

Sample content for the target users: Student "Turn my lecture notes into a summary and a 10-question quiz"; Teacher "Grade essays against a rubric and write feedback"; Small business "Read customer emails, sort them, and draft replies"; Office "Collect weekly sales data and write a report email". Plain, non-technical language everywhere (no code-style labels).

Design
- Single light theme only (no theme switching): warm off-white background #FAFAF7, white cards, light dotted grid on canvas.
- Primary cobalt #2448D8; accent warm coral #F2643D used sparingly for AI moments (Generate button, workflow appearing); ink #0F172A text, slate greys.
- Statuses always icon + text + colour: Waiting = grey clock, Running = amber spinner with pulse, Completed = green tick, Failed = red ✕.
- Node types: Input (sky), Agent (cobalt), Tool (teal), Condition (amber, diamond), Output (violet), each with icon.
- Fonts: Plus Jakarta Sans for headings, Inter for UI text.
- Logo: "Sedata.AI" wordmark with a small mark of three connected nodes forming an "S".
- Best possible UI/UX, polished and presentable.

Technical
- Canvas: React Flow 13 (@xyflow/react), using the v13 API; force colorMode light; no MiniMap; fully custom node components; dagre for auto-layout of generated workflows. If v13 causes problems, falling back to v12 is acceptable.
- NFR-08: all screens get data through a mock service layer (e.g. workflowService, runService, agentService) returning sample data with realistic delays, sample data kept separate from UI, so a real backend can replace it later. Reusable components.
- Persist workflows, agents and runs in localStorage so the demo survives refresh; add a "Reset demo data" option.
- Responsive for laptop, tablet, mobile (on mobile, palette and edit panel become slide-up sheets; canvas pans/zooms). Keyboard navigation, labelled inputs. Works in Chrome, Edge, Firefox. Screen changes within 2 seconds excluding intentional simulation delays.

Build it completely, covering every screen above.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/be0c6df4-3536-4667-9b3d-ef6e29c45597).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Demo

- Sign in with the demo account **demo@sedata.ai / demo1234** (the login page can fill it in), or create a local account.
- Everything is simulated and stored in the browser (`localStorage`). Use **Reset demo data** in the account menu to start over.
- Good demo path: Dashboard → **Weekly sales report** fails because Gmail isn't connected → connect Gmail in Integrations → run it again. Then open **Client and Salesman** to show the message hub, the turn limit, saved tests and version compare.

## Themes

The app has a light and a dark theme, plus **System**, which follows the operating system and updates live. Use the sun/moon button in the top bar, or in the header on the public pages.

- The choice is saved in the browser under `sedata.theme`, separate from the demo data, so "Reset demo data" does not change it.
- A small script in the document head sets the theme before the first paint, so there is no flash of the wrong colours.
- Colours come only from semantic tokens in `src/styles.css`: the light set under `:root` and the dark set under `.dark`. Use tokens (`bg-card`, `text-muted-foreground`, `text-on-status`, ...) instead of fixed colours, and write `dark:` variants only when a token cannot express the difference.
- Both themes meet WCAG AA contrast. When you change a token, check the dark pair as well as the light one.
- When the backend exists, the saved choice moves to the user profile. Only `src/lib/theme.ts` and `src/components/theme-provider.tsx` need to change.

## Project structure

| Folder | What lives there |
| --- | --- |
| `src/domain` | Types and pure logic: validation, version diff, the simulated run engine, test checks |
| `src/mocks` | Sample agents, apps, templates and scripted agent conversations |
| `src/services` | Mock services with realistic delays (the swap point for a real backend, NFR-08) |
| `src/hooks/use-data.ts` | React Query hooks the screens use to reach the services |
| `src/features` | Screens: landing, auth, dashboard, new workflow, builder tabs, library, history |
| `src/components` | Shared UI: app shell, status badges, step cards, read-only canvas, activity feed |
| `src/routes` | TanStack file routes; `_app.*` routes share the signed-in workspace shell |

Checks: `npm run lint`, `npm test`, `npm run build`.
