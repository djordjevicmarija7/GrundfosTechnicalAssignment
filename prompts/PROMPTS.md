# Prompts

## Tools and models

- Coding agent: GitHub Copilot Free in VS Code. Model selection: Auto. The export shows `mai-code-2-flash` for requests 1 and 2 and `gpt-6-luna` for requests 3 to 23.
- Planning and side questions: Claude chat (claude.ai, free plan), model: Claude Sonnet 5.5 (claude-sonnet-5-5). My messages from that chat are in `prompts/00-planning-claude-chat.md`.
- ChatGPT, model: GPT-6, for explanations of the agent's replies and the code.

## Files

All paths are from the repository root.

- `prompts/PROMPTS.md` (this file): the prompts I sent to the coding agent, in order, copied from the export.
- `prompts/agent-session.json`: the raw export of the agent session, with the agent's replies.
- `prompts/00-planning-claude-chat.md`: my messages in the planning chat with Claude.

## How these were made

Before I started I used a Claude chat to understand the assignment and plan the steps. In that chat I also asked for suggested prompts for the agent, which I adapted while working. All the prompts below were sent to the agent as written here. Times are Europe/Belgrade.

## Prompts given to the agent, in order

### 1. Wed 2026-12-09 12:07 (model: mai-code-2-flash)

```text
Create a file hello.txt with the word test, then run `node -v` in the terminal.
```

### 2. Wed 2026-12-09 12:23 (model: mai-code-2-flash)

```text
[Technical Assignment — Digitalization Junior Developer.docx](file:///c%3A/Users/Admin/Downloads/Technical%20Assignment%20%E2%80%94%20Digitalization%20Junior%20Developer.docx) I got this assignment for a junior developer job. I have about 3-4 hours. Before we write any code, can you explain in your own words what I need to build and what is out of scope? Then suggest a plan in small steps, each one ending in a commit.
I was thinking of a JSON file for storage, zod for validation and vitest for tests. Tell me if that's a bad idea. I'm also not sure yet what counts as an invalid stop or how to count a stop that has no end time, so give me your suggestions with reasons.
```

### 3. Wed 2026-12-09 12:31 (model: gpt-6-luna)

```text
Thanks, I'm fine with the plan and the 8 commits. A few things I want to change before we start:
1. I'd also reject start/end times in the future.
2. I want to try preventing overlapping stops on the same line, and allowing only one ongoing stop per line. If you think that's too much for a 4 hour limit, tell me.
3. For the summary, I think a stop should be cut to the selected range on both sides (not only at the end). Can you confirm that's how you'd calculate it?
4. Time zones: I'd store times as UTC ISO strings and let the browser convert the date range boundaries from local time. Does that make sense, or do you see a problem?
Please start with commit 1 only (Next.js, TypeScript, basic layout, shared types, and zod + vitest installed). Check that npm run dev and npm test work. Don't commit, I'll do it myself with your suggested message.
```

### 4. Wed 2026-12-09 13:05 (model: gpt-6-luna)

```text
Good. Next step: server-side validation rules as pure functions, with tests.
On top of the zod schema we have, I want these rules: line and cause must be from the fixed lists, start is required, end (if given) must be after start, start and end can't be in the future, comment max 500 characters. Closing a stop: it must be ongoing, and the end must be after its start and not in the future.
Overlap rules: a new or closed stop can't overlap another stop on the same line, and a line can have only one ongoing stop. Please write the overlap check as a plain function that gets the existing stops and "now" as arguments, so it's easy to test and doesn't read the clock itself.
Add tests only for the things most likely to break: end before or equal to start, overlap on the same line (including adjacent stops, one ends exactly when the next starts, that should be allowed), a second ongoing stop on the same line, and closing a stop that is already closed. Keep it to a few tests, not one for every field.
Run the tests and tell me the result. Don't commit.
```

### 5. Wed 2026-12-09 13:13 (model: gpt-6-luna)

```text
Can you explain in simple words how the overlap check works? Why is an ongoing stop treated as ending at "now", and why are adjacent stops allowed? Give me one example where two stops overlap and one where they don't.
```

### 6. Wed 2026-12-09 13:45 (model: gpt-6-luna)

