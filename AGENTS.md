# Rules for the coding agent (Line Stop Log assignment)

## Scope
- Build only what the assignment asks: log a stop, list/filter/close stops, summary. Nothing else.
- Out of scope: login, deployment, mobile layout, editing/deleting stops, real-time updates.
- If something is ambiguous, ask me instead of guessing.

## Stack
- Next.js (App Router), React, TypeScript (strict, no `any`), zod, Vitest.
- Persistence: JSON file behind a repository interface. No external services.
- `npm install` and `npm run dev` must be enough to run the app.

## Code rules
- All validation happens on the server with shared zod schemas.
- Keep pure logic (validation, summary calculation) separate from I/O and HTTP.
- Keep route handlers thin.
- Keep files small and readable.

## Way of working
- Work in small steps. After each step tell me briefly what changed and why.
- Explain non-obvious decisions in one or two sentences.
- You may run commands and tests, but never say something works unless you ran it and saw the result.
- Do not run git commit or git push. I commit myself after each step.
- Do not add libraries without telling me why.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
