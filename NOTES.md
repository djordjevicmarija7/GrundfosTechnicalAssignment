# Notes

## How long did you actually spend?
About 4 hours of active work: planning on Tuesday evening, most of the work on Wednesday, and the final checks on Thursday before sending.

## Where did the AI get something wrong or go in a direction you did not want?
- `create-next-app` failed, so the agent set the project up by hand. Because of that no linter was configured; I left it and listed it as a limitation.
- The agent got Vitest working with `--legacy-peer-deps`, which is not stored anywhere, so a plain `npm install` could fail on another computer. I cloned the repository into an empty folder and ran `npm install`, `npm test` and `npm run dev` to check; everything passed.
- A test for the "second ongoing stop" rule still passed when I removed the rule, because the overlap check already caught that case. I found it when I went through all the tests with the agent. It was rewritten, and I confirmed it now fails when the rule is broken.
- The seed put the ongoing stops on the previous working day when the file was first created in the evening or at a weekend, so they looked like they had been running for more than a day. I found it in the review; it was fixed and covered by a test.

## Which parts did you write or change by hand, and why?
The agent wrote the code. I made the decisions it had to follow: no overlapping stops on a line, one ongoing stop per line, no times in the future, UTC storage with local calendar days, how ongoing stops count in the summary, and which tests to keep. I edited `.gitignore`, created `AGENTS.md` from rules suggested in the planning chat, edited the README by hand, and tested the UI and the validation rules myself. I also sent the agent's replies and files to chat assistants (Claude, ChatGPT) so they could explain them, because I wanted to understand everything I submit.

## What is unfinished, and what would you do next with one more day?
No route-level tests (400, 404 and 409 were only tried by hand), no linter, and `AGENTS.md` says "repository interface" while the code uses a concrete `StopStore` class. With one more day: route-level tests, a linter, a repository interface with a SQLite option, and live-updating durations for ongoing stops.