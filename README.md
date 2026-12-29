# Fusetail

A VR-only game for headset browsers. You have no legs: swing your arms to leap and climb, meet people in the hub, and walk through a doorway to play.

**Play:** open https://lele-claude.github.io/fusetail/ in your headset's browser. You need two controllers and clear space at arm's length.

- **Enter VR** takes you to the public hub (up to 8 players in each). Your mic starts off.
- **Make private room** makes a private hub with a 6-character code to share with friends. You can also make or join one inside VR at the pink booth in the hub, to your left when you arrive.
- **Play alone** uses no connection at all.

## Game modes

- **Fuse Tag:** one tail is a burning fuse. Slap someone to pass it on before it burns out. Everyone who isn't holding it then scores. Five rounds.
- **Be the Monster:** touch the mask to be the monster, or ring the bell to hide from one. The monster slaps players to catch them; the others hold a hand to the five lanterns to light them all, or last 90 seconds. Four rounds, and the monster changes each time.

Computer-controlled creatures fill the empty places.

## Controls

- Push the ground down and back to leap. Hang off an edge and pull to climb. Press a stem from both sides to go up it.
- Stick: turn. A or X: comfort tunnel. B or Y: your mic on or off.
- Point at a player and pull the trigger to mute or unmute them. Press the stick in to mute everyone.

## Safety and privacy

- The public hub is open to anyone with the link, and nobody moderates it. Don't share personal details there.
- Players connect directly to each other, so others in a room could find out your internet (IP) address. The game doesn't record voices.
- The free public [PeerJS](https://peerjs.com) service introduces players to each other. One player's headset runs each room; in the public hub another takes over if they leave, and games in progress restart.

## Changing the game

Edit the files in `src/`, then rebuild `index.html`:

```bash
npm install
npm run build
```

`src/world.js` holds the three places, `src/games.js` the rules, `src/player.js` arm movement, `src/critter.js` the creatures, `src/net.js` rooms and voice, `src/main.js` everything that joins them up.

Built with [three.js](https://threejs.org) and [PeerJS](https://peerjs.com) (both MIT).
