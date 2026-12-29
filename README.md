# Fusetail

A VR-only game for headset browsers. You have no legs: swing your arms to leap and climb, meet people in the hub, and walk through a doorway to play.

**Play:** open https://lele-claude.github.io/fusetail/ in your headset's browser. You need two controllers and clear space at arm's length.

- **Enter VR** takes you to the public hub (up to 8 players in each). Your mic starts off.
- **Make private room** makes a private hub with a 6-character code to share with friends. You can also make or join one inside VR at the pink booth in the hub, to your left when you arrive.
- **Play alone** uses no connection at all.

## Game modes

- **Fuse Tag:** one tail is a burning fuse. Slap someone to pass it on before it burns out. Everyone who isn't holding it then scores. Five rounds.
- **Be the Monster:** touch the mask to be the monster, or ring the bell to hide from one. The monster slaps players to catch them; the others hold a hand to the five lanterns to light them all, or last 90 seconds. Four rounds, and the monster changes each time. Choose between three maps on the board by the start: Lantern Hollow, Shiver Bay and The Big Attic.

Computer-controlled creatures fill the empty places.

## Your name and colour

Set them on the start page, or at the purple booth in the hub, to your right when you arrive. They are saved in that browser. Names are up to 10 letters and numbers, and a filter blocks rude words in English (it won't catch everything).

## Monsters

Pick yours on the right-hand board at the start of Be the Monster. It is used whenever it's your turn, and the trigger fires its power.

- **Grumblemaw, Pounce:** leap far in the direction you look (ready again after 8 seconds).
- **Gloopus, Goo:** drop a puddle that slows people for 12 seconds (9 seconds).
- **Hushwing, Vanish:** almost invisible for 5 seconds (15 seconds).
- **Boomshell, Quake:** throw nearby players up and put out part-lit lanterns (13 seconds).

## Coins and the cosmetic wall

Winning a round earns 100 coins: not holding the fuse when it burns out in Fuse Tag, or in Be the Monster surviving the night, or catching everyone as the monster. You must be there from the start of the round. Spend them on hats, face items and body items at the wall in the middle of the hub. Coins can't be bought with money. Coins and items are saved in that browser only.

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

`src/world.js` holds the hub and maps, `src/profile.js` names, colours and coins, `src/cosmetics.js` the things to wear, `src/games.js` the rules, `src/monsters.js` the monsters, `src/player.js` arm movement, `src/critter.js` the creatures, `src/net.js` rooms and voice, `src/main.js` everything that joins them up.

Built with [three.js](https://threejs.org), [PeerJS](https://peerjs.com) and [obscenity](https://github.com/jo3-l/obscenity) (all MIT).
