# Tabletop review: fun, simple, and ready for cardboard

**Status: proposal, except the rule gaps.** `guidebook.txt` now answers everything in
"Must fix before printing", using the current rules (36 × 24 board and all). The card
and monster text matches it. No numbers changed, and every design change below is still
only a proposal. "Today" in this review means before those edits.

This review asks one question of every rule: *would it still be fun and obvious
with no app doing the work?*

## The verdict

The core is good and worth protecting: a monster that appears at a random
square, walls you hide behind, and objectives that tempt you into the open.
Three things hold it back.

1. **Too much walking.** About 6 in 10 hero turns are spent only moving.
2. **Too many exceptions.** There are three ways to count distance, different
   blocking rules for each kind of line, and 21 to 26 unlock triggers in
   play at once.
3. **The app is quietly holding it up.** Some rules exist only in the code, and
   one monster is balanced around 40 minions you would never put in a box.

A smaller board and fewer exceptions fix most of this without touching the
heroes, the monsters' identities, the dice or the combat.

| Average over all five monsters | Today | Proposed |
|---|:--:|:--:|
| Hero turns spent only walking | 61% | **32%** |
| Monster turns that hurt nobody | 26% | **15%** |
| Monster landings that see nobody | 58% | **42%** |
| Landings to resolve per monster turn | 2.7 | **2.0** |
| Rounds per game | 8.5 | **5.4** |
| Monster wins | 45% (40–47%) | 49% (41–56%) |
| Monster wins when heroes hide well | 43% (30–50%) | 40% (34–44%) |
| Cards to print | 203 | **119** |

### How far to trust these numbers

They come from `tools/simulate.js`: 300 games per monster (200 for today's rules
with careful heroes), so each win rate is good to about ±6 points. The bots play
simple scripts and **don't use most hero abilities**, or the extra cards at 2, 5
and 6 objectives. They measure pace and rough balance. They can't measure fun,
and they say nothing about whether one hero is better than another.

```
node tools/simulate.js 300 current            # today
node tools/simulate.js 300 table=1            # proposed
node tools/simulate.js 300 table=1,careful=1  # heroes end turns indoors when they can
```

## Keep these

* **Random landing + line of sight.** It's the hook, and it's tense.
* **Skull/shield combat.** One roll each, and every die matters to both sides.
* **Monsters can't be killed, only shoved.** Easy to explain, and scary.
* **Dice as pieces.** An objective die, a gravestone die and a minion d4 show
  their own value on the board. That is ideal for a physical game.
* **Two-sided hero cards** and one shared quirk per colour.

## What to fix, most important first

### 1. Shrink the board to 20 × 20, with 5 buildings

Changing only the board took walk-only turns from 61% to about 46%. It also solves the
dice problem: today every landing takes four dice and two lookups, about three
times a turn. On 20 × 20 it is **two d20s, read straight off the board edge**.
At 1-inch squares it prints on about 6 letter sheets instead of 12 and leaves
room on the table for hero cards.

This reopens your choice of a 36 × 24 battle mat. It is the change that matters most.

### 2. One way to count distance

Today movement counts diagonals as 2, reach and sight count them as 1, and GREEN
heroes are an exception to the first. **Use one rule: count squares, diagonals
are 1, for everything.** GREEN then needs a new quirk. Simplest: "+1 to every
movement roll" (untested).

### 3. One rule for what blocks

| | Walls | Doors | Pieces |
|---|:--:|:--:|:--:|
| Monster's sight, today | block | block | block |
| Attacks, today | block | open | open |
| Walking, today | block | costs 1☼ | not stated |
| Fleeing, today | block | free | block |
| **Every line, proposed** | **block** | **block** | **open** |
| **Every step, proposed** | **block** | **normal step** | **allies open, others block** |

In one sentence: *walls and doors stop sight and attacks; anyone can walk through
a door.* The Fog and Ghathag still can't enter buildings, and The Fog's cloud and
Maraurn'Zol's blast still ignore walls.

### 4. One growth track: 2, 4, 6

Today unlocks sit at 1, 2, 3, 4, 5, 6 and 7 across the heroes, each hero card and
the monster. Games last only about half a round after the 7th objective (Wyht's
last longer), so the best powers are rarely seen. **Move every unlock to 2, 4 or
6** and track it with one marker. In the test, monster unlocks at 1–2 moved to 2,
3–4 to 4, and 5–7 to 6. Move hero abilities from 5◆ to 4 so they get used.

Also replace ◆ and ◇ with the words "every turn" and "once". The two symbols are
hard to tell apart in print.

### 5. Decide how many minions are in the box

