# Tech Steering

Stack: Node.js 20 or newer, ECMAScript modules, zero dependencies. No framework, no build step, no bundler.

Rules:

- Core logic lives in `src/` as pure functions. It must never touch the DOM or storage directly.
- The browser app imports the same core module the tests use. One source of truth.
- Dates are ISO strings (`YYYY-MM-DD`). Date math uses UTC midnight.
- Money is a plain number in major units. Round to two decimals only for display.
- Tests use `node:test` and `node:assert/strict`. No test framework.
- The server is a static file server only. It holds no state.
- Never add a dependency to solve something ten lines of code can do.