```text
I read through validation.ts and the tests, and the overlap logic makes sense to me. One case isn't covered: closing an ongoing stop successfully, to make sure it doesn't conflict with itself. Can you add just that one test?
```

### 7. Wed 2026-12-09 13:48 (model: gpt-6-luna)

```text
Validation looks good. Now the calculation part: one function for the summary and one for filtering the list. Both should take everything they need as arguments, including "now", with no file access and no reading the clock.
For the summary I pass in the stops, a from/to range in UTC and "now", and I get back downtime per line and per cause, biggest first, plus how much of the total comes from ongoing stops. Stops are cut to the range on both sides, so a stop that started before the range only counts from the range start. A stop that is still ongoing counts up to "now" or the end of the range, whichever is earlier. Converting the user's local days to UTC will happen later in the UI or route, so keep that out of these functions.
For the list I need a filter by line and by date range (both optional), newest first. A stop is in the range if any part of it overlaps.
First tell me which cases you think could go wrong. Then write tests for the important ones: a stop crossing the range start, crossing the range end, an ongoing stop, a stop outside the range, sorting, and one for the filter that combines line and range. Run them and show me the result, I'll commit it myself.
```

### 8. Wed 2026-12-09 14:01 (model: gpt-6-luna)

```text
Calculations look fine, committed. Next is the storage. I want a small stop store that keeps everything in data/stops.json with list, create and close.
You mentioned a write queue earlier, so let's do that: every read and write goes through one queue, and create and close run the validation we already wrote inside that same queue, right before writing. Otherwise two requests at the same time could both pass validation against the old list and both get saved.
Write to a temp file and then rename it, so a crash in the middle doesn't leave a broken JSON. The file path should be a parameter (default data/stops.json) so tests can use a temp file.
If the file doesn't exist on the first start, create it with about 30 realistic stops over the last two weeks across all three lines. Mix the causes and durations (a few minutes up to a few hours), with more mechanical failures and changeovers than rare causes, only during working hours, and no overlaps on a line. Add two ongoing stops on different lines. Make the seed deterministic (fixed random seed) and check that every seeded stop passes our validation.
Add data/stops.json to .gitignore.
For tests, only one: with a temp file, create about 20 non-overlapping stops in parallel and check that none got lost.
When you're done, show me a sample of the seed data. I'll commit it myself.
```

### 9. Wed 2026-12-09 14:14 (model: gpt-6-luna)

```text
Store looks good, committed. Now the API routes (App Router route handlers):
- GET /api/stops with optional line, from and to, newest first (use filterStops)
- POST /api/stops to create a stop
- PATCH /api/stops/[id] to close an ongoing stop (body: endTime)
- GET /api/summary with from and to

All input gets validated on the server, including the query params. Invalid input should give a 400 with a message per field, an unknown id a 404, and conflicts (overlap, second ongoing stop on a line, closing a stop that's already closed) a 409. Our validators return all of these as zod errors, so we need a clean way to tell a conflict from invalid input, and I don't want to compare message strings. Also make sure that from and to are checked (from before to), so a bad range never turns into a 500.
Keep the handlers thin and use one shared store instance. The queue in store.ts sits in a module-level variable, and I read that Next.js can load a module more than once for different routes. Check if that's a problem here and fix it if so.
Then try the routes. I'm on Windows PowerShell, so use Invoke-RestMethod instead of curl. Show me the commands and the outputs for the three happy paths and at least three failure cases (one for each of 400, 404, 409). I'll commit it myself.
```

### 10. Wed 2026-12-09 14:26 (model: gpt-6-luna)

```text
Before we move on, can you walk me through what happens when a POST /api/stops request comes in? I want to understand the path from the route to the store, and how the code decides whether the answer is a 400 or a 409. I'd like to be able to explain it myself.
```

### 11. Wed 2026-12-09 14:28 (model: gpt-6-luna)

```text
Quick question about the store: if two requests try to create overlapping stops at the same moment, what exactly stops both of them from being saved? And what does the globalThis change you made have to do with it?
```

### 12. Wed 2026-12-09 14:30 (model: gpt-6-luna)

