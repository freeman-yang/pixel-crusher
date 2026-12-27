# PIXEL CRUSHER

[![Pixel Crusher — Demolish Giant Pixel Monuments](cover.png)](https://freeman-yang.github.io/pixel-crusher/)

[Play free](https://freeman-yang.github.io/pixel-crusher/) · [Download the offline game](play.html) · [Report a bug](https://github.com/freeman-yang/pixel-crusher/issues/new)

Carve through a neon pagoda, dodge red rings and take on the three-phase Omega Leviathan. Spend shards between runs, choose temporary powers mid-fight and push into Endless boss tiers. The first run lasts 25 seconds.

## Controls

| Action | Mouse or keyboard | Touch |
| --- | --- | --- |
| Start | Start Run or Space | Start Run |
| Carve | Move the cursor | Drag |
| Shockwave | Click, Space or Shockwave | Tap or Shockwave |
| Tactical Surge | Choose a card or press 1, 2 or 3 | Tap a card |
| Pause | Gear, P or Esc | Gear |
| Sound | Speaker or M | Speaker |

The fullscreen button appears when the browser and embedding page allow it. Use **Share** on a run report to send or copy your score and the play link.

## How to beat the bosses

- Sweep bright tiles and hold the saw over steel. After 38 direct breaks, Golden Overdrive widens the blade and doubles drops for five seconds. At 35% and 70% demolition the clock pauses for a choice of three perks.
- Burst through the Pyramid’s armor and intercept repair drones for 15 base shards. Cut cyan shield relays in the Castle. Get the saw’s center outside red rings within 1.35 seconds.
- Slash the Kaiju’s orbiting minions for lightning. Break pink fuse lines to ignite a whole row. On the Leviathan, watch for reinforcements at 66% remaining and exposed cores at 33%.
- A timeout banks your shards. From Stage 2 onward, damage weakens that boss on retries by up to 70%. Use **Stage select** to farm earlier stages without losing this progress.
- After Stage 5, continue into Endless or **Ascend**. Ascension resets the bank, upgrades, stage unlocks and armor damage. Each Relic Star permanently adds 50% damage and 50% shard gain.

## Saves and privacy

The game needs no account. Progress and settings live in browser storage. **AUTO-SAVED ✓** means the game verified the write. If you see **SESSION ONLY**, export a backup before closing. Use **Settings → Export Save Code** and **Import Save Code** to move between devices, offline files and sites. Codes contain the saved profile in base64 JSON. Keep them private.

Lifetime Stats counts blocks broken, shards earned, highest combo and full clears. These totals survive Ascension. Older saves keep their progress and start any previously untracked totals at zero. Reset Save erases the profile, including stars and lifetime stats.

**Feedback** opens a GitHub issue draft with the selected stage, run count, stars, personal best and viewport size. Review it before submitting. The game never attaches your save code.

### Optional analytics

Both integrations are off by default. Set a GoatCounter site code or GA4 measurement ID in [src/config.js](src/config.js) to enable that provider on hosted pages. Leave both blank for entirely local play. These settings are public. Never put a secret in this file.

The game skips analytics on file URLs, while offline and when Global Privacy Control or Do Not Track is enabled. Providers load asynchronously. Event fields are limited to game actions, progress and a coarse input-device category. Enabled providers receive web requests and may process their own browser or network information. Review provider settings and any consent requirements before enabling them.

The funnel includes `session_start`, `run_start`, `surge_pick`, `run_end`, `stage_clear`, `upgrade_buy`, `ascend`, `share_click` and `feedback_click`. GoatCounter uses the event name as the path and carries details in its title. GA4 uses `game_session_start` for the custom event because [Google reserves session_start](https://support.google.com/analytics/answer/13316687?hl=en).

## Run and publish

The game uses Canvas 2D, Web Audio and native ES modules. No package installation, build tool or external art is required.

- **Offline** — download and open `play.html` in a modern browser. It contains the entire game.
- **Development** — run `python3 -m http.server 8000` in the project directory and visit [localhost](http://localhost:8000/).
- **GitHub Pages** — serve the directory containing `index.html`, `style.css`, `cover.png` and `src/`. Keep the social URLs in `index.html` and the public links in `src/config.js` aligned if you change the host.
- **itch.io** — upload `pixel-crusher.zip` as an HTML game with `index.html` at the ZIP root. Use a 960×640 embed and enable fullscreen access when available.

### Test and package

Run from the project root with Node 22.18+ and the standard ZIP utilities. Regenerate the offline copy after changing the source or configuration.

```sh
for file in src/*.js tests/*.mjs tools/*.mjs; do node --check "$file" || exit 1; done
node tests/sanity.mjs
node tools/offline.mjs
zip -X pixel-crusher.zip index.html style.css play.html cover.png LICENSE src/*.js
unzip -t pixel-crusher.zip
```

The suite checks the launch features with simulated providers, save migration, controls, perks, enemies, upgrade curves and 100 stages. It also replays 26 scripted campaigns. Player results vary with aim, perks and purchase order.

## License

[MIT](LICENSE)
