import { readFileSync } from "node:fs";
import { createServer } from "node:http";

export function serve(files, port = 8080) {
  const types = {
    html: "text/html",
    css: "text/css",
    js: "text/javascript",
    svg: "image/svg+xml",
  };
  return createServer((req, res) => {
    let path = req.url.split("?")[0];
    if (path === "/") path = "/index.html";
    if (!Object.hasOwn(files, path)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      "Content-Type": types[path.split(".").pop()] + "; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy":
        "default-src 'self'; connect-src https://api.themoviedb.org https://query.wikidata.org; img-src 'self' https://image.tmdb.org; frame-src https:; base-uri 'none'; form-action 'none'",
    });
    res.end(files[path]);
  }).listen(port);
}
export function assets() {
  return Object.fromEntries(
    ["index.html", "icon.svg", "style.css", "app.js", "sources.js"].map(
      (file) => [
        "/" + file,
        readFileSync(new URL("./web/" + file, import.meta.url), "utf8"),
      ],
    ),
  );
}
if (import.meta.main) serve(assets(), Number(process.env.PORT || 8080));