```text
The routes work, thanks. Now the form for logging a stop on the main page, in place of the starter content. Fields: line (select), start (datetime-local, prefilled with the current time), end (datetime-local, optional, empty means the stop is ongoing), cause (select) and a comment (optional textarea, max 500 characters).
It should post to our /api/stops. The browser gives local time from datetime-local, so convert it to a UTC ISO string before sending, and don't send empty strings for end or comment. Show server errors next to the matching fields. Anything that isn't tied to a field, like an overlap or a second ongoing stop on the same line, should show as one message above the submit button (check which key the API uses for those). After a successful save, show a short confirmation and reset the form.
Plain React and simple CSS, no UI library. Structure the page so the list and the summary can go below the form in the next steps.
Please explain in a few sentences how the time zone conversion works, I'll need to explain it myself. Leave the commit to me.
```

### 13. Wed 2026-12-09 14:42 (model: gpt-6-luna)

```text
The form works and I tried it in the browser. Now the list below it, newest first, from /api/stops.
Filters: line (all lines by default) and a date range with two date inputs, defaulting to the last 7 days. The date inputs give local days, so convert them to UTC for the API: "from" is local midnight of the first day, and "to" is local midnight of the day after the last day. That way the last day is fully included and a daylight saving change doesn't break it. Keep the filters in the URL query string, so a refresh keeps them and the summary can use the same range later.
Each row shows the line, start, end, cause, comment and the duration. A stop without an end should have a clear "Ongoing" label and show how long it has been running. An ongoing row also gets a small input for the end time (prefilled with the current time) and a Close button that calls PATCH /api/stops/[id]. Show server errors inside that row. No editing or deleting. Times are displayed in local time.
The list should refresh without a page reload when the form saves a new stop or a stop gets closed. Show a short message when nothing matches the filters.
Tell me briefly how the list refreshes after the form saves, and how the date range is converted. I'll commit after trying it in the browser.
```

### 14. Wed 2026-12-09 15:38 (model: gpt-6-luna)

```text
Why did you use a refresh counter instead of just re-fetching in the list or using router.refresh()? I want to understand the trade-off.
```

### 15. Wed 2026-12-09 15:48 (model: gpt-6-luna)

```text
Imagine two operators have the page open and one of them closes an ongoing stop. The other one still sees it as ongoing and tries to close it too. What happens in the UI and on the server? Do they get a clear message?
```

### 16. Wed 2026-12-09 15:49 (model: gpt-6-luna)

```text
Is any validation done only in the browser, for example the max length of the comment or the end time being after the start? Or is everything also checked on the server? I want to be sure that nothing depends on the form alone.
```

### 17. Wed 2026-12-09 15:52 (model: gpt-6-luna)

```text
The list works. Now the summary under it, using the same date range as the filters (it's in the URL already). Two tables from /api/summary: downtime per line and downtime per cause, each sorted from the biggest, with a simple bar made with CSS next to every row. Show durations in hours and minutes, not milliseconds.
If some of the total comes from stops that are still ongoing, mark that clearly and add a short note under the table saying how it's counted: an ongoing stop counts up to now, or up to the end of the selected range if that comes first. If the range is empty or no stops fall in it, show a short message. If no range is selected, show a hint to pick dates instead of calling the API.
It should refresh by itself when a stop is saved or closed, the same way the list does. Plain CSS, no chart library. I'll commit it after trying it in the browser.
```

### 18. Wed 2026-12-09 16:03 (model: gpt-6-luna)

```text
All three parts are in now. Before I write the docs, I'd like you to go through the whole project the way the people grading it would, using the assignment text (the Technical Assignment docx in my Downloads folder).
Check these things: do the three parts really do what the brief says, and is every rule enforced on the server and not only in the form? Did we add anything that wasn't asked for? Would a fresh clone run with only npm install and npm run dev? Look for problems around time zones, the ends of the date range and ongoing stops. Do the tests cover what is most likely to break? Are there leftover files, unused code or lint warnings? And is there any part I would struggle to explain when they ask me to walk through the code?
Give me a list ordered by importance and say how serious each point is. Don't change anything yet, I want to decide what gets fixed.
```

### 19. Wed 2026-12-09 16:16 (model: gpt-6-luna)

