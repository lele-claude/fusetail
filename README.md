# Fusetail

A VR-only game for headset browsers. You have no legs: swing your arms to leap and climb, and pass on the burning tail before the fuse runs out.

**Play:** open https://lele-claude.github.io/fusetail/ in your headset's browser and press **Enter VR**. You need two controllers and clear space at arm's length.

## Playing and talking with friends

One person presses **New room** and shares the 6-character code; up to five friends type it and press **Join**. Allow the microphone, then everyone presses **Enter VR**. Friends take the place of computer-controlled creatures, and each voice comes from where that player is.

- Leaving is automatic when the page closes. If the person who made the room leaves, the room ends.
- Voices go directly between players and are not recorded by the game. Direct connections let players in a room see each other's internet (IP) address, so share codes only with people you know.
- The free public [PeerJS](https://peerjs.com) service introduces players to each other.

## Controls

- Push the ground down and back to leap. Hang off an edge and pull to climb. Press a mushroom stem from both sides to go up it.
- Stick: turn. A or X: comfort tunnel on or off. B or Y: mute or unmute your mic.
- Ring the bell to start a match of five rounds.

## Changing the game

Edit the files in `src/`, then rebuild `index.html`:

```bash
npm install
npm run build
```

`src/player.js` holds the movement settings (gravity, jump boost, top speed). `src/world.js` is the level, `src/critter.js` the creatures, `src/main.js` the match rules, `src/net.js` rooms and voice chat.

Built with [three.js](https://threejs.org) and [PeerJS](https://peerjs.com) (both MIT).
