# Simulation report: edge cases, Flee, and balance

`tools/simulate.js` plays full games with simple bots on random 36 × 24
city boards built from the prefab buildings. It uses the game's own hero,
monster and card data. Every time a game hits a situation the written rules
don't settle, it counts it. It also compares rule variants side by side.

```
node tools/simulate.js 200 current
node tools/simulate.js 200 landing=strike,aim=1,grid=1,obj=2d6
```

Unless a section says otherwise, each line below is 200 games per monster.

## What the bots do (and don't)

* **Heroes** draw cards, revive fallen allies, walk to the nearest objective
  and work it. They hit minions in the way and shove the monster when they can.
  They play roll boosts, heals, Revive, Iron Skin, Brace and Smoke Bomb. They
  **ignore danger**: they never hide. That favours the monster.
* **Monsters** follow their card: grid rolls, sight, blast, cloud, stalk,
  minions, barriers and ladders. They play their deck greedily with a d6 of ☼
  each turn.
* **Not modelled:** most unique hero powers (pets, Druid forms, the
  Enchantress, Wizard swaps), Lock and Key, and Rally the Party. Treat the
  numbers as *directions*, not final balance.

## 1. Your Flee idea: "each step away costs damage"

The idea was that a hero could pay life for extra Flee steps, to get clear of
damage still to come. To be worth it, there has to be damage left to dodge
after the hero's fight. Here is how much there is:

| Monster | Wounds per game | …taken after the hero's first fight that turn |
|---|---|---|
| Maraurn'Zol | 8.2 | 1.1 (14%) |
| The Fog | 5.3 | 0.2 (4%) |
| Ghathag | 12.0 | 3.9 (33%, the stalk) |
| Oblex | 10.2 | 3.6 (35%, minions) |
| Wyht | 21.4 | 4.2 (20%) |

With "1 life per extra step", heroes spent about 2.3 life per game and avoided
0.6 wounds at best (against Ghathag). Monster wins went **up**: Fog 7→10%,
Oblex 10→16%, Wyht 51→55%. For the AoE monsters there's almost no follow-up
damage to escape: the hit you're standing in is the whole turn. Paying life to
run is a trap, so it's **not adopted**. The guidebook now says plainly that
fleeing never costs life.

**What does make "where you stand in the blast" matter** is an AoE
*gradient*: the impact square or cloud centre rolls +1 attack die, and each
ring outward rolls 1 fewer. It's close to neutral (Maraurn'Zol 2%→1%,
Fog 7%→5%). It's a flavour option, not a fix, and it isn't applied.

## 2. Edge cases found, and the rule now written

