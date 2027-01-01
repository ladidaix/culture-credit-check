import { LANE_COUNTS } from "@/lib/corpus-stats";
export type ScopeField={name:string;status:string;live:boolean;summary:string;detail:string;lane:string};
const f=(lane:string,name:string,summary:string,detail:string):ScopeField=>({lane,name,status:`Live · ${LANE_COUNTS[lane as keyof typeof LANE_COUNTS].records.toLocaleString()} records · ${LANE_COUNTS[lane as keyof typeof LANE_COUNTS].credits.toLocaleString()} credits`,live:true,summary,detail});
/** Twenty-five sectors and counting, culture first, each with at most eight named
 * subsectors. Local and international are geographic hubs. */
export const SCOPE_FIELDS:ScopeField[]=[
 f("music","Music","Songs and albums, curated cases plus global open-catalog credits.","Music is the flagship, with conflict cases and sourced credits."),
 f("internet-culture","Internet culture","Creators and originators of work made and credited online.","Originator, earliest located, popularizer, and platform credit stay separate."),
 f("books","Books","Authors, translators, illustrators, and editors across national catalogs.","Global books from open national catalogs."),
 f("tv-film","TV and film","Directors, writers, producers, and cast.","Cited claims from open structured data only."),
 f("fashion","Fashion","Designers, founders, houses, and collections.","Fashion is its own sector, separate from beauty."),
 f("beauty","Beauty","Founders, creators, and beauty houses.","Beauty is its own sector, separate from fashion."),
 f("art-design-architecture","Art, design, and architecture","Artists, photographers, designers, architects, museums, and collections.","Attribution stays exact. Attributed to is never flattened into made by."),
 f("theater-dance","Theater and dance","Playwrights, directors, choreographers, stage actors, dancers, and companies.","Live performance credits, sourced role by role."),
 f("comics-graphic-storytelling","Comics and graphic storytelling","Cartoonists, comics artists, writers, illustrators, manga, and publishers.","Writer, artist, and publisher credits stay separate."),
 f("games","Games","Video games, board games, designers, developers, studios, and esports.","Developer and designer credits stay separate from publisher credit."),
 f("politics-government","Politics and government","Elections, legislation, agencies, diplomacy, treaties, and international bodies.","Who founded, sponsored, signed, or won, sourced claim by claim. International is a hub into this sector, not a separate sector."),
 f("crime-courts","Crime and courts","Cases, courts, judges, lawyers, statutes, and verdicts.","The judge on a case is a credit, checked like any other."),
 f("education","Education","Universities, schools, libraries, professors, and teachers.","Who founded or taught, sourced, not assumed from a name."),
 f("labor-work","Labor and work","Unions, labor leaders, workplaces, wages, strikes, and safety.","Union and leader credits come from inspectable records."),
 f("journalism-media-advertising","Journalism, media, and advertising","Journalists, editors, newspapers, magazines, radio, media companies, and advertising agencies.","Local is a hub into this sector and related sectors, not a separate sector."),
 f("philosophy-religion-spirituality","Philosophy, religion, and spirituality","Philosophers, theologians, clergy, astrologers, organizations, sacred texts, and scholarship.","Astrology is sourced belief and practice, never that a reading or prediction is verified fact. Sourced means a source supports the credit, not that a belief is true."),
 f("science-space","Science and space","Researchers, scholarly studies, institutes, journals, space missions, retractions, and corrections.","A retraction carries its stated reason verbatim and is not by itself a finding of fraud."),
 f("health-medicine","Health and medicine","Clinical trials, hospitals, public health, treatments, and drug and device safety.","Principal investigator credit names the trial lead on file, not proof a treatment works."),
 f("climate-environment","Climate and environment","Environmental organizations, climate reports, parks, energy, and disasters.","Report authors and organization founders, not just the institution name."),
 f("business-economy","Business and economy","Companies, banks, markets, filings, and product recalls.","Founder credit stays separate from current leadership. Recalls carry date, lot, and status."),
 f("technology-ai","Technology and AI","Software, programming languages, platforms, websites, and AI labels.","Developers and designers credited separately from companies."),
 f("sports","Sports","Teams, leagues, venues, competitions, athletes, coaches, and officials.","Founders and operators stay separate from athletes and coaches."),
 f("food-agriculture","Food and agriculture","Chefs, restaurants, farmers, agronomists, producers, and food safety.","Maker, founder, and producer credits stay separate."),
 f("travel-hospitality","Travel and hospitality","Hotels, airlines, airports, tourism, guides, and destinations.","Founder and operator credits, with hosted or paid claims labeled by source."),
 f("housing-cities","Housing and cities","Buildings, bridges, planners, housing associations, developers, and transit.","Architect credit stays separate from developer and operator credit."),
];
export const CULTURE_DIVISION_NOTE="Twenty-five sectors and counting are live, culture first: music, internet culture, books, TV and film, fashion, beauty, art, design, and architecture, theater and dance, comics and graphic storytelling, games, politics and government, crime and courts, education, labor and work, journalism, media, and advertising, philosophy, religion, and spirituality, science and space, health and medicine, climate and environment, business and economy, technology and AI, sports, food and agriculture, travel and hospitality, and housing and cities. Fashion and beauty stay separate. Local and international are geographic hubs across sectors, not sectors of their own.";
