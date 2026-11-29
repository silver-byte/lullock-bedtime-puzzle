# Lullock

[![make.fun bounty](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/silver-byte/lullock-bedtime-puzzle/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/silver-byte/lullock-bedtime-puzzle/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

A calm, slow rotating-ring bedtime puzzle for desktop Chrome.

Three concentric rings frame a small glowing pearl in a deep-indigo night sky.
Each ring is drawn as an arc band with one gap (a notch). A sleepy firefly light
needs a clear path from the outer edge to the pearl: the puzzle is solved when
all three ring gaps line up along the top channel, so light passes straight
through every ring to the pearl.

There is no score, no timer, and no fail state — nothing fast or flashing. When
the last gap settles, the scene dims to near-dark, a soft breathing circle
appears with "breathe in" / "breathe out" for four slow breaths, and finally a
quiet end card: "Good night." with a small "drift again" button to restart.

## Open it

Serve `game/` with any static server, then open `index.html` in desktop Chrome:

```sh
cd game
python3 -m http.server 8080
# then open http://localhost:8080 in Chrome
```

## Controls

- **Click a ring** to select it, or press **Tab** / **1–3**.
- **Left/Right** or **A/D** rotate the selected ring by one notch (15°) with a
  slow ease.
- **Drag** a ring with the mouse to rotate it notch by notch.

Sound is WebAudio only and begins on the first gesture.

## Screenshot poses

For the maker's screenshots, deterministic still scenes are available via URL
queries, e.g. `?shot=start`, `?shot=play`, `?shot=end`, optionally with `&seed=n`.

## License

MIT. See [LICENSE](LICENSE).