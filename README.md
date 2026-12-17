# Sedata.AI Studio

Sedata.AI turns a plain-language request ("Turn my lecture notes into a summary and a 10-question quiz") into a visual workflow of AI agents and the apps they use. You can review it, edit it, run it and see every step.

This repository is the **Phase 1 frontend**: a complete, presentable product demo. All AI generation, login, workflow execution and app connections are **simulated with sample data** stored in the browser. There is no backend yet. The code is structured so a real backend can replace the simulation without changing the screens (see [Backend integration](docs/BACKEND-INTEGRATION.md)).

|                |                                                                                |
| -------------- | ------------------------------------------------------------------------------ |
| **Live demo**  | https://sedata-ai-studio.stancloud.workers.dev                                 |
| **Demo login** | `demo@sedata.ai` / `demo1234` (the login page can fill it in for you)          |
| **Status**     | Phase 1 frontend complete. Backend, real AI and real integrations are Phase 2. |

## Where to start

| If you are...                                      | Read                                               |
| -------------------------------------------------- | -------------------------------------------------- |
| A stakeholder who wants to know what was delivered | [Handover summary](docs/HANDOVER.md)               |
| Presenting the product to someone                  | [Demo guide](docs/DEMO-GUIDE.md)                   |
| A developer setting up or changing the code        | [Developer guide](docs/DEVELOPER-GUIDE.md)         |
| The team building the backend                      | [Backend integration](docs/BACKEND-INTEGRATION.md) |
| Publishing or updating the website                 | [Deployment](docs/DEPLOYMENT.md)                   |

## Run it locally

You need **Node.js 22 or newer** and **[Bun](https://bun.sh)** (the project's lockfile is `bun.lock`).

```sh
git clone <repository-url>
cd sedata-ai-studio
bun install
bun run dev
```

Open **http://localhost:8080**. Sign in with the demo account above.

`npm install` and `npm run dev` also work, but npm ignores `bun.lock` and may install slightly different package versions, so Bun is the supported route.

| Command          | What it does                                              |
| ---------------- | --------------------------------------------------------- |
| `bun run dev`    | Start the development server on port 8080 with hot reload |
| `bun run build`  | Create the production build in `.output/`                 |
| `bun run test`   | Run the unit tests (24 tests)                             |
| `bun run lint`   | Check code quality and formatting                         |
| `bun run format` | Format all files with Prettier                            |

Before sending a change for review, run `bun run lint`, `bun run test` and `bun run build`. All three must pass.

## What the product does

A signed-in user can:

- **Describe a task** and watch a workflow appear step by step on a canvas.
- **Edit the workflow** by dragging steps (Input, Agent, Tool, Condition, Output), connecting them, and editing the selected step. The builder warns about unconnected steps and missing start or end steps, and about unsaved changes.
- **Run it** on sample input and watch each step's status, the agents' messages as a conversation, and a formatted final result. A switch makes one agent fail on purpose, to show clear error messages that never lose the workflow.
- **Manage agents** (role, instructions, model, tools) and **connect sample apps** (Gmail, Slack, Google Sheets, Notion and more).
- **Start from templates** for students, teachers, small business and office work.
- **Review run history** with a step-by-step timeline for every run.
- **Compare and restore versions** of a workflow, and keep **saved tests** that re-check it after each change.
- **Switch between light, dark and system themes.**

## Tech stack

| Area            | Choice                                                                           |
| --------------- | -------------------------------------------------------------------------------- |
| Framework       | TanStack Start (React 19, server-side rendering) with file-based routing         |
| Language        | TypeScript                                                                       |
| Styling         | Tailwind CSS v4 with semantic design tokens, shadcn/ui and Radix components      |
| Workflow canvas | React Flow 13 (`@xyflow/react`) with dagre auto-layout                           |
| Data fetching   | TanStack Query over a mock service layer                                         |
| Tests           | Vitest and Testing Library                                                       |
| Hosting         | Cloudflare Workers (any Node-compatible host would also work with small changes) |

## Project structure

| Folder           | What lives there                                                                      |
| ---------------- | ------------------------------------------------------------------------------------- |
| `src/routes`     | One file per page (URL). `_app.*` pages share the signed-in workspace layout          |
| `src/features`   | The screens: landing, login, dashboard, new workflow, workflow tabs, library, history |
| `src/components` | Shared building blocks: app shell, status badges, step cards, canvas, theme toggle    |
| `src/domain`     | Types and pure logic: validation, version comparison, the simulated run engine        |
| `src/services`   | **The mock backend.** The one place to replace when a real backend exists             |
| `src/mocks`      | Sample agents, apps, templates and scripted agent conversations                       |
| `src/hooks`      | React Query hooks that connect screens to services                                    |
| `src/lib`        | Small utilities: theme, formatting, page metadata                                     |
| `src/styles.css` | The design system: colours, themes, animations                                        |
| `src/test`       | Unit tests                                                                            |
| `docs`           | Handover documentation                                                                |

## Important notes

- **Demo data lives in the browser.** Clearing site data deletes it. Use **Reset demo data** in the account menu to start over; it does not change the theme.
- **Do not edit generated files.** `src/routeTree.gen.ts` is rebuilt automatically.
- **Passwords are never stored.** The demo accepts the demo account or accounts created locally.
- Follow the repository rules in the [Developer guide](docs/DEVELOPER-GUIDE.md#5-working-with-the-repository) before pushing changes: keep `main` working, never rewrite pushed history, never commit secrets.
