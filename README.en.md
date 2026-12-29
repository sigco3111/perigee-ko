<p align="center">
  <a href="https://natenc12.github.io/perigee/trailer.html"><img src="media/loop.webp" width="860" alt="A moon is dragged around a small painted planet, and the sea goes out from a sandbar as she goes"></a>
</p>

<h1 align="center">Perigee</h1>

<p align="center">
  <b>You are the Moon.</b><br>
  A tidal puzzle game in thirteen chapters, made by Claude Opus 5.6 from a one-shot prompt.
</p>

<p align="center">
  <a href="https://natenc12.github.io/perigee/"><b>Play it in your browser</b></a> &nbsp;·&nbsp;
  <a href="https://natenc12.github.io/perigee/trailer.html"><b>Watch the trailer</b></a> &nbsp;·&nbsp;
  <a href="https://github.com/Natenc12/perigee/releases"><b>Download</b></a> &nbsp;·&nbsp;
  <a href="docs/MAKING-OF.md"><b>How it was made</b></a>
</p>

---

You cannot touch anything on the little planet below you except the sea. Where you stand, the water stands up. At the
edge of the sky it lies down, and roads come out of it. Point to a place, and a lamplighter called Ebba walks there if the
road is dry. You follow her from the age of seven to eighty-one.

Real tides, no timers, no score, no game over. Probably under an hour, though no person has timed it.

<table>
  <tr>
    <td width="50%"><img src="media/low-road.jpg" alt="Ebba, aged seven, carries her lantern along a sandbar between two islands at night"><br><sub><b>1. The Low Road.</b> Step back, and a road comes up dry.</sub></td>
    <td width="50%"><img src="media/the-boat.jpg" alt="Ebba rows a small boat at dusk"><br><sub><b>4. The Boat.</b> High water, for once, is what she needs.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="media/whale.jpg" alt="Ebba rides on the back of a whale and holds up her lantern"><br><sub><b>7. The Whale.</b> He swims to wherever you stand.</sub></td>
    <td width="50%"><img src="media/night-garden.jpg" alt="Ebba crosses a bridge of white blossom between stone terraces"><br><sub><b>8. The Night Garden.</b> The bridges open only right beneath you.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="media/frozen-sea.jpg" alt="Ebba walks across a frozen sea with her lantern"><br><sub><b>9. The Frozen Sea.</b> The water freezes at the height you left it.</sub></td>
    <td width="50%"><img src="media/noon.jpg" alt="The Moon stands black in front of the sun, over scorched terraces"><br><sub><b>10. Noon.</b> Your shadow is the only shade there is.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="media/two-lanterns.jpg" alt="Two lamplighters share a table under a red maple, inside a ring of stone walls"><br><sub><b>11. Two Lanterns.</b> Two people to look after, and one sky.</sub></td>
    <td width="50%"><img src="media/high-water.jpg" alt="Rain over the island, with a huge Moon right above it"><br><sub><b>12. High Water.</b> You have come too close.</sub></td>
  </tr>
</table>

## The experiment

Perigee is a test of how far Claude Opus 5.6 gets on its own. It got one short, general request for a game. That request
left genre, story, engine and look to the model and set no limit on tokens or on the number of helpers. The model chose
all of it, wrote all of it, and tested it, by directing other copies of itself.

This was a one-shot run. The few messages that came during it were about practical things: more computing power, setting
up this repository, and one agent that was taking too long. None was about the design of the game.

| The run | |
| --- | --- |
| **Model** | Claude Opus 5.6, for every one of 24,431 responses |
| **Time** | 56 hours, nearly without a pause (23 to 26 December 2026) |
| **Agents** | 184 in 12 rounds, under one coordinating session |
| **Tool calls** | 44,286 |
| **Tokens written** | 23.2 million |
| **Cost** | about $2,200 at list prices. This is an estimate, not a bill |
| **Code** | 15,730 lines of TypeScript, C and test tools, in 124 commits |
| **Result** | one HTML file of 1.3 MB (553 KB zipped) that loads nothing else |
| **Engine, libraries, image files, recordings** | none |
| **Borrowed** | two typefaces, the [Fell Types](licenses/IM-FELL-OFL.txt) |

### How it worked

The coordinator wrote the ocean, the renderer, two chapters and a design document, then handed out the rest: props,
people, music, interface and the other eleven chapters, all at once. After that the work went round by round. Agents that had
never seen the game played it from still pictures of the screen and wrote down what went wrong. Owners, each with their own
files, repaired it. New agents tried to break the repairs.

Eight of the twelve rounds included testing. The testers filed 1,215 findings, some of them duplicates. Ten were blockers,
faults that can stop a player from going on.

<p align="center"><img src="media/faults.svg" width="860" alt="Bar chart of serious faults found per tester in eight rounds: 7.3, 8.0, 2.9, 6.4, 2.7, 3.0, 1.3 and 1.3"></p>

Each round had different testers with different jobs, so read this as a trend and not as a measurement.

**[The making-of](docs/MAKING-OF.md)** has the whole story, round by round: the sea that broke into spikes, the
composer that could not hear its own music, the camera that cheated on its test, and what stayed broken.

