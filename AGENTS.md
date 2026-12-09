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