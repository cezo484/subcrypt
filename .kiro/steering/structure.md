# Structure Steering

```
package.json        scripts: start, test
server.js           static server, port 3000
public/
  index.html        page shell
  styles.css        graveyard theme
  app.js            UI wiring, imports ../src/subscriptions.js
src/
  subscriptions.js  core logic and Store
test/
  subscriptions.test.js
.kiro/
  specs/subcrypt/   requirements.md, design.md, tasks.md
  steering/         product.md, tech.md, structure.md
  hooks/            agent hook configs
docs/
  KIRO-USAGE.md     honest write-up of how Kiro was used
  CREDITS.md        how to claim the 4,000 Kiroween credits
```

Rules:

- `src/` stays framework-free and DOM-free so tests can import it directly.
- `public/` holds only files the browser needs.
- `.kiro/` is always committed. Never add it to `.gitignore`.
- One feature per function. Keep functions short enough to read in one screen.
