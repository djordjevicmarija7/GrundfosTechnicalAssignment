# Line Stop Log

A small web app for a pump factory with three assembly lines. Operators log line stops, and the team lead can filter the list and see which line and which causes lost the most time.

## Run and test

Requires Node.js 20.9 or newer (the minimum required by Next.js 16.5.1).

```sh
npm install
npm run dev
```

Open the local URL printed by Next.js. The data file is created on first use. Run the tests with:

```sh
npm test
```

## What the app does

1. **Log a stop:** line, start time, optional end time, cause and optional comment. An empty end time means the stop is ongoing.
2. **See the stops:** newest first, filtered by line and date range. An ongoing stop can be closed from the list by giving it an end time.
3. **See the summary:** downtime per line and per cause for the selected date range, largest first.

## Libraries

- **Next.js (App Router) and React**: the required stack. Route handlers provide the API; React builds the form, the list and the summary.
- **TypeScript (strict)**: typed data shared between the server and the UI.
- **Zod**: one set of schemas validates every request on the server and the stored data.
- **Vitest**: test runner that works with TypeScript without extra setup.
- **JSON file for storage**: no external service or native dependency, so `npm install` and `npm run dev` are enough.
- **Plain CSS**: no UI or chart library; tables with CSS bars are sufficient.

## Validation rules

All rules are enforced on the server. The form only shows the errors it receives.

- Lines must be Line 1, Line 2, or Line 3. Causes must be Mechanical failure, Material shortage, Changeover, Quality issue, Planned maintenance, or Other.
- Start time is required and cannot be in the future. An optional end time must be after the start and cannot be in the future.
- A stop can be closed only once; its closing time must be after its start and not in the future.
- Stops on the same line cannot overlap; adjacent stops (one ends exactly when the next starts) are allowed. A line can have only one ongoing stop.
- Comments are optional and limited to 500 characters.
- Unknown fields are rejected. The list accepts both date bounds together or neither; the summary requires both, and `from` must be earlier than `to`.
- Invalid input returns 400, an unknown stop id returns 404, and conflicts (overlap, a second ongoing stop, closing an already closed stop) return 409.

## Ongoing stops in the summary

An ongoing stop counts from its start up to the earlier of now and the end of the selected range. I chose this because the downtime has already happened, and leaving it out would hide the stop the team lead most needs to see. Stopping at "now" means no downtime is invented for time that hasn't passed yet. The summary also shows how much of the total comes from ongoing stops.

## Dates and time zones

- Stored and API timestamps are UTC ISO strings. The browser converts `datetime-local` values to UTC before sending them.
- Date filters represent local calendar days. The list defaults to the last seven local dates; clearing both dates removes the date filter.
- The browser converts local midnight at the start of the first day and local midnight after the last day to UTC. The range includes `from` and excludes `to`, so adjacent days never count the same minute twice and days with a daylight saving change are handled correctly.
- List filtering includes any stop that overlaps the range. The summary counts only the part of each stop inside the range.

## Storage and seed data

The JSON store is `data/stops.json` (local and gitignored). If it does not exist, the first API read creates it with 29 seeded stops: 27 closed stops on earlier weekdays and two ongoing stops on different lines. Seeded closed stops use 07:00–17:00 UTC. Random choices use a fixed seed, but calendar dates and ongoing start times depend on when the file is first created.

## Assumptions

- Dates are interpreted in the browser's local time zone.
- Two stops on the same line cannot happen at the same time.
- A stop cannot start or end in the future.

## Limitations

- Writes are serialized by a queue shared inside one server process; it does not coordinate multiple processes.
- There is no configured linter and no route-level test suite.
- Editing and deleting stops, authentication, deployment, mobile layout and real-time updates are out of scope.

## Working with AI

Built with GitHub Copilot Free in VS Code. Model selection was Auto; the export shows `mai-code-2-flash` for the first two requests and `gpt-6-luna` for all the others.

The prompts I sent to the agent are in `prompts/PROMPTS.md`, and the raw session export is in `prompts/agent-session.json`. The agent rules are in `AGENTS.md` and the notes on the process are in `NOTES.md`. Before the first prompt I planned the approach in a Claude chat (`prompts/00-planning-claude-chat.md`), and I used chat assistants to explain the agent's replies and the code.