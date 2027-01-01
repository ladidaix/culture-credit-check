/**
 * Lane, role, confidence, and source-class constants with no corpus
 * dependency. Entry-level code (home search parsing, the confidence
 * badge) imports from here so the ingested corpus stays out of the
 * entry bundle. `records.ts` re-exports every name below.
 */
/**
 * Twenty-five sectors and counting, culture first. Local and international are
 * geographic hubs, not sectors.
 */
export const CULTURE_LANES = ["music","internet-culture","books","tv-film","fashion","beauty","art-design-architecture","theater-dance","comics-graphic-storytelling","games"] as const;
export const DIVISION_LANES = ["politics-government","crime-courts","education","labor-work","journalism-media-advertising","philosophy-religion-spirituality","science-space","health-medicine","climate-environment","business-economy","technology-ai","sports","food-agriculture","travel-hospitality","housing-cities"] as const;
/** Old sector slugs stay readable as aliases. Local and international are
 * geographic hubs in browse, not sectors; their records live in the
 * sector that matches the work. */
export const LANE_ALIASES: Record<string, Lane> = {
  "science-health": "science-space",
  "local-community": "journalism-media-advertising",
  world: "politics-government",
};
export const resolveLane = (lane: string): Lane | undefined =>
  (LANES as readonly string[]).includes(lane) ? (lane as Lane) : LANE_ALIASES[lane];
export const LANES = [...CULTURE_LANES,...DIVISION_LANES] as const;
export type Lane = (typeof LANES)[number];
export const LANE_LABEL: Record<Lane,string> = {music:"Music","internet-culture":"Internet culture",books:"Books","tv-film":"TV and film",fashion:"Fashion",beauty:"Beauty","art-design-architecture":"Art, design, and architecture","theater-dance":"Theater and dance","comics-graphic-storytelling":"Comics and graphic storytelling",games:"Games","politics-government":"Politics and government","science-space":"Science and space","health-medicine":"Health and medicine","business-economy":"Business and economy","climate-environment":"Climate and environment","technology-ai":"Technology and AI",education:"Education","crime-courts":"Crime and courts",sports:"Sports","food-agriculture":"Food and agriculture","travel-hospitality":"Travel and hospitality","housing-cities":"Housing and cities","labor-work":"Labor and work","journalism-media-advertising":"Journalism, media, and advertising","philosophy-religion-spirituality":"Philosophy, religion, and spirituality"};
export const ROLES = ["Songwriter","Producer","Engineer","Arranger","Session musician","Performer","Composer","Lyricist","Creator","Author","Translator","Illustrator","Editor","Director","Screenwriter","Cast member","Designer","Founder","Developer","Discoverer or inventor","Architect","Presenter","Chairperson","Director or manager","Editor-in-chief","Judge","Elected candidate","Signatory","Winner","Chief executive officer","Fashion designer","Beauty professional","Internet creator","Athlete","Diplomat","Operator","Environmental professional","Legal professional","Politician","Political scientist","Business professional","Model","Fashion professional","Writer","Painter","Musician","Photographer","Actor","Film director","Journalist","Chef","Professor or teacher","Education professional","Scientist","Researcher","Technology professional","Sports professional","World professional","Government professional","Law enforcement professional","Video game professional","Philosopher","Theologian","Astrologer","Religious professional","Attributed maker","Labor professional","Food professional","Housing professional"] as const;
export type Role = string;

export const CONFIDENCES = ["sourced", "conflicting", "unsourced", "missing"] as const;
export type Confidence = (typeof CONFIDENCES)[number];

export const CONFIDENCE_LABEL: Record<Confidence, string> = {
  sourced: "Sourced",
  conflicting: "Conflicting",
  unsourced: "Missing",
  missing: "Missing",
};
export const LABEL_STATES = ["sourced", "conflicting", "missing"] as const;
export type LabelState = (typeof LABEL_STATES)[number];
export const labelState = (confidence: Confidence): LabelState =>
  confidence === "unsourced" ? "missing" : confidence;

export type SourceClass =
  | "liner-notes-and-official-credit-metadata"
  | "performing-rights-registry"
  | "on-the-record-interview"
  | "interested-party-statement"
  | "court-document"
  | "official-credit-metadata"
  | "open-catalog";

export const SOURCE_CLASS_LABEL: Record<SourceClass, string> = {
  "liner-notes-and-official-credit-metadata": "Liner notes or official metadata",
  "performing-rights-registry": "Performing rights registry",
  "on-the-record-interview": "On-the-record interview or reporting",
  "interested-party-statement": "Label or publisher statement",
  "court-document": "Court document",
  "official-credit-metadata": "Official credit metadata",
  "open-catalog": "Open catalog metadata",
};