| What happened (times seen across games) | Rule now in the guidebook / cards |
|---|---|
| Maraurn'Zol, Oblex and Wyht have **no written move distance** (1,231 moves in 200 Maraurn'Zol games) | A move is up to the monster die (d6) unless the card says otherwise |
| **Grid roll on 36 × 24 with real dice?** No single die covers 36 or 24 | Columns: d6 block + d6; rows: d4 block + d6. Uniform over the board |
| Grid roll **lands inside a building** (≈1 roll in 5); Ghathag can't enter buildings | Landing inside = entering (heroes inside may step away); Ghathag takes the nearest outside square |
| Grid roll lands on a **minion, objective, barrier, gravestone or the clone** | Nothing happens to that piece; the monster takes the nearest free square |
| A hero both **seen and inside the blast** (189 times) | One fight per hero per landing; targets fixed at landing, before any Flee |
| **Pushes**: through doors, into buildings, Ghathag/Fog into a doorway | A push stops at walls, doors, the board edge and pieces |
| **Flee** through a door (an action?); nowhere to step | Flee steps are free through doors; with no free square you stay put |
| Monster ◇ (e.g. The Fog's 7◇ "kill 2") **won games instantly** mid-heroes'-turn | Monster ◇ triggers at the start of the monster's next turn: the heroes get one turn to hide, revive or win |
| **Brace / Guardian's Vow** ("this turn") expired before any defense (318–393 times) | "Until your next turn" / "next defense" effects last through the other side's turn |
| **Thick Hide / Carapace**: same bug, mirrored (the monster is shoved on the heroes' turn) | Now "until your next turn" |
| **Counter Spell** can never be played (hero cards only on the heroes' turn) | Played on the monster's turn, the moment it plays a card |
| **Surprise Attack** + "landing on a hero kills it" = a 0-cost guaranteed kill | Can't choose a square with a piece on it |
| **Revive card** worked from anywhere | The gravestone must be next to you, like the action revive |
| **Wall of Bone** is "2x1" but barriers are 1 square | Two 1-square barriers side by side, 2 life each |
| **Lock and Key** on a building with a hero inside | Can't lock a building a hero is in |
| Wyht relocates a **partly worked** objective; Wyht's 7◆ **+1 on a 6** (1,531 times) | A moved objective keeps its value; values never exceed 6 |
| Minions **summoned onto pieces**; Oblex peaked at **47 minions** | Roll the grid, then use the nearest free square; no minion dice left = no more minions |
| "Next to" an objective: diagonals? | Diagonals count |

## 3. App bugs fixed

* **Pushes ignored walls, doors and pieces.** The monster could be shoved
  through a building. It now stops as the rules say.
* **Every "this turn" / "until your next turn" effect was wiped at the end of
  the turn it was played**, so Brace, Iron Skin, Thick Hide and Carapace did
  nothing. Defensive effects now last through the other side's turn and expire
  when their owner's next turn starts.

## 4. Balance: the big finding (not changed yet)

Current rules, with the fixes above:

| Monster | Heroes win | Monster wins | Rounds |
|---|---|---|---|
| Maraurn'Zol | 99% | 2% | 7.2 |
| The Fog | 93% | 7% | 7.6 |
| Ghathag | 95% | 5% | 7.8 |
| Oblex | 91% | 10% | 7.7 |
| Wyht | 42% | 51% (8% time-outs) | 16.1 |

* **On a 36 × 24 board, a random landing with sight 5 rarely sees anyone.**
  The monster deals about 1 wound per round, and the heroes finish all 8
  objectives in about 7 rounds. That's before the 5–7 ladder rungs (the clone,
  the 7◇ climaxes) ever matter.
* **Wyht wins mostly by landing on heroes** (2.7 instant deaths per game). She
  aims one axis, so she's far likelier to land on a hero than a fully random
  monster. If "landing on a hero" becomes a strike (+2 dice) instead of a kill,
  Wyht drops to 23% (and 17% time-outs, from relocating every turn), and the
  others barely change.

Levers tried (≈120–200 games each, with landing = strike):

| Lever | Maraurn'Zol | Fog | Ghathag | Oblex | Wyht |
|---|---|---|---|---|---|
| none | 1% | 6% | 4% | 4% | 14% |
| objectives worth 2d6 (game ≈ 10 rounds) | 1% | 5% | 5% | 13% | 15% |
| sight +2 | 2% | 6% | 4% | 7% | 25% |
| sight 10 | 2% | 4% | 10% | 8% | 36% |
| +1 grid roll every turn | 1% | 4% | 6% | 8% | 23% |
| every monster aims one axis | 13% | 4% | 20% | 3% | 19% |
| aim + 1 extra grid roll + 2d6 objectives | **45%** | 4% | **56%** | 18% | 32% |
| monster wins at 2 down | 3% | 49% | 27% | 13% | 46% |

No single lever fixes it. **Aiming plus more landings plus a longer game**
brings the grid monsters near 50/50. The Fog and Oblex need their own levers:
they don't depend on grid rolls.

## 5. Decisions made, and what changed

1. **Landing on a hero: kept as an instant kill.**
2. **Walls block every attack.** No attack crosses a building wall: not a
   hero's, pet's, minion's or the monster's, and nobody hits back through one.
   Doors are open doorways, and other pieces don't block an attack. The
   exceptions are The Fog's cloud and Maraurn'Zol's blast. In the app,
   `GameLogic.wallBetween()` works this out. Attack targets behind a wall are
   dropped from the list, tapping one shows "🧱 Wall in the way", the reach
   overlay doesn't light squares behind a wall, and the engine refuses a
   counter-blow through a wall.
3. **Balance: the monster's growth track** (your original intent: objective
   thresholds add grid rolls). Every monster now gets **+1 grid roll at 2, 4
   and 6 objectives** (The Fog: +1 move, meaning creep and strike again).
   This mirrors the heroes' rewards at 2/4/5/6/7. Data:
   `stats.gridRollsAt` / `stats.movesAt` = `[2, 4, 6]`.
   - Wyht and Oblex: the track replaces their own "+1 per 3" line or their
     "no extra grid rolls".
   - Maraurn'Zol keeps her own "+1 per 3" on top. She now strikes at ⚔6
     (was ⚔4) and chooses the row or column of her **first** meteor each
     turn; the rest stay random. Without that, random landings on a 36×24
     board almost never found heroes: she won 1–7% of games in every grid
     roll-only variant.
   - Ghathag: sight 5 → 7.

Tracks tried (200 games per monster, walls blocking, instant-death landing);
numbers are % of games the monster won:

| Variant | Maraurn | Fog | Ghathag | Oblex | Wyht |
|---|---|---|---|---|---|
| before (walls only) | 1% | 4% | 3% | 19% | 39% |
| track 2/4/6 (added to own lines) | 4% | 44% | 17% | 31% | 86% |
| track 2/4/6 (replacing own lines) | 1% | 44% | 17% | 31% | 58% |
| track 1/3/5/7 | 7% | 49% | 19% | 36% | 86% |
| +1 per objective | 10% | 66% | 39% | 54% | 93% |
| **chosen (track + tweaks above)** | **41%** | **43%** | **28%** | **29%** | **61%** |

Maraurn'Zol variants on top of the track: ⚔5 → 7%; ⚔6 → 11%; sight 7 → 2%;
earlier blast → 1%; steer the first meteor from 4◆ → 12%; steer from the
start with ⚔5 → 26%; with ⚔6 → 35–41%.

Wyht with a lighter track: 3/5/7 → 53% (8% timeouts); 2/6 → 38%; 4/6 → 29%.
She is the strongest monster at 61% and makes the longest games (about 15
rounds). If table play agrees, give her the 3/5/7 track.

## 6. Second tuning pass

After the growth track, Wyht won 61% and dragged games to about 15 rounds
(6% hit the 30-round cap), while Ghathag and Oblex sat near 28%.

- **Wyht: heroes guard objectives.** Her every-turn relocation (2◆) can't
  pick an objective with a hero standing next to it. The simulator moved the
  objective the heroes were closest to, every turn, as far away as possible:
  that was the stall. With the guard rule her games last about 11 rounds with
  no timeouts. Her sight goes 5 → 6 to keep her a threat. Her hit stays weak
  (⚔2): she wins by disruption.
- **Ghathag: the hunter picks up your scent.** On his first blink each turn he
  chooses the row or column (rolls the other); sight goes back to 5.
- **Oblex: its own strike is ⚔3, sight 5** (was ⚔2, sight 4). Minions rolling
  d6 for health instead of d4 changed nothing (29%).

Numbers are % of games the monster won (200 games per variant):

| Variant | Monster win | Timeouts | Rounds |
|---|---|---|---|
| Wyht, unguarded (before) | 61% | 6% | 15 |
| Wyht, track 3/5/7 | 53% | 8% | 16 |
| Wyht, sight 4 | 48% | 11% | 16 |
| Wyht, objective moves ≤ 6 squares | 23% | 0% | 8 |
| Wyht, guard | 37% | 0% | 12 |
| **Wyht, guard + sight 6** | **41%** | 0% | 11 |
| Ghathag, ⚔5 | 35% | | |
| Ghathag, steers, sight 7 | 61% | | |
| **Ghathag, steers, sight 5** | **47%** | | |
| Oblex, ⚔3 | 33% | | |
| Oblex, sight 6 + ⚔3 | 44% | | |
| **Oblex, sight 5 + ⚔3** | **45%** | | |

Confirmation run, 300 games per monster, all rules as written now:

| Monster | Monster win | Rounds | Hero deaths / game |
|---|---|---|---|
| Maraurn'Zol | 40% | 7.6 | 2.9 |
| The Fog | 44% | 7.5 | 2.4 |
| Ghathag | 47% | 7.5 | 3.1 |
| Oblex | 47% | 8.1 | 2.9 |
| Wyht | 40% | 11.0 | 4.2 |

## 7. Card overhaul

What changed:

- **When cards are played.** A card with a cost (1☼, 2☼, X☼) is played only
  on your own turn, paid from that turn's roll. A free card (cost 0) can be
  played any time, on either side's turn, so free cards are the reactions.
  In a fight, cards go down before the dice. Counter Spell is no longer an
  exception; it is simply free.
- **Hand limit is the balance lever.** Heroes hold 5 and the monster 10. The
  Wizard's quirk is a 7-card spellbook.
- **Stronger and weaker sides.** Heroes now differ in attack vs defense dice:
  Barbarian ⚔5/🛡1, Thief ⚔5/🛡1, Ranger ⚔3/🛡1, Paladin ⚔2/🛡4, Scout ⚔1/🛡3,
  Enchantress 🛡2. The sheet labels each hero ⚔ Striker, 🛡 Guardian or
  ⚖ Balanced.
- **New hero combat cards.**
  - Free: Parry, Riposte, Last Stand, Bodyguard, Sidestep, Lucky Charm.
  - Your turn: Flank, Sunder, Shield Bash, Cleave, War Cry.
  - The engine applies Parry, Riposte, Last Stand, Lucky Charm, Flank, Sunder
    and Shield Bash on its own. The rest are resolved by the players.
- **New monster free cards:** Spite, Retaliate, Snare.
- **Monster signature cards:** three per monster, 2 copies each. Only the
  active monster's six are used, and the monster starts holding 2 of them.
  Without that, a monster drew about 0.5 signature cards per game.
- **Trims.** Some over-represented filler lost copies (Summon 1 Minion,
  Crush Forward, the curses). SpellBook +1 is gone.

The simulator now plays every new card by name:

- Free hero reactions go down when a hero is Struck.
- Attack cards are used when a hero attacks.
- A hero cancels big monster cards with Counter Spell.
- Each monster plays its signature cards.

Before tuning, the defensive reactions made Maraurn'Zol (≈31%) and Wyht
(≈34%) too weak. Fixes: **Maraurn'Zol ⚔7** (was 6) and **Wyht sight 7**
(was 6). Wyht at ⚔3 jumped to 63%, so that was rejected.

Confirmation run, 300 games per monster:

| Monster | Monster win | Rounds | Hero deaths / game | Signature cards played / game |
|---|---|---|---|---|
| Maraurn'Zol | 43% | 7.6 | 3.1 | ≈2.4 |
| The Fog | 45% | 7.7 | 2.4 | ≈2.5 |
| Ghathag | 48% | 7.7 | 3.3 | ≈2.4 |
| Oblex | 40% | 8.2 | 2.6 | ≈2.1 |
| Wyht | 43% | 11.4 | 4.2 | ≈3.5 |

Hero bots play about 3 reaction cards a game. Brace and Parry are used the
most; Last Stand saves about one hero every four games.

The bot heroes rarely attack the monster, so Flank, Sunder and Shield Bash
are underused here. Real players will use them more, which slightly favours
the heroes.

## 8. Colour quirks and the Hunter's hawk

Each colour now shares one quirk between its two heroes (`data/colors.json`):

| Colour | Quirk | Effect |
|---|---|---|
| Red | Unyielding | Always hit back when Struck, even from outside your reach (not through walls) |
| Yellow | Nimble | +1 Flee step when Struck |
| Blue | Spellbook | Hand of 7 cards (others 5) |
| Green | Agile | Moves diagonally |
| Purple | Lifebinder | Each ☼ spent on a gravestone counts double |

The Hunter's pet is a hawk summoned for 2☼ (⚔2 🛡1 ❤3; a great hawk with ⚔3 ❤5 at 5◆).
It flies 5 spaces free each turn over obstacles and pieces (not walls), and attacks for 1☼.

300 games per monster, with the quirks and the hawk modelled:

| Monster | Monster wins |
|---|---|
| Ghathag | 51% |
| Maraurn'Zol | 45% |
| The Fog | 45% |
| Oblex | 42% |
| Wyht | 39% |

A re-run after the pet became a flying hawk gave Ghathag 53%, The Fog 45%, Oblex 43%, Maraurn'Zol 39% and Wyht 39%.
The bots summon the hawk in only about 1 game in 20, so the differences between the two runs are mostly run-to-run noise (about ±3 points at 300 games).

All five monsters are within about 6 points of 45%, so I made no further changes. If playtests agree, the levers to watch are Ghathag (slightly strong) and Wyht (slightly weak).

## 9. Still open

- The bots play fixed scripts, so treat these as a direction, not final odds.
  Real players will coordinate better than the hero bots, and the monster
  player will aim better than the monster bot; both effects are worth
  watching in playtests.
- Games run about 7–8 rounds (Wyht 11). If that feels short at the table,
  the next lever is objective values (2d6) together with a matching cut to
  the growth track.
