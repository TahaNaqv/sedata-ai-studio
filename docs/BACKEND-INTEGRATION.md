# Backend integration guide

For the team that will build the Phase 2 backend. It describes exactly what the frontend expects, so an API can be designed against it.

## The idea

Every screen gets its data through **services** in `src/services`, called via React Query hooks in `src/hooks/use-data.ts`. In Phase 1 each service reads and writes an in-browser database (`src/services/mock-db.ts`). To build the real product, you replace the **inside** of each service function with an HTTP call. The function names, arguments and return types stay the same, so the screens do not change.

```
Screen  ->  hook (use-data.ts)  ->  service (src/services)  ->  mock-db (today)  /  your API (Phase 2)
```

All data shapes are TypeScript types in [src/domain/types.ts](../src/domain/types.ts). Treat that file as the draft data contract.

## Service contract

Errors: services throw `ServiceError(message, field?)` for problems a person should read (for example "Add a little more detail"). The screens show `message`, and show it next to the form field named by `field` when present. Your API client should map error responses to this.

### Authentication: `authService`

| Method                          | Returns           | Notes                                                                       |
| ------------------------------- | ----------------- | --------------------------------------------------------------------------- |
| `getSession()`                  | `Session or null` | Who is signed in. Called on every page load of the workspace                |
| `login(email, password)`        | `Session`         | Throw `ServiceError` with a clear message and `field` for wrong credentials |
| `signup(name, email, password)` | `Session`         | Validate email and password strength                                        |
| `logout()`                      | nothing           |                                                                             |

Phase 1 never stores passwords. A real implementation needs secure sessions (for example HTTP-only cookies), password hashing and a password-reset flow, which was out of Phase 1 scope.

### Workflows: `workflowService`

| Method                           | Returns            | Notes                                             |
| -------------------------------- | ------------------ | ------------------------------------------------- |
| `list()`                         | `Workflow[]`       | Dashboard                                         |
| `get(id)`                        | `Workflow or null` | Workflow page                                     |
| `create(input)`                  | `Workflow`         | Create from a generated plan (`NewWorkflowInput`) |
| `createBlank()`                  | `Workflow`         |                                                   |
| `createFromTemplate(templateId)` | `Workflow`         | Copies a template                                 |
| `save(id, draft, note)`          | `Workflow`         | **Creates a new version** (see below)             |
| `rename(id, name)`               | `Workflow`         |                                                   |
| `duplicate(id)`                  | `Workflow`         |                                                   |
| `remove(id)`                     | nothing            | The UI asks for confirmation first                |
| `restoreVersion(id, versionId)`  | `Workflow`         | Restores a previous version as the newest one     |

A workflow holds `nodes` (steps), `edges` (connections), `settings` (`turnLimit`), `versions` and a `status` (`draft`, `ready`, `needs-attention`). Every save appends a `WorkflowVersion`. The `status` is **derived**, not typed in: `statusFor` in `src/services/workflow-service.ts` marks a workflow `needs-attention` when its graph has problems (for example unconnected steps), so the server must apply the same rule, or the rule must move into `src/domain` and be shared. The version comparison (nodes added, removed, changed) is computed in the browser from two versions by `src/domain/graph.ts`, so the server only needs to store and return versions.

### Agents and apps: `agentService`, `integrationService`

| Method                               | Returns                       |
| ------------------------------------ | ----------------------------- |
| `agentService.list()`                | `Agent[]`                     |
| `agentService.save(input, id?)`      | `Agent` (create when no `id`) |
| `agentService.setActive(id, active)` | `Agent`                       |
| `integrationService.list()`          | `Integration[]`               |
| `integrationService.connect(id)`     | `Integration`                 |
| `integrationService.disconnect(id)`  | `Integration`                 |

In Phase 2, `connect` becomes a real OAuth sign-in with the app, so expect a redirect or pop-up flow instead of an immediate result. Each integration already carries the `actions` it offers and the plain-language `permissions` it asks for, and the connect dialog shows them.

### Runs and tests: `runService`, `testService`

| Method                                     | Returns                  | Notes                                                           |
| ------------------------------------------ | ------------------------ | --------------------------------------------------------------- |
| `runService.list()`                        | `Run[]`                  | Run history                                                     |
| `runService.get(id)`                       | `Run or null`            | Run detail timeline                                             |
| `runService.record(run)`                   | `Run`                    | Stores a finished run                                           |
| `testService.list(workflowId)`             | `{ scenarios, results }` |                                                                 |
| `testService.save(workflowId, input, id?)` | `TestScenario`           |                                                                 |
| `testService.remove(id)`                   | nothing                  |                                                                 |
| `testService.run(scenarioId)`              | `TestResult`             | Runs the workflow on the scenario's input and checks the result |

### Generating a workflow: `generationService`

`generate(prompt)` returns a `NewWorkflowInput` (name, nodes, edges, settings, sample input). In Phase 1 it matches keywords to six sample workflows. In Phase 2 this is where a real AI model plans the workflow. The prompt must be at least a short sentence; shorter input throws a `ServiceError`.

## The seams that need real design work

Most services are a straightforward swap. These three need a decision.

### 1. Running a workflow

