/* Vocabulary data, copied from PRD section 10. Do not edit words, definitions or tricks. */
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

if (typeof module !== 'undefined' && module.exports) { module.exports = { WORDS: WORDS, NOTES: NOTES, LISTS: LISTS }; }
