# Fusetail

A VR-only game for headset browsers. You have no legs: swing your arms to leap and climb, and pass on the burning tail before the fuse runs out.

**Play:** open https://lele-claude.github.io/fusetail/ in your headset's browser and press **Enter VR**. You need two controllers and clear space at arm's length.

## Controls

- Push the ground down and back to leap. Hang off an edge and pull to climb. Press a mushroom stem from both sides to go up it.
- Stick: turn. A or X: comfort tunnel on or off.
- Ring the bell to start a match of five rounds.

## Changing the game

Edit the files in `src/`, then rebuild `index.html`:

```bash
npm install
npm run build
```

`src/player.js` holds the movement settings (gravity, jump boost, top speed). `src/world.js` is the level, `src/critter.js` the creatures, `src/main.js` the match rules.

Built with [three.js](https://threejs.org) (MIT).
