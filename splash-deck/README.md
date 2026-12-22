# Summatime! · Splash Deck

Splash Deck is a standalone water-blaster range with 13 toys and six respawning targets. It also includes a three-hole bank-shot course at Pelican Pier.

## Play locally

From this folder, run `python3 range-server.py` or double-click [Open Summatime.command](Open%20Summatime.command) on macOS. The launcher opens the rack with Buddy System selected. Choose **Enter range**, tag two imps and fire once more to reel them together.

For the three-hole course, choose **Back** from the rack and **Play course** from the title screen. Clear three seaside holes in as few shots as possible. Hit the middle of an imp to push it straight, or clip one side of its float to send it toward the opposite bumper. A flying imp can launch the next one. The orange blaster holds six shots. Its translucent reservoir shows the water sloshing behind a molded carry loop.

WASD moves, mouse or arrow keys aim, click or Space fires, R refills, and Escape or P pauses. On a touchscreen, use the left pad to move, drag the view to aim, and tap Fire. The game saves your best completed round locally. All models, shaders, sound effects, and the 154 BPM synth and breakbeat score are original to this prototype. Sound starts with the first menu interaction.

## Practice range

When serving the whole repository, open `splash-deck/range/summatime/?mode=range` relative to the site root. The six imps return to their own marked pads five seconds after each pop. The two distant imps drift sideways for tracking practice. Pausing freezes their return timers. Use **Q / E**, the mouse wheel, or the hotbar arrows to cycle all thirteen toys. The three rack shelves let you jump directly to a group. Fire with click or Space, and use **right click or F** for the selected toy’s Action. Touch controls show the Action by name. **R** refills the selected tank. Each blaster remembers its remaining water when you switch.

| Slot | Blaster | Design reference | Practice |
| --- | --- | --- | --- |
| 1 | Water Hammer | Original Pelican Pier pistol | Steer a single imp into a chain with an off-center shot. |
| 2 | Reef Rake | Sulfur’s Breacher 8 | Eight nozzles throw a horizontal fan. Land several droplets on the same float. |
| 3 | Pearl Diver | Sulfur’s Wyatt PULSAR | Hold to collect up to four pearls, then release and steer the volley. |
| 4 | Riptide Rotor | Sulfur’s Klein Bauer | Hold to spin up a sustained jet. Brief trigger releases preserve spin. |
| 5 | Melon Lobber | Sulfur’s Gravita | Draw the elastic sling and release. Longer draws send the balloon farther and soak a wider group. |
| 6 | Buddy System | Bulletstorm’s Flailgun | Tag two imps or an imp and a rail. The third squeeze reels in the tether. |
| 7 | Soap Opera | Unreal Tournament’s Shock Rifle | Blow a bubble, then pierce its middle for a ring or its cheek for a sideways sheet. |
| 8 | Pool Shark | Armed and Dangerous’ Land Shark | Paint a winding wet trail, then send a wind-up shark along it. A dry gap stops it. |
| 9 | Sand Dollar Special | ULTRAKILL’s Marksman | Skip a dollar and shoot it at its crest for a cap ricochet or at the waterline for a low ripple. |
| 10 | Rain Check | Titanfall 2’s Vortex Shield | Hold the canopy open to catch incoming water or fill it under the shower. Release to return one big drop. |
| 11 | Noodle Press | Prey’s GLOO Cannon | Draw a foam bumper, release, then launch a float into it. The first bank tears the noodle loose. |
| 12 | Dad’s Sprinkler | Perfect Dark’s Laptop Gun | Hold for hand squirts, or plant it to catch floats on the slow sweep and fast return. |
| 13 | Lost & Found | Ratchet & Clank’s RYNO 8 | Aim the overhead drain. The clear tank cycles through a skipping flip-flop, folding chair and inflatable orca. |

## Checks

Run these from the `splash-deck` folder with Node.js.

```sh
node tests/summatime.cjs
node tests/summatime-tricks.cjs
```
