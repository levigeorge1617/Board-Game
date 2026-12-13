# Card art: prompts for painted replacements

Every card now has an illustration. The 59 new ones (the `.jpg` files in `cards/`) were made with the procedural painter in `tools/art/`.
No image model was available, so they are stylised placeholders. They are lit objects in atmospheric scenes, not full paintings like the hero and monster portraits.

To replace one, paint or generate it, save it at **1000×611**, and overwrite the file named below. No code change is needed.
Keep the main subject in the middle half of the image (about 25–75% of the height). The hand view crops the art to a strip across the middle.

**Style prefix for every prompt:**

> Dark fantasy digital painting, painterly brushwork, dramatic rim lighting, deep shadows with one warm or magical light source, cinematic composition, card-game illustration, no text, no border, 16:10 landscape.

To re-render the placeholders, run `node tools/art/render.js` (all cards) or `node tools/art/render.js "Card Name"`.

| Card | File | Prompt (after the style prefix) |
|---|---|---|
| Focus | `cards/focus.jpg` | a wizard's open spellbook on a dungeon lectern, a floating blue orb above it, arcane light swirling |
| Whetstone | `cards/whetstone.jpg` | a warrior's sword drawn across a whetstone, a shower of orange sparks, warm forge light |
| Brace | `cards/brace.jpg` | a knight bracing behind a blue-and-gold heater shield as a blow lands, shockwave rings, city at night |
| Called Shot | `cards/called-shot.jpg` | an arrow in flight striking the bullseye of a target in a dark forest, motion streaks |
| Battle Fury | `cards/battle-fury.jpg` | two battle axes raised over roaring flames, embers rising, ruined city |
| Iron Skin | `cards/iron-skin.jpg` | a steel great-helm glowing with frosty protective magic, cold blue light |
| First Aid | `cards/first-aid.jpg` | healing herbs, a bandage roll and a green potion on mossy stone, soft green light |
| Second Wind | `cards/second-wind.jpg` | a glowing heart wrapped in a swirl of golden wind, sky at dawn |
| Scavenge | `cards/scavenge.jpg` | a leather coin pouch and a playing card spilling coins in the rubble of a ruin |
| Trade Secrets | `cards/trade-secrets.jpg` | two hands exchanging glowing cards, one red, one blue, lantern-lit alley |
| Smoke Bomb | `cards/smoke-bomb.jpg` | a black iron bomb with a lit fuse, thick grey smoke flooding a night street |
| Blink | `cards/blink.jpg` | a hero vanishing in a burst of arcane light and reappearing elsewhere, swirling blue sparks |
| Guardian's Vow | `cards/guardian-s-vow.jpg` | a shield over two crossed swords bathed in holy golden light, an oath being sworn |
| Beacon | `cards/beacon.jpg` | a glowing crystal objective on a stone plinth shining a beam of light over the city |
| Parry | `cards/parry.jpg` | two swords crossing mid-clash, a bright burst of sparks at the point of contact |
| Riposte | `cards/riposte.jpg` | a fencer's sword thrusting back after a block, a pale blue slash of motion |
| Last Stand | `cards/last-stand.jpg` | a battered red shield and a sword planted in the ground in smoking ruins, embers rising, dusk |
| Bodyguard | `cards/bodyguard.jpg` | an armoured knight stepping in front of a companion, raising a shield, monster eyes in the dark |
| Sidestep | `cards/sidestep.jpg` | an adventurer side-stepping out of a fight, leaving blurred after-images, street dust |
| Lucky Charm | `cards/lucky-charm.jpg` | an iron horseshoe, a four-leaf clover and a gold coin glowing with luck |
| Flank | `cards/flank.jpg` | two heroes striking a monster from both sides at once, crossing slash arcs |
| Sunder | `cards/sunder.jpg` | an axe splitting a shield in two, fiery shockwave, shards flying |
| Shield Bash | `cards/shield-bash.jpg` | a shield slamming forward with force, motion lines, impact ring |
| Cleave | `cards/cleave.jpg` | a huge axe swing carving a wide red arc through the air |
| War Cry | `cards/war-cry.jpg` | a war horn sounding, its blast a visible shockwave, heroes rallying in the ruins |
| Frenzy | `cards/frenzy.jpg` | bone-white monster claws tearing through the air leaving red slashes, blood drops |
| Thick Hide | `cards/thick-hide.jpg` | close-up of a monster's scaled, spined armoured hide, dust and embers |
| Carapace | `cards/carapace.jpg` | a monster's armoured carapace of overlapping plates shrugging off a blow, sickly green light |
| Savage Blow | `cards/savage-blow.jpg` | monster claws striking with a red shockwave, blood spraying |
| Dark Ritual | `cards/dark-ritual.jpg` | a skull on a glowing purple summoning circle between candles, minions rising from it |
| Feeding Frenzy | `cards/feeding-frenzy.jpg` | a pack of hunched minions with glowing red eyes swarming forward in a dark street |
| Relentless | `cards/relentless.jpg` | a monstrous beast charging through the city at full speed, dust trailing |
| Overrun | `cards/overrun.jpg` | a monstrous beast crashing to the ground, cracking the street, fire and shockwave |
| Ambush | `cards/ambush.jpg` | a hooded shape lurking in a dark forest, many glowing yellow eyes in the shadows |
| Wall of Bone | `cards/wall-of-bone.jpg` | a wall of stacked bones and skulls rising from the ground, foggy ruins |
| Mind Fog | `cards/mind-fog.jpg` | a hero's cards dissolving into thick grey fog |
| Nightmare | `cards/nightmare.jpg` | a skull at the centre of a purple void vortex, eyes watching from the dark |
| Terrify | `cards/terrify.jpg` | a single huge red monster eye glaring, burst of red light, cowering shadows |
| Scatter | `cards/scatter.jpg` | a crystal objective shattering and its shards flung across the board, violet void light |
| Blood Price | `cards/blood-price.jpg` | a ritual dagger dripping blood into a golden chalice over a red rune circle |
| Cataclysm | `cards/cataclysm.jpg` | meteors raining on a burning city, the ground cracking open |
| Spite | `cards/spite.jpg` | a grinning skull flanked by two daggers, dripping blood |
| Retaliate | `cards/retaliate.jpg` | green ooze tentacles lashing back at an attacker, slime spraying |
| Snare | `cards/snare.jpg` | a sprung iron jaw trap on a forest path |
| Meteor Shower | `cards/meteor-shower.jpg` | flaming meteors streaking down onto the city at night, impact rings |
| Flare | `cards/flare.jpg` | a blast of fire expanding outward in a ring of flame, sky lit orange |
| Scorched Earth | `cards/scorched-earth.jpg` | burning, cracked ground, flames everywhere, embers rising |
| Choking Mist | `cards/choking-mist.jpg` | a sickly green fog rolling through the streets, a faint skull shape inside it |
| Seep | `cards/seep.jpg` | a ghostly grey hand of fog creeping along a city street |
| Smother | `cards/smother.jpg` | a hero engulfed in grey fog, ghostly hands reaching from the mist |
| Pounce | `cards/pounce.jpg` | a huge predatory beast leaping out of a dark forest, jaws open |
| Blood Trail | `cards/blood-trail.jpg` | a trail of blood drops on the street, a beast following the scent in the shadows |
| Maul | `cards/maul.jpg` | close-up of a monster's gaping jaws full of fangs, blood dripping |
| Spawn Pool | `cards/spawn-pool.jpg` | a bubbling pool of green ooze in a dungeon, minions crawling out |
| Absorb | `cards/absorb.jpg` | a glowing green ooze blob pulling its broken pieces back together, swirling energy |
| Hive Mind | `cards/hive-mind.jpg` | a giant green eye with tentacles, many smaller eyes glowing in the dark |
| Misdirection | `cards/misdirection.jpg` | a glowing crystal objective sliding away as a hero reaches for it, violet illusion magic |
| Mirror Image | `cards/mirror-image.jpg` | an ornate gold mirror showing a hooded trickster's reflection, purple sparkles |
| Pickpocket | `cards/pickpocket.jpg` | a shadowy gloved hand lifting a coin pouch, violet night light |
| Hunter's hawk token | `players/hawk.jpg` (square, 600×600) | a hawk in flight, wings swept up, head turned in profile with a hooked beak and amber eye, against a cold dawn sky; it is shown in a small circle, so keep the bird big and centred |
