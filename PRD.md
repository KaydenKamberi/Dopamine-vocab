# PRD: Dopamine Vocab

**Repo:** `Dopamine-vocab`
**Branch:** commit and push directly to `main`
**Owner:** Kayden

## 0. Instructions for Claude Code

1. Build the whole app from this document without stopping for approval. The checkpoints in section 11 are for you to check your own work. Do not wait for the user at any of them.
2. The vocab test is **tomorrow**. Speed matters. Get a playable version onto `main` first (checkpoint 2), then improve it. Push at every checkpoint, so `main` always holds a working app.
3. Work directly on `main`. Do not open a pull request. If this environment will not let you push to `main`, push to the branch you have and say so clearly in your first line to the user.
4. If the same thing fails twice, stop retrying it. Use a simpler approach, or tell the user what is broken.
5. Do not ask questions about anything this document already answers. For small gaps, pick the simplest option and list it at the end.
6. Do not change words, definitions or memory tricks in section 10. They have been checked against the class packet.
7. When done, reply with: what works, anything that does not, and the steps in section 12.

## 1. What this is

A vocabulary matching game for 10 lists of SAT words. The player studies a list on picture cards, then matches words to definitions. Later lists mix in older words, with previously missed words first. Every correct answer should feel ridiculously rewarding.

**Success looks like this:** a student opens the app on a school computer, starts list 1 within 10 seconds, and can finish all 10 lists in one evening.

## 2. Hard technical rules

- Plain HTML, CSS and JavaScript. No frameworks, no build step, no npm install, no API keys, no accounts, no backend, no analytics.
- **No network requests at all.** No CDN links, web fonts, image files or sound files.
- It must work in both of these ways:
  - Download the ZIP, unzip it, double-click `index.html` (a `file://` page).
  - Hosted on GitHub Pages in a subfolder (`/Dopamine-vocab/`).
- Because of `file://`: use ordinary `<script src>` tags. **Do not use ES modules, `fetch`, or service workers.** Use relative paths only.
- Target: current Chrome and Edge on a laptop. Must work at 1366x768 and look fine at 1920x1080. It should remain usable on a phone, but desktop comes first.

### Files

```
index.html
style.css
js/words.js      vocabulary data from section 10
js/pics.js       pixel-art pictures
js/logic.js      pure rules: round building, scoring, saves (no DOM)
js/fx.js         sound, confetti, shake, popups
js/app.js        screens and input
tests/logic.test.js   runs with plain `node tests/logic.test.js`
README.md
PRD.md           this file
```

`logic.js` should attach to a global in the browser and also export through `module.exports` when that exists, so Node can test it.

## 3. Player flow

```
Home (list map)
  -> Learn screen (cards for this list)
    -> Matching round
      -> Redemption round (only if something was missed)
        -> Victory screen -> next list unlocks -> Home or Next List
After list 10 -> Final Boss unlocks
```

## 4. Home screen

- Title, current rank, XP bar, and total words mastered.
- 10 big list tiles in a path. States: locked, open, complete, and complete with a crown for a perfect round.
- List 1 starts open. Finishing list N opens list N+1.
- Completed lists can always be replayed.
- An 11th tile, **Final Boss**, opens after list 10.
- The next thing to play must be the most obvious button on the screen.
- Settings (gear icon):
  - Sound on/off and volume.
  - Chill mode: turns off shake, flashes and most particles.
  - **Copy progress code** and **Load progress code** (see section 8).
  - Unlock all lists, for anyone who needs to study out of order. This opens tiles without marking them complete.
  - Reset progress, with an in-page confirmation. Do not use `alert`, `confirm` or `prompt`.

## 5. Learn screen

Shown every time a list is opened, including replays.

- Shows **only the words that belong to this list**, one card each, in a responsive grid.
- Each card has: a pixel picture, the word in large text, the definition, and the memory trick.
- If a word has a `note`, show it in small text on the card.
- A **Hide definitions** toggle blurs the definition and trick on every card. Clicking a card reveals that one. This allows active recall before playing.
- A large **START MATCHING** button stays visible at all times. There is no forced wait.

### Pictures

