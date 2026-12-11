# Tuning pass 1

The game's structure stays as it is: heroes with their own dice and abilities,
monsters with quirks, ability ladders that unlock as objectives are collected
(levelling up), and skull/shield combat. This pass only **tunes numbers and
wording** so each piece does what it's meant to do. Every change is in
`data/heroes.json` and `data/monsters.json` (re-embedded with
`python3 tools/embed.py`), plus the rules text in `guidebook.txt`.

Assumptions:

* **Board:** a 36 × 24 city (columns 1–36, rows A–X), the size of a standard
  battle mat, with 8 to 12 buildings. This is now the app's default board.
  Movement dice are tuned for this size.
* **Objectives:** 8 per game. Every ladder now tops out at **7**, so the last
  collected objective is the climax rather than an unlock nobody reaches.
  Wyht can still add more objectives.

---

## Heroes

The principle: **each color has its own pair of dice sizes; the two heroes of a
color swap which die is ☼ action and which is ֍ movement.** Bigger dice mean a
frailer body. A hero's ability costs fit the hero's own action die.

| Color | Theme | Dice | Hero | ☼ | ֍ | Bonus BA / BM | Life |
|---|---|---|---|:--:|:--:|:--:|:--:|
| RED | Strong & slow | d6 / d4 | **Paladin**: the wall, survives strikes | d6 | d4 | d6 / d4 | 8 |
| | | | **Barbarian**: minion slayer, hits hard | d4 | d6 | d4 / d6 | 8 |
| YELLOW | Fast & weak | d12 / d4 | **Scout**: fastest runner, best at escaping | d4 | d12 | d4 / d8 | 5 |
| | | | **Hunter**: lots of actions, sends his pet | d12 | d4 | d8 / d4 | 5 |
| BLUE | Powerful & weak | d10 / d4 | **Wizard**: big spells, glass body | d10 | d4 | d6 / d4 | 4 |
| | | | **Enchantress**: mobile controller | d4 | d10 | d4 / d6 | 4 |
| GREEN | Agile (moves diagonally) | d10 / d6 | **Thief**: objective specialist, many actions | d10 | d6 | d6 / d4 | 5 |
| | | | **Ranger**: long reach, picks off minions | d6 | d10 | d4 / d6 | 5 |
| PURPLE | All-rounded | d8 / d6 | **Druid**: shapeshifts to fit the moment | d8 | d6 | d6 / d4 | 6 |
| | | | **Cleric**: heals and revives; both dice are flexible | d6 | d8 | d4 / d6 | 6 |

Average dice per turn (☼ + ֍): red 6, yellow 9, blue 8, green 9, purple 8.
Red makes up for small dice with 8 life and the best defense; yellow and blue pay
for big dice with 4 to 5 life.

Ability cost changes, so each hero can pay for their own powers:

