# Sedata.AI Phase 1 — Complete Frontend Demo

## Scope and decisions
- Treat the Functional and Non-Functional Requirements document as the Phase 1 acceptance checklist: you explicitly asked for every FR-01–FR-20 and NFR-01–NFR-08, including the visual builder.
- The proposal disagrees by excluding a drag-and-drop canvas. Keep the requested canvas in this demo; use the proposal for product intent, transparent agent handoffs, simulated connectors, and the Client/Sales and Support/Refund examples.
- This is a browser-only prototype. Sign-in, generation, runs, integrations, and persistence are simulated in the browser; no real AI, account security, API credentials, external app access, database, or backend will be added. “Production-ready” means polished, accessible, reliable frontend behavior—not a claim that the simulated services are production-operational.
- Preserve the excluded list: no password recovery, profile editing, advanced filters, prompt history, follow-up chat, undo/redo, mini-map, custom templates, import/export, log downloads, theme switching, guided tours, or separate help center.

## Product experience
1. **Entry and navigation:** Replace the blank `/` screen with a clear branded way into the demo. Provide separate `/login` and `/signup` screens with masked passwords, labelled inputs, validation, useful errors, and an obvious sample-account path that never invites real credentials. Use one consistent workspace shell with direct navigation, a visible demo/simulation label, responsive mobile navigation, and reset confirmation.
2. **Dashboard and workflow creation:** `/dashboard` shows workflow names, edit times, statuses, and create/open/rename/delete actions with delete confirmation and useful loading/empty states. `/new` accepts a plain-language task, offers example starters, and produces an editable sample workflow.
3. **Visual workflow builder:** `/workflow/$id` uses the installed React Flow library. Include Input, Agent, Tool, Condition, and Output node types; an add-node palette; move, connect/disconnect, edit, and delete interactions; node settings; canvas zoom/pan; saved/unsaved state; and warnings for disconnected nodes or missing start/end nodes. On mobile, palette and settings become usable slide-up sheets.
4. **Agents, integrations, and templates:** `/agents` supports browsing, creating, and editing agent name, role, description, instructions, model, and permitted tools. `/integrations` shows clearly simulated Gmail, Google Sheets, Shopify, and Web Search connection states. `/templates` opens a sample workflow in the builder; include the proposal’s Client/Sales and Support/Refund demonstrations alongside examples for the stated student, teacher, small-business, and office audiences.
5. **Run, monitor, and review:** Starting a run asks for its input and produces a realistic timed simulation with start/stop behavior, waiting/running/completed/failed status labels, chronological agent messages and timestamps, visible connector-call/failure details, and a formatted final result. `/history` lists runs; `/history/$runId` explains each step and failure. The workflow’s version view shows sample and saved revisions, supports comparison, and restores a selected version.
6. **Persistence and resilience:** Keep browser storage and demo behavior in mock-service modules separate from screens. Persist workflows, agents, integrations, versions, and runs across refreshes; reset restores the sample state. Handle invalid input, interrupted/failed simulations, unavailable storage, loading, empty, and missing-record states without losing unrelated demo data.

## Visual and accessibility direction
- Refine the existing semantic design tokens into Sedata.AI’s established light theme: warm off-white canvas, white work surfaces, cobalt primary, sparing coral for AI activity, Plus Jakarta Sans headings, and Inter interface text. Keep statuses understandable through text/icons as well as color.
- Aim for a restrained, editorial enterprise workspace: clear hierarchy, compact readable data, consistent controls, purposeful whitespace, and no generic AI gradients or decorative clutter. Keep existing component patterns where they fit and make every control keyboard reachable with visible focus and a clear label.
- Support laptop, tablet, and mobile layouts without clipped content; preserve a navigable, zoomable canvas on small screens. Keep normal interactions under two seconds apart from intentional run/generation animation.

## Requirement coverage
- FR-01: simulated login and sign-up with validation and safe demo account access.
- FR-02–03: workflow listing and create/open/rename/delete with confirmation.
- FR-04–05: plain-language prompt and generated editable workflow.
- FR-06–09: five-node canvas, editing/connection operations, persistence/save state, and graph warnings.
- FR-10–11: agent library and full agent create/edit controls.
- FR-12–13: simulated app connections and editable sample templates.
- FR-14–17: input, start/stop, per-agent statuses, timestamped messages, and final output.
- FR-18–19: run history, step-by-step details, and legible failure explanations.
- FR-20: version viewing, comparison, and restore.
- NFR-01–08: plain language; responsive and fast interactions; robust states; safe simulated credentials; modern browser-compatible controls; keyboard/form accessibility; reusable UI and isolated mock services.

## Build and verification sequence
1. Complete the shared visual foundation, entry/sign-in experience, workspace shell, file routes, and unique page metadata.
2. Finish the mock-service/state model and connect dashboard, agent, integration, and template screens.
3. Build the workflow editor, prompt-to-workflow path, version compare/restore, and run/history flow.
4. Exercise key user journeys end to end: enter demo, create/edit/save a workflow, reload and reset, run and stop/inspect a simulation, inspect a failed run, and compare/restore a version. Check desktop and mobile layouts, keyboard use, browser console/runtime errors, and existing tests; resolve preview build/type errors before completion.
5. Review the roadmap, commit the completed implementation, and leave the app clearly marked as a frontend demo.

## Technical approach
Use TanStack file-based routes and the existing shared React shell; mount the demo provider once around the routes. Keep all simulated data and persistence in the existing demo-service boundary, extending it only as needed. Use React Flow’s native graph interactions and viewport controls rather than a hand-built canvas. Do not add a backend or external service dependency.