```text
From the review I only want to fix the seed one. If the data file is first created in the evening or on a weekend, the two ongoing stops end up on the previous working day and look like they've been running for a day or more. Make the two ongoing stops start 30 to 120 minutes before the current time, whatever the time of day, still on different lines. The closed stops should stay inside working hours on earlier working days, with no overlaps, and everything must still pass our validation.
Also add one test that generates the seed for a few different moments (a weekday morning right after 07:00 UTC, a weekday evening, a Saturday and a Sunday night) and checks that it doesn't throw, returns 29 stops and has exactly two ongoing ones on different lines. If the seed fails on the first run on someone else's machine the app won't start, so this is the case I most want covered.
Show me the diff when you're done. I'll commit it myself.
```

### 20. Wed 2026-12-09 20:52 (model: gpt-6-luna)

```text
Before the docs, I want to go through all the tests. The assignment says a few meaningful tests are better than many, and I'd rather not hand in tests that only check that zod or the language works.
For each test, tell me in one or two lines what it protects, and whether it would really fail if the code it covers were wrong (for example if a boundary used <= instead of <, or if the line that excludes the stop from its own overlap check was removed). Then give me a short list: keep, merge or remove, with the reason. Be critical, and tell me if some important case isn't covered at all.
Don't change anything yet, I'll decide which ones go.
```

### 21. Wed 2026-12-09 20:57 (model: gpt-6-luna)

```text
Thanks, that was useful and I agree with most of it. I want these changes, and I don't want to end up with more tests than we have now:
1. Replace the combined schema test with one that only checks that a timestamp with an offset (not UTC) is rejected, because we only accept UTC. Drop the unknown line part, that's just zod.
2. Rewrite the second-ongoing-stop test the way you suggested, so it fails if the special rule is deleted.
3. Add the reverse adjacency (the new stop ends exactly when the existing one starts) to the overlap test.
4. In the already-closed test, check the structured marker instead of the message text.
5. In the list filter test, add a stop that starts before "from" and continues into the range.
6. Extend the time-ordering test so it also rejects a start in the future and an end in the future.
Please put everything inside the existing tests where possible. No API tests, I'll note in NOTES that those are missing.
After the changes, run the tests. For the second-ongoing test and the overlap test, temporarily break the rule in the code to show me that the test really fails, then restore it and confirm that git diff touches only test files. I'll commit it myself.
```

### 22. Wed 2026-12-09 21:02 (model: gpt-6-luna)

```text
Now the README. Base it only on what's in the code, don't invent anything. It should say how to run the app and the tests (check which Node version is needed and include it), which libraries we used and why, the validation rules, and how ongoing stops are counted in the summary and why. It should also explain how dates and time zones are handled (UTC storage, local days converted at the edge, the range with the end excluded), how the data is stored and seeded, the assumptions we made, and what's missing or limited: the write queue only works inside one server process, there's no linter, there are no route-level tests and the seed depends on the time it's first created.
Keep it short and plain. Then create an empty NOTES.md with the four questions from the assignment as headings and nothing under them, because I'll write the answers myself. Don't touch AGENTS.md. I'll commit it myself.
```

### 23. Wed 2026-12-09 22:10 (model: gpt-6-luna)

```text
I'm about to submit this, so I want a last check against the assignment (the Technical Assignment docx in my Downloads folder). Go through it requirement by requirement and give me a table: requirement, status (met, partly, not met), and the evidence (file and line, or the command you ran and what it showed). Please run things instead of assuming.
Cover these:
1. The three required parts: logging a stop (with an optional end time), the list (newest first, filters by line and date range, closing an ongoing stop) and the summary (downtime per line and per cause, largest first).
2. The fixed list of lines and causes, and about 30 seed stops across the three lines.
3. Server-side validation: which rules are enforced on the server, and whether any rule exists only in the browser.
4. My two decisions, validation rules and ongoing stops in the summary: are they written in the README and do they match what the code really does?
5. Persistence outside the browser, and that npm install and npm run dev are enough to run it. Run npm test, npx tsc --noEmit and npm run build and tell me the results.
6. Tests: do they cover logic that could really break?
7. Out of scope: did we build anything that wasn't asked for (login, editing or deleting stops, deployment, mobile layout, real-time updates)?
8. Submission files: README.md, PROMPTS.md or prompts/, AGENTS.md, NOTES.md. Do they exist, and does the README match the code?
9. Git: are the commits in a sensible order, is data/stops.json not tracked, and is the working tree clean?
At the end, list anything not met or only partly met, ordered by importance. Don't change any files.
```