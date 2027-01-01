import type { Lane } from "@/lib/credit-constants";

export interface TaxonomyNode {
  label: string;
  lane?: Lane;
  hub?: boolean;
  roadmap?: boolean;
  children?: TaxonomyNode[] | undefined;
}
const n = (label: string, children?: TaxonomyNode[]): TaxonomyNode => ({ label, children });
const lane = (label: string, laneId: Lane, children: TaxonomyNode[]): TaxonomyNode => ({ label, lane: laneId, children });
const hub = (label: string, children: TaxonomyNode[]): TaxonomyNode => ({ label, hub: true, children });

/** Twenty-five sectors and counting, each with at most eight named subsectors.
 * Local and international are geographic hubs, not sectors. */
export const TAXONOMY: TaxonomyNode[] = [
  n("Culture and arts", [
    lane("Music", "music", [n("Songs and albums"), n("Artists and bands"), n("Labels and releases"), n("Live music and venues"), n("Charts and awards"), n("Songwriters and producers"), n("Engineers and session musicians")]),
    lane("Internet culture", "internet-culture", [n("Trends and formats"), n("Memes and originators"), n("Creators and platforms"), n("Viral claims"), n("Web series and podcasts"), n("Online communities")]),
    lane("Books", "books", [n("Authors"), n("Translators"), n("Illustrators"), n("Publishers and editions"), n("Poetry"), n("Children and young adult books"), n("Literary awards")]),
    lane("TV and film", "tv-film", [n("Directors"), n("Screenwriters"), n("Cast"), n("Studios and networks"), n("Streaming"), n("Documentary"), n("Animation")]),
    lane("Fashion", "fashion", [n("Designers"), n("Fashion houses"), n("Collections and shows"), n("Models and campaigns"), n("Tailors and makers"), n("Textiles and craft")]),
    lane("Beauty", "beauty", [n("Founders and brands"), n("Products and ingredients"), n("Beauty professionals"), n("Disclosure and advertising"), n("Hair and skin care"), n("Fragrance")]),
    lane("Art, design, and architecture", "art-design-architecture", [n("Painting and sculpture"), n("Photography"), n("Museums and collections"), n("Designers and studios"), n("Architects and buildings"), n("Public art"), n("Attribution and provenance"), n("Conservation")]),
    lane("Theater and dance", "theater-dance", [n("Playwrights"), n("Directors and choreographers"), n("Stage actors and dancers"), n("Theaters and companies"), n("Musicals and opera"), n("Festivals and awards")]),
    lane("Comics and graphic storytelling", "comics-graphic-storytelling", [n("Cartoonists and comics artists"), n("Writers and illustrators"), n("Manga and manhwa"), n("Publishers and imprints"), n("Webcomics"), n("Characters and franchises")]),
    lane("Games", "games", [n("Video game developers"), n("Game designers"), n("Studios and publishers"), n("Board and tabletop games"), n("Esports"), n("Game awards"), n("Credits and localization")]),
  ]),
  n("News, politics, and society", [
    lane("Politics and government", "politics-government", [n("Elections and candidates"), n("Legislation and sponsors"), n("Parties and politicians"), n("Agencies and officials"), n("Diplomacy and treaties"), n("International bodies"), n("Public records"), n("Campaigns")]),
    lane("Crime and courts", "crime-courts", [n("Cases and opinions"), n("Courts"), n("Judges and lawyers"), n("Constitutions and statutes"), n("Charges and verdicts"), n("Law enforcement and prisons"), n("Rights and records")]),
    lane("Education", "education", [n("Schools and universities"), n("Professors and teachers"), n("Libraries and librarians"), n("Textbooks and education works"), n("Programs"), n("Research and policy")]),
    lane("Labor and work", "labor-work", [n("Unions and labor leaders"), n("Workplaces and employers"), n("Wages and benefits"), n("Strikes and organizing"), n("Occupational safety"), n("Professions and credentials")]),
    lane("Journalism, media, and advertising", "journalism-media-advertising", [n("Journalists and editors"), n("Newspapers and magazines"), n("Radio and podcasts"), n("Media companies"), n("Advertising agencies"), n("Corrections and standards"), n("Press freedom")]),
    lane("Philosophy, religion, and spirituality", "philosophy-religion-spirituality", [n("Philosophers and philosophy works"), n("Theologians and religious studies"), n("Clergy and religious leaders"), n("Religious organizations and places of worship"), n("Sacred and religious texts"), n("Astrologers and astrology history")]),
  ]),
  n("Science, health, and planet", [
    lane("Science and space", "science-space", [n("Researchers and discoveries"), n("Scholarly studies"), n("Space missions and agencies"), n("Research institutes"), n("Scientific journals"), n("Retractions and corrections"), n("Prizes and academies")]),
    lane("Health and medicine", "health-medicine", [n("Clinical trials"), n("Hospitals and clinics"), n("Disease and outbreaks"), n("Vaccines and treatments"), n("Public health agencies"), n("Medical research"), n("Drug and device safety")]),
    lane("Climate and environment", "climate-environment", [n("Climate science"), n("Energy"), n("Weather and disasters"), n("Conservation"), n("Organizations and campaigns"), n("Parks and protected areas")]),
  ]),
  n("Business and everyday life", [
    lane("Business and economy", "business-economy", [n("Companies and founders"), n("Filings and earnings"), n("Markets and exchanges"), n("Banks and insurance"), n("Economists and businesspeople"), n("Product recalls and safety notices")]),
    lane("Technology and AI", "technology-ai", [n("Companies and builders"), n("Software and programming languages"), n("AI models and labels"), n("Platforms"), n("Computer scientists and engineers"), n("Privacy and security")]),
    lane("Sports", "sports", [n("Teams, clubs, and leagues"), n("Athletes"), n("Coaches and officials"), n("Venues"), n("Competitions and championships"), n("Records and results"), n("Sports media")]),
    lane("Food and agriculture", "food-agriculture", [n("Chefs and restaurants"), n("Farmers and agronomists"), n("Food producers and brands"), n("Recipes and cookbooks"), n("Markets and supply chains"), n("Food safety and recalls")]),
    lane("Travel and hospitality", "travel-hospitality", [n("Hotels and hospitality"), n("Airlines and airports"), n("Tourism boards"), n("Guides and travel writers"), n("Cruises and rail"), n("Destinations and landmarks")]),
    lane("Housing and cities", "housing-cities", [n("Architects and planners"), n("Buildings and bridges"), n("Housing associations"), n("Developers and landlords"), n("Transit and infrastructure"), n("Neighborhoods and landmarks"), n("Zoning and public works")]),
  ]),
  hub("Local hub", [n("Local news"), n("Local institutions"), n("Community history"), n("City government"), n("Neighborhoods")]),
  hub("International hub", [n("Countries and regions"), n("Diplomacy and treaties"), n("International bodies"), n("Conflict and humanitarian aid"), n("Diaspora and migration")]),
];

export function taxonomyLanes(nodes: TaxonomyNode[] = TAXONOMY): Lane[] {
  return nodes.flatMap((node) => [...(node.lane ? [node.lane] : []), ...taxonomyLanes(node.children ?? [])]);
}