| Hero | Change | Chance to pay from the ☼ die |
|---|---|:--:|
| Paladin | 5◆ teleport 6☼ → **4☼** | 0% → 50% |
| Barbarian | minion sweep 4☼ → **2☼**; 5◆ haul 3☼ → **2☼** | 25% → 75% |
| Scout | 5◆ dash 4☼ → **2☼** | 25% → 75% |
| Hunter | pet action now "**move up to 5 or attack**" (the pet no longer uses the Hunter's d4 movement) | — |
| Enchantress | walk through a wall 4☼ → **4֍** (paid with movement, which suits her d10) | — |
| | move a monster/ally 1 space 5☼ → **3☼** | 0% → 50% |
| | 4◆ play an ally's card 6☼ → **4☼**; 5◆ act anywhere 7☼ → **3☼** | 0% → 25% / 50% |
| Thief | use an ally's card 5☼ → **4☼** | 60% → 70% |
| Cleric | revive any hero 12☼ → **10☼** (rarer now that she has 2 dice, not 4) | 31% |
| Cleric | 🛡3 → **🛡2** (still +1 always-shield) | — |

The biggest outlier is fixed: the Cleric used to roll **4 dice (about 16
flexible points a turn)**. She now rolls 2 like everyone else. Her
quirk is that both dice count as either ☼ or ֍.

---

## Monsters

Each monster is tuned toward one clear theme:

| Monster | Theme | Key changes |
|---|---|---|
| **Oblex** | **The swarm**: minions are the threat | New: **minions guard objectives** (heroes can't work an objective while a minion is next to it). Double-minions trigger 9◇ → **7◇**. |
| **Maraurn'Zol** | **Meteor storm**: chaotic, splashes, a clone | Can't aim (both axes random), now **more meteors**: +1 grid roll every **3** objectives (was 4), and **7◇ meteor storm** gives +1 grid roll every turn from then on. Her **sight is blocked by walls** again (was "through everything"); her **blast** still ignores walls, since it falls from the sky. Sight 7 → **5**, ⚔5 → **4**, blast radius 1 at 2◆, 2 at 5◆ (was up to 3). Clone at 6◇ unchanged. |
| **Wyht** | **The trickster**: cards, control, objectives | Draws extra, makes heroes discard, moves and adds objectives (unchanged). Ladder fixed: swap-objectives 8◆ → **7◆**, "choose a hero, they die" 10◇ → **7◇**. |
| **The Fog** | **Creeping cloud**: slow, no line of sight | Movement **D20+2 → D6** (+D4 at 3◆). It **never uses sight**: it strikes every hero inside its cloud, through walls. The cloud grows: reach 1 → **2 at 3◆ → 3 at 6◆**. Buildings stay safe. 2◇ is now "heroes inside the cloud can't work objectives". Kill-2 9◇ → **7◇**. |
| **Ghathag** | **The hunter**: the standard monster | Now **blinks by grid roll** (random) and strikes what it sees (sight 5), then **stalks** 3 squares (5 at 4◆) and strikes within reach. Enraged ⚔6 at 4◆ unchanged. Barrier ladder trimmed to 3◆ barrier, **5◇** two barriers, **7◇** barriers become minions. Still can't enter buildings. |

How often one grid roll can catch a hero on a 36 × 24 board (no walls; walls in
a city cut this a lot):

| Sight | Chance |
|:--:|:--:|
| 4 (Oblex) | 8% |
| 5 (Maraurn'Zol, Ghathag, Wyht) | 11% |
| 7 (old Maraurn'Zol, through walls) | 20% |

Expected wounds per strike against a 🛡1 hero:

| Attacker | Wounds |
|---|:--:|
| ⚔2 (Wyht, Oblex, minion) | 0.8 |
| ⚔3 (Fog) | 1.2 |
| ⚔4 (Maraurn'Zol, Ghathag) | 1.7 |
| ⚔6 (Ghathag enraged) | 2.7 |

With 4 to 8 life, a hero survives two or three strikes: hits hurt, but one hit
rarely ends a hero.

---

## Combat: what changed

Nothing in the combat maths changed. The guidebook's Combat section was
rewritten to answer two questions plainly:

1. **When does a fight happen?** Exactly four ways: a hero attacks (1☼, target in
   reach); the monster grid-rolls (one fight per hero it sees, plus blast); the
   monster moves (one hero in reach; the Fog hits everyone in its cloud); a
   minion or pet moves.
2. **How does one fight resolve?** Both sides roll once at the same time, and
   every die counts both ways. Attacker skulls − defender shields = hits on the
   defender. The defender hits back only if the attacker is within its reach.
   A hit takes 1 life, or pushes a monster 1 space. Then the hero may Flee.

There's also a worked example (the Thief attacking a minion).

---

## Three surgical rule changes

Picked from the mechanics review: small, and each removes bookkeeping rather
than adding it.

**1. Simpler Flee.** The old rule had a threshold (base 2), hero modifiers,
monster modifiers, a building bonus, a −2 life door penalty and a cap. Now:

> Every shield left over after blocking the attacker's skulls is 1 step away,
> taken right then. The Scout and Thief always get 1 extra step.

Heavy heroes no longer need a "slow to Flee" penalty: they block a lot, so
they usually have spare shields, and a tank that gets hit and walks away is
the right fantasy. Fragile heroes rarely have spares, which is why the two
nimble ones get the +1. Monster `fleeMod`s are gone; `fleeMod: -1` stays on
the Scout and Thief only as the "nimble" marker. The app shows the steps on
every combat result and in the log.

**2. Leaner card flow.** Hero hand limit 10 → **5** (the monster keeps 10).
The hero deck loses filler copies, not card types: 107 → 88 cards.

| Card | Copies before | after |
|---|---|---|
| SpellBook +1 | 6 | 3 |
| SpellBook +2 | 5 | 3 |
| Focus | 3 | 2 |
| Boots +2 / +4 / +6 | 6 / 4 / 2 | 3 / 2 / 1 |
| Aggressive Sprint | 3 | 2 |
| Corrupted Potion | 5 | 2 |
| empty | 4 | 1 |

That's fewer "+N to a roll" cards. Each draw is likelier to be an ability
card that changes the turn. A 5-card hand also means players spend cards
instead of hoarding them.

**3. Monster wins at 3 down.** The monster wins when 3 heroes are dead at
the same time, not all 5. Killing every hero dragged on once the result was
obvious, and it never threatened the heroes' revive economy. Now every death
matters, and a revive at 2 down is a real save. The log warns at 2 down and
calls the win at 3.

Simulated Flee steps when Maraurn'Zol (⚔4) hits each starting hero: Paladin
gets 1+ step 35% of the time; Thief always gets 1 or more (nimble); Hunter,
Wizard and Druid get any steps only 2–6% of the time. That's intended, since
fragile heroes escape by position, not by armour. If it feels bad at the table,
the smallest fix is "a hero who survives a hit always steps 1".

Watch: whether 3-down ends games too early against Oblex's swarm or
Maraurn'Zol's 7◇ storm. If it does, try "3 down at the end of a monster turn".

## What to watch in playtests

* **Red heroes on a 36 × 24 board.** With d4 or d6 movement they're
  deliberately slow. If games stall waiting on them, give red BM d6 for both.
* **Enchantress's level-up powers.** At 25% (4☼ on a d4) they're rare by
  design. If they never come up, move them to ֍ costs like her wall-walk.
* **Hunter's d12 actions plus a 5-move pet** could make the pet the Hunter's whole
  turn. Watch whether the pet out-shines the hero.
* **The Fog with D6 movement.** It's meant to feel inevitable, not fast. If
  heroes can always out-walk it, add +1 to its movement at 3◆.
* **Maraurn'Zol at 7 objectives** (4 grid rolls, plus the clone's): that's the
  intended chaos peak. Make sure it isn't an automatic loss for the heroes.

`docs/mechanics-review.md` was the earlier, broader review. Its restructuring
proposals are parked; this tuning pass is the direction we're taking.

The simulation pass that followed is in `docs/simulation-report.md`, with
the edge cases it found and the balance levers it tested.
