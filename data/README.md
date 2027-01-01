# Game data

Structured, schema'd data for the game's heroes, monsters and cards. These files
are the **source of truth**. The board app reads them through `js/gamedata.js`, an
auto-generated embedded copy that lets `index.html` run when opened directly
(`file://`, no server).

## Files

| File | Contents |
|------|----------|
| `heroes.json`   | 10 heroes (5 colors × 2 characters, one reversible card per color) |
| `monsters.json` | 5 monsters (one is randomly assigned to the monster player) |
| `cards.json`    | 82 deck cards across the White (hero) and Black (monster) decks, including 3 signature cards per monster |
| `colors.json`   | The quirk both heroes of a colour share (RED Unyielding, YELLOW Nimble, BLUE Spellbook, GREEN Agile, PURPLE Lifebinder) |

## Editing

Use the **🎴 Designer** tab in the app (open `index.html`). It edits a working copy
in your browser (`localStorage`), then **Export** downloads the JSON to drop back
in this folder. After editing the JSON, regenerate the embedded copy:

```
python3 tools/embed.py      # rebuilds js/gamedata.js from data/*.json
```

> **Never run `tools/convert.py`.** It is the original one-shot importer from the
> CSV spreadsheets. It would overwrite every rules and balance change made to the
> JSON since then.

## Symbol legend

| Symbol | Meaning |
|--------|---------|
| ☼ | Action die — actions **or** movement (revive, collect objective, attack, cast, enter/leave building) |
| ֍ | Movement die — movement only |
| ◆ | Objective-die ability, repeatable each turn once the objective-count threshold is met |
| ◇ | Objective-die ability, one-time trigger at its threshold |

## Schema

### heroes.json
```jsonc
{
  "id": "paladin",              // slug
  "name": "Paladin",
  "color": "RED",               // RED | YELLOW | GREEN | BLUE | PURPLE
  "pair": "red",                // the two heroes sharing this value are one reversible card
  "cardFace": "front",          // front | back  (front = the CSV's flagged default face)
  "art": "players/red2.jpg",
  "stats": {                    // die sizes; art in dice/dN.png
    "a1": 4,                    // action die 1 (primary, ☼)
    "a2": null,                 // action die 2 (optional) — only Enchantress & Cleric
    "m1": 12,                   // movement die 1 (primary, ֍)
    "m2": null,                 // movement die 2 (optional)
    "ba": 4,                    // bonus action die
    "bm": 6                     // bonus movement die
  },
  "abilities": "…",             // \n-separated ability lines
  "objectiveAbilities": "…",    // \n-separated ◆/◇ lines
  "raw": ["…"]                  // original CSV row, preserved for reference
}
```

### monsters.json
```jsonc
{
  "id": "maraurnzol",
  "name": "Maraurn'Zol",
  "element": "Fire",            // Fire | Mind | Claw | Smoke | Flesh
  "art": "players/bad5.jpg",
  "stats": { "monsterDie": 6, "movementDie": null },  // The Fog's movementDie is 6 (D6)
  "abilities": "…",
  "objectiveAbilities": "…",
  "raw": ["…"]
}
```

### cards.json
```jsonc
{
  "id": 268,
  "name": "Surprise Attack",
  "deck": "Black",              // White = hero deck, Black = monster deck
  "side": "monster",            // hero | monster (mirrors deck)
  "timing": "draw",             // draw | hand
  "copies": 10,                 // number of copies in the deck
  "cost": "0",                  // e.g. 0, 3☼, X☼, 1֍
  "art": "cards/surprise.png",
  "text": "…",
  "monster": "ghathag",         // optional: a signature card, only in that monster's deck
  "effect": {                   // optional: what the app applies automatically when played
    "attackDice": 2,            // also defenseDice, skull, shield, flat, pierce, shove,
    "scope": "attack",          //   reroll, riposte, laststand, counterAny, dodge
    "duration": "once"          // once | turn | persist
  },
  "raw": ["…"]
}
```

## Provenance & flagged assumptions

Converted from the original headerless spreadsheets `cards_heros.csv` and
`cards_decks.csv` by `tools/convert.py`. Column meanings were inferred against
`guidebook.txt` and confirmed against each character's rules text.

**Hero dice columns** (0-indexed): `a1`=0, `a2`=1, `BA`=4, `BM`=5, `M2`=8, `M1`=9.
Note `M1` (col 9, the primary/universal movement die) comes *after* `M2` (col 8,
the optional second). There is **no "life" or "special" column** — earlier drafts
mislabelled col 9 as life; it is the movement die. Cross-checks that confirm it:
Cleric's two dice (6/8) appear as both its action dice *and* movement dice
("Both Dice count towards actions OR Movements"); Thief & Ranger get `M1`=d10
("D10 can move diagonally"); The Fog's `movementDie`=d6 ("rolls a D6 and creeps that far").

After adding or changing art in `players/` or `cards/`, run `python3 tools/thumbs.py`
(needs Pillow) to refresh the small copies in `thumbs/` that the game shows on the
board and in hands. Art without a small copy still works; it just loads the original.

Please still confirm these art guesses:

- **Monster art for Wyht & Oblex** — art was matched to monsters by element.
  Fire→bad5, Claw→bad2, Smoke→bad4 are confident. Mind (Wyht)→`bad1` and
  Flesh (Oblex)→`bad3` are a best guess between the two remaining images; swap
  them in the Designer if reversed.
- **Card art** — the painted `cards/*.png` were matched by name (Boots 2/4/6
  colour order is a best guess). The `cards/*.jpg` illustrations are drawn in code
  by `tools/art/` (`kit.js` holds the parts, `scenes.js` one scene per card). Run
  `node tools/art/render.js` to redraw them all, or name cards to redraw a few.
- Druid transformation art (`players/druid1-4.jpg`, likely Turtle/Cheetah/Bear/Deer)
  is not yet wired to any field — a candidate for a future "hero forms" schema.