Today the browser plans the whole run (`planRun` in `src/domain/simulation.ts`) and then **plays it back** over time through `useRunPlayer` (`src/features/workflow/use-run-player.ts`), and finally calls `runService.record`. A real engine runs on a server and takes real time, so the contract should become:

1. `startRun(workflowId, input, options)` returns a run id.
2. The server **streams `RunEvent`s** (Server-Sent Events or WebSocket) as work happens.
3. `stopRun(runId)` stops a run.
4. The finished `Run` is stored by the server, not recorded by the browser.

The event vocabulary the UI already understands is in `RunEvent` (`input`, `message`, `handoff`, `tool-call`, `tool-result`, `decision`, `error`, `output`, `system`), each with `turn`, `from`, `to`, `text` and an optional `nodeId`. Per-step status (`waiting`, `running`, `completed`, `failed`, `skipped`, `stopped`) is derived from these. Emit the same events and the Run tab, the history timeline and the tests keep working. `use-run-player.ts` is the file to adapt: replace its timer-based playback with a stream consumer.

Rules the simulation already follows, which a real engine should keep:

- Work follows the workflow's connections, starting at the Input step.
- Every handoff into an agent passes through the message hub and counts as one **turn**.
- When the turn limit is reached the run ends with the status `turn-limit` (never "completed").
- A stopped run is `stopped`, never successful.
- A failure carries `title`, `detail`, `fix` (what to do next) and an optional link to Integrations or Agents. Those three plain-language fields are what the error screens show.

### 2. Reference data still imported directly

A few screens import this fixed data from `src/mocks` instead of calling a service. It should move behind services (or a configuration endpoint):

| Data                                                     | Used by                                                  |
| -------------------------------------------------------- | -------------------------------------------------------- |
| `templates`, `examplePrompts` (`src/mocks/scenarios.ts`) | Templates, dashboard, new workflow, landing              |
| `models`, `modelName` (`src/mocks/catalog.ts`)           | Agent editor, step cards                                 |
| `DEMO_ACCOUNT`                                           | Login page hint (remove in production)                   |
| `seedAgents`, `seedIntegrations`                         | Landing page hero demo (can stay as static demo content) |

Add a `templateService`, a `modelService` and remove the demo account hint, and the mocks folder can be deleted once the backend is live.

### 3. Identity and multi-user data

Phase 1 has one user per browser. A real backend needs every record scoped to a user or workspace, and each service call authorised accordingly. The frontend already routes unauthenticated visitors to `/login` and returns them to the page they asked for.

## Suggested API (a starting point, not a requirement)

| Area                 | Endpoints                                                                                                                                                                                                                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth                 | `POST /auth/login`, `POST /auth/signup`, `POST /auth/logout`, `GET /auth/session`                                                                                                                                                                 |
| Workflows            | `GET /workflows`, `POST /workflows`, `GET /workflows/:id`, `PUT /workflows/:id` (creates a version), `PATCH /workflows/:id` (rename), `DELETE /workflows/:id`, `POST /workflows/:id/duplicate`, `POST /workflows/:id/versions/:versionId/restore` |
| Generation           | `POST /workflows/generate` with `{ prompt }`                                                                                                                                                                                                      |
| Templates and models | `GET /templates`, `POST /templates/:id/use`, `GET /models`                                                                                                                                                                                        |
| Agents               | `GET /agents`, `POST /agents`, `PUT /agents/:id`, `PATCH /agents/:id/active`                                                                                                                                                                      |
| Apps                 | `GET /integrations`, `POST /integrations/:id/connect`, `DELETE /integrations/:id/connect`                                                                                                                                                         |
| Runs                 | `POST /workflows/:id/runs`, `GET /runs/:id/events` (stream), `POST /runs/:id/stop`, `GET /runs`, `GET /runs/:id`                                                                                                                                  |
| Tests                | `GET /workflows/:id/tests`, `POST /workflows/:id/tests`, `PUT /tests/:id`, `DELETE /tests/:id`, `POST /tests/:id/run`                                                                                                                             |

## Recommended order of work

1. **Agree the contract.** Review `src/domain/types.ts` and write it down as an OpenAPI document, adjusting the shapes you want. Change the TypeScript types to match.
2. **Add one API client module** (a `fetch` wrapper that sets credentials, parses errors into `ServiceError`, and reads the API address from a configuration value). There is no HTTP client in the project yet.
3. **Replace services one at a time**, in this order: auth, workflows, agents and integrations, templates and models, tests, runs and generation. Run `bun run test` after each. The mock database can stay in place for services you have not swapped yet.
4. **Replace the run engine** with a real one and a streamed events endpoint (seam 1).
5. **Remove the mocks**, the demo account hint, "Reset demo data", and the "Simulated environment" banner. Delete `mock-db.ts` and `seed.ts` last.
6. **Move the theme preference** to the user's profile if wanted. Only `src/lib/theme.ts` and `src/components/theme-provider.tsx` change.

## Things to keep when you swap

- **Latency states.** The mock adds a short delay so loading, empty and error states are visible. Real requests will do the same, and the screens already handle all three.
- **Plain-language errors.** Error text is written for non-technical users. Keep that tone in API error messages.
- **Unsaved-work protection.** The builder warns before leaving with unsaved changes. Keep `save` fast and explicit.
- **Secrets stay on the server.** Model keys and app credentials must never appear in browser code. When you add real AI, call models from the backend.
