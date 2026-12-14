# Mechanics review — from beta app to printed game

> **Status:** the direction chosen is to *tune* the existing design rather than
> restructure it. See `docs/tuning-pass.md` for what changed. The audit and
> numbers below still apply; the "v4" restructure in §5 and the 20 × 20 board
> in §6.1 are parked (the board is now a 36 × 24 city).

A review of the rules as they stand today (`guidebook.txt`, `data/*.json`, the
app's reducer). The goal is a printed game that is **fun, balanced and
replayable**. The online app is where that gets beta tested.

**Short version.** The heart of the game is still great. A monster pops up at a
random letter and number, and anyone it can see is in trouble. Heroes trade
safety for progress. Over time, about a dozen systems have piled on top of that
heart, each with its own dice, thresholds and exceptions. Several now work
*against* it (two monsters never teleport, one sees through walls). Others mostly
add bookkeeping: rolled action budgets, 10+ objective ladders, five cards drawn
per round. The fix is not more balancing numbers. It is to **cut back to one
strong core loop**, then put each hero's and monster's identity in *one or two*
twists on that loop.

---

## 1. What the game is about

The original idea was a Slenderman-style survival game:

1. Heroes have to go out into the open to collect objectives.
2. The monster appears at a random grid square (a letter and a number drawn from a bag).
3. Anyone it can see in a straight line is struck.
4. Each objective collected makes the monster scarier.

That loop has everything a good asymmetric game needs:

| Element | Why it works |
|---|---|
| Random appearance | Real tension on every roll. Nobody is ever fully safe. |
| Sight blocked by walls | The board *is* the strategy. Players read sightlines, doors and corners. |
| Objectives in the open | Players have to choose between greed and safety every turn. |
| Escalation per objective | The game gets tenser as the heroes get closer to winning, so it has a natural climax. |
| 1 vs many | A team plays a puzzle against a single player who acts as the "director". |

**Test every rule against that loop:** does it make the appear / see / hide /
collect cycle sharper, or does it just add something to track? Most of the
recommendations below come from that question.

---

## 2. Complexity audit

Systems a player has to learn and track today:

| # | System | Serves the core? | Cost at the table |
|---|---|---|---|
| 1 | Grid roll (letter + number) | **Yes, the core** | Low |
| 2 | Monster sight: square range, Bresenham line, list of blockers, some monsters ignore cover | Yes, but hard to judge by eye | **High**: LoS arguments |
| 3 | Hero action dice (d4 to d8, rolled; points spent on actions) | Partly | **High**: 5 heroes × pip budgets every round |
| 4 | Hero movement dice (d4 to d20, one or two) | Partly | Medium |
| 5 | Bonus dice BA/BM, unlocked at 7 and 4 objectives | Escalation | Medium |
| 6 | Objective dice worn down by action points | **Yes** | Low |
| 7 | Universal hero rewards (card at 2/5/6, BM at 4, BA at 7) | Escalation | Medium |
| 8 | Per-hero objective ladders (◆/◇ thresholds) | Escalation | **High** |
| 9 | Per-monster ladders (5 to 10 lines each) | Escalation | **High** |
| 10 | Combat dice (skull/shield d6), single exchange | Yes (clean) | Low |
| 11 | Reach as a square, counter only within reach, ranged bonus | Partly | Medium |
| 12 | Flee threshold (base 2, ±hero, ±monster, ±building, capped) | Partly | **High** |
| 13 | Pushback (monsters can't die, only be shoved) | Yes (thematic) | Low |
| 14 | Gravestones, revive by working down the die, return at 4 life | Yes | Low |
| 15 | Minions (d4 health), pets, clones, barriers, lock & key | Some | Medium |
| 16 | Druid forms (4 forms, ally transform) | Hero identity | Medium |
| 17 | Card economy: every hero draws 1 per round, hand 10; monster draws 1 | Partly | **High** |
| 18 | Card costs paid in ☼ / ֍ points | Partly | Medium |

That's 18 systems. Most good asymmetric games of this weight (Fury of Dracula,
Letters from Whitechapel, Descent's overlord) ask players to keep about 6 to 8 in
their heads. **Target: about 8.**

---

## 3. Problems found (with numbers)

### 3.1 Two of five monsters skip the core loop, and one breaks it

* **The Fog** and **Ghathag** have *no grid roll*; they only walk. The thing that
  makes this game unlike any other is missing in 40% of games.
* **Maraurn'Zol ignores cover.** Hiding behind walls is the heroes' main counter,
  and she cancels it. On top of that she has sight 7, a blast that grows to 3 and
  a clone that can't be killed.

**Fix:** every monster uses the grid roll as its main attack, and walls always
block. Each monster's identity becomes *one* twist on the appearance (see §5.3).

### 3.2 Rolled action budgets make a hero's turn swingy, and some abilities can't be paid for

Average action points per turn, from the dice in `heroes.json`:

| Hero | Action pts | Move | Life |
|---|:--:|:--:|:--:|
| Paladin, Barbarian, Hunter, Scout, Ranger | **2.5** (d4) | 6.5 to 10.5 | 5 to 8 |
| Wizard, Druid | 3.5 | 4.5 to 5 | 4 to 6 |
| Thief | 4.5 | 8 | 5 |
| Enchantress | 5 | 3.5 | 5 |
| **Cleric** | **8 (+8 move, and every die counts as either)** | 8 | 6 |

* The **Cleric** rolls four dice and gets about 16 flexible points a turn: over
  3× a d4 hero. It can pay the 12☼ revive **86%** of turns. That's the clearest
  balance outlier in the game.
* Chance of paying an ability's cost from your base action dice:

  | Hero | Ability | Chance |
  |---|---|:--:|
  | Barbarian | 4☼ minion sweep | 25% |
  | Scout | 4☼ dash | 25% |
  | Ranger | 4☼ reroll | 25% |
  | **Paladin** | **5◆ (6☼) teleport** | **0%** until BA unlocks at 7 objectives |
  | **Hunter** | **5◆ (6☼) second pet** | **0%** until BA unlocks at 7 objectives |

  Abilities that *unlock* at 5 objectives can't be *used* until 7. That's a
  dead line on the card.
* A d4 hero who rolls a 1 does one thing that turn. With five heroes,
  somebody has a nothing turn almost every round.

**Fix:** fixed actions per turn. Keep the action die as a *work* die for
objectives and revives (§5.1). Hero identity moves into abilities, not dice size.

### 3.3 Too many thresholds, and some can't be reached

Collecting objectives triggers the universal rewards (2, 4, 5, 6, 7), each hero's
ladder, and the monster's ladder (up to 10 lines, at 1 through 10). With five
heroes that's 20 to 30 trigger points to watch.

* The objective count is set at setup (the app asks for 6 to 10), but triggers
  sit at **9◇** (Maraurn'Zol, Ghathag, Oblex, The Fog) and **10◇** (Wyht).
  In a 6- to 8-objective game those never fire. In a 10-objective game The Fog's
  9◇ kills 2 heroes outright one objective before the end. Whether the
  climax exists depends on a setup choice.
* Wyht adds objectives (1◇, 5◇), which moves her own 10◇ further away.

**Fix:** a fixed objective count and one shared **Dread track** with 3 tiers
(§5.2).

### 3.4 Card flow is too heavy for a 1 vs 5 table

* Every hero draws every round: **5 hero cards per round vs 1 for the monster**,
  with a hand limit of 10. That means up to 50 cards in hero hands, plus a lot of
  reading and arguing over what to play.
* About a third of the white deck is plain "+N to a roll" (SpellBook +1/+2,
  Focus, Boots +2/+4/+6, Aggressive Sprint: **29 of 107 cards**). These are
  fiddly and don't create decisions.
* Dead draws: **empty** (4 copies) and **Corrupted Potion** (5 copies). Nine
  cards that do nothing, or help the monster, is a lot of feel-bad.
* Monster cards that take away a turn (**Drowning Paralysis** ×4) or deal
  unavoidable wounds (**Blood Price**) take the game out of a player's hands.
  That's fine as a rare climax and bad as a common card.

**Fix:** heroes draw cards by *searching buildings* (an action) and when they
collect an objective, with a hand limit of 3 (§5.4). That also gives buildings
a second job: safe *and* worth visiting.

### 3.5 Flee, counters and reach are three rules doing one job

Flee has a base threshold, plus hero, monster and building modifiers, a cap,
and a −2 at the door. Counter-attacks depend on reach. The ranged bonus depends
on distance. All three answer the same question: *can I get away from or out-range
this fight?* **Fix:** one rule (§5.5).

### 3.6 Board size vs a printed board

The app board is **90 × 26**. At 1" squares that's 2.3 m long. There's also no
physical way to roll 1 to 90. The square-range sight numbers were also tuned for
this huge board.

How often one grid roll catches a given hero (random positions, no walls;
simulated):

| Board | Square sight 7 (Maraurn'Zol) | Square sight 4 | Straight row/column, any range |
|---|:--:|:--:|:--:|
| 90 × 26 (app now) | 7.9% | 3.1% | 4.9% |
| **20 × 20 (printable)** | **37.4%** | 16.0% | **9.8%** |
| 24 × 24 | 27.8% | 11.6% | 8.2% |

On a printable board, today's square sight gets **5× deadlier**. Every sight
number would need re-tuning. Straight row/column sight stays in a playable range
and needs no tuning (§5.3).

### 3.7 Combat is the healthiest system, so keep it

Expected wounds per strike against a typical hero (🛡1 to 2):

| Attacker | ⚔ dice | Expected wounds | vs Paladin/Cleric (🛡3 +1) |
|---|:--:|:--:|:--:|
| Maraurn'Zol (grid) | 5 | 1.9 to 2.2 | 0.8 |
| Ghathag enraged | 6 | 2.4 to 2.7 | 1.2 |
| Ghathag | 4 | 1.4 to 1.7 | 0.5 |
| The Fog | 3 | 1.0 to 1.2 | 0.2 |
| Wyht / Oblex / minion | 2 | 0.6 to 0.8 | 0.1 |

With hero life at 4 to 8, a strike takes about 25 to 50% of a hero's life. That's
a good pace: two or three hits matter, but a single hit rarely kills. Keep the
skull/shield die and the single exchange.

Two tweaks:

* The +1 always-shield on Paladin and Cleric makes them nearly immune to the
  weaker monsters (0.1 expected wounds). Drop it to 🛡3 with no auto-shield, or
  keep the auto-shield and drop to 🛡2.
* Hero attacks only *push* the monster, by about 0.2 to 2 spaces on average depending on the hero and the monster's 🛡.
  That's thematic (you can't kill Slenderman) and fine to keep.

---

## 4. What to keep

* The grid-roll appearance, sight, hiding behind walls and doors.
* Objective dice worn down by work rolls. Standing still in the open is the
  game's best moment of tension.
* Escalation tied to objectives collected.
* Combat dice and the single exchange. Monsters can only be pushed.
* Gravestones and revives (an ally works the grave die down).
* 10 heroes on 5 two-sided cards, and 5 monsters: plenty of replay value.
* Heroes take their turns **one at a time, in any order the team chooses** (now
  written into the guidebook and the turn hint in the app).

---

## 5. Proposed streamlined core ("v4"), ready to playtest

A one-page core. Everything not listed here goes or becomes a card.

### 5.1 Round structure

1. **Heroes' turn.** Each hero, in any order the team chooses, takes **2 actions**:
   * **Move**: roll your movement die, move up to that many squares.
   * **Work**: roll your action die and take the result off an adjacent
     objective or gravestone. Hitting 0 collects the objective or revives the hero.
   * **Attack**: roll your ⚔ dice against an enemy in reach.
   * **Search**: inside a building only, draw 1 card (once per building per turn).
   * **Ability**: your hero card's action (one per turn).

   Repeating an action is allowed (Move + Move). Playing a card takes no action.
2. **Monster's turn.**
   * Draw 1 card (hand limit 3).
   * **Appear**: roll the grid (or use its twist). Every hero it can see is
     struck.
   * **Stalk**: move up to its speed, then strike one hero in reach.
   * Appear and Stalk can happen in either order. Dread adds extra appearances.
3. **Dread check.** Advance the round marker.

Dice sizes still give each hero a feel (a d10-move Scout, a d8-work Thief), but
no hero ever has a turn where they can't act.

### 5.2 One Dread track instead of 30 ladders

Objectives collected move the Dread marker: **Dread I at 2, II at 4, III at 6**,
with a goal of **7 objectives**.

* At each tier **every hero** gets the same reward (I: draw a card,
  II: +1 move, III: +1 action once per turn).
* The **monster** gets the matching line on its card (3 lines in total). For
  example, Maraurn'Zol: I blast 1, II +1 appearance, III blast 2.
* A hero card has at most **one** Dread line, or none.

Players track one marker instead of twenty thresholds, and every unlock is
reachable.

### 5.3 Sight = straight lines (the original "Slender" rule)

> The monster sees along its **row and its column**, like a rook in chess,
> until the first wall, closed door or object.

* It's exactly how a letter + number draw from a bag reads: "it's in row **C**,
  column **7**: anyone in row C or column 7 with nothing in between."
* Nobody argues over line of sight. You lay a ruler along the row and you're done.
* Open doors become real danger: a monster lined up with a doorway sees inside.
  The new prefab buildings are designed around this (§6).
* It stays balanced on a printable board (§3.6). There are no range numbers to tune.

Each monster is one twist on the appearance (all of them grid-roll):

| Monster | Twist |
|---|---|
| **Maraurn'Zol** | Blast: also strikes heroes within 1 square of the landing (2 at Dread III), even around corners. Walls still block her sight. |
| **Wyht** | Aims: picks the row *or* the column, and the other is rolled. Weak strike (⚔2), but each appearance makes a hero discard. |
| **Oblex** | Drops 1 minion where it lands. Minions strike adjacent heroes. Oblex itself is weak. |
| **The Fog** | After appearing, drifts 1 to 3 squares and sees from both spots. Buildings are completely safe from it. |
| **Ghathag** | Lands, then stalks: gets a free Stalk move toward the nearest hero it saw. Can't enter buildings. |

### 5.4 Cards

* Heroes draw cards by **searching** (an action, inside a building) and **1
  card per objective collected** (the collector takes it). Hand limit **3**.
* The monster draws 1 card per turn and 1 per hero killed. Hand limit **3**.
* Cut the white deck to about **40 cards / 15 types**: drop plain +N cards,
  `empty` and Corrupted Potion. Keep cards that change positions or sightlines
  (Smoke Bomb, Blink, HideOut, Distraction, Beacon, Brace, First Aid, Revive,
  Rally).
* Cut the black deck to about **30 cards / 12 types**: drop lose-a-turn, keep
  Blood Price/Cataclysm as single copies, keep positional cards (Surprise
  Attack, Ambush, Scatter, Wall of Bone, Lock and Key, Crush Forward).
* Card costs disappear: playing a card is free, and a hand limit of 3 already
  keeps cards scarce.

### 5.5 One escape rule

> When a hero is struck, each 🛡 rolled beyond what was needed to block lets
> that hero **step 1 square** right away.

That one sentence replaces flee thresholds, door penalties and flee modifiers.
Nimble heroes (Scout, Thief) can carry "step 1 extra square" as their ability.
Counters: a hero who is struck and has the monster **in reach** may push back.
Keep that rule; drop ranged bonuses.

### 5.6 Win and loss

* **Heroes win** when they collect 7 objectives.
* **The monster wins** when, at the end of its turn, **3 heroes are down**
  (2 heroes in a 3-hero game), **or** after **round 12** (the dark takes them).
  The round limit keeps heroes from hiding in buildings forever and gives the
  monster a second way to win.

### 5.7 Player count

* 5 hero players: one hero each.
* Fewer hero players: still 5 heroes, or play **3 heroes** with goal 5 and loss
  at 2 down. Running 5 heroes alone is a lot of work for one person, so the
  3-hero option is the friendlier 2-player game.

---

## 6. Board, buildings and the physical kit

### 6.1 Board size and randomizer

* **20 × 20 squares** (columns 1 to 20, rows A to T), built from four
  10 × 10 double-sided quarter boards or a grid of 2 × 2 tiles.
* Randomizer: either a **numbered d20 + lettered d20**, or the original **bag of
  20 number tokens + 20 letter tokens**. The bag supports a nice variant: don't
  return drawn tokens until the bag is empty, so the monster doesn't hit the same
  square twice.
* **App change for beta:** default the app board to 20 × 20 so playtests match
  the product.

### 6.2 Prefab buildings (now in the app)

The Board editor now has a **Prefab Buildings** shelf with six buildings. Every
one is drawn on the 2 × 2 grid, has 1 or 2 outside doors, and uses the indoor
floor colors (wood planks, red tile, stone flagstones):

| Building | Shape | Size | Outside doors | Floors | Notes |
|---|---|:--:|:--:|---|---|
| Shed | Rectangle | 2 × 4 | 1 | Wood | Tiny hideout. One door means one sightline in. |
| Cottage | Square | 4 × 4 | 1 | Wood + stone hearth | |
| Tavern | L | 6 × 6 | 2 | Wood bar, tile hall | Inside wall and inside door between the rooms |
| Crossroads Shrine | Plus | 6 × 6 | 2 | Stone, tile centre | Doors at opposite ends, one column apart, so no straight sightline runs through |
| Chapel | T | 8 × 6 | 2 | Stone, tiled altar | Long nave lines up with its front door |
| Manor | U | 8 × 6 | 2 | Tile | Both doors face the open courtyard, which is a trap |

The tools that were already there (Rotate, Flip, Select Region → Template
Library) work with prefabs too.

### 6.3 The 2 × 2 kit

Every prefab breaks down into just **five 2 × 2 tile shapes**. Doors are separate
clips that slot onto any wall edge:

| Kit tile | Walls | Needed for all 6 prefabs |
|---|---|:--:|
| Floor | none | 1 |
| Edge | 1 side | 4 |
| Corner | 2 adjacent sides | 10 |
| Corridor | 2 opposite sides | 3 |
| End | 3 sides | 16 |
| Door clip | snaps onto any wall edge | 13 (10 outside, 3 inside) |

Separate door clips also make the Wizard's "relocate a door" and the Lock and Key
card work physically. Players can build their own buildings from the same box.

---

## 7. Balance targets to check in the beta

The app already logs every roll, strike and objective. Track these per game
(and per monster):

| Metric | Healthy target |
|---|---|
| Game length | 45 to 75 min, 8 to 12 rounds |
| Monster win rate (per monster) | 40 to 55% |
| Heroes struck per appearance | about 0.5 to 1 |
| Heroes down at the same time (peak) | 1 to 2 usually, 3 only at the end |
| Turns where a hero had nothing useful to do | fewer than 1 in 10 |
| Time per heroes' turn (5 players) | under 5 min |

Change **one lever at a time**: monster ⚔ dice, appearances per Dread tier,
objective values, hero life.

---

## 8. Suggested order of work

1. **Quick fixes (no rule rewrite):** walls block Maraurn'Zol's sight. Make the
   Paladin's and Hunter's 6☼ abilities cost 4☼. Cut the Cleric to one action die
   and one movement die. Remove `empty` and Corrupted Potion. Set the objective
   count to 7 and move the 9◇/10◇ triggers onto 7.
2. **Structural (v4 core):** fixed 2 actions + work die, Dread track, straight-line
   sight, card draw by search/objective, the one escape rule, round limit.
3. **Physical:** 20 × 20 board in the app, randomizer choice, 2 × 2 kit and door
   clips, then a component count and cost estimate.

Each step can be playtested in the app before the next one.
