import { factId } from "@shared/ids";
import type { MysterySeed } from "@sim/mystery/types";
import { CHAPEL, COTTAGE_MARA, TAVERN, WELL, RIVER, MARKET_STALL } from "../locations";
import { ELDA, MARA, TOM, PIP, BRAM, HOLLIS, WREN, JORY, CASS, LUNE } from "../npcs/ids";
import { CHAPEL_KEY, LANTERN, RELIC, RELIQUARY, SLEEPING_DRAUGHT } from "../objects";

// The first mystery (spec 174): the chapel's relic vanished the night before the player arrived. Mara took it, believing
// the chapel means to sell it to pay its debts, and hid it under the loose stone of the old well. Tom saw a lantern by
// the well at midnight but not who held it; Elda knows Mara quarrelled with the bishop's agent; everyone knows the
// chapel key never leaves Mara's belt. Tom's debt, and his being near the chapel that evening, point the wrong way.
// Validated against the sim schemas, applied, and checked for solvability in src/sim/mystery/stolen-relic.test.ts.

export const MARA_TOOK_RELIC = factId("fact:mara-took-relic");
export const RELIC_UNDER_WELL = factId("fact:relic-under-well");
export const LANTERN_AT_MIDNIGHT = factId("fact:lantern-at-well");
export const MARA_ARGUED_AGENT = factId("fact:mara-argued-agent");
export const KEY_ON_MARAS_BELT = factId("fact:key-on-maras-belt");
export const MARA_FEARS_SALE = factId("fact:mara-fears-sale");
export const AGENT_CAME_TO_VALUE = factId("fact:agent-came-to-value");
export const TOM_OWES_MILLER = factId("fact:tom-owes-miller");
export const TOM_NEAR_CHAPEL = factId("fact:tom-near-chapel");
export const MARA_NEVER_TOUCHED = factId("fact:mara-never-touched");
export const TOM_TOOK_RELIC = factId("fact:tom-took-relic");