The guidebook says you can't summon when the minion dice run out, but never says
how many there are. That number decides whether Oblex works:

| Minions in the box | 6 | 10 | 15 | 20 | 30 | no limit |
|---|:--:|:--:|:--:|:--:|:--:|:--:|
| Oblex wins (today's rules) | 14% | 17% | 28% | 34% | 42% | 40–45% |

With no limit it averages 41 minions at its peak. **Use 8**, let every minion move
up to 3 and attack (no sharing out a die roll), and raise Oblex from ⚔3 to ⚔4.

### 6. Cut the decks by about 40%

Most monsters see about 9 cards a game, from a deck of 91. Over 80 of them stay in
the box. Lists are below. What goes, and why:

* **Cards that stop someone playing.** Drowning Paralysis, Deathly Fear and Curse
  of Shadows are 12 of the 91. A −4 to movement on a d4 is a lost turn.
* **Cards you can rarely afford.** Blood Price and Cataclysm need a 6 on a d6.
* **Near-duplicates.** There are 5 ways to add attack strength and 3 Boots.
* **Duds.** `empty` and Corrupted Potion.

With fewer cards, the monster **draws 2 a turn**, which also gives that player
more to do after five hero turns.

### 7. Watch the sudden deaths

* **Landing on a hero** causes about 45% of hero deaths against Wyht and 40%
  against Oblex. You decided to keep it as a kill, and the proposal does. If it feels
  unfair at the table, change this first: fight that hero with +2 dice instead.
* **Maraurn'Zol's ⚔7** kills a full-health Wizard in one strike 41% of the time,
  and an Enchantress 33%. Your own goal was that one hit rarely kills. Giving BLUE
  5 life is the smallest fix (untested).
* **Wyht's "choose a hero: they die"** has no counterplay. "That hero takes 3 hits"
  keeps the threat (untested).

### 8. Add a round limit

Nothing stops the heroes resting indoors forever. **If the heroes haven't won by
the end of round 10, the monster wins.** Bot games rarely get that far; this is
for human players.

## Must fix before printing

These are gaps the app covers for you, or rules that contradict each other.

**The guidebook now covers all of these.** It differs from the suggestions below where
they would have changed cards, data or balance: Focus and Boots keep their cost and bonus
but add to this turn's roll straight away; the monster die is rolled separately for cards,
minions and each move; Ghathag's barriers keep the app's 2, 4 and 6 life. It also sets the
box at 30 minion dice, close to today's balance (Oblex won 33–36% in 600 test games,
against 40% with no limit). The cards and monster sheets now say
the same: no "next roll", no button names, and Ghathag's barrier life is printed.

| Problem | Suggested rule |
|---|---|
| Focus and SpellBook cost 1☼ *from your action roll* but add to your *next* action roll, which has already happened | Make them free: "Gain 2☼ now." Same for Boots: "Gain 4֍ now." |
| Where the monster starts is never stated | Roll a landing for it; no attack |
| Is the monster die one roll for cards, minions and movement, or three? | One roll, for cards only. Movement is a fixed 3 |
| The life of Ghathag's barriers (2, 4, 6) is only in the app's code | Print it on his card; one value, 3, is simpler |
| Is the extra card at 2, 5 and 6 objectives once or every turn? | Once, when the marker moves |
| Can a hero move, act, then move again? | Yes |
| Can you walk through allies? | Yes, but not stop on them |
| What happens to a dead hero's hand? | They keep it, but don't draw or play |
| No spacing rule for objectives | At least 4 squares apart |
| Monster cards say "✚ button" and "barrier button"; Trade Secrets says "use the Give button" | Reword for print |
| "Active effects" chips track lasting cards | Leave the card face up in front of you until it's used |

## The rules on one page (draft)

> **Goal.** Heroes: collect all 8 objectives. Monster: have 3 heroes down at once,
> or survive 10 rounds.
>
> **Set up.** Place 5 buildings. Heroes place their start. The monster rolls eight
> d10s and places them as objectives, at least 4 apart. Roll two d20s for where the
> monster starts.
>
> **Distance.** Count squares; diagonals are 1. Walls and doors stop sight and
> attacks. Anyone can walk through a door.
>
> **Heroes' turn.** Every hero draws a card and rolls both dice. Then, in any order,
> each hero spends them. ֍ is movement. Each ☼ does one of these:
> move 1 · take 1 off an objective or gravestone next to you · attack · pay for a card
> or ability. An objective at 0 is collected. A gravestone at 0 is a hero back at 4 life.
>
> **Monster's turn.**
> 1. Draw 2 cards. Roll the power die: that's what you can spend on cards.
> 2. Each minion moves up to 3, then may attack.
> 3. **Appear:** roll two d20s and land there. Attack every hero you see.
>    Repeat for each extra landing.
> 4. Move up to 3, then attack one hero next to you.
>
> **Fights.** Both sides roll. Your skulls minus their shields is hits. They hit back
> if you're within their reach. Heroes and minions lose life; the monster is pushed
> back. A hero who was attacked steps 1 square for each spare shield.
>
> **Growth.** At 2, 4 and 6 objectives, move the marker and read the next line on
> every card.
>
> **Free cards** can be played any time. Cards with a cost only on your own turn.

