# How Kiro was used

This file is the honest record of Kiro usage for the SubCrypt submission. It says what was actually done, including the real authenticated Kiro session on 28 Nov 2026.

## What was done with Kiro here

- Spec-driven development, the Kiro workflow. The spec lives in `.kiro/specs/subcrypt/` and was written before the implementation: `requirements.md` (7 requirements with acceptance criteria), `design.md` (architecture, data model, correctness rules), `tasks.md` (8 tasks, each mapped to requirements). The implementation followed the task list in order, and tasks were checked off only after the work was done and verified.
- Steering docs in `.kiro/steering/` set the rules the build followed: product rules (no account, no tracking, never guess a currency conversion), tech rules (zero dependencies, pure functions in `src/`, UTC date math), and structure rules (layout, one feature per function).
- Agent hook in `.kiro/hooks/test-on-save.json`: run the test suite after a source file is saved, so a broken change is caught right away.
- Kiro CLI installed and verified on this machine: `kiro-cli 3.5.0` (build 788e670f, 17 Nov 2026), installed from the official installer at `https://cli.kiro.dev/install`, running on Ubuntu 24.04. `kiro-cli diagnostic` passes. The CLI is the surface used to work with the repo's `.kiro/` config.

## Real Kiro session

An authenticated Kiro session ran against this repo on 28 Nov 2026 (details in the record below). The earlier "Not logged in" state no longer applies: `kiro-cli whoami` returns the account owner's Builder ID login.

## What not to claim

Do not claim Kiro features that were not used: no custom agents were created, no MCP servers were connected, no Kiro Crew app was built, and no property-based testing was run. The submission write-up should describe the spec-driven workflow, the steering docs, the hook, and the real session recorded below.

## Real session record

- Date: 28 Nov 2026
- Surface used: Kiro CLI (`kiro-cli chat`, non-interactive, model claude-sonnet-4.5)
- Account: mehmet.10gann@gmail.com (Kiroween credits redeemed 28 Nov 2026)
- Tasks Kiro touched: a follow-up improvement on task 2 (core module) and task 3 (test suites) from `.kiro/specs/subcrypt/tasks.md`. Kiro read the spec and steering docs, then picked one missing piece itself.
- Changes Kiro made: added `calculateNextRenewal(cycle, fromDate)` to `src/subscriptions.js`, a pure helper that computes the next billing date for weekly, monthly, quarterly, and yearly cycles, with month-end handling. Added 3 tests for it in `test/subscriptions.test.js` covering each cycle, month-end and leap-year cases, and invalid input.
- Test result after the session: `npm test` 31/31 pass (28 before, 3 new), verified again outside the Kiro session.
- What the spec and steering docs contributed: the tech steering's UTC date math rule shaped the implementation, and the existing defensive pattern (return null on invalid input, as in `daysSince`) set the error handling. The requirements' billing-cycle definitions fixed the four supported cycles.
