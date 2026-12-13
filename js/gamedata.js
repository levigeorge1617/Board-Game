// AUTO-GENERATED from data/*.json by tools/embed.py — do not hand-edit.
// Embedded fallback so the app loads when opened directly (file://).
window.GAME_DATA = {
  "heroes": [
    {
      "id": "paladin",
      "name": "Paladin",
      "abilities": "The wall — 🛡4 and always blocks 1 hit (+1🛡), but hits softly (⚔2). Best when the monster comes to him. Reach 1: a foe striking from beyond his reach takes no blow back, so keep him in the front line.\n\n2☼: Give an ally +1 to their next roll (lose 1 life).\n3☼: Draw an extra card.\nEnd your turn beside an ally to regain 2 life.",
      "objectiveAbilities": "7◆: Allies 1 space away get +1 to their rolls.\n\n5◆ (4☼): Teleport next to any living ally (lose 2 life).",
      "color": "RED",
      "pair": "red",
      "cardFace": "front",
      "art": "players/red2.jpg",
      "stats": {
        "a1": 6,
        "a2": null,
        "m1": 4,
        "m2": null,
        "ba": 6,
        "bm": 4,
        "life": 8
      },
      "combat": {
        "attack": 2,
        "defense": 4,
        "reach": 1,
        "baseShield": 1
      }
    },
    {
      "id": "barbarian",
      "name": "Barbarian",
      "abilities": "Raw power — ⚔5 but 🛡1, reach 1. A pure melee bruiser: he hits hardest toe-to-toe and is easy to hurt back, but an enemy striking from beyond his reach takes no counter, so a ranged foe can wear him down.\n\n2☼: On your next move, destroy every minion you end adjacent to along the way.",
      "objectiveAbilities": "5◆ (2☼): Haul every minion 6+ spaces away next to you and fight them (spend extra ☼ to reach farther).",
      "color": "RED",
      "pair": "red",
      "cardFace": "back",
      "art": "players/red1.jpg",
      "stats": {
        "a1": 4,
        "a2": null,
        "m1": 6,
        "m2": null,
        "ba": 4,
        "bm": 6,
        "life": 8
      },
      "combat": {
        "attack": 5,
        "defense": 1,
        "reach": 1
      }
    },
    {
      "id": "hunter",
      "name": "Hunter",
      "abilities": "Marksman — reach 2, so he strikes minions that can't strike back.\n\n3☼: Summon your pet (🐾 button) — a hero-side piece (⚔1 / 🛡1 / ❤3). 2☼: your pet takes an action — move up to 5 spaces or attack. The pet flies over obstacles (not walls), and is DESTROYED if it ever fights the monster itself.",
      "objectiveAbilities": "5◆ (6☼): Summon a second pet.",
      "color": "YELLOW",
      "pair": "yellow",
      "cardFace": "front",
      "art": "players/yellow1.jpg",
      "stats": {
        "a1": 12,
        "a2": null,
        "m1": 4,
        "m2": null,
        "ba": 8,
        "bm": 4,
        "life": 5
      },
      "combat": {
        "attack": 3,
        "defense": 1,
        "reach": 2
      }
    },
    {
      "id": "scout",
      "name": "Scout",
      "abilities": "Nimble — the party's escape artist (⚔1 / 🛡3): hard to pin down, and when struck he Flees 1 step farther than anyone else. Spare shields come easily, so he usually gets away.\n\n1☼: +2 to your movement roll.\n5֍: spend a movement roll as an action.",
      "objectiveAbilities": "5◆ (2☼): Dash to any wall in line of sight, then end your turn.",
      "color": "YELLOW",
      "pair": "yellow",
      "cardFace": "back",
      "art": "players/yellow2.jpg",
      "stats": {
        "a1": 4,
        "a2": null,
        "m1": 12,
        "m2": null,
        "ba": 4,
        "bm": 8,
        "life": 5
      },
      "combat": {
        "attack": 1,
        "defense": 3,
        "reach": 1,
        "fleeMod": -1
      }
    },
    {
      "id": "wizard",
      "name": "Wizard",
      "abilities": "Caster — strikes at reach 2 but frail (⚔1 / 🛡1 / ❤4). Wins through spell cards, not blows. SPELLBOOK: holds up to 7 cards (everyone else 5).\n\n2☼: Reroll any of your dice this turn.\n4☼: Draw an extra card.\nYou may discard a card to draw another.",
      "objectiveAbilities": "3◇: Relocate 1 door.\n5◇: Relocate 1 door.\n\n5◆ (6☼): Trade places with any object on the board.",
      "color": "BLUE",
      "pair": "blue",
      "cardFace": "front",
      "art": "players/blue2.jpg",
      "stats": {
        "a1": 10,
        "a2": null,
        "m1": 4,
        "m2": null,
        "ba": 6,
        "bm": 4,
        "life": 4
      },
      "handLimit": 7,
      "combat": {
        "attack": 1,
        "defense": 1,
        "reach": 2
      }
    },
    {
      "id": "enchantress",
      "name": "Enchantress",
      "abilities": "Controller — bends the board rather than trading blows (⚔1 / 🛡2 / ❤4). Win with utility.\n\n4֍: Walk through a wall.\n3☼: Move a monster or an ally 1 space.\nYou may discard a card to draw another.",
      "objectiveAbilities": "4◆ (4☼): Play any ally's card on any hero.\n5◆ (3☼): Use an action anywhere on the board.",
      "color": "BLUE",
      "pair": "blue",
      "cardFace": "back",
      "art": "players/blue1.jpg",
      "stats": {
        "a1": 4,
        "a2": null,
        "m1": 10,
        "m2": null,
        "ba": 4,
        "bm": 6,
        "life": 4
      },
      "combat": {
        "attack": 1,
        "defense": 2,
        "reach": 1
      }
    },
    {
      "id": "thief",
      "name": "Thief",
      "abilities": "Assassin — ⚔5 and slips away easily (+1 Flee step), but fragile (🛡1 / ❤5). Reach 1: devastating up close. Moves diagonally (GREEN).\n\n1☼ + 2֍: Use an action 2 spaces away.\n4☼: Use an ally hero's card.",
      "objectiveAbilities": "5◆ (6☼): Cannot be targeted or seen until your next turn.",
      "color": "GREEN",
      "pair": "green",
      "cardFace": "front",
      "art": "players/green1.jpg",
      "stats": {
        "a1": 10,
        "a2": null,
        "m1": 6,
        "m2": null,
        "ba": 6,
        "bm": 4,
        "life": 5
      },
      "combat": {
        "attack": 5,
        "defense": 1,
        "reach": 1,
        "fleeMod": -1
      }
    },
    {
      "id": "ranger",
      "name": "Ranger",
      "abilities": "Sharpshooter (⚔3 / 🛡1) — reach 3, and +1 attack die when striking from 2+ spaces away. Staying back keeps him safe: a target he out-reaches can't strike back. Moves diagonally (GREEN).\n\n2☼: Deal 2 damage to a minion within reach.\n3☼ + 4֍: Move an objective 1 space.",
      "objectiveAbilities": "5◆ (4☼): Reroll any of your movement dice.",
      "color": "GREEN",
      "pair": "green",
      "cardFace": "back",
      "art": "players/green2.jpg",
      "stats": {
        "a1": 6,
        "a2": null,
        "m1": 10,
        "m2": null,
        "ba": 4,
        "bm": 6,
        "life": 5
      },
      "combat": {
        "attack": 3,
        "defense": 1,
        "reach": 3,
        "rangedAttack": 1,
        "rangedFrom": 1
      }
    },
    {
      "id": "druid",
      "name": "Druid",
      "abilities": "Shapeshifter — 3☼: Transform (persists until you change again; may be re-cast several times a turn). 4☼: Transform an ally for this turn. Your sheet shows the active form's roll bonuses.\n\nBEAR: +1⚔ / +1🛡 (bruiser).\nTURTLE: +2🛡 (shell).\nCHEETAH: -1🛡, +2 to movement rolls (fast, fragile).\nDEER: -1🛡; for 1☼ restore 2 life to any hero (fragile healer).",
      "objectiveAbilities": "5◆ (3☼): Draw an extra card.",
      "color": "PURPLE",
      "pair": "purple",
      "cardFace": "front",
      "art": "players/purple2.jpg",
      "stats": {
        "a1": 8,
        "a2": null,
        "m1": 6,
        "m2": null,
        "ba": 6,
        "bm": 4,
        "life": 6
      },
      "combat": {
        "attack": 2,
        "defense": 2,
        "reach": 1
      }
    },
    {
      "id": "cleric",
      "name": "Cleric",
      "abilities": "Blessed — 🛡2 and always blocks 1 hit (+1🛡): very hard to put down.\n\n4☼: Restore 3 life to any living hero.\n10☼: Revive any hero to half health (ends both heroes' turns).\nBoth your dice count as actions OR movement.",
      "objectiveAbilities": "5◆ (3☼): Give an ally +2 to a roll (you lose 2 life).",
      "color": "PURPLE",
      "pair": "purple",
      "cardFace": "back",
      "art": "players/purple1.jpg",
      "stats": {
        "a1": 6,
        "a2": null,
        "m1": 8,
        "m2": null,
        "ba": 4,
        "bm": 6,
        "life": 6
      },
      "combat": {
        "attack": 1,
        "defense": 2,
        "reach": 1,
        "baseShield": 1
      }
    }
  ],
  "monsters": [
    {
      "id": "maraurnzol",
      "name": "Maraurn'Zol",
      "abilities": "A meteor storm. On a GRID ROLL she crashes down and strikes every hero in her sight (5) along a clear line (⚔7) — walls and objects DO block her sight. The impact also scorches every hero within her blast radius of the landing, walls or not: it falls from the sky.\n\nShe senses the heroes: on her FIRST grid roll each turn she chooses the row OR the column and rolls the other. Every other meteor is fully random.\n\nGrows: +1 grid roll at 2◆, 4◆ and 6◆ (every monster's growth track).\nx◆: +1 more grid roll for every 3 objectives.\n2◆: Blast radius 1.\n5◆: Blast radius 2.\n\nIf she MOVES instead, she makes only a weak melee strike (⚔2, reach 1). Easy to shove back (🛡0).",
      "objectiveAbilities": "6◇: Add a copy of Maraurn'Zol (✚ Clone button). It takes its own grid-roll attack after her, with the same blast radius, and can't be killed — only shoved.\n\n7◇: Meteor storm — from now on, take one extra grid-roll attack every turn.",
      "element": "Fire",
      "art": "players/bad5.jpg",
      "stats": {
        "monsterDie": 6,
        "movementDie": null,
        "sight": 5,
        "gridAxis": "random",
        "gridRolls": 1,
        "gridRollsEvery": 3,
        "moves": 1,
        "gridRollsAt": [
          2,
          4,
          6
        ],
        "steerFirst": true
      },
      "combat": {
        "attack": 7,
        "moveAttack": 2,
        "defense": 0,
        "reach": 1,
        "ignoreCover": false,
        "reachAppliesToGrid": true,
        "blastLadder": [
          {
            "at": 2,
            "radius": 1
          },
          {
            "at": 5,
            "radius": 2
          }
        ]
      }
    },
    {
      "id": "thefog",
      "name": "The Fog",
      "abilities": "A slow, creeping cloud. It has NO grid roll and NO line of sight — it never teleports and never needs to see you. Each move it rolls a D6 and creeps that far, then strikes EVERY hero inside its cloud (its reach), through walls and objects alike (⚔3). Its cloud starts at reach 1 (the 3×3 around it) and grows as objectives fall.\n\nGrows: +1 move at 2◆, 4◆ and 6◆ — creep and strike again (every monster's growth track).\n3◆: Cloud reach 2 (5×5).\n6◆: Cloud reach 3 (7×7).\n3◆: +D4 to movement rolls.\n\nHeroes inside a building are SAFE — the fog can't get in. Easy to shove (🛡0).",
      "objectiveAbilities": "2◇: Heroes inside the cloud can't work objectives.\n\n7◇: Kill up to 2 heroes who are not inside a building.",
      "element": "Smoke",
      "art": "players/bad4.jpg",
      "stats": {
        "monsterDie": 6,
        "movementDie": 6,
        "sight": 1,
        "gridAxis": null,
        "gridRolls": 0,
        "moves": 1,
        "moveFlat": 0,
        "moveDiceLadder": [
          {
            "at": 3,
            "die": 4
          }
        ],
        "sightLadder": [
          {
            "at": 3,
            "sight": 2
          },
          {
            "at": 6,
            "sight": 3
          }
        ],
        "movesAt": [
          2,
          4,
          6
        ]
      },
      "combat": {
        "attack": 3,
        "defense": 0,
        "reach": 1,
        "buildingsSafe": true,
        "reachLadder": [
          {
            "at": 3,
            "reach": 2
          },
          {
            "at": 6,
            "reach": 3
          }
        ],
        "ignoreCover": true
      }
    },
    {
      "id": "ghathag",
      "name": "Ghathag",
      "abilities": "The hunter. Each turn he BLINKS onto your scent (GRID ROLL: on his FIRST blink each turn he chooses the row OR the column and rolls the other; any extra blink is fully random) and strikes every hero in his sight (5) along a clear line, then STALKS: steps up to 3 toward a hero and strikes one within reach 1. Hits hard (⚔4, ⚔6 enraged) and shrugs off pushes (🛡2). Too big for doorways — he cannot enter buildings.\n\nGrows: +1 grid roll at 2◆, 4◆ and 6◆ (every monster's growth track).\nx◆: +1 move for every 4 objectives.\n3◆: Place a barrier (🧱 button) — blocks movement and line of sight.\n4◆: Enraged — permanent +2 attack (⚔6).\n4◆: Stalk 5 spaces instead of 3.",
      "objectiveAbilities": "5◇: Place 2 barriers.\n\n7◇: Turn every barrier into a minion (roll each for its health).",
      "element": "Claw",
      "art": "players/bad2.jpg",
      "stats": {
        "monsterDie": 6,
        "movementDie": null,
        "sight": 5,
        "gridAxis": "random",
        "gridRolls": 1,
        "moves": 1,
        "movesEvery": 4,
        "gridRollsAt": [
          2,
          4,
          6
        ],
        "steerFirst": true
      },
      "combat": {
        "attack": 4,
        "defense": 2,
        "reach": 1,
        "attackLadder": [
          {
            "at": 4,
            "attack": 6
          }
        ]
      }
    },
    {
      "id": "oblex",
      "name": "Oblex",
      "abilities": "Weak itself — its minions do the fighting. On a GRID ROLL it controls the COLUMN and rolls the row, then may swap places with any minion. Its own strike is weak (⚔3, sight 5); the danger is the swarm it drops in your face.\n\nGrows: +1 grid roll at 2◆, 4◆ and 6◆ (every monster's growth track).\n1◆: Summon 1 + 1 per 3 objectives (roll each d4 for health).\n3◆: Or give +1 attack to one minion.\n5◆: All minions may move 2 spaces each turn.\n\nMinions GUARD: heroes can't work an objective while one of Oblex's minions is next to it.\nMinion baseline ⚔2 / 🛡1 / ❤ d4; the ladder buffs below apply to every minion automatically.",
      "objectiveAbilities": "1◇: Summon 2 minions.\n3◇: Summon 3 minions.\n5◇: Summon 4 minions.\n4◆: Every minion gets +1 attack (automatic).\n6◆: Every minion gets +1 reach (automatic).\n7◆: Every minion gets +1 attack (automatic).\n7◇: Double the number of minions on the board.",
      "element": "Flesh",
      "art": "players/bad3.jpg",
      "stats": {
        "monsterDie": 6,
        "movementDie": null,
        "sight": 5,
        "gridAxis": "x",
        "gridRolls": 1,
        "moves": 1,
        "gridRollsAt": [
          2,
          4,
          6
        ]
      },
      "combat": {
        "attack": 3,
        "defense": 0,
        "reach": 1
      }
    },
    {
      "id": "wyhtthetrickster",
      "name": "Wyht, the Trickster",
      "abilities": "A trickster who wins by disruption, not damage. On a GRID ROLL she CHOOSES a row or a column and rolls the other, blinking into position; a hero she passes in her sight (7) takes a weak hit (⚔2).\n\nGrows: +1 grid roll at 2◆, 4◆ and 6◆ (every monster's growth track).\n2◆: Relocate 1 objective to a space you choose — but not one with a hero standing next to it (heroes guard what they're working on).\n4◆: Every hero discards 1 card — or one hero of your choice discards 2.\n6◆: Draw 2 monster cards, OR one hero of your choice discards down to 4 cards.\n7◆: Swap the positions of two objectives, or add +1 to one objective's value (max 6).\n\nWyht draws an extra card whenever she draws.",
      "objectiveAbilities": "1◇: Add 1 objective to the board (raises the heroes' goal).\n3◇: Randomly relocate ALL objectives.\n5◇: Add 1 objective to the board.\n7◇: Choose a hero — they die.",
      "element": "Mind",
      "art": "players/bad1.jpg",
      "stats": {
        "monsterDie": 6,
        "movementDie": null,
        "sight": 7,
        "gridAxis": "choose",
        "gridRolls": 1,
        "moves": 1,
        "gridRollsAt": [
          2,
          4,
          6
        ]
      },
      "combat": {
        "attack": 2,
        "defense": 0,
        "reach": 1
      }
    }
  ],
  "cards": [
    {
      "id": 151,
      "name": "SpellBook +2",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 2,
      "cost": "1☼",
      "text": "Add +2 to your next action roll (this turn).",
      "art": "cards/spell2.png",
      "effect": {
        "flat": 2,
        "scope": "action",
        "duration": "once"
      }
    },
    {
      "id": 310,
      "name": "Focus",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 2,
      "cost": "1☼",
      "text": "Add +3 to your next action roll (this turn).",
      "art": "",
      "effect": {
        "flat": 3,
        "scope": "action",
        "duration": "once"
      }
    },
    {
      "id": 246,
      "name": "Boots +2",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 1,
      "cost": "0",
      "text": "Add +2 to your next movement roll (this turn).",
      "art": "cards/bootG.png",
      "effect": {
        "flat": 2,
        "scope": "move",
        "duration": "once"
      }
    },
    {
      "id": 232,
      "name": "Boots +4",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 2,
      "cost": "1☼",
      "text": "Add +4 to your next movement roll (this turn).",
      "art": "cards/bootB.png",
      "effect": {
        "flat": 4,
        "scope": "move",
        "duration": "once"
      }
    },
    {
      "id": 223,
      "name": "Boots +6",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 1,
      "cost": "2☼",
      "text": "Add +6 to your next movement roll (this turn).",
      "art": "cards/bootR.png",
      "effect": {
        "flat": 6,
        "scope": "move",
        "duration": "once"
      }
    },
    {
      "id": 255,
      "name": "Aggressive Sprint",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 2,
      "cost": "0",
      "text": "Add +2 to your next action AND your next movement roll (this turn).",
      "art": "cards/sprint.png"
    },
    {
      "id": 300,
      "name": "Whetstone",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 3,
      "cost": "1☼",
      "text": "+2 attack dice on your next attack this turn.",
      "art": "",
      "effect": {
        "attackDice": 2,
        "scope": "attack",
        "duration": "once"
      }
    },
    {
      "id": 301,
      "name": "Brace",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 4,
      "cost": "0",
      "text": "+2 defense dice on your next defense (play it the moment you are Struck, or earlier).",
      "art": "",
      "effect": {
        "defenseDice": 2,
        "scope": "defense",
        "duration": "once"
      }
    },
    {
      "id": 302,
      "name": "Called Shot",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 2,
      "cost": "1☼",
      "text": "Your next attack lands +1 automatic skull, before any dice.",
      "art": "",
      "effect": {
        "skull": 1,
        "scope": "attack",
        "duration": "once"
      }
    },
    {
      "id": 311,
      "name": "Battle Fury",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 2,
      "cost": "2☼",
      "text": "+3 attack dice on your next attack this turn.",
      "art": "",
      "effect": {
        "attackDice": 3,
        "scope": "attack",
        "duration": "once"
      }
    },
    {
      "id": 312,
      "name": "Iron Skin",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 2,
      "cost": "1☼",
      "text": "Until your next turn, you always block 1 extra hit (+1 shield).",
      "art": "",
      "effect": {
        "shield": 1,
        "scope": "defense",
        "duration": "turn"
      }
    },
    {
      "id": 286,
      "name": "Revive",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 3,
      "cost": "3☼",
      "text": "Revive a dead hero whose gravestone is next to you, at 4 life. It may move this turn but not use action dice.",
      "art": "cards/revive.png"
    },
    {
      "id": 219,
      "name": "Brew a Potion",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 4,
      "cost": "X☼",
      "text": "Restore X+2 life to you or a hero within 1 space.",
      "art": "cards/potion.png"
    },
    {
      "id": 313,
      "name": "First Aid",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 4,
      "cost": "1☼",
      "text": "Restore 3 life to any hero within 1 space.",
      "art": ""
    },
    {
      "id": 314,
      "name": "Second Wind",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 2,
      "cost": "2☼",
      "text": "Restore 2 life to yourself and draw a card.",
      "art": ""
    },
    {
      "id": 315,
      "name": "Scavenge",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 3,
      "cost": "1☼",
      "text": "Draw 2 cards.",
      "art": ""
    },
    {
      "id": 205,
      "name": "Corrupted Potion",
      "deck": "White",
      "side": "hero",
      "timing": "draw",
      "copies": 2,
      "cost": "0",
      "text": "If you draw this from the hero pile, discard it and the monster draws a card instead.",
      "art": "cards/corrupt.png"
    },
    {
      "id": 316,
      "name": "Trade Secrets",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 2,
      "cost": "0",
      "text": "Give a card to an ally (use the Give button), then draw a card.",
      "art": ""
    },
    {
      "id": 175,
      "name": "HideOut",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 3,
      "cost": "2☼",
      "text": "Move to the nearest door and enter that building (choose if tied).",
      "art": "cards/house.png"
    },
    {
      "id": 170,
      "name": "Rally The Party",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 3,
      "cost": "X☼",
      "text": "Move X heroes to your space (they choose where; not through walls). Only heroes who already took their turn.",
      "art": "cards/gather.png"
    },
    {
      "id": 196,
      "name": "Distraction",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 3,
      "cost": "1☼",
      "text": "Move a monster or minion 1 space (not through walls/objects, and not into a space that starts a fight).",
      "art": "cards/distract.png"
    },
    {
      "id": 317,
      "name": "Smoke Bomb",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 2,
      "cost": "2☼",
      "text": "Until your next turn you cannot be seen or targeted — slip out of any fight.",
      "art": ""
    },
    {
      "id": 318,
      "name": "Blink",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 2,
      "cost": "2☼",
      "text": "Swap places with any ally hero anywhere on the board.",
      "art": ""
    },
    {
      "id": 319,
      "name": "Guardian's Vow",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 3,
      "cost": "1☼",
      "text": "An ally within 1 space rolls +2 defense dice on their next defense before your next turn.",
      "art": ""
    },
    {
      "id": 285,
      "name": "Counter Spell",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 2,
      "cost": "0",
      "text": "Any time the monster plays a card: negate that card's effects.",
      "art": "cards/aid.png"
    },
    {
      "id": 320,
      "name": "Beacon",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 2,
      "cost": "2☼",
      "text": "Move an objective 1 space in any direction (not through walls).",
      "art": ""
    },
    {
      "id": 192,
      "name": "empty",
      "deck": "White",
      "side": "hero",
      "timing": "draw",
      "copies": 1,
      "cost": "0",
      "text": "You find nothing.",
      "art": "cards/empty.png"
    },
    {
      "id": 260,
      "name": "Empowered",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 4,
      "cost": "0",
      "text": "The monster's Strikes this turn roll +2 attack dice.",
      "art": "cards/diaginal.png",
      "effect": {
        "attackDice": 2,
        "scope": "attack",
        "duration": "turn"
      }
    },
    {
      "id": 330,
      "name": "Frenzy",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 2,
      "cost": "2☼",
      "text": "The monster's Strikes this turn roll +3 attack dice.",
      "art": "",
      "effect": {
        "attackDice": 3,
        "scope": "attack",
        "duration": "turn"
      }
    },
    {
      "id": 303,
      "name": "Thick Hide",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 3,
      "cost": "0",
      "text": "Until your next turn the monster is hard to shove: +2 defense dice whenever it is attacked. (Free: play it the moment a hero attacks.)",
      "art": "",
      "effect": {
        "defenseDice": 2,
        "scope": "defense",
        "duration": "turn"
      }
    },
    {
      "id": 331,
      "name": "Carapace",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 2,
      "cost": "3☼",
      "text": "Until your next turn the monster is almost unmovable: +3 defense dice whenever it is attacked.",
      "art": "",
      "effect": {
        "defenseDice": 3,
        "scope": "defense",
        "duration": "turn"
      }
    },
    {
      "id": 332,
      "name": "Savage Blow",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 2,
      "cost": "1☼",
      "text": "The monster's Strikes this turn land +2 automatic skulls, before dice.",
      "art": "",
      "effect": {
        "skull": 2,
        "scope": "attack",
        "duration": "turn"
      }
    },
    {
      "id": 284,
      "name": "Summon 1 Minion",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 6,
      "cost": "0",
      "text": "Randomly place 1 minion (roll its d4 health).",
      "art": "cards/summon.png"
    },
    {
      "id": 269,
      "name": "Summon X Minions",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 5,
      "cost": "X☼",
      "text": "Randomly place X minions (roll each one's d4 health).",
      "art": "cards/summonX.png"
    },
    {
      "id": 333,
      "name": "Dark Ritual",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 2,
      "cost": "4☼",
      "text": "Summon 3 minions next to the monster, each at full 4 health.",
      "art": ""
    },
    {
      "id": 142,
      "name": "Creeping Death",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 4,
      "cost": "X☼",
      "text": "Move any minions a total of X spaces (divide freely between them).",
      "art": "cards/minmove.png"
    },
    {
      "id": 334,
      "name": "Feeding Frenzy",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 2,
      "cost": "2☼",
      "text": "Every minion rolls +1 attack die this turn.",
      "art": ""
    },
    {
      "id": 268,
      "name": "Surprise Attack",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 4,
      "cost": "0",
      "text": "Your next grid roll this turn: place the monster EXACTLY — choose both the column and the row instead of rolling. You can't choose a square that has a piece on it.",
      "art": "cards/surprise.png"
    },
    {
      "id": 132,
      "name": "Crush Forward",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 4,
      "cost": "X☼",
      "text": "Move the monster and/or minions a total of X spaces. Any hero Struck may Flee as normal.",
      "art": "cards/move.png"
    },
    {
      "id": 335,
      "name": "Relentless",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 3,
      "cost": "3☼",
      "text": "Take one extra move this turn.",
      "art": ""
    },
    {
      "id": 336,
      "name": "Overrun",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 2,
      "cost": "5☼",
      "text": "Take one extra grid-roll attack this turn.",
      "art": ""
    },
    {
      "id": 337,
      "name": "Ambush",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 3,
      "cost": "2☼",
      "text": "Re-roll your next grid roll and keep whichever landing you prefer.",
      "art": ""
    },
    {
      "id": 338,
      "name": "Wall of Bone",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 3,
      "cost": "2☼",
      "text": "Place two barriers side by side (2 life each). They block movement and line of sight.",
      "art": ""
    },
    {
      "id": 77,
      "name": "Lock and Key",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 3,
      "cost": "0",
      "text": "Lock a building door (not on a building a hero is inside); place a key on a random space. Heroes must carry the key to the door and spend an action to unlock it.",
      "art": "cards/doors.png"
    },
    {
      "id": 95,
      "name": "Drowning Paralysis",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 4,
      "cost": "2☼",
      "text": "Choose a hero. They lose their next turn.",
      "art": "cards/drown.png"
    },
    {
      "id": 104,
      "name": "Deathly Fear",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 4,
      "cost": "X☼",
      "text": "Choose X heroes. Next turn each has -2 to action rolls and -4 to movement rolls.",
      "art": "cards/necro.png"
    },
    {
      "id": 113,
      "name": "Curse of Shadows",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 4,
      "cost": "X☼",
      "text": "Target a hero: -(X+1) to their next action and movement rolls.",
      "art": "cards/curse.png"
    },
    {
      "id": 339,
      "name": "Mind Fog",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 3,
      "cost": "2☼",
      "text": "Every hero discards 1 card of their choice.",
      "art": ""
    },
    {
      "id": 340,
      "name": "Nightmare",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 2,
      "cost": "3☼",
      "text": "A hero of your choice discards 2 cards.",
      "art": ""
    },
    {
      "id": 341,
      "name": "Terrify",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 3,
      "cost": "1☼",
      "text": "A hero of your choice rolls 2 fewer defense dice on their next defense.",
      "art": ""
    },
    {
      "id": 342,
      "name": "Scatter",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 3,
      "cost": "2☼",
      "text": "Relocate an objective to a random space on the board.",
      "art": ""
    },
    {
      "id": 343,
      "name": "Blood Price",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 1,
      "cost": "6☼",
      "text": "Choose a hero within the monster's sight: they take 3 wounds (no defense roll).",
      "art": ""
    },
    {
      "id": 344,
      "name": "Cataclysm",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 1,
      "cost": "6☼",
      "text": "Every hero the monster can see is Struck (roll the monster's attack against each, one at a time).",
      "art": ""
    },
    {
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "id": 350,
      "name": "Parry",
      "copies": 3,
      "cost": "0",
      "text": "Your next defense blocks 1 extra hit (+1 shield).",
      "effect": {
        "shield": 1,
        "scope": "defense",
        "duration": "once"
      }
    },
    {
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "id": 351,
      "name": "Riposte",
      "copies": 2,
      "cost": "0",
      "text": "Your next defense: if you take no wounds, the attacker takes 1 hit (the monster is pushed 1) — even from beyond your reach.",
      "effect": {
        "riposte": 1,
        "scope": "defense",
        "duration": "once"
      }
    },
    {
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "id": 352,
      "name": "Last Stand",
      "copies": 2,
      "cost": "0",
      "text": "Until your next turn: the first hit that would drop you to 0 life leaves you at 1 instead.",
      "effect": {
        "laststand": 1,
        "scope": "defense",
        "duration": "once"
      }
    },
    {
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "id": 353,
      "name": "Bodyguard",
      "copies": 2,
      "cost": "0",
      "text": "When an ally next to you is Struck, you take that fight instead (before dice are rolled)."
    },
    {
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "id": 354,
      "name": "Sidestep",
      "copies": 2,
      "cost": "0",
      "text": "Right after a fight you were in: step up to 2 spaces away for free (like a Flee)."
    },
    {
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "id": 355,
      "name": "Lucky Charm",
      "copies": 2,
      "cost": "0",
      "text": "In your next fight (attacking or defending), re-roll your blank dice once.",
      "effect": {
        "reroll": 1,
        "scope": "any",
        "duration": "once"
      }
    },
    {
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "id": 356,
      "name": "Flank",
      "copies": 3,
      "cost": "1☼",
      "text": "+3 attack dice on your next attack — only if an ally is also next to the target.",
      "effect": {
        "attackDice": 3,
        "scope": "attack",
        "duration": "once"
      }
    },
    {
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "id": 357,
      "name": "Sunder",
      "copies": 2,
      "cost": "1☼",
      "text": "Your next attack: the target rolls 2 fewer defense dice.",
      "effect": {
        "pierce": 2,
        "scope": "attack",
        "duration": "once"
      }
    },
    {
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "id": 358,
      "name": "Shield Bash",
      "copies": 2,
      "cost": "1☼",
      "text": "Your next attack: if it hits the monster, push it 2 spaces farther.",
      "effect": {
        "shove": 2,
        "scope": "attack",
        "duration": "once"
      }
    },
    {
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "id": 359,
      "name": "Cleave",
      "copies": 2,
      "cost": "1☼",
      "text": "Your next attack: if it destroys a minion or barrier, attack another enemy next to you at once, for free."
    },
    {
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "id": 360,
      "name": "War Cry",
      "copies": 2,
      "cost": "2☼",
      "text": "Every ally within 2 spaces gets +1 attack die on their next attack this turn."
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 370,
      "name": "Spite",
      "copies": 2,
      "cost": "0",
      "text": "When a hero destroys one of your minions or barriers, that hero takes 1 wound."
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 371,
      "name": "Retaliate",
      "copies": 2,
      "cost": "0",
      "text": "When a hero attacks the monster: it hits back this fight even if the hero is beyond its reach (not through walls).",
      "effect": {
        "counterAny": 1,
        "scope": "defense",
        "duration": "once"
      }
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 372,
      "name": "Snare",
      "copies": 2,
      "cost": "0",
      "text": "When a hero steps next to an objective, that hero's movement ends."
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 400,
      "name": "Meteor Shower",
      "monster": "maraurnzol",
      "copies": 2,
      "cost": "3☼",
      "text": "Take 2 extra grid-roll attacks this turn, both fully random. They strike with ⚔3 and have no blast."
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 401,
      "name": "Flare",
      "monster": "maraurnzol",
      "copies": 2,
      "cost": "0",
      "text": "Any time: Maraurn'Zol's next blast has +1 radius."
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 402,
      "name": "Scorched Earth",
      "monster": "maraurnzol",
      "copies": 2,
      "cost": "1☼",
      "text": "Your next grid roll scorches the ground: every hero within 1 square of the landing takes 1 wound (no dice), on top of the normal strike."
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 410,
      "name": "Choking Mist",
      "monster": "thefog",
      "copies": 2,
      "cost": "1☼",
      "text": "This turn, heroes inside the cloud can't Flee."
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 411,
      "name": "Seep",
      "monster": "thefog",
      "copies": 2,
      "cost": "0",
      "text": "Any time: the Fog creeps up to 2 spaces (no strike)."
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 412,
      "name": "Smother",
      "monster": "thefog",
      "copies": 2,
      "cost": "2☼",
      "text": "This turn, every hero inside the cloud rolls 2 fewer defense dice."
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 420,
      "name": "Pounce",
      "monster": "ghathag",
      "copies": 2,
      "cost": "2☼",
      "text": "This turn Ghathag stalks 2 spaces farther, and his strikes roll +1 attack die.",
      "effect": {
        "attackDice": 1,
        "scope": "attack",
        "duration": "turn"
      }
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 421,
      "name": "Blood Trail",
      "monster": "ghathag",
      "copies": 2,
      "cost": "0",
      "text": "Any time: on Ghathag's next blink he chooses BOTH the row and the column, if he lands next to a wounded hero."
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 422,
      "name": "Maul",
      "monster": "ghathag",
      "copies": 2,
      "cost": "1☼",
      "text": "Ghathag's next strike lands +2 automatic skulls.",
      "effect": {
        "skull": 2,
        "scope": "attack",
        "duration": "once"
      }
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 430,
      "name": "Spawn Pool",
      "monster": "oblex",
      "copies": 2,
      "cost": "2☼",
      "text": "Summon 2 minions next to Oblex, each at full 4 health."
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 431,
      "name": "Absorb",
      "monster": "oblex",
      "copies": 2,
      "cost": "0",
      "text": "Any time one of your minions is destroyed: put it back next to Oblex with 1 life."
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 432,
      "name": "Hive Mind",
      "monster": "oblex",
      "copies": 2,
      "cost": "1☼",
      "text": "This turn every minion moves 2 extra spaces and strikes with +1 attack die."
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 440,
      "name": "Misdirection",
      "monster": "wyhtthetrickster",
      "copies": 2,
      "cost": "0",
      "text": "Any time a hero starts working an objective: move that objective up to 2 spaces (not through walls). It keeps its value."
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 441,
      "name": "Mirror Image",
      "monster": "wyhtthetrickster",
      "copies": 2,
      "cost": "1☼",
      "text": "Until your next turn, the first attack against Wyht misses completely (no push).",
      "effect": {
        "dodge": 1,
        "scope": "defense",
        "duration": "once"
      }
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 442,
      "name": "Pickpocket",
      "monster": "wyhtthetrickster",
      "copies": 2,
      "cost": "1☼",
      "text": "A hero in Wyht's sight discards 1 card at random, and Wyht draws 1."
    }
  ]
};