Your guidebook is about 4,600 words. This is the core in about 260; each monster's card
carries its own exceptions.

## Settings used in the test

* **Board:** 20 × 20, 5 buildings, 8 objectives on d10s, 10-round limit.
* **Growth:** Maraurn'Zol, Ghathag and The Fog gain their extra landing or move at 4
  and 6 (not 2). Maraurn'Zol loses her separate "+1 per 3 objectives". Oblex and Wyht
  keep 2, 4 and 6.
* **Numbers:** Ghathag sight 5 → 4. Oblex ⚔3 → ⚔4. Nothing else changed.

| Monster wins | Today | Today, careful heroes | Proposed | Proposed, careful heroes |
|---|:--:|:--:|:--:|:--:|
| Maraurn'Zol | 47% | 50% | 41% | 34% |
| The Fog | 45% | 36% | 50% | 37% |
| Ghathag | 45% | 30% | 56% | 43% |
| Oblex | 40% | 49% | 53% | 44% |
| Wyht | 46% | 49% | 47% | 41% |

**The trade-off is length.** Games drop to about 5 rounds, roughly 25 hero turns. If
that feels short at the table, add objectives before anything else.

**Hero deck, 52 cards:** Brace 4, First Aid 4, Boots 3, Focus 3, Whetstone 3,
Bodyguard 3, Sidestep 3, Revive 3, Distraction 3, Scavenge 3, and 2 each of Flank,
Shield Bash, Cleave, Riposte, Last Stand, Smoke Bomb, Blink, HideOut, Beacon and
Counter Spell.

**Monster deck, 37 cards + 6 signature:** Summon Minions 4, Empowered 3, Surprise
Attack 3, Ambush 3, and 2 each of Savage Blow, Thick Hide, Retaliate, Creeping Death,
Relentless, Crush Forward, Wall of Bone, Lock and Key, Mind Fog, Terrify, Scatter and
Snare.

## What you'd need to make

| Part | Amount |
|---|---|
| Board | 6 letter sheets at 1-inch squares |
| Buildings | 5, from the existing prefabs |
| Cards | 119 (52 hero, 37 monster, 30 signature), about 14 sheets at 9 a sheet (today: 23) |
| Character cards | 5 two-sided hero cards, 5 monster cards |
| Hero dice | 20: action, movement and two bonus dice per colour |
| Other dice | 2 d20, 8 d10 (objectives), 8 d4 (minions), 1 d6 (power) |
| Combat dice | About 16 plain d6s: 1–3 skull, 4–5 shield, 6 blank |
| Pieces | 5 heroes, 1 monster, 1 clone, 1 hawk, barriers, 1 key, growth and round markers |

Plain d6s are fine for combat to begin with. Order custom dice last.

## Tested and not recommended

* **Three heroes for small groups.** The monster won anywhere from 12% to 69% of
  games depending on which one it was. It needs its own tuning. Until then, play all
  five heroes and share them out.
* **Fixed movement instead of a movement die.** It hardly changed anything, so keep
  the dice.
* **Rebalancing action-heavy against movement-heavy heroes.** I expected action dice
  to be stronger, since ☼ can also move. Teams of each won about equally often.

## Ideas worth trying at the table (untested)

* **The omen.** At the end of its turn the monster puts a marker on one row or column:
  its next first landing will be somewhere on that line. Heroes get a warning they can
  act on, and the monster gets to bluff. It turns a random scare into a real decision.
* **One shared hand** when a player runs several heroes. Five separate hands can reach
  27 cards.

## Suggested order

1. Fix the "must fix before printing" table. Those are needed whatever you decide.
   (Done, in the guidebook and on the cards.)
2. Play two games in the app on a 20 × 20 board with today's cards. This tests the
   biggest change for free.
3. If it feels better, apply the rest to the data and guidebook.
4. Print a rough black-and-white copy, and play it with someone who has never seen the
   app. Write down every question they ask: that list is your rulebook edit.
5. Only then spend money on custom dice and nice cards.