- One picture for each unique word, based on the `pic` idea in section 10.
- Draw them as blocky pixel art using CSS only. Suggested method: store each picture as 12 strings of 12 characters, where each character is a palette colour, then render it as a CSS grid or one element with `box-shadow`.
- They should be simple and readable at a glance: 2 to 5 colours and a strong outline shape.
- No emoji, image files, existing characters, logos or memes.
- If a word has no picture yet, show a coloured block with its first letter. The app must never break because a picture is missing.
- After drawing them, put all pictures on one page or screenshot, look at them, and redraw any that cannot be recognised.

## 6. Matching round

### Layout

- **Word bank** fixed at the top, always visible while scrolling.
- **Definitions** below, each with an empty slot beside it. Use two columns on wide screens.
- The bank and the definitions are each shuffled separately every round.
- Show progress, such as `7 / 20`, plus the combo counter.

### Input

1. Click a word in the bank. It is selected and glows.
2. Click the slot beside a definition. Clicking anywhere on that definition's row also counts.
3. Clicking another word switches the selection. Clicking the selected word again deselects it.
4. Clicking a slot with nothing selected gives the bank a small nudge. This is not a miss.

Everything must also work by keyboard (Tab, then Enter or Space) with visible focus.

### Correct match

- The word snaps into the slot, the slot locks, and the word leaves the bank.
- Trigger rewards (section 7).

### Wrong match

- The word bounces back to the bank with a short shake and a soft "bonk". The slot stays empty.
- The combo resets. No XP or progress is lost.
- Record a miss for **both** words involved: the word the player placed, and the word that definition belonged to.
- Do not reveal the correct answer.
- Repeating the exact same wrong pair in one round counts only once.

### What each round contains

| Round | Words |
|---|---|
| List 1 | The 10 words in list 1 |
| Lists 2 to 10 | Every word in that list, plus 10 older words |

There is **one** matching round per list. Do not add a separate new-words-only round for lists 2 to 10.

Choosing the 10 older words:

1. The pool is every unique word from earlier lists, leaving out any word that is also in the current list.
2. Fill up to 7 places with words that have a `missWeight` above 0, highest first. Break ties randomly.
3. Fill the rest from the remaining pool, least recently seen first, with ties random. If too few other words remain, use more missed words.
4. A word can never appear twice in the same round.

For list 2 this means all 10 words from list 1. As lists go on, the mix gets more scrambled.

### Miss memory

- Each miss adds 2 to that word's `missWeight`, with a maximum of 10.
- Getting a word right in a later main round with no miss on it lowers its `missWeight` by 1, with a minimum of 0.
- `missWeight` is saved between sessions.

### Redemption round

- If any words were missed, a redemption round starts after the main board is complete.
- It contains all missed words. If there are fewer than 5, add random words from the same main round until there are 5, so it cannot be solved by elimination alone.
- If a missed word is missed again, it goes into another redemption round. Repeat until every missed word has been matched without a miss.
- Missing a filler word adds it to the missed set.
- Only then is the list complete.
- Present this as hype ("RUN IT BACK"), not as punishment.

### Leaving mid-round

Leaving or refreshing loses the current board but keeps XP and miss memory. Ask for confirmation in the page before leaving through the app's own buttons.

### Final Boss

- Every unique word (96), in 8 waves of 12 with a boss health bar that drops with each correct match.
- The boss is an original blocky monster.
- Each wave has its own redemption round if needed.
- Put words with the highest `missWeight` in the early waves.
- Finished waves are saved, so the player can come back later.

## 7. Dopamine design

The goal is maximum reward for **correct recall**. Effects must never slow the player down: the next click must always be accepted immediately, even while animations are playing.

### On every correct match

- A satisfying pop sound whose pitch rises with the combo.
- A particle burst from the slot.
- A flying `+XP` number.
- A springy squash-and-stretch on the placed word.

### Combos

| Combo | Extra effect |
|---|---|
| 3 | Popup text, small screen shake |
| 5 | Background colours shift, bigger burst |
| 10 | Full confetti, a rising jingle, edges of the screen glow |
| 15 | Rainbow mode until the combo breaks |
| 20 | Everything at once, with a huge popup |

Popup text rotates randomly through original lines such as: "SHEEEESH", "BRAIN = HUGE", "W RIZZ-ABULARY", "NEURONS ACTIVATED", "CERTIFIED YAPPER", "DICTIONARY DEMON", "TOO EASY", "LOCKED IN". Keep all text school-safe with no swearing.

### XP and ranks

- 10 XP per correct match, plus 2 for each combo step, with the bonus capped at 30.
- Perfect round bonus: 200 XP. List complete: 100 XP.
- Ranks, with a big rank-up animation:

| XP | Rank |
|---|---|
| 0 | NPC |
| 500 | Yapper in Training |
| 1500 | Word Goblin |
| 3000 | Syllable Slayer |
| 5000 | Dictionary Demon |
| 7500 | Vocab Overlord |
| 10000 | Final Form |

- Random bonus: about 1 in 12 correct matches is a "GOLDEN WORD" worth 5 times its XP, with a special gold effect.

### Victory screen

- Large celebration, count-up of XP earned, best combo, accuracy, and time.
- Show the words that were missed, with their definitions and tricks, for a last look.
- **Perfect round** (no misses): a much bigger celebration, with a crown for that list's tile.
- The main button is **NEXT LIST**, already focused so Enter works.

### Visual style

- Loud arcade look: dark background, neon colours, thick outlines, chunky buttons with a pressed state, and blocky pixel decoration.
- Use bold system fonts. No web fonts.
- Definitions must stay **very easy to read**: at least 16px, high contrast, on a calm solid panel. The chaos goes around the text, never behind it.

### Sound

- Generate everything with the Web Audio API.
- Start audio only after the first click, as browsers require.
- The mute button is visible on every screen. The choice is saved.
- If audio is unavailable, the game continues silently without errors.

### Safety and comfort

- No flashing faster than 3 times a second. Use glows and colour shifts, not strobes.
- If the system asks for reduced motion, start in Chill mode.
- Limit live particles to about 200 and remove them when finished.
- No fake timers, lives, streak guilt or anything that punishes taking a break.

## 8. Saving

- Save to `localStorage` under one versioned key, such as `dopamineVocab.v1`.
- Save: completed lists, crowns, XP, `missWeight` and last-seen order for each word, boss waves, and settings.
- Wrap every read and write in `try/catch`. If storage is blocked or the data is damaged, the game still runs, and a small message says progress will not be saved.
- **Progress code:** saves do not move between computers, so Copy creates a text code holding the save, and Load restores it. Reject invalid codes with a friendly message and leave the current save alone.

## 9. Known facts about the word list

These come from the packet and are handled on purpose. Do not "fix" them.

- The packet has **98 entries and 96 unique words**. Lists 1 to 9 have 10 words each. **List 10 has only 8.**
- `propitious` is in lists 3 and 4. `promulgate` is in lists 3 and 10. Each is **one word** with one shared `missWeight` and one picture.
- Never assume a list has exactly 10 words. Always use its real length. A list 10 round has 18 words.
- The packet defines `precipitous` as "extremely sleepy", which is a typo for "steep". The game uses the correct meaning, and the card shows the note.

## 10. Vocabulary data

Copy this into `js/words.js`. Each row in `WORDS` is: word, definition, memory trick, picture idea.