export const STOLEN_RELIC: MysterySeed = {
  id: "stolen-relic",
  title: "The Stolen Relic",
  premise:
    "The night before the newcomer arrives, the saint's relic vanishes from the chapel's locked reliquary. The lock is unbroken, and the only key is the chapel keeper's.",
  facts: [
    {
      id: MARA_TOOK_RELIC,
      statement: "Mara took the relic from the chapel.",
      subjects: [MARA, RELIC],
      cues: [
        "took",
        "take",
        "taken",
        "taking",
        "stole",
        "steal",
        "stolen",
        "stealing",
        "thief",
        "theft",
        "nicked",
        "pinched",
      ],
      truth: true,
      importance: 10,
      clue: true,
      witnessedBy: [{ type: "picked_up", actorId: MARA, objectId: RELIC }],
    },
    {
      id: RELIC_UNDER_WELL,
      statement: "The relic is hidden under the loose stone of the old well.",
      subjects: [RELIC, WELL],
      cues: ["hidden", "hid", "hide", "hiding", "under", "beneath", "buried", "bury", "stone"],
      truth: true,
      importance: 9,
      clue: true,
      witnessedBy: [{ type: "picked_up", objectId: RELIC, locationId: WELL }],
    },
    {
      id: LANTERN_AT_MIDNIGHT,
      statement: "Someone carried a lantern near the old well at midnight.",
      subjects: [LANTERN, WELL],
      cues: ["midnight", "night", "carried", "carrying", "carry"],
      truth: true,
      importance: 7,
      clue: true,
    },
    {
      id: MARA_ARGUED_AGENT,
      statement: "Mara argued with the bishop's agent last week.",
      subjects: [MARA],
      cues: [
        "argued",
        "argue",
        "arguing",
        "argument",
        "quarrel",
        "quarrelled",
        "shouted",
        "shouting",
        "fought",
        "fight",
      ],
      truth: true,
      importance: 7,
      clue: true,
    },
    {
      id: KEY_ON_MARAS_BELT,
      statement: "The chapel key is always on Mara's belt.",
      subjects: [MARA, CHAPEL_KEY],
      cues: ["belt", "keeps", "keep", "wears", "carries", "hangs"],
      truth: true,
      importance: 6,
      clue: true,
    },
    {
      id: MARA_FEARS_SALE,
      statement: "Mara believes the chapel means to sell the relic to pay its debts.",
      subjects: [MARA, RELIC],
      cues: ["sell", "sold", "sale", "selling", "debt", "debts"],
      truth: true,
      importance: 8,
      clue: true,
    },
    {
      id: AGENT_CAME_TO_VALUE,
      statement: "The bishop's agent came to value the relic for a sale.",
      subjects: [RELIC],
      cues: ["value", "valued", "valuing", "sale", "sell", "selling", "worth", "price"],
      truth: true,
      importance: 7,
      clue: false,
    },
    {
      id: TOM_OWES_MILLER,
      statement: "Tom owes the miller money.",
      subjects: [TOM],
      cues: ["owes", "owe", "owed", "owing", "debt", "money", "miller"],
      truth: true,
      importance: 4,
      clue: false,
    },
    {
      id: TOM_NEAR_CHAPEL,
      statement: "Tom was near the chapel that evening.",
      subjects: [TOM, CHAPEL],
      cues: ["near", "nearby", "around", "outside", "evening"],
      truth: true,
      importance: 5,
      clue: false,
    },
    {
      id: MARA_NEVER_TOUCHED,
      statement: "Mara never touched the relic.",
      subjects: [MARA, RELIC],
      cues: ["touched", "touch", "took", "take", "taken", "stole", "steal", "stolen"],
      truth: false,
      importance: 6,
      clue: false,
      contradicts: [MARA_TOOK_RELIC],
    },
    {
      id: TOM_TOOK_RELIC,
      statement: "Tom took the relic.",
      subjects: [TOM, RELIC],
      cues: [
        "took",
        "take",
        "taken",
        "taking",
        "stole",
        "steal",
        "stolen",
        "stealing",
        "thief",
        "theft",
        "nicked",
        "pinched",
      ],
      truth: false,
      importance: 7,
      clue: false,
      contradicts: [MARA_TOOK_RELIC],
    },
  ],
  secrets: [
    { npc: MARA, factId: MARA_TOOK_RELIC, secrecy: "will_lie" },
    { npc: MARA, factId: RELIC_UNDER_WELL, secrecy: "will_lie" },
    { npc: MARA, factId: MARA_FEARS_SALE, secrecy: "guarded" },
    { npc: TOM, factId: TOM_OWES_MILLER, secrecy: "shame" },
  ],
  initialKnowledge: [
    { actor: MARA, factId: MARA_TOOK_RELIC },
    { actor: MARA, factId: RELIC_UNDER_WELL },
    { actor: MARA, factId: MARA_FEARS_SALE },
    { actor: MARA, factId: MARA_ARGUED_AGENT },
    { actor: MARA, factId: KEY_ON_MARAS_BELT },
    { actor: TOM, factId: LANTERN_AT_MIDNIGHT },
    { actor: TOM, factId: KEY_ON_MARAS_BELT },
    { actor: TOM, factId: TOM_OWES_MILLER },
    { actor: TOM, factId: TOM_NEAR_CHAPEL },
    { actor: ELDA, factId: MARA_ARGUED_AGENT },
    { actor: ELDA, factId: KEY_ON_MARAS_BELT },
    { actor: ELDA, factId: TOM_NEAR_CHAPEL },
  ],
  placements: {
    [RELIC]: { at: WELL },
    [LANTERN]: { at: COTTAGE_MARA },
  },
  properties: [{ objectId: RELIC, property: "hidden", value: true }],
  pinnedGoals: {
    [MARA]: ["Keep the relic safe until you decide what's right"],
    [ELDA]: ["Find out what happened to the chapel's relic"],
    [TOM]: ["Pay the miller back before Sunday"],
  },
  personaNotes: {
    [MARA]:
      "You took the relic, and the guilt sits heavy on you. It grows when someone you trust asks you about it directly.",
  },
  solution: {
    culprit: MARA,
    requiredFactIds: [LANTERN_AT_MIDNIGHT, MARA_ARGUED_AGENT, KEY_ON_MARAS_BELT, RELIC_UNDER_WELL],
  },
  timeline: [
    {
      id: "agent-arrives",
      at: { day: 3, minute: 10 * 60 },
      kind: "arrive",
      locationId: TAVERN,
      text: "A stranger in the grey coat of the bishop's household comes into the tavern and asks after the chapel.",
    },
    {
      id: "agent-asks",
      at: { day: 3, minute: 10 * 60 + 5 },
      kind: "say",
      locationId: TAVERN,
      speaker: "The bishop's agent",
      text: "I've come about the chapel's relic. The bishop wants it valued before the sale. Where is the keeper?",
      teaches: [AGENT_CAME_TO_VALUE],
    },
  ],
  nudges: [
    {
      kind: "reveal",
      factId: RELIC_UNDER_WELL,
      locationId: WELL,
      change: { objectId: RELIC, property: "hidden", value: false },
      text: "After the night's rain, a loose stone at the foot of the old well has shifted, and something silver glints beneath it.",
    },
    { kind: "approach", factId: LANTERN_AT_MIDNIGHT, npc: TOM },
    { kind: "approach", factId: MARA_ARGUED_AGENT, npc: ELDA },
    { kind: "approach", factId: KEY_ON_MARAS_BELT, npc: ELDA },
  ],
};

