# 23 Floors Up

A raccoon climbs a 25-floor tower and you pick her way up. A browser game for phone, tablet and desktop. Static files, no build step, no outside requests.

## Play

    python -m http.server 8197

Open `http://127.0.0.1:8197/`.

| | Hop left or right | Hug the wall | Pause |
|---|---|---|---|
| Touch | tap the left or right side | keep a finger down | button |
| Keys | arrows, or A and D | space | P or Esc |
| Mouse | click a side | keep the button down | button |
| Gamepad | stick or cross | A | Start |

She climbs by herself. Hop away from sun shades, wet stone, pigeons, flower pots and the window cleaner. Hug the wall when it blows. Snacks and naps on a window ledge fill the grip bar. Three slips end the run. A dodge at the last moment is a close call: time slows, her claws squeak, and close calls in a row are counted.

Add `?bot` to watch it play itself, `?lite` for the phone picture on a desktop, `?full` for the desktop picture on a phone.

## Files

- `js/game.js` the rules, no picture
- `js/main.js` raccoon, camera, screens, what happens when
- `js/raccoon.js`, `js/bones.js`, `js/phys.js` the animal
- `js/world.js` tower, city, light by the hour, weather; `js/props.js` everything on the wall
- `js/kit.js`, `js/fx.js` drawing; `js/audio.js` all sound, made in code; `js/input.js` touch, keys, mouse, gamepad
- `vendor/` three.js and its licence; `assets/` Montserrat (`OFL.txt`) and the raccoon's body, baked by `tools/bake_raccoon.mjs`

## Check

    node js/game.js          rules only, a second or two
    node tools/check.cjs     the page in Chrome, phone and desktop, a whole run

`node tools/check.cjs http://127.0.0.1:8197/ run` does one part (`desk`, `phone`, `run`, `speed`).

## What is true

In June 2018 a raccoon in St. Paul, Minnesota, climbed UBS Plaza, an office tower of 25 floors with rough, stony concrete and rounded columns. Before that, three maintenance workers had pushed a 20-foot length of joined boards up to her on a lower building. She rested on a ledge on the 23rd floor, came down to about the 17th in the evening, went up again and reached the roof between about 2:30 and 3 in the morning. Wet cat food waited there in a live trap. She came down in the freight elevator and was set free outside the city.

Made up: the snacks, donuts, flower pots, sun shades, pigeons, window cleaner, waving people and the dancing elevator man, and that she climbs in one go from the street. The city is drawn after St. Paul but is not a map of it.
