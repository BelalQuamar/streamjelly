import test from "node:test";
import assert from "node:assert/strict";
import { assets, serve } from "./server.js";
import { getSourceUrl, PLAYER_SOURCES } from "./web/sources.js";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
test("all nine movie sources and eight TV routes", () => {
  assert.equal(PLAYER_SOURCES.length, 9);
  for (const s of PLAYER_SOURCES) {
    const id = s.idType === "imdb" ? "tt1234567" : "12345";
    const url = new URL(getSourceUrl(s.id, "movie", id));
    assert.equal(url.protocol, "https:");
    assert.ok(url.pathname.endsWith(id));
    const tv = getSourceUrl(s.id, "tv", id, 3, 7);
    if (s.id === "kinohub") assert.equal(tv, null);
    else assert.match(tv, /\/3\/7|sa=3&epi=7/);
  }
});
test("static server restricts files", async (t) => {
  const server = serve(assets(), 0);
  t.after(() => server.close());
  const get = (path) =>
    fetch("http://localhost:" + server.address().port + path);
  assert.match(await (await get("/")).text(), /Streamjelly/);
  assert.equal((await get("/server.js")).status, 404);
  assert.match(
    (await get("/app.js")).headers.get("content-type"),
    /javascript/,
  );
});
test("CasaOS package contains current assets and server", () => {
  const manifest = readFileSync("Apps/Streamjelly/docker-compose.yml", "utf8");
  const contents = manifest.match(/Buffer.from\("([^"]+)"/)[1];
  assert.deepEqual(
    JSON.parse(gunzipSync(Buffer.from(contents, "base64"))),
    assets(),
  );
  assert.ok(manifest.includes(serve.toString().replaceAll("\n", "\n        ")));
});