```js
const WORDS = [
  // List 1
  ["foment", "to instigate rebellion", "Sounds like FOAM. Shake a soda until it foams over: you are stirring up trouble.", "soda can with foam exploding out"],
  ["supplicate", "to beseech; to make a humble and earnest request", "Sounds like 'SUPPLY me, please!' Picture someone begging on their knees.", "person kneeling with hands together"],
  ["parity", "equality, as in value, position, or amount; having borne offspring", "PAR means equal, like being 'on par' with someone.", "balanced scale"],
  ["abasement", "lowering in rank, prestige, or esteem; humiliation", "Look inside: a BASEMENT. You got sent down to the lowest floor.", "stairs going down into a dark basement"],
  ["flippant", "marked by disrespectful indifference", "Someone FLIPS their hair and says 'whatever' to a serious question.", "face with sunglasses flipping its hair"],
  ["admonition", "cautionary advice", "MON means warn, like a MONITOR that beeps when something is wrong.", "yellow warning triangle"],
  ["seethe", "to be violently agitated or excited", "SEETHE used to mean boil. You are so mad that you are boiling.", "boiling pot with steam"],
  ["elucidate", "to make clear; clarify", "LUC means light. You shine a light on something confusing.", "glowing light bulb"],
  ["embitter", "to make bitter in flavor; to arouse bitter feelings", "BITTER is right inside the word. One bad event turns you bitter.", "lemon with an angry face"],
  ["predicament", "an embarrassing or troublesome situation", "Predicament starts with P, like PICKLE. You are 'in a pickle'.", "worried pickle in a jar"],

  // List 2
  ["disingenuous", "not straightforward; crafty", "DIS means not, and INGENUOUS means honest. So: not honest.", "smiling face with crossed fingers"],
  ["dogmatic", "marked by an authoritative, arrogant assertion of unproved or unprovable principles", "Picture a bossy DOG barking 'I'm right because I said so!'", "dog barking on a podium"],
  ["acuity", "perceptual keenness", "ACU means sharp, like ACUpuncture needles. Sharp eyes, sharp mind.", "eye with a sharp sparkle"],
  ["profundity", "depth of intellect, feeling, or meaning", "It comes from PROFOUND, which means deep. Think of a deep ocean of thoughts.", "diver deep under water"],
  ["obviate", "to prevent or counteract by anticipating", "VIA means road. You put a roadblock up before the problem arrives.", "roadblock barrier across a road"],
  ["inculcate", "to teach or impress by emphasis or frequent repetition", "CULC comes from the Latin word for heel. You stomp the lesson in, again and again.", "boot stomping on a book"],
  ["enervate", "to deprive of vitality; weaken", "It's a trap! It looks like ENERGY but means the opposite. Your NERVE gets taken out.", "nearly empty red battery"],
  ["disparage", "to speak of in a belittling way", "It starts with DIS. You are dissing someone.", "thumbs down in a speech bubble"],
  ["parlay", "to maneuver an asset to great advantage; to bet an original wager plus winnings", "It's almost PLAY. You win, then play all of it again for more.", "small coin stack growing into a tall one"],
  ["ensconce", "to settle comfortably or securely; to conceal or place in a secure location", "Hear the SCONE? You are snuggled in a blanket eating a scone.", "person wrapped in a blanket in an armchair"],

  // List 3
  ["promulgate", "to make known by public declaration; to put a law into effect", "Picture someone at the town GATE shouting a new law to everyone.", "megaphone with sound waves"],
  ["discordant", "conflicting; harsh or dissonant", "DIS + CHORD: a guitar chord that sounds awful.", "guitar with a jagged red sound wave"],
  ["obsequious", "following; servile", "SEQU means follow, like a SEQUENCE. They follow the boss around, sucking up.", "small person bowing to a big person"],
  ["mendacious", "lying, unfaithful", "A liar has to keep MENDING the holes in their story.", "face with a very long nose"],
  ["penury", "extreme want or poverty; destitution", "Sounds like PENNY. One penny is all you have left.", "empty wallet with one penny"],
  ["propitious", "presenting favorable circumstances; gracious, kindly", "PRO means for. Everything is going FOR you, like a perfect PITCH.", "four-leaf clover"],
  ["pejorative", "expressing contempt or disapproval", "PEJOR means worse. In Spanish it's 'peor'. A word that makes someone sound worse.", "speech bubble with a storm cloud"],
  ["languid", "lacking energy or vitality; weak", "Think LANGUISH. You are lying around like a limp noodle.", "person flopped over a couch"],
  ["tangential", "superficially relevant; divergent", "In math, a TANGENT line barely touches the circle, then goes off on its own.", "circle with a line just touching it"],
  ["repine", "to be discontented; complain", "Picture a grumpy PINE tree that whines again and again (RE).", "pine tree with a frown"],

  // List 4
  ["duplicity", "deliberate deception", "DU means two, like a DUO. A two-faced person.", "mask split into a happy half and an evil half"],
  ["reprobate", "one who is morally unprincipled", "Sounds like PROBATION. This person is always back on probation.", "shady person in a striped shirt"],
  ["profligate", "recklessly extravagant", "All the PROFIT runs out the GATE.", "money flying out of an open gate"],
  ["churlish", "boorish, vulgar; difficult to work with", "A CHURL was an old word for a rude person. Churl-ish means acting like one.", "grumpy person with crossed arms"],
  ["miscreant", "one who behaves badly or criminally", "MIS means bad. Think 'MIS-behaving CREATure'.", "little gremlin with a spray can"],
  ["cajole", "to coax gently and persistently; wheedle", "Sounds like CAGE. You sweet-talk a bird back into its cage.", "hand holding a treat out to a bird"],
  ["insidious", "designed to entrap; treacherous", "The danger is hiding INSIDE.", "gift box with evil eyes peeking out"],
  ["ubiquitous", "omnipresent", "UBI means where. It is everyWHERE.", "globe covered in location pins"],
  ["truculent", "savagely cruel; fierce; inclined to fight", "Picture an angry TRUCK trying to ram everyone.", "angry truck with teeth"],

  // List 5
  ["parsimonious", "excessively thrifty, stingy; frugal", "Sounds like PURSE. The purse is locked shut.", "purse with a big padlock"],
  ["vapid", "lacking liveliness, zest or interest; flat", "Like VAPOR: there is nothing in it.", "flat soda with no bubbles"],
  ["nebulous", "having indefinite form or limits; vague", "A NEBULA is a giant fuzzy space cloud with no clear edges.", "purple space cloud with stars"],
  ["acerbic", "having a bitter or sour taste; sharp or bitter in temper, mood, or expression", "It starts like ACID. An acid tongue.", "green acid dripping from a tongue"],
  ["remunerative", "making payment; paying well", "Say it like 're-MONEY-rative'. It brings you money.", "hand receiving a stack of cash"],
  ["probity", "complete integrity; uprightness", "You can PROBE this person all day and find nothing bad.", "magnifying glass over a gold heart"],
  ["onus", "something burdensome, an oppressive responsibility; stigma", "Say it: 'It's ON US.' The heavy load is on us.", "person carrying a huge boulder"],
  ["laconic", "marked by using few words; concise", "The Spartans came from LACONIA and were famous for short answers. K.", "Spartan-style helmet with a tiny speech bubble"],
  ["obstreperous", "noisily and aggressively defiant; boisterous", "STREP comes from Latin for noise. Picture screaming until you get a strep throat.", "screaming face with noise lines"],
  ["incisive", "direct and effective; having a sharp intellect", "Your INCISORS are cutting teeth. A mind that cuts right to the point.", "scalpel making a clean cut"],

  // List 6
  ["inane", "without sense or substance, empty", "INANE comes from a Latin word for empty. Nothing in the brain.", "open head with nothing but a cobweb inside"],
  ["ascertain", "to discover through experimentation or examination", "Look inside: CERTAIN. You test it until you are certain.", "science flask with a green check mark"],
  ["veracity", "adherence to the truth, truthfulness, accuracy", "VER means true, like VERify.", "blue badge with a check mark"],
  ["elicit", "to bring out, evoke; call forth", "E means out. You pull the answer OUT of someone.", "magnet pulling a speech bubble out of a mouth"],
  ["negligible", "so insignificant as to be unworthy of consideration", "Think NEGLECT. It's so tiny that you can neglect it.", "tiny ant beside a huge shoe"],
  ["venerable", "worthy of respect by reason of dignity, character, or position", "To VENERATE is to honor. Picture a wise old master.", "wise elder with a long white beard"],
  ["precipitous", "extremely steep", "A PRECIPICE is a cliff. Precipitous is steep like a cliff.", "person at the edge of a steep cliff"],
  ["extol", "to praise lavishly", "Sounds like 'ex-TALL'. You lift someone up tall with praise.", "person lifted up on a crowd's hands"],
  ["laudable", "deserving praise", "Look at appLAUD. Laud-able means clap-able.", "two clapping hands"],
  ["scathing", "extremely harsh or bitter, harmful, injurious", "Sounds like SCALDING. Words so harsh that they burn.", "speech bubble on fire"],

  // List 7
  ["libelous", "defamatory", "It starts like LIE. A lie printed about someone to ruin their name.", "newspaper with a big red X"],
  ["sardonic", "scornfully derisive, sarcastic", "Picture a SARcastic SARdine rolling its eyes at you.", "sardine rolling its eyes"],
  ["trenchant", "forcefully effective, vigorous; very perceptive", "A TRENCH is a deep cut in the ground. Trenchant words cut deep.", "shovel digging a deep trench"],
  ["ebullient", "the quality of expressing feelings in a lively way; boiling", "BULL comes from the Latin word for bubble. Someone bubbling over with joy.", "happy face made of bubbles"],
  ["clemency", "mercy towards an enemy, leniency", "INCLEMENT weather is harsh weather. CLEMENCY is the opposite: mild and gentle.", "lowered sword with a white flag"],
  ["facility", "ease in moving, performing", "In Spanish, FÁCIL means easy. Facility is doing it with ease.", "skater gliding smoothly"],
  ["lassitude", "listless weakness or exhaustion", "Think 'LAZY ATTITUDE', because you are completely worn out.", "sloth hanging from a branch"],
  ["laxity", "lacking in rigor, strictness; slack", "Think reLAX. The rules are way too relaxed.", "loose sagging rope"],
  ["pecuniary", "relating to money; requiring payment of money", "In ancient times cows were money, and PECU comes from the Latin word for cattle.", "cow with dollar signs"],
  ["intrepid", "outstandingly courageous; fearless", "IN means not, and TREPID means scared. Not scared.", "explorer on a mountain top with a flag"],

  // List 8
  ["palliate", "to make less serious or intense; extenuate", "A PAL shows up and makes a bad day less bad.", "bandage on a cracked heart"],
  ["assuage", "to make less burdensome or painful, to ease or calm", "Sounds like 'a MASSAGE'. It eases the pain.", "hands massaging shoulders"],
  ["paucity", "smallness in number, scarcity", "PAUC means few, like POCO in Spanish.", "almost empty cookie jar with one cookie"],
  ["incipient", "beginning to exist or appear", "Think INCEPTION, which means the beginning.", "tiny sprout coming out of dirt"],
  ["ephemeral", "lasting a short time; transitory", "Mayflies are in a group called EPHEMeroptera. Many adults live only about a day.", "soap bubble about to pop"],
  ["mercantile", "relating to trade or merchants", "It starts like MERCHANT. Also think of MERCH.", "market stall with a striped roof"],
  ["pragmatic", "practical", "PRAgmatic and PRActical start the same way.", "toolbox with a wrench"],
  ["reticent", "hesitant to speak freely", "It's related to TACIT, which means silent.", "face with a zipper for a mouth"],
  ["sartorial", "pertaining to a tailor, tailoring, or tailored clothing", "SARTOR is Latin for tailor. The tailor makes SMART SUITS: S-A-R-T.", "needle and thread beside a suit jacket"],
  ["desultory", "marked by a lack of order or planning", "Hear the SALT? It's sprinkled around at random.", "salt shaker with grains scattered everywhere"],

  // List 9
  ["malignant", "showing great malevolence; evil", "MAL means bad, like MALO in Spanish.", "purple monster with evil eyes"],
  ["moribund", "at or near the point of death", "MORI means death.", "skull"],
  ["stalwart", "having physical strength; robust, resolute", "Sounds like 'STALL' and 'WALL'. They stand there like a wall and won't move.", "strong castle wall with a flexing arm"],
  ["fortuitously", "happening by chance or accident; lucky", "FORTU is like FORTUNE. Pure luck.", "pair of dice"],
  ["opportunely", "favorable or suited for a particular purpose", "Think OPPORTUNITY. It comes at the perfect time.", "open glowing door"],
  ["grovel", "to behave in a demeaning or servile way; cringe", "Sounds like GRAVEL. You are face down in the gravel, begging.", "person face down on gravel"],
  ["craven", "marked by abject fear; cowardly", "A CRAVEN person CAVES in because they are scared.", "scared eyes hiding in a dark cave"],
  ["fractious", "apt to cause trouble; unruly, peevish", "FRACT means break, like a FRACTURE. They break all the rules.", "cracked ruler"],
  ["proscribe", "to denounce, condemn", "A doctor PREscribes: yes, take this. PROscribe is the opposite: no, this is bad.", "pill bottle with a red no sign"],
  ["sedulous", "diligent or industrious; painstaking", "Sounds like SCHEDULE. They stick to the schedule and work hard.", "busy bee with a checklist"],

  // List 10
  ["sanctimonious", "feigning piety or righteousness", "SANCT means holy, like a saint. But the holiness is fake.", "fake halo held up by a stick"],
  ["stentorian", "very loud", "STENTOR was a herald in Greek legend with the voice of 50 men.", "giant loudspeaker shaking"],
  ["unctuous", "characterized by insincere earnestness; slippery", "UNCT means oil. An oily, fake-nice salesman.", "salesman with greasy hair and an oil drip"],
  ["spurious", "lacking validity or authenticity; false", "Made up on the SPUR of the moment, so it's fake.", "banknote with a FAKE stamp"],
  ["ignominy", "great personal humiliation or dishonor; a shameful action", "IG means no, and NOM means name. You lost your good name.", "name tag with the name crossed out"],
  ["truncate", "to shorten, or terminate abruptly; to replace", "Think of a tree TRUNK that got chopped off.", "tree stump with an axe"],
  ["revile", "to denounce abusively; to use abusive language", "Look inside: VILE. You call someone vile, again and again (RE).", "angry mouth shouting jagged lines"]
];

const NOTES = {
  precipitous: "Your packet says 'extremely sleepy'. That's a typo for 'steep'."
};

const LISTS = [
  ["foment","supplicate","parity","abasement","flippant","admonition","seethe","elucidate","embitter","predicament"],
  ["disingenuous","dogmatic","acuity","profundity","obviate","inculcate","enervate","disparage","parlay","ensconce"],
  ["promulgate","discordant","obsequious","mendacious","penury","propitious","pejorative","languid","tangential","repine"],
  ["duplicity","reprobate","profligate","churlish","miscreant","cajole","insidious","ubiquitous","truculent","propitious"],
  ["parsimonious","vapid","nebulous","acerbic","remunerative","probity","onus","laconic","obstreperous","incisive"],
  ["inane","ascertain","veracity","elicit","negligible","venerable","precipitous","extol","laudable","scathing"],
  ["libelous","sardonic","trenchant","ebullient","clemency","facility","lassitude","laxity","pecuniary","intrepid"],
  ["palliate","assuage","paucity","incipient","ephemeral","mercantile","pragmatic","reticent","sartorial","desultory"],
  ["malignant","moribund","stalwart","fortuitously","opportunely","grovel","craven","fractious","proscribe","sedulous"],
  ["sanctimonious","stentorian","promulgate","unctuous","spurious","ignominy","truncate","revile"]
];
```

