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

## 5. Decisions for you

1. **Landing on a hero**: keep the instant kill (true to the original
   Slender idea, but it's most of Wyht's power), or make it a strike with
   +2 dice?
2. **Heroes attacking through walls.** The rules say heroes don't need line of
   sight, so the Ranger (reach 3) shoots through walls, and the bots did it
   up to 270 times per 200 games (against Oblex). Should walls block every attack?
3. **Balance direction for the big board.** Suggested: objectives worth 2d6
   for everyone (≈ 10 rounds), Ghathag aims one axis (a hunter), and
   Maraurn'Zol gets 2 random grid rolls from the start (chaos, not aim). Then
   rerun and give The Fog, Oblex and Wyht their own pass.