// Full-cast seed composes the preserved starter mystery. Activation chooses this only for the expanded cast.
export const WOMAN_AT_WELL = factId("fact:woman-at-well");
export const GHOST_AT_WELL = factId("fact:ghost-at-well");
export const BRAM_REPAIRED_LOCK = factId("fact:bram-repaired-lock");
export const LOCK_SCRATCHES = factId("fact:lock-scratches");
export const TOM_OWES_HOLLIS = factId("fact:tom-owes-hollis");
export const MARA_BOUGHT_DRAUGHT = factId("fact:mara-bought-draught");
export const LUNE_REFUSED_RELIC = factId("fact:lune-refused-relic");
export const RIVER_SMUGGLERS = factId("fact:river-smugglers");

export const STOLEN_RELIC_FULL: MysterySeed = {
  ...STOLEN_RELIC,
  timeline: [
    {
      id: "peddler-arrives",
      at: { day: 2, minute: 8 * 60 },
      kind: "arrive",
      npcId: LUNE,
      locationId: MARKET_STALL,
      text: "Lune wheels a handcart into the market and begins setting out goods.",
    },
    ...STOLEN_RELIC.timeline,
  ],
  facts: [
    ...STOLEN_RELIC.facts,
    {
      id: WOMAN_AT_WELL,
      statement: "A lady carried a lantern near the old well the night the relic vanished.",
      subjects: [LANTERN, WELL],
      cues: ["lady", "woman", "carried", "night"],
      truth: true,
      importance: 7,
      clue: true,
    },
    {
      id: GHOST_AT_WELL,
      statement: "A ghost haunts the old well at night.",
      subjects: [WELL],
      cues: ["ghost", "spirit", "haunts", "haunted"],
      truth: false,
      importance: 4,
      clue: false,
    },
    {
      id: BRAM_REPAIRED_LOCK,
      statement: "Bram repaired the reliquary lock a month ago.",
      subjects: [BRAM, RELIQUARY],
      cues: ["repaired", "mended", "month"],
      truth: true,
      importance: 6,
      clue: true,
    },
    {
      id: LOCK_SCRATCHES,
      statement: "The reliquary lock bears recent scratches.",
      subjects: [RELIQUARY],
      cues: ["scratches", "scratched", "recent"],
      truth: true,
      importance: 7,
      clue: true,
      witnessedBy: [{ type: "used", objectId: CHAPEL_KEY, targetId: RELIQUARY }],
    },
    {
      id: TOM_OWES_HOLLIS,
      statement: "Tom owes Hollis money from a loan.",
      subjects: [HOLLIS, TOM],
      cues: ["lent", "loan", "money", "repaid", "owes", "debt"],
      truth: true,
      importance: 4,
      clue: false,
    },
    {
      id: MARA_BOUGHT_DRAUGHT,
      statement:
        "Wren sold Mara a sleeping draught for restless nights the week before the relic vanished.",
      subjects: [WREN, MARA, SLEEPING_DRAUGHT],
      cues: ["sold", "bought", "restless", "sleeping", "draught"],
      truth: true,
      importance: 6,
      clue: true,
    },
    {
      id: LUNE_REFUSED_RELIC,
      statement: "Someone offered Lune the relic to sell before it vanished, but Lune refused.",
      subjects: [LUNE, RELIC],
      cues: ["offered", "refused", "sell", "selling"],
      truth: true,
      importance: 7,
      clue: true,
    },
    {
      id: RIVER_SMUGGLERS,
      statement: "River smugglers took the relic away by boat.",
      subjects: [RIVER, RELIC],
      cues: ["smugglers", "smuggled", "boat"],
      truth: false,
      importance: 4,
      clue: false,
      contradicts: [MARA_TOOK_RELIC],
    },
  ],
  secrets: [
    ...STOLEN_RELIC.secrets,
    { npc: WREN, factId: MARA_BOUGHT_DRAUGHT, secrecy: "guarded" },
    { npc: LUNE, factId: LUNE_REFUSED_RELIC, secrecy: "guarded" },
  ],
  initialKnowledge: [
    ...STOLEN_RELIC.initialKnowledge,
    { actor: PIP, factId: LANTERN_AT_MIDNIGHT },
    { actor: PIP, factId: WOMAN_AT_WELL },
    { actor: PIP, factId: GHOST_AT_WELL },
    { actor: BRAM, factId: BRAM_REPAIRED_LOCK },
    { actor: BRAM, factId: LOCK_SCRATCHES },
    { actor: BRAM, factId: KEY_ON_MARAS_BELT },
    { actor: MARA, factId: BRAM_REPAIRED_LOCK },
    { actor: HOLLIS, factId: TOM_OWES_HOLLIS },
    { actor: TOM, factId: TOM_OWES_HOLLIS },
    { actor: WREN, factId: MARA_BOUGHT_DRAUGHT },
    { actor: MARA, factId: MARA_BOUGHT_DRAUGHT },
    { actor: JORY, factId: MARA_ARGUED_AGENT },
    { actor: JORY, factId: KEY_ON_MARAS_BELT },
    { actor: CASS, factId: RIVER_SMUGGLERS },
    { actor: LUNE, factId: LUNE_REFUSED_RELIC },
  ],
  personaNotes: {
    ...STOLEN_RELIC.personaNotes,
    [PIP]:
      "You saw a lady with a lantern by the old well that night. You think the figure was a river ghost, but did not recognize a face. Separate what you saw from what you think it means.",
    [BRAM]:
      "You repaired the reliquary lock a month ago and have since noticed fresh scratches. Scratches do not prove who made them.",
    [HOLLIS]:
      "Tom owes you a loan. You want repayment, but a debt is not evidence that someone stole anything.",
    [WREN]:
      "Mara bought a sleeping draught for restless nights last week. Respect a customer's privacy, and do not imply that buying a remedy proves wrongdoing.",
    [JORY]:
      "You overheard part of Mara's argument with the bishop's agent. You know there was an argument, not every word or what followed it.",
    [CASS]:
      "You have no firsthand knowledge of the missing relic. You suspect river smugglers, but that is speculation and should be described as such.",
    [LUNE]:
      "Someone offered you the relic to sell before it vanished and you refused. Do not invent the offerer's identity. You will discuss this guarded information in return for a valuable gift or fair bargain, rather than volunteer it as gossip.",
  },
};
