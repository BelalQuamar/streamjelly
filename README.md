# Streamjelly

A lightweight movie and TV web player for CasaOS. Browse weekly trends, search TMDB, save a watchlist and reopen recent titles with the last selected season and episode.

![Streamjelly home screen](preview.png)

## Install on CasaOS

1. Open the [raw CasaOS Compose file](https://raw.githubusercontent.com/BelalQuamar/streamjelly/main/Apps/Streamjelly/docker-compose.yml) and copy the whole file.
2. In the CasaOS App Store, choose **Custom Install** and **Import**. Paste the YAML in the Docker Compose tab, submit it and select **Install**.
3. Open **Streamjelly** on the dashboard or visit `http://YOUR-CASAOS-IP:8098`. If port 8098 is occupied, change the host port and Web UI port together. Keep the container port at 8080.
4. For browsing, open **Settings** and enter a [TMDB API Read Access Token](https://www.themoviedb.org/settings/api). Use the long read token. For direct playback, choose Movie or TV show and enter the numeric ID from a TMDB title URL. For example, a URL ending in `/movie/10331-night-of-the-living-dead` has ID `10331`.
5. Select a source and press **Play**. Some players require a second click inside the video. If a player is blocked, choose another source and press **Play** again or use the external link below the player.

The manifest uses the official Node 24 Alpine image on amd64 or arm64. The generated command contains the server and gzip-compressed static files. No host folders, registry login or build on CasaOS are needed. To update, reimport the latest manifest and keep the same address and port to retain browser data.

## Playback and privacy

The browser connects directly to third parties. The server only serves the UI. It has no accounts, media proxy, local file scanner, transcoder or downloads. Keep it on a trusted network. Use HTTPS behind a reverse proxy when handling tokens on shared networks.

- The TMDB read token, watchlist, last source and ten recent titles live in local storage per browser and origin. Clearing site data removes them. Playback timestamps are unavailable across provider origins.
- Metadata and artwork come from TMDB. DeVideoSrc needs an IMDb ID from TMDB and appears only when connected. KinoHub uses Wikidata to look up a Kinopoisk ID for movies.
- The other movie and TV routes are VidSrc, Vidfast, Vidlove, Aether, Vidrift, Vidnest and Frembed. This port excludes Streambert's separate anime scrapers and Electron request interception.
- External players load after you press Play. They can show ads, track visits, open pop-ups or refuse embedding. Avoid installing software or entering credentials in players. Availability depends on provider, title, region and browser. Use only content you have permission to stream.

This product uses the TMDB API but is not endorsed or certified by TMDB.

## Development

Use Node 24 or newer. There are no npm dependencies.

```sh
npm start             # http://localhost:8080
npm run package       # regenerate Apps/Streamjelly/docker-compose.yml after edits
npm test              # route, server and package checks
```

For a standalone image built from source, run `docker build -t streamjelly .` and `docker run --rm -p 8098:8080 streamjelly`.

## License

GPL-3.0, see [LICENSE](LICENSE). The provider definitions and URL builder in [web/sources.js](web/sources.js) are adapted from [Streambert by truelockmc and contributors](https://github.com/truelockmc/streambert/blob/b61acee/src/utils/api.js). Streamjelly is an independent browser port.
