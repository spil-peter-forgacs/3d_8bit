# Hollowroot

A first-person 3D pixel adventure that runs in the browser. The lamp of a town hung between giant trees went out nine nights ago. Find out why, go down into the dark, and decide what to do with what you find.

![Title](docs/title.png)

![The far platform](docs/platform.png)

## Play

- **Quickest:** open `play.html` in a browser. It is one self-contained file.
- **From source:** `npm start`, then open http://localhost:8080. It needs Node, but nothing has to be installed.

The two ways of starting keep separate save files, because browsers store saves per address.

| Key | Action |
| --- | --- |
| W A S D, mouse | walk, look |
| E | talk, use, climb |
| Left click | attack |
| 1, 2, wheel | wrench, arc projector |
| Q | eat a glowcap (heals) |
| Shift, Space | run, jump |
| F | hand lamp |
| J | journal |
| F5, F9 | quick save, quick load |
| Esc | pause, save, load, settings |

## What is in it

- The scene: two overgrown platforms, crane, round tower, fallen trunk, laboratory, and an undercroft below
- Five characters with branching dialogue, a shop, two side quests
- Devices: generator, terminal, crane bridge, keypad door, shaft grate, beacon, bell, campfires
- Three kinds of creature and a boss
- A main story with two endings, and a world you can keep walking in afterwards
- Three save slots, autosave and quick save (kept in the browser)

## Where things are

| File | Contents |
| --- | --- |
| `src/world.js` | the place: geometry, lights, moving scenery, undercroft map |
| `src/story.js` | characters, dialogue, quests, shop, pickups, devices |
| `src/actors.js` | character and creature models, creature behaviour, particles |
| `src/main.js` | renderer, player, combat, menus, main loop |
| `src/physics.js` | collision |
| `src/textures.js`, `src/palette.js` | all textures (painted in code) and the colour palette |
| `src/audio.js` | sound and music (synthesised) |
| `src/ui.js`, `style.css` | HUD and menus |

After changing the source, `npm install` once and `npm run build` to refresh `play.html`. `npm test` plays the whole story in a headless browser (run `npx playwright install chromium` once first).

## Credits

[three.js](https://threejs.org) (MIT) and [Pixelify Sans](https://github.com/eifetx/Pixelify-Sans) (OFL) are included with their licences.