## 11. Build checkpoints

Push to `main` at the end of each one, then continue straight away.

**Checkpoint 1: data and rules**
- `words.js`, `logic.js` and tests are done.
- Tests prove: 96 unique words; 98 list entries; list sizes 10 for lists 1 to 9 and 8 for list 10; every list word has data; list 1 round has 10 words; lists 2 to 9 have 20; list 10 has 18; no duplicates in any round; missed words take priority; redemption repeats until clean; a save survives export and import; a damaged code is rejected.

**Checkpoint 2: playable (the most important one)**
- Home, Learn, Matching, Redemption, Victory, unlocking and saving all work, with placeholder pictures and basic correct/wrong effects.
- **Push, then tell the user: "Playable version is on main. You can start studying now."** Continue without waiting for a reply.

**Checkpoint 3: dopamine**
- Sounds, combos, particles, XP, ranks, golden words, victory celebrations, Chill mode.

**Checkpoint 4: pictures**
- All 96 pixel pictures, reviewed by eye.

**Checkpoint 5: Final Boss, progress codes and polish**

**Checkpoint 6: full check**
- Run the tests.
- If a browser tool is available, open the app through `file://`, play list 1 with a deliberate mistake, play list 2, then refresh and confirm progress is kept. Look at screenshots at 1366x768. If no browser is available, say this was not tested.
- Confirm there are no console errors and no network requests.
- Confirm that later updates do not wipe progress saved since checkpoint 2.
- Fix what you find, then push.

