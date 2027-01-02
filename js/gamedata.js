// AUTO-GENERATED from data/*.json by tools/embed.py — do not hand-edit.
// Embedded fallback so the app loads when opened directly (file://).
window.GAME_DATA = {
  "heroes": [
    {
      "id": "paladin",
      "name": "Paladin",
      "abilities": "2☼: An ally gets +1 on their next roll (you lose 1 life).\n3☼: Draw a card.\nEnd your turn next to an ally: regain 2 life.",
      "objectiveAbilities": "5◆ (4☼): Teleport next to any living ally (lose 2 life).\n7◆: Allies next to you get +1 on their rolls.",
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
      "abilities": "2☼: On your next move, destroy every minion you end next to.",
      "objectiveAbilities": "5◆ (2☼): Pull every minion within 6 spaces next to you and fight each one.",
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
      "abilities": "2☼: Summon your hawk next to you (⚔2 🛡1 ❤3). One at a time.\nThe hawk flies up to 5 spaces free each turn, over obstacles and pieces (not walls). 1☼: it attacks.",
      "objectiveAbilities": "5◆: Your hawk becomes a great hawk (⚔3 ❤5).",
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
      "abilities": "1☼: +2 to your movement roll.\n5֍: Turn a movement roll into an action.",
      "objectiveAbilities": "5◆ (2☼): Dash to any wall you can see, then end your turn.",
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
        "reach": 1
      }
    },
    {
      "id": "wizard",
      "name": "Wizard",
      "abilities": "2☼: Reroll any of your dice.\n4☼: Draw a card.",
      "objectiveAbilities": "3◇: Move 1 door.\n5◇: Move 1 door.\n5◆ (6☼): Swap places with any object.",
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
      "combat": {
        "attack": 1,
        "defense": 1,
        "reach": 2
      }
    },
    {
      "id": "enchantress",
      "name": "Enchantress",
      "abilities": "4֍: Walk through a wall.\n3☼: Move the monster or an ally 1 space.",
      "objectiveAbilities": "4◆ (4☼): Play an ally's card on any hero.\n5◆ (3☼): Take an action anywhere on the board.",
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
      "abilities": "1☼ + 2֍: Take an action 2 spaces away.\n4☼: Use an ally's card.",
      "objectiveAbilities": "5◆ (6☼): Can't be seen or targeted until your next turn.",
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
        "reach": 1
      }
    },
    {
      "id": "ranger",
      "name": "Ranger",
      "abilities": "2☼: Deal 2 damage to a minion in reach.\n3☼ + 4֍: Move an objective 1 space.",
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
      "abilities": "3☼: Change form (lasts until you change again).\n4☼: Change an ally's form for this turn.\nBEAR: +1⚔ +1🛡\nTURTLE: +2🛡\nCHEETAH: −1🛡, +2 movement\nDEER: −1🛡; 1☼: restore 2 life to any hero",
      "objectiveAbilities": "5◆ (3☼): Draw a card.",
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
      "abilities": "4☼: Restore 3 life to any hero.\n10☼: Revive any hero at half life (ends both your turns).\nBoth your dice count as actions or movement.",
      "objectiveAbilities": "5◆ (3☼): An ally gets +2 on a roll (you lose 2 life).",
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
      "abilities": "GRID ROLL: strike every hero in sight. First roll each turn: choose the row or column.\nBlast: also hits every hero within the blast radius, through walls.\nMOVE: weak strike (⚔2, not ⚔7).\n\nGrows: +1 grid roll at 2◆, 4◆, 6◆.\nx◆: +1 grid roll per 3 objectives.\n2◆: Blast radius 1.\n5◆: Blast radius 2.",
      "objectiveAbilities": "6◇: Add a clone next to her. It takes its own grid roll after her and can only be shoved.\n7◇: +1 grid roll every turn.",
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
      "abilities": "No grid roll, no sight. MOVE: roll a d6, creep that far, then strike every hero in the cloud, through walls.\nCloud = reach (starts at 1: the 3×3 around it).\nHeroes inside buildings are safe.\n\nGrows: +1 move at 2◆, 4◆, 6◆.\n3◆: Cloud reach 2.\n3◆: +d4 to movement.\n6◆: Cloud reach 3.",
      "objectiveAbilities": "2◇: Heroes in the cloud can't work objectives.\n7◇: Kill up to 2 heroes not inside a building.",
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
      "abilities": "GRID ROLL (blink): strike every hero in sight. First blink each turn: choose the row or column.\nThen STALK 3 and strike one hero within reach.\nCan't enter buildings.\n\nGrows: +1 grid roll at 2◆, 4◆, 6◆.\nx◆: +1 move per 4 objectives.\n3◆: Place a barrier (❤2; ❤4 from 4◆; ❤6 from 7◆).\n4◆: Enraged: ⚔6.\n4◆: Stalk 5.",
      "objectiveAbilities": "5◇: Place 2 barriers.\n7◇: Every barrier becomes a minion (roll d4 for each one's life).",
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
      "abilities": "GRID ROLL: choose the column, roll the row, then may swap places with any minion. Strike every hero in sight.\nMinions GUARD: heroes can't work an objective with one of its minions next to it.\nMinions: ⚔2 🛡1 ❤d4.\n\nGrows: +1 grid roll at 2◆, 4◆, 6◆.\n1◆: Summon 1 minion, +1 per 3 objectives.\n3◆: Or give one minion +1 attack.\n5◆: Every minion may move 2.",
      "objectiveAbilities": "1◇: Summon 2 minions.\n3◇: Summon 3 minions.\n4◆: Minions +1 attack.\n5◇: Summon 4 minions.\n6◆: Minions +1 reach.\n7◆: Minions +1 attack.\n7◇: Double the minions on the board.",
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
      "abilities": "GRID ROLL: choose the row or column. Strike every hero in sight.\nDraws 2 cards instead of 1.\n\nGrows: +1 grid roll at 2◆, 4◆, 6◆.\n2◆: Move 1 objective (not one with a hero next to it).\n4◆: Every hero discards 1 card, or one hero discards 2.\n6◆: Draw 2 cards, or one hero discards down to 4.\n7◆: Swap two objectives, or +1 to one objective (max 6).",
      "objectiveAbilities": "1◇: Add 1 objective (raises the goal).\n3◇: Randomly move every objective.\n5◇: Add 1 objective.\n7◇: Choose a hero: they die.",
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
      "text": "Add +2 to this turn's action roll, even if you already rolled.",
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
      "text": "Add +3 to this turn's action roll, even if you already rolled.",
      "art": "cards/spell1.png",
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
      "text": "Add +2 to this turn's movement roll, even if you already rolled.",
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
      "text": "Add +4 to this turn's movement roll, even if you already rolled.",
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
      "text": "Add +6 to this turn's movement roll, even if you already rolled.",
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
      "text": "Add +2 to this turn's action roll AND movement roll, even if you already rolled.",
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
      "art": "cards/whetstone.jpg",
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
      "text": "+2 defense dice on your next defense.",
      "art": "cards/brace.jpg",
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
      "art": "cards/called-shot.jpg",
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
      "art": "cards/battle-fury.jpg",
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
      "art": "cards/iron-skin.jpg",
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
      "text": "Revive a hero whose gravestone is next to you, at 4 life. They can move this turn but not act.",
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
      "art": "cards/first-aid.jpg"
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
      "art": "cards/second-wind.jpg"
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
      "art": "cards/scavenge.jpg"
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
      "text": "Give a card to an ally, then draw a card.",
      "art": "cards/trade-secrets.jpg"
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
      "text": "Move X heroes who already took their turn to your space.",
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
      "text": "Move the monster or a minion 1 space.",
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
      "art": "cards/smoke-bomb.jpg"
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
      "art": "cards/blink.jpg"
    },
    {
      "id": 319,
      "name": "Guardian's Vow",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 3,
      "cost": "1☼",
      "text": "An ally within 1 space gets +2 defense dice on their next defense.",
      "art": "cards/guardian-s-vow.jpg"
    },
    {
      "id": 285,
      "name": "Counter Spell",
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "copies": 2,
      "cost": "0",
      "text": "The monster plays a card: cancel it.",
      "art": "cards/counter.png"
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
      "art": "cards/beacon.jpg"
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
      "art": "cards/frenzy.jpg",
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
      "text": "Until your next turn: the monster gets +2 defense dice when attacked.",
      "art": "cards/thick-hide.jpg",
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
      "text": "Until your next turn: the monster gets +3 defense dice when attacked.",
      "art": "cards/carapace.jpg",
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
      "art": "cards/savage-blow.jpg",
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
      "art": "cards/dark-ritual.jpg"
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
      "art": "cards/feeding-frenzy.jpg"
    },
    {
      "id": 268,
      "name": "Surprise Attack",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 4,
      "cost": "0",
      "text": "Your next grid roll: choose both the row and the column (an empty square).",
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
      "text": "Move the monster and/or minions X spaces in total.",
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
      "art": "cards/relentless.jpg"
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
      "art": "cards/overrun.jpg"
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
      "art": "cards/ambush.jpg"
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
      "art": "cards/wall-of-bone.jpg"
    },
    {
      "id": 77,
      "name": "Lock and Key",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 3,
      "cost": "0",
      "text": "Lock a building door (no hero inside) and put the key on a random square. A hero carries the key to the door and spends 1☼ to unlock it.",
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
      "art": "cards/mind-fog.jpg"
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
      "art": "cards/nightmare.jpg"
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
      "art": "cards/terrify.jpg"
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
      "art": "cards/scatter.jpg"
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
      "art": "cards/blood-price.jpg"
    },
    {
      "id": 344,
      "name": "Cataclysm",
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "copies": 1,
      "cost": "6☼",
      "text": "Strike every hero the monster can see.",
      "art": "cards/cataclysm.jpg"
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
      },
      "art": "cards/parry.jpg"
    },
    {
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "id": 351,
      "name": "Riposte",
      "copies": 2,
      "cost": "0",
      "text": "Your next defense: if you take no wounds, the attacker takes 1 hit, at any range.",
      "effect": {
        "riposte": 1,
        "scope": "defense",
        "duration": "once"
      },
      "art": "cards/riposte.jpg"
    },
    {
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "id": 352,
      "name": "Last Stand",
      "copies": 2,
      "cost": "0",
      "text": "Until your next turn: a hit that would drop you to 0 leaves you at 1.",
      "effect": {
        "laststand": 1,
        "scope": "defense",
        "duration": "once"
      },
      "art": "cards/last-stand.jpg"
    },
    {
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "id": 353,
      "name": "Bodyguard",
      "copies": 2,
      "cost": "0",
      "text": "An ally next to you is Struck: take that fight instead.",
      "art": "cards/aid.png"
    },
    {
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "id": 354,
      "name": "Sidestep",
      "copies": 2,
      "cost": "0",
      "text": "Right after a fight you were in: step up to 2 spaces away for free (like a Flee).",
      "art": "cards/sidestep.jpg"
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
      },
      "art": "cards/lucky-charm.jpg"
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
      },
      "art": "cards/flank.jpg"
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
      },
      "art": "cards/sunder.jpg"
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
      },
      "art": "cards/shield-bash.jpg"
    },
    {
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "id": 359,
      "name": "Cleave",
      "copies": 2,
      "cost": "1☼",
      "text": "Your next attack: if it destroys a minion or barrier, attack another enemy next to you for free.",
      "art": "cards/cleave.jpg"
    },
    {
      "deck": "White",
      "side": "hero",
      "timing": "hand",
      "id": 360,
      "name": "War Cry",
      "copies": 2,
      "cost": "2☼",
      "text": "Every ally within 2 spaces gets +1 attack die on their next attack this turn.",
      "art": "cards/war-cry.jpg"
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 370,
      "name": "Spite",
      "copies": 2,
      "cost": "0",
      "text": "When a hero destroys one of your minions or barriers, that hero takes 1 wound.",
      "art": "cards/spite.jpg"
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 371,
      "name": "Retaliate",
      "copies": 2,
      "cost": "0",
      "text": "A hero attacks the monster: it hits back even if the hero is out of its reach.",
      "effect": {
        "counterAny": 1,
        "scope": "defense",
        "duration": "once"
      },
      "art": "cards/retaliate.jpg"
    },
    {
      "deck": "Black",
      "side": "monster",
      "timing": "hand",
      "id": 372,
      "name": "Snare",
      "copies": 2,
      "cost": "0",
      "text": "When a hero steps next to an objective, that hero's movement ends.",
      "art": "cards/snare.jpg"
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
      "text": "2 extra grid rolls this turn, fully random. They strike with ⚔3 and no blast.",
      "art": "cards/meteor-shower.jpg"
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
      "text": "Maraurn'Zol's next blast: +1 radius.",
      "art": "cards/flare.jpg"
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
      "text": "Your next grid roll: every hero within 1 square of the landing takes 1 wound.",
      "art": "cards/scorched-earth.jpg"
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
      "text": "This turn, heroes inside the cloud can't Flee.",
      "art": "cards/choking-mist.jpg"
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
      "text": "The Fog creeps up to 2 spaces (no strike).",
      "art": "cards/seep.jpg"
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
      "text": "This turn, every hero inside the cloud rolls 2 fewer defense dice.",
      "art": "cards/smother.jpg"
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
      },
      "art": "cards/pounce.jpg"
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
      "text": "Ghathag's next blink: choose both the row and the column, next to a wounded hero.",
      "art": "cards/blood-trail.jpg"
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
      },
      "art": "cards/maul.jpg"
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
      "text": "Summon 2 minions next to Oblex, each at full 4 health.",
      "art": "cards/spawn-pool.jpg"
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
      "text": "One of your minions is destroyed: put it back next to Oblex with 1 life.",
      "art": "cards/absorb.jpg"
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
      "text": "This turn every minion moves 2 extra spaces and strikes with +1 attack die.",
      "art": "cards/hive-mind.jpg"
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
      "text": "A hero starts working an objective: move it up to 2 spaces. It keeps its value.",
      "art": "cards/misdirection.jpg"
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
      },
      "art": "cards/mirror-image.jpg"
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
      "text": "A hero in Wyht's sight discards 1 card at random, and Wyht draws 1.",
      "art": "cards/pickpocket.jpg"
    }
  ],
  "colors": {
    "RED": {
      "quirk": "Unyielding",
      "text": "Always hit back when Struck, even from beyond your reach (not through walls).",
      "counterAny": true
    },
    "YELLOW": {
      "quirk": "Nimble",
      "text": "+1 Flee step whenever you are Struck.",
      "nimble": true
    },
    "BLUE": {
      "quirk": "Spellbook",
      "text": "Hold up to 7 cards. Once per turn: discard a card to draw one.",
      "handLimit": 7
    },
    "GREEN": {
      "quirk": "Agile",
      "text": "Move diagonally.",
      "diagonal": true
    },
    "PURPLE": {
      "quirk": "Lifebinder",
      "text": "Each ☼ you spend on a gravestone counts double.",
      "reviveMult": 2
    }
  }
};