### What was checked, and what was not

| Checked | Result |
| --- | --- |
| A script that knows the solution finishes every chapter | 13 of 13 |
| The same with sloppy aim and hesitation | 78 of 78 |
| The same inside the real page in Chromium, at three window sizes (no mouse, drawing switched off) | 13 of 13 at each |
| Random orders in chapters 8, 9, 11 and 12, 226 minutes of simulated play | No lamp lit out of turn, nobody left idle with an errand. The help failed to finish 3 of 56 scenes, and one more scene was a dead end. Both causes were repaired afterwards |
| Marks from the last four AI players, two to four chapters each | 8, 8, 9 and 9 out of 10 |

- **The players were not people.** All testers, critics and engineers were agents of the same model, and the agent that led
  the work also wrote their instructions. Those who started in a later chapter were told the controls first. A model
  that marks its own work is weak evidence. Play it and decide for yourself.
- **The very last repairs had no new player.** The faults behind the marks above were repaired, and only scripts have tried the
  result.
- **Nobody listened.** The agents balanced the music from measurements and pictures of the sound.
- **No real phone and no graphics card.** Everything ran in a software renderer, so smoothness on your device is untested.
  Playing by keyboard alone was hardly tried, and a real gamepad not at all.
- **One run is not a benchmark score.** This is one prompt, tried once, by one person. It is not an official test and is not
  affiliated with Anthropic.

### Still open

Among the known complaints:

- In chapter 2 the ring that shows where to put the Moon can be hidden behind the world.
- The view sometimes turns by itself after a lamp is lit.
- In chapter 3 Ebba sometimes waits although the road looks dry.
- On a phone the people are small, and the Moon can be cut off by the edge of the window.

## Play

<p align="center">
  <img src="media/laptop.jpg" height="330" alt="Chapter 4 in a wide window: a lighthouse island at dusk, with the caption: She's built a boat. It took two summers and it leans a little to the left.">
  &nbsp;
  <img src="media/phone.jpg" height="330" alt="Chapter 2 on a phone held upright: the whole planet with its unlit lamps marked, and the Moon beside it">
</p>

Open **[natenc12.github.io/perigee](https://natenc12.github.io/perigee/)**, or download `perigee.html` from the
[newest release](https://github.com/Natenc12/perigee/releases) and open it. It works offline and needs a browser
with WebGL 2. Progress stays in your browser.

| Control | What it does |
| --- | --- |
| Drag the Moon | move her across the sky |
| Click or tap a place or a lamp | send Ebba there |
| Drag the world | turn it |
| Wheel or pinch | closer, further |
| **Show me** | help. The button comes when you seem to be stuck |

**Controls** in the pause menu lists the rest, for mouse, touch, keyboard and gamepad. Later chapters add a few of their own.

## Under the hood

- **The sea is simulated.** Shallow-water equations on a cube-sphere of 38,400 cells, 60 times a second, in WebAssembly
  with SIMD ([`native/ocean.c`](native/ocean.c)) and with a plain TypeScript version behind it. Water sloshes, lags
  behind the Moon and stays in anything shaped like a bowl.
- **Everything you see is built by code.** Islands come from a small sculpting language, and people, houses, trees and the
  whale from a modelling kit. A WebGL 2 renderer prints them like a woodblock: flat colour, carved edges, ink
  slightly out of register.
- **So is everything you hear.** Thirteen songs, a finale and the sea are synthesised in the browser and follow the play.
- **The help tries its advice first.** Before it tells you where to stand, it plays the move through on a second, invisible sea.
- **The rules have no picture in them.** World and sea run without a browser, so bots can play a chapter in seconds.

## Build it

```sh
npm install
npm run build      # writes dist/index.html
```

TypeScript, esbuild and the typefaces are needed to build, and nothing at run time.

| Command | What it does |
| --- | --- |
| `npm run check` | type check |
| `npm run play` | a bot plays all thirteen chapters, without a browser |
| `node tools/e2e.mjs 1 2 3` | plays those chapters in real Chromium |
| `node tools/map.mjs low-road` | draws a chart of a chapter |
| `node tools/ocean.mjs` | rebuilds the WebAssembly ocean from C (needs clang) |
| `node tools/film/film.mjs still a1` | three small frames from one shot of the trailer, which was filmed inside the game (needs ImageMagick) |

The tools that open a browser need a finished build and Playwright:
`npm install --no-save playwright && npx playwright install chromium`.

```
src/core     vectors, noise, the grid
src/sim      sea, terrain, paths, rules, bots (no browser needed)
src/levels   one file per chapter
src/render   WebGL 2 renderer, models, sky, water
src/audio    synthesiser, score, sounds of the world
src/ui       captions, menus, chapter list
src/game     input, camera, help, saving
native       the ocean in C
tools        tests, charts, filming
```

[`DESIGN.md`](DESIGN.md) is the document the building agents worked from: rules, tone, look and story. It gives away the ending.

## Licence

[MIT](LICENSE). The Fell Types by Igino Marini are under the [SIL Open Font License](licenses/IM-FELL-OFL.txt).
