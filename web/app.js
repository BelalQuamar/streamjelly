import { PLAYER_SOURCES, getSourceUrl } from "./sources.js";
const $ = (id) => document.getElementById(id);
const db = localStorage;
let token = db.getItem("tmdb"),
  page = "movie",
  current,
  revision = 0,
  playback = 0;
const list = JSON.parse(db.getItem("list") || "{}");
const recent = JSON.parse(db.getItem("recent") || "[]");
const key = (item) => item.kind + "-" + item.id;
const name = (item) => item.title || item.name || "TMDB #" + item.id;
function el(tag, text, cls) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
async function tmdb(path, auth = token) {
  const response = await fetch("https://api.themoviedb.org/3/" + path, {
    headers: { Authorization: "Bearer " + auth },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok)
    throw Error(
      response.status === 401
        ? "Check your TMDB read token in Settings."
        : "TMDB error " + response.status,
    );
  return response.json();
}
function configure() {
  $("token").value = token || "";
  $("error").textContent = "";
  $("config").showModal();
}
$("connect").onclick = $("settings").onclick = configure;
for (const button of document.querySelectorAll(".close"))
  button.onclick = () => button.closest("dialog").close();
$("setup").onsubmit = async (e) => {
  e.preventDefault();
  const value = $("token").value.trim();
  $("error").textContent = "Checking…";
  try {
    if (value) await tmdb("configuration", value);
    if (!$("config").open) return;
    token = value;
    db.setItem("tmdb", token);
    $("config").close();
    navigate("movie");
  } catch (err) {
    $("error").textContent = err.message;
  }
};
function section(title, items) {
  const grid = el("div", "", "grid");
  $("catalog").append(el("h2", title), grid);
  for (const item of items) {
    const card = el("button", "", "card");
    if (item.poster_path) {
      const poster = el("img", "");
      poster.alt = "";
      poster.loading = "lazy";
      poster.src = "https://image.tmdb.org/t/p/w342" + item.poster_path;
      card.append(poster);
    } else card.append(el("div", "▶", "placeholder"));
    card.append(
      name(item),
      el(
        "span",
        [
          item.kind === "tv" ? "TV show" : "Movie",
          (item.release_date || item.first_air_date || "").slice(0, 4),
        ]
          .filter(Boolean)
          .join(" · "),
      ),
    );
    card.onclick = () => openItem(item);
    grid.append(card);
  }
}
async function navigate(next, query = "") {
  const request = ++revision;
  page = next;
  const saved = page === "list";
  $("catalog").replaceChildren();
  $("welcome").hidden = !!token || saved;
  $("search").hidden = !token || saved;
  $("query").value = query;
  if (!saved) $("kind").value = page;
  document
    .querySelectorAll("nav button")
    .forEach((b) => b.classList.toggle("active", b.dataset.page === page));
  if (saved) {
    section("My list", Object.values(list).reverse());
    if (!Object.keys(list).length)
      $("catalog").append(
        el("p", "Open a title and select + My list to save it here."),
      );
    return;
  }
  if (!query && recent.length) section("Recently opened", recent);
  if (!token) return;
  const status = el("p", "Loading…");
  $("catalog").append(status);
  try {
    const data = await tmdb(
      query
        ? "search/" + page + "?query=" + encodeURIComponent(query)
        : "trending/" + page + "/week",
    );
    if (request !== revision) return;
    status.remove();
    section(
      query ? "Results for “" + query + "”" : "Trending this week",
      data.results.map((item) => ({ ...item, kind: page })),
    );
    if (!data.results.length)
      $("catalog").append(el("p", "No matches. Try another title."));
  } catch (err) {
    status.textContent = err.message;
  }
}
document
  .querySelectorAll("[data-page]")
  .forEach((b) => (b.onclick = () => navigate(b.dataset.page)));
$("search").onsubmit = (e) => {
  e.preventDefault();
  navigate(page, $("query").value.trim());
};
$("quick").onsubmit = (e) => {
  e.preventDefault();
  openItem({ kind: $("kind").value, id: Number($("number").value) });
};
const warning =
  "External players may open pop-ups, show ads or block embedding. If playback fails, try another source. Only stream content you have permission to watch.";
function stop() {
  playback++;
  $("screen").replaceChildren();
  $("hint").textContent = warning;
}
$("details").onclose = stop;
for (const id of ["source", "season", "episode"]) $(id).oninput = stop;
function saveLabel() {
  $("save").textContent = list[key(current)] ? "✓ In my list" : "+ My list";
}
$("save").onclick = () => {
  const k = key(current);
  if (list[k]) delete list[k];
  else list[k] = current;
  db.setItem("list", JSON.stringify(list));
  saveLabel();
  if (page === "list") navigate(page);
};
function showInfo() {
  $("title").textContent = name(current);
  $("summary").textContent = current.overview || "";
  $("hero").style.backgroundImage = current.backdrop_path
    ? 'linear-gradient(90deg,#081425fa,#08142599),url("https://image.tmdb.org/t/p/w1280' +
      current.backdrop_path +
      '")'
    : "none";
}
async function openItem(item) {
  stop();
  current = { ...item };
  const movie = item.kind === "movie";
  const last = recent.find((i) => key(i) === key(item));
  for (const id of ["season", "episode"]) {
    $(id).parentElement.hidden = movie;
    $(id).value = last?.[id] || 1;
  }
  $("source").replaceChildren();
  for (const s of PLAYER_SOURCES) {
    if ((s.movieOnly && !movie) || (s.idType === "imdb" && !token)) continue;
    $("source").add(
      new Option(
        [s.label, s.note].filter(Boolean).join(" "),
        s.id,
        false,
        s.id === (db.getItem("source") || "vidsrc"),
      ),
    );
  }
  showInfo();
  saveLabel();
  $("details").showModal();
  if (!item.title && !item.name && token) {
    const opened = current;
    try {
      const info = await tmdb(item.kind + "/" + item.id);
      if (current !== opened) return;
      const {
        title,
        name,
        overview,
        poster_path,
        backdrop_path,
        release_date,
        first_air_date,
      } = info;
      Object.assign(current, {
        title,
        name,
        overview,
        poster_path,
        backdrop_path,
        release_date,
        first_air_date,
      });
      showInfo();
    } catch {
      if (current === opened)
        $("hint").textContent =
          "Metadata unavailable. Check the ID or try playback directly.";
    }
  }
}
async function resolveId(source, item) {
  if (source.idType === "imdb") {
    const ids = await tmdb(item.kind + "/" + item.id + "/external_ids");
    if (/^tt\d+$/.test(ids.imdb_id)) return ids.imdb_id;
  } else if (source.idType === "kinopoisk") {
    if (!/^\d+$/.test(item.id)) throw Error("Invalid ID");
    const query =
      'SELECT ?kp WHERE { ?item wdt:P4947 "' +
      item.id +
      '" . ?item wdt:P2603 ?kp . } LIMIT 1';
    const response = await fetch(
      "https://query.wikidata.org/sparql?format=json&query=" +
        encodeURIComponent(query),
      { signal: AbortSignal.timeout(10000) },
    );
    const id = (await response.json()).results.bindings[0]?.kp.value;
    if (/^\d+$/.test(id)) return id;
  } else return item.id;
  throw Error("No matching ID.");
}
$("play").onclick = async () => {
  if (
    current.kind === "tv" &&
    ["season", "episode"].some((id) => !$(id).reportValidity())
  )
    return;
  stop();
  const request = playback;
  const source = PLAYER_SOURCES.find((s) => s.id === $("source").value);
  $("hint").textContent = "Opening " + source.label + "…";
  try {
    const id = await resolveId(source, current);
    if (request !== playback) return;
    const season = $("season").valueAsNumber,
      episode = $("episode").valueAsNumber;
    const frame = el("iframe", "");
    frame.title = name(current);
    frame.allow = "autoplay; fullscreen; picture-in-picture";
    frame.referrerPolicy = "origin";
    frame.src = getSourceUrl(
      source.id,
      current.kind,
      id,
      season,
      episode,
      {},
      "71f1d8",
    );
    const link = el("a", "Open " + source.label + " in a new tab ↗");
    link.href = frame.src;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    $("screen").append(frame, link);
    $("hint").textContent = warning;
    frame.scrollIntoView({ block: "nearest" });
    db.setItem("source", source.id);
    const index = recent.findIndex((i) => key(i) === key(current));
    if (index >= 0) recent.splice(index, 1);
    recent.unshift({ ...current, season, episode });
    recent.length = Math.min(recent.length, 10);
    db.setItem("recent", JSON.stringify(recent));
    if (page !== "list" && !$("query").value) navigate(page);
  } catch (err) {
    if (request === playback)
      $("hint").textContent = err.message + " Try a different source.";
  }
};
navigate(page);
