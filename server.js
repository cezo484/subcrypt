// SubCrypt static server. Zero dependencies. Serves public/ at / and src/ at /src/
// so the browser imports the same core module the tests use.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));
const port = Number(process.env.PORT || 3000);

const types = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
};

function safePath(urlPath) {
  let path = decodeURIComponent(urlPath.split("?")[0]);
  if (path === "/") path = "/index.html";
  if (path.startsWith("/src/")) {
    return join(root, normalize(path.slice(1)));
  }
  return join(root, "public", normalize(path).replace(/^(\.\.[/\\])+/, ""));
}

const server = createServer(async (req, res) => {
  try {
    const file = safePath(req.url || "/");
    if (!file.startsWith(root) || file.includes("/.kiro/") || file.includes("/node_modules/")) {
      res.writeHead(403, { "content-type": "text/plain" });
      res.end("Forbidden");
      return;
    }
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("Not found");
  }
});

server.listen(port, () => {
  console.log(`SubCrypt running at http://localhost:${port}`);
});
