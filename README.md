# Last Bearing

A solo, five-round geography game inspired by the street-view guessing format. Look around a real 360° street panorama, pan and zoom the map, and place a guess. You get up to 5,000 points per round. The game shows the true location, distance, and running total after each guess.

## Run locally

With Python 3 installed, run `python3 -m http.server 8000 --bind 127.0.0.1` from this folder and open <http://127.0.0.1:8000/>. Alternatively, `npm start` runs the same command. No package install, account, API key or build step. A network connection is needed for the photographs. The world map is bundled.

Use a mouse, touch or keyboard. Drag the panorama to look around; use the viewer's `+` and `−` buttons to zoom. When the panorama has focus, arrows look around and `+` / `−` zoom. On the map, drag to pan and tap or click to place a pin; with keyboard focus, use the arrows to move the centre crosshair and Enter to place your pin. The map centres on the guess and the actual location after scoring: `G` is your guess and `A` is the answer.

## Imagery and map

v0.1.0 draws five rounds from 29 curated inputs from the [Panoramax federated catalogue](https://docs.panoramax.fr/federated-catalog/overview/). The set includes photographs from Europe, Asia, North and South America, and Oceania. It is not worldwide street coverage: the round deck prioritises different countries, the panoramas show one fixed camera spot per round, and there is no walking between photos. There is no multiplayer or shared leaderboard. The built-in source shuffles the curated pool on every play; it does not query the live catalogue on every round. A failed image is skipped; if several in a row cannot load, the game shows a retry control instead of scoring an unseen street.

Photographs are requested directly from their Panoramax hosts, not redistributed in this repository. The photographer or source and capture date appear below each panorama, along with its licence. Round results include the catalogue source. Individual licences are either [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) or [Open Licence 2.0](https://alliance.numerique.gouv.fr/licence-ouverte-open-licence/). `locations.js` lists the individual references. The viewer projects the panoramas for display. It does not change the source files. The map and city data are public domain from [Natural Earth](https://www.naturalearthdata.com/), with country boundaries adapted from [world-atlas](https://github.com/topojson/world-atlas).

The source adapter in `app.js` supplies a deck and loads a photo; each location provides the image URL, longitude and latitude, heading, reveal label and attribution. Other adapters can supply the same fields. This is a client-side game; correct locations are in the data and are not hidden from source inspection.

## Checks

Run `npm test` with Node.js 20 or newer to check the distance formula, scoring and round selection. No installed packages needed.
