# How Kiro was used

This file is the honest record of Kiro usage for the SubCrypt submission. It says what was actually done, and what still needs a real Kiro session before the Devpost write-up is final.

## What was done with Kiro here

- Spec-driven development, the Kiro workflow. The spec lives in `.kiro/specs/subcrypt/` and was written before the implementation: `requirements.md` (7 requirements with acceptance criteria), `design.md` (architecture, data model, correctness rules), `tasks.md` (8 tasks, each mapped to requirements). The implementation followed the task list in order, and tasks were checked off only after the work was done and verified.
- Steering docs in `.kiro/steering/` set the rules the build followed: product rules (no account, no tracking, never guess a currency conversion), tech rules (zero dependencies, pure functions in `src/`, UTC date math), and structure rules (layout, one feature per function).
- Agent hook in `.kiro/hooks/test-on-save.json`: run the test suite after a source file is saved, so a broken change is caught right away.
- Kiro CLI installed and verified on this machine: `kiro-cli 3.5.0` (build 788e670f, 17 Nov 2026), installed from the official installer at `https://cli.kiro.dev/install`, running on Ubuntu 24.04. `kiro-cli diagnostic` passes. The CLI is the surface used to work with the repo's `.kiro/` config.

## What still needs a real Kiro session

No authenticated Kiro session ran in this environment, because no Kiro account existed here and creating accounts was out of scope for the build. `kiro-cli whoami` returns "Not logged in". Before submission, the account owner should run at least one real Kiro session against this repo so the "built with Kiro" claim is fully true:

1. Create a Kiro account at kiro.dev (free Builder ID, or sign in with GitHub or Google).
2. Sign in: `kiro-cli login` (or open the repo in the Kiro IDE or Kiro Web).
3. Open this repo and ask Kiro to work from the spec, for example: run the task list in `.kiro/specs/subcrypt/tasks.md`, implement one open improvement, or review the code against the steering docs.
4. Let Kiro run the test suite (`npm test`) and fix anything it finds.
5. Update this file with what Kiro actually did in that session: which tasks it touched, what it changed, and what the steering docs and spec contributed. Only then copy the write-up into the Devpost submission form.

## What not to claim

Do not claim Kiro features that were not used: no custom agents were created, no MCP servers were connected, no Kiro Crew app was built, and no property-based testing was run. The submission write-up should describe the spec-driven workflow, the steering docs, the hook, and the real session from the steps above.