### Acceptance checklist

- [ ] Opens by double-clicking `index.html`, with the internet off
- [ ] Lists unlock only in order, unless Unlock all is used
- [ ] Learn screen shows picture, definition and trick for every word
- [ ] A wrong match bounces back and never reveals the answer
- [ ] Missed words show up first in later mixes
- [ ] A list cannot be completed until every missed word is matched cleanly
- [ ] The word bank is always visible with 20 words at 1366x768
- [ ] Fast clicking is never blocked by animations
- [ ] Mute and Chill mode work and are remembered

## 12. README and handoff

Write a short README with these instructions, and repeat them to the user at the end.

**Play it from a link (best for sharing):**
1. In the repo, open Settings, then Pages.
2. Under "Build and deployment", choose "Deploy from a branch".
3. Choose `main` and `/ (root)`, then Save.
4. After a minute or two, the game is at `https://YOUR-USERNAME.github.io/Dopamine-vocab/`.

On a free GitHub account, the repo must be public for this.

**Play it from a download:**
1. Click Code, then Download ZIP.
2. Unzip the folder. Opening it without unzipping will not work.
3. Double-click `index.html`.

**Moving progress to another computer:** Settings, Copy progress code, then Load progress code on the other computer.

## 13. Out of scope

Accounts, leaderboards, multiplayer, multiple choice, fill-in-the-blank, a word editor, and anything that needs a server.
