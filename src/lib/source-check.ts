export type SourceVerdict = "Sourced credits on file" | "Publish with a note" | "Needs a call first";
export type AuthenticityState = "Sourced" | "Labeled AI" | "Conflicting" | "Missing";
export type Relation = "supports" | "contradicts" | "context";
export interface SourceMetadata { url:string; finalUrl:string; domain:string; publisher:string; title:string; author:string; date:string; description:string; image:string; canonical:string; aiLabel:boolean; platform:string; account:string; }
export type Currency = "Current guidance" | "Recent" | "Still applicable, verify current guidance" | "Older, check for newer guidance" | "Historical context" | "Superseded or retracted, do not cite as current" | "Date not found, verify currency";
export type NewsDivision = "Music" | "Internet culture" | "Books" | "TV and film" | "Fashion" | "Beauty" | "Art, design, and architecture" | "Theater and dance" | "Comics and graphic storytelling" | "Games" | "Politics and government" | "Science and space" | "Health and medicine" | "Business and economy" | "Climate and environment" | "Technology and AI" | "Education" | "Crime and courts" | "Sports" | "Food and agriculture" | "Travel and hospitality" | "Housing and cities" | "Labor and work" | "Journalism, media, and advertising" | "Philosophy, religion, and spirituality" | "Local hub" | "International hub";
// Twenty-five sectors and counting, culture first, matching the sector labels in
// credit-constants.ts, plus the two geographic hubs. Local and
// international are hubs, not sectors, so they are labeled as hubs.
export const NEWS_DIVISIONS:NewsDivision[]=["Music", "Internet culture", "Books", "TV and film", "Fashion", "Beauty", "Art, design, and architecture", "Theater and dance", "Comics and graphic storytelling", "Games", "Politics and government", "Crime and courts", "Education", "Labor and work", "Journalism, media, and advertising", "Philosophy, religion, and spirituality", "Science and space", "Health and medicine", "Climate and environment", "Business and economy", "Technology and AI", "Sports", "Food and agriculture", "Travel and hospitality", "Housing and cities", "Local hub", "International hub"];
export interface DivisionMatch { division:NewsDivision; score:number; matchedTerms:string[]; }
export type Timeliness = "Current events" | "Recent" | "Historical" | "No date in your search";
export type SourceTier = "Official or primary record" | "Scholarly index, check venue" | "Reputable reporting" | "Open catalog metadata" | "Publisher page, class unconfirmed" | "Platform lead";
export interface RelatedSource { title:string; url:string; publisher:string; sourceClass:string; date:string; relation:Relation; note:string; currency?:Currency; tier?:SourceTier; }
export interface RelatedCounts { total:number; supports:number; contradicts:number; context:number; byTier:Record<SourceTier,number>; }
export interface SourceCheck { meta:SourceMetadata; claim:string; claimMatch:number; matchedTerms:string[]; divisions:DivisionMatch[]; timeliness:Timeliness; relatedCounts:RelatedCounts; sourceClass:string; independence:string; archivedUrl:string; earliestLocated:string; corroborating:string[]; conflicting:string[]; authenticity:AuthenticityState; conflicts:string[]; verdict:SourceVerdict; receipt:string; blocked:string; relatedSources:RelatedSource[]; missingNextChecks:string[]; attempts:string[]; }
const PLATFORMS:Record<string,string>={"x.com":"X","twitter.com":"X","instagram.com":"Instagram","tiktok.com":"TikTok","youtube.com":"YouTube","youtu.be":"YouTube","threads.net":"Threads","threads.com":"Threads","facebook.com":"Facebook","bsky.app":"Bluesky","reddit.com":"Reddit"};
export function platformOf(host:string){const h=host.replace(/^www\./,"");return PLATFORMS[h]||Object.entries(PLATFORMS).find(([d])=>h.endsWith("."+d))?.[1]||"";}
export function accountOf(url:URL):string{const p=url.pathname.split("/").filter(Boolean);if(!p.length)return "";const host=url.hostname.replace(/^www\./,"");const first=p[0]||"";
 if(first.startsWith("@"))return first;
 if(host==="instagram.com"||host==="threads.com"||host==="threads.net")return ""; // /p/, /reel/, /share/ are not accounts; username comes from metadata
 if((host==="x.com"||host==="twitter.com")&&!["i","home","explore","search","share","intent"].includes(first))return "@"+first;
 if(host==="bsky.app"&&first==="profile"&&p[1])return "@"+p[1];
 return "";}
export function canonicalOf(raw:string):string{try{const u=new URL(decode(raw));for(const k of [...u.searchParams.keys()])if(/^(xmt|slof|igsh|si|feature|utm_|fbclid|gclid)/.test(k))u.searchParams.delete(k);return u.href;}catch{return raw;}}
export function sourceClassOf(domain:string,platform:string){
 if(platform)return "Platform post, a lead until corroborated";
 if(/\.(gov|mil)$/.test(domain))return "Official record";
 if(/(reuters|apnews|bbc|nytimes|washingtonpost|theguardian|npr|afp)\./.test(domain))return "Reputable reporting";
 if(/(wikipedia|wikidata|musicbrainz|openlibrary)\./.test(domain))return "Open catalog metadata";
 if(/(archive\.org|web\.archive\.org)/.test(domain))return "Archive copy";
 return "Publisher page, class unconfirmed";
}
const STOP=new Set("the a an and or of to in on for with by is are was were this that from as at it its be has have had not but".split(" "));
export const terms=(s:string)=>[...new Set(s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9@# ]/g," ").split(/\s+/).filter(w=>w.length>2&&!STOP.has(w)&&!/^\d/.test(w)&&!["likes","comments","followers","following","views","shares"].includes(w)))];
export function claimMatch(claim:string,text:string){const c=terms(claim);if(!c.length)return{score:0,matched:[]};const t=new Set(terms(text));const matched=c.filter(w=>t.has(w));return{score:Math.round(matched.length/c.length*100),matched};}
// Related-source strengthening: specific signals (names, numbers, dates, quoted
// phrases) decide direct support. Generic topic overlap is context only, and no
// helper here makes a true or false judgment.
export interface ClaimSignals { entities:string[]; numbers:string[]; years:string[]; dates:string[]; quotedPhrases:string[]; keyTerms:string[]; }
export interface RelatedClassification { relation:Relation; include:boolean; score:number; matchedTerms:string[]; matchedEntities:string[]; matchedNumbers:string[]; matchedYears:string[]; missingNumbers:string[]; reason:string; }
const uniq=(xs:string[])=>[...new Set(xs.filter(Boolean))];
const normText=(s:string)=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
const CITED_OUTLETS=["associated press","reuters","bbc","new york times","washington post","the guardian","ap"];
const GENERIC_ENTITIES=new Set(["covid","covid 19","vaccine","vaccines","virus","pandemic","ai","the","in","it","this","that","he","she","they","we","but","and","after","before","during","when","january","february","march","april","may","june","july","august","september","october","november","december","monday","tuesday","wednesday","thursday","friday","saturday","sunday"]);
const REPORTING_VERBS=new Set(["documented","reported","reports","said","says","according","claimed","claims","announced","shows","showed","found","revealed","confirmed","allegedly","documenting"]);
const canonicalNumber=(s:string)=>s.replace(/[$,]/g,"").replace(/%$/,"").replace(/\.0+$/,"");
function numbersIn(text:string){return uniq([...text.matchAll(/\$?\d{1,3}(?:,\d{3})+(?:\.\d+)?%?|\$?\d+(?:\.\d+)?%?/g)].map(m=>canonicalNumber(m[0])));}
export function extractClaimSignals(text:string):ClaimSignals{
 const quotedPhrases=uniq([...text.matchAll(/["\u201c]([^"\u201d]{3,90})["\u201d]/g)].map(m=>(m[1]||"").trim()));
 const dates=uniq([
  ...[...text.matchAll(/\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+(?:1\d{3}|20\d{2})\b/g)].map(m=>m[0]),
  ...[...text.matchAll(/\b\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+(?:1\d{3}|20\d{2})\b/g)].map(m=>m[0]),
  ...[...text.matchAll(/\b(?:1\d{3}|20\d{2})-\d{2}-\d{2}\b/g)].map(m=>m[0]),
  ...[...text.matchAll(/\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+(?:1\d{3}|20\d{2})\b/g)].map(m=>m[0]),
 ]);
 const rawNumbers=[...text.matchAll(/\$?\d{1,3}(?:,\d{3})+(?:\.\d+)?%?|\$?\d+(?:\.\d+)?%?/g)].map(m=>m[0]);
 const years=uniq(rawNumbers.filter(n=>/^(?:1[5-9]\d{2}|20\d{2})$/.test(n)));
 const numbers=uniq(rawNumbers.map(canonicalNumber).filter(n=>!years.includes(n)));
 const entities:string[]=[];const seenEntity=new Set<string>();
 const entityRe=/\b(?:[A-Z][a-z]+(?:['\u2019][a-z]+)?|[A-Z]{2,}(?:-\d+)?|[A-Z]\.)(?:[ \t]+(?:(?:of|the|and|de|van|von|for)[ \t]+)?(?:[A-Z][a-z]+(?:['\u2019][a-z]+)?|[A-Z]{2,}(?:-\d+)?|[A-Z]\.))*/g;
 for(const m of text.matchAll(entityRe)){
  let entity=(m[0]||"").replace(/^(?:The|In|A|An|On)\s+(?=[A-Z])/,"").trim();
  const lower=normText(entity);
  if(!entity||GENERIC_ENTITIES.has(lower))continue;
  const tokens=entity.split(/\s+/);
  const before=text.slice(0,m.index||0).trimEnd();
  const sentenceStart=!before||/[.!?]$/.test(before);
  if(tokens.length===1&&sentenceStart&&GENERIC_ENTITIES.has(lower))continue;
  if(tokens.length===1&&/^(?:in|the|a|an|this|that|it|he|she|they|we|but|and|after|before|during|when)$/i.test(entity))continue;
  if(!seenEntity.has(lower)){seenEntity.add(lower);entities.push(entity);}
 }
 const citedTokens=new Set(CITED_OUTLETS.flatMap(o=>o.split(" ")));
 const keyTerms=terms(text).filter(w=>!citedTokens.has(w)&&!REPORTING_VERBS.has(w));
 return{entities,numbers,years,dates,quotedPhrases,keyTerms};
}
const subjectEntities=(signals:ClaimSignals)=>signals.entities.filter(e=>!CITED_OUTLETS.includes(normText(e)));
const entityTokens=(signals:ClaimSignals)=>new Set(subjectEntities(signals).flatMap(e=>normText(e).split(" ")));
function entityPhrases(signals:ClaimSignals):string[]{
 const out:string[]=[];
 for(const entity of subjectEntities(signals)){
  const tokens=entity.split(/\s+/);
  if(tokens.length<=2)out.push(entity);
  else{out.push(tokens.slice(0,2).join(" "));const rest=tokens.slice(2).join(" ");if(rest)out.push(rest);}
 }
 return uniq(out);
}
function distinctiveTerms(signals:ClaimSignals):string[]{
 const et=entityTokens(signals);
 return signals.keyTerms.filter(w=>!et.has(w)&&!GENERIC_ENTITIES.has(w));
}
function keyPhrase(claim:string,signals:ClaimSignals):string{
 const distinctive=new Set(distinctiveTerms(signals));
 const tokens=normText(claim).split(" ").filter(Boolean);
 for(let i=0;i<tokens.length-1;i++){const a=tokens[i]||"",b=tokens[i+1]||"";if(distinctive.has(a)&&distinctive.has(b))return `${a} ${b}`;}
 return "";
}
export function buildRelatedQueries(claim:string):string[]{
 const signals=extractClaimSignals(claim);
 const phrases=entityPhrases(signals);
 const quotedPhrases=signals.quotedPhrases.map(p=>`"${p}"`);
 const quotedEntities=phrases.filter(p=>p.includes(" ")).map(p=>`"${p}"`);
 const singleEntities=phrases.filter(p=>!p.includes(" "));
 const distinctive=distinctiveTerms(signals);
 const phrase=keyPhrase(claim,signals);
 const allNumbers=[...signals.years,...signals.numbers];
 const queries=[
  uniq([...quotedPhrases,...quotedEntities,...singleEntities,...allNumbers.slice(0,4),...distinctive.slice(0,3)]).join(" "),
  uniq([...phrases,...signals.years.slice(0,1),...distinctive.slice(0,2)]).join(" "),
  uniq([...signals.numbers.map(n=>`"${n}"`),...(phrase?[`"${phrase}"`]:[]),...signals.years.slice(0,2),...phrases.slice(0,1)]).join(" "),
  uniq([...quotedPhrases,...phrases,...signals.numbers.slice(0,2)]).join(" "),
  uniq([...signals.keyTerms.slice(0,8),...allNumbers.slice(0,3)]).join(" "),
 ];
 return uniq(queries.map(q=>q.trim()).filter(q=>q.length>2)).slice(0,5);
}
export function buildCitedArchiveQuery(claim:string):string{
 return buildRelatedQueries(claim)[0]||terms(claim).slice(0,8).join(" ");
}
export function classifyRelatedSource(claim:string,title:string,text=""):RelatedClassification{
 const signals=extractClaimSignals(claim);
 const candidate=`${title} ${text}`;
 const candidateNorm=` ${normText(candidate)} `;
 const candidateTerms=new Set(terms(candidate));
 const matchedTerms=signals.keyTerms.filter(w=>candidateTerms.has(w));
 const score=signals.keyTerms.length?Math.round(matchedTerms.length/signals.keyTerms.length*100):0;
 const matchedEntities=subjectEntities(signals).filter(entity=>{
  const tokens=normText(entity).split(" ").filter(Boolean);
  if(tokens.length===1)return candidateTerms.has(tokens[0]||"")&&!GENERIC_ENTITIES.has(tokens[0]||"");
  if(candidateNorm.includes(` ${normText(entity)} `))return true;
  const hit=tokens.filter(t=>candidateTerms.has(t)).length;
  return hit>=Math.min(tokens.length,Math.max(2,Math.ceil(tokens.length*0.75)));
 });
 const candidateNumbers=new Set(numbersIn(candidate));
 const matchedNumbers=signals.numbers.filter(n=>candidateNumbers.has(n));
 const matchedYears=signals.years.filter(y=>candidateNumbers.has(y));
 const missingNumbers=[...signals.numbers.filter(n=>!matchedNumbers.includes(n)),...signals.years.filter(y=>!matchedYears.includes(y))];
 const quotedHit=signals.quotedPhrases.some(p=>candidateNorm.includes(` ${normText(p)} `));
 const titleTerms=terms(title);
 const genericTitle=titleTerms.length===1&&signals.keyTerms.includes(titleTerms[0]||"")&&!matchedEntities.some(e=>normText(e)===normText(title));
 const include=matchedEntities.length>0||quotedHit||(matchedNumbers.length>0&&matchedTerms.length>=1)||(score>=25&&matchedTerms.length>=2)||score>=40;
 const strongOverlap=(score>=45&&matchedTerms.length>=3)||(score>=65&&matchedTerms.length>=2);
 const numberOk=signals.numbers.length?matchedNumbers.length>0:signals.years.length?matchedYears.length>0:true;
 const titleNorm=` ${normText(title)} `;
 const titleEntity=matchedEntities.some(e=>titleNorm.includes(` ${normText(e)} `)||normText(e).split(" ").filter(t=>terms(title).includes(t)).length>=2);
 const specificHit=matchedNumbers.length>0||matchedYears.length>0||matchedEntities.length>=2||(titleEntity&&score>=60);
 const supports=include&&!genericTitle&&strongOverlap&&numberOk&&specificHit&&(matchedEntities.length>0||(score>=70&&matchedTerms.length>=4));
 const matchedBits=uniq([...matchedEntities,...matchedNumbers,...matchedYears,...matchedTerms.slice(0,3)]).slice(0,6);
 const reason=supports
  ?`It matches ${matchedBits.join(", ")||matchedTerms.slice(0,3).join(", ")}, so it's direct support to verify, not a verdict.`
  :include
   ?`It matches ${matchedBits.join(", ")||matchedTerms.slice(0,3).join(", ")||"the topic"}${missingNumbers.length?` but doesn't match ${missingNumbers.join(", ")}`:""}, so it's context for now, not direct support.`
   :`It doesn't match the claim's names, numbers, or dates closely enough, so we won't list it as related.`;
 return{relation:supports?"supports":"context",include,score,matchedTerms,matchedEntities,matchedNumbers,matchedYears,missingNumbers,reason};
}
const DIVISION_PATTERNS:[NewsDivision,[RegExp,string,number][]][]=[
 ["Music",[[/\b(album|song|single|ep|tracklist|liner notes)\b/i,"music release",3],[/\b(singer|rapper|songwriter|producer|band|vocalist)\b/i,"music maker",3],[/\b(concert|tour dates?|grammy|chart|streaming numbers?)\b/i,"music business",2],[/\b(music|musician|lyrics)\b/i,"music",2]]],
 ["Internet culture",[[/\b(meme|viral|going viral|trend|hashtag)\b/i,"internet trend",3],[/\b(creator|influencer|streamer|youtuber|tiktoker)\b/i,"internet creator",3],[/\b(subscribers?|followers?|views|engagement|fandom)\b/i,"audience numbers",2],[/\b(podcast|web series|online community|discord|reddit|subreddit)\b/i,"online community",2]]],
 ["Books",[[/\b(novel|novelist|memoir|poetry collection|short stories)\b/i,"book",3],[/\b(author|publisher|imprint|book deal|advance)\b/i,"publishing",3],[/\b(bestseller|book prize|literary award|translation|translator)\b/i,"books",2],[/\b(book|books|reading|library edition)\b/i,"books",1]]],
 ["TV and film",[[/\b(film|movie|director|screenwriter|box office)\b/i,"film",3],[/\b(tv series|television series|episode|season finale|showrunner)\b/i,"television",3],[/\b(actor|actress|cast|oscar|emmy|premiere)\b/i,"screen credit",2],[/\b(streaming series|documentary|animation|animated)\b/i,"screen work",2]]],
 ["Fashion",[[/\b(fashion week|runway|collection|fashion house|designer label)\b/i,"fashion",3],[/\b(model|couture|ready.to.wear|garment|textile)\b/i,"fashion craft",2],[/\b(tailor|seamstress|stylist|wardrobe)\b/i,"fashion maker",2],[/\b(fashion|clothing line|apparel)\b/i,"fashion",2]]],
 ["Beauty",[[/\b(makeup|make-up|cosmetics|skincare|skin care|fragrance|perfume)\b/i,"beauty product",3],[/\b(lipstick|foundation|serum|moisturizer|hair care|nail polish)\b/i,"beauty product",3],[/\b(makeup artist|hairdresser|barber|aesthetician|cosmetologist)\b/i,"beauty professional",3],[/\b(beauty brand|beauty line|ingredient list)\b/i,"beauty brand",2]]],
 ["Art, design, and architecture",[[/\b(painting|sculpture|museum|gallery|exhibition|curator)\b/i,"art",3],[/\b(architect|architecture|building design|blueprint)\b/i,"architecture",3],[/\b(designer|design studio|industrial design|graphic design|provenance)\b/i,"design",2],[/\b(photographer|photograph|public art|conservation|attributed to)\b/i,"art credit",2]]],
 ["Theater and dance",[[/\b(theater|theatre|playwright|musical|opera|broadway)\b/i,"theater",3],[/\b(dancer|choreographer|ballet|dance company|choreography)\b/i,"dance",3],[/\b(stage actor|stage production|opening night|playbill)\b/i,"stage",2]]],
 ["Comics and graphic storytelling",[[/\b(comic book|comics|graphic novel|manga|manhwa|webcomic)\b/i,"comics",3],[/\b(cartoonist|comics artist|manga artist|letterer|inker)\b/i,"comics maker",3],[/\b(comic strip|panel|speech bubble)\b/i,"comics form",2]]],
 ["Games",[[/\b(video game|game developer|game studio|game designer)\b/i,"video games",3],[/\b(board game|tabletop game|card game|esports)\b/i,"games",3],[/\b(gaming|gameplay|dlc|game credits|localization)\b/i,"game credit",2]]],
 ["Politics and government",[[/\b(election(s| day)?)\b/i,"election",3],[/\b(vote|voter|voters|ballot|referendum)\b/i,"voting",3],[/\b(congress|senate|house of representatives|legislature|lawmakers?)\b/i,"legislature",3],[/\b(bill|legislation|executive order|white house|cabinet)\b/i,"government action",2],[/\b(president|governor|senator|congressman|congresswoman)\b/i,"elected official",2],[/\b(campaign|polling|democrat|republican|impeachment)\b/i,"campaign politics",2],[/\bmayor\b/i,"mayor",2],[/\btariffs?\b/i,"tariff policy",1],[/\b(eminent domain|land takings?|government seized)\b/i,"government land taking",3]]],
 ["Science and space",[[/\b(telescope|planet|orbit|spacecraft|rocket launch|nasa|astronaut)\b/i,"space",3],[/\b(genome|species|physics|chemistry|biology|evolution|fossil)\b/i,"science",3],[/\b(scientists?|laboratory|experiment|peer.reviewed|preprint)\b/i,"research",2],[/\b(climate model|retraction|retracted|replication)\b/i,"scholarly record",2]]],
 ["Health and medicine",[[/\b(vaccine|vaccines|vaccination|virus|covid|pandemic|outbreak|influenza|measles)\b/i,"health",3],[/\b(clinical trial|patients?|diagnosis|treatment|hospital)\b/i,"medicine",3],[/\b(disease|drug|fda|cdc|side effects?|dosage)\b/i,"medicine",2],[/\b(doctor|physician|surgeon|nurse|public health)\b/i,"health professional",2]]],
 ["Business and economy",[[/\b(stocks?|shares|earnings|revenue|profit|merger|acquisition|bankruptcy|layoffs?)\b/i,"business results",3],[/\b(inflation|unemployment|jobs report|gdp|interest rates?|federal reserve)\b/i,"economy",3],[/\b(ceo|company|corporate|market|investors?|tariffs?)\b/i,"business",2],[/\b(sec filing|quarterly|shareholders?)\b/i,"company filing",3]]],
 ["Climate and environment",[[/\b(climate|emissions|carbon|greenhouse|sea level)\b/i,"climate",3],[/\b(wildfire|hurricane|flood|flooding|drought|heat wave)\b/i,"extreme weather",3],[/\b(pollution|environmental|epa|deforestation|recycling)\b/i,"environment",2],[/\b(storm|weather|rainfall|snowfall)\b/i,"weather",2]]],
 ["Technology and AI",[[/\b(artificial intelligence|chatbot|algorithm|machine learning)\b/i,"AI",3],[/\bAI\b/,"AI",3],[/\b(software|app|cybersecurity|data breach|semiconductor|chip|robot)\b/i,"technology",3],[/\b(social media platform|smartphone|internet|online platform)\b/i,"platforms",2],[/\b(ai model|language model|model release)\b/i,"AI model",3]]],
 ["Education",[[/\b(school board|students?|teachers?|classroom|curriculum)\b/i,"schools",3],[/\b(university|college|tuition|student loans?|campus)\b/i,"higher education",3],[/\b(school|schools|education|principal|superintendent)\b/i,"education",2]]],
 ["Crime and courts",[[/\b(arrested|charged|indicted|prosecutor|defendant)\b/i,"criminal case",3],[/\b(lawsuit|judge|jury|verdict|sentenced|court|court trial|criminal trial)\b/i,"courts",3],[/\b(police|shooting|homicide|murder|prison|jail)\b/i,"crime",2]]],
 ["Sports",[[/\b(touchdown|quarterback|nba|nfl|mlb|nhl|olympics?|championship)\b/i,"sports",3],[/\b(athlete|coach|stadium|tournament|playoffs?|world cup)\b/i,"sports",3],[/\b(team|game|season|player)\b/i,"sports",1]]],
 ["Food and agriculture",[[/\b(chef|restaurant|recipe|cookbook|menu)\b/i,"food",3],[/\b(farm|farmer|agriculture|crop|harvest|livestock)\b/i,"agriculture",3],[/\b(usda|fda recall|food recall|food safety|inspection)\b/i,"food safety",3],[/\b(grocery|food prices?|supply chain|ingredients?)\b/i,"food system",2]]],
 ["Travel and hospitality",[[/\b(hotel|resort|airbnb|hospitality|concierge)\b/i,"hospitality",3],[/\b(airline|flight|airport|faa|air traffic)\b/i,"aviation",3],[/\b(tourism|tourist|travel guide|cruise|rail pass)\b/i,"travel",2],[/\b(delayed flight|cancelled flight|canceled flight|baggage|boarding)\b/i,"trip disruption",2]]],
 ["Housing and cities",[[/\b(housing|rent|landlord|tenant|eviction|mortgage)\b/i,"housing",3],[/\b(zoning|building permit|permits?|deed|property records?)\b/i,"property record",3],[/\b(city council|urban planner|transit|infrastructure|public works)\b/i,"cities",2],[/\b(hud|affordable housing|homelessness|shelter)\b/i,"housing policy",2]]],
 ["Labor and work",[[/\b(union|trade union|labor union|collective bargaining|union contract)\b/i,"unions",3],[/\b(strike|walkout|picket|organizing drive|nlrb)\b/i,"organizing",3],[/\b(minimum wage|wages?|overtime|benefits|pension|payroll)\b/i,"wages and benefits",3],[/\b(osha|workplace safety|occupational safety|workers? comp)\b/i,"workplace safety",3],[/\b(bls|bureau of labor statistics|jobs report|unemployment claims?)\b/i,"labor data",2],[/\b(employer|workplace|workers?|employees?|gig work)\b/i,"work",1]]],
 ["Journalism, media, and advertising",[[/\b(journalist|reporter|newsroom|editor.in.chief|byline)\b/i,"journalism",3],[/\b(newspaper|magazine|press freedom|correction|retraction of the story)\b/i,"news media",3],[/\b(advertising agency|ad campaign|advertiser|sponsored content|media buy)\b/i,"advertising",3],[/\b(broadcast|radio station|tv network|media company)\b/i,"media",2]]],
 ["Philosophy, religion, and spirituality",[[/\b(philosopher|philosophy|ethics|metaphysics|logic)\b/i,"philosophy",3],[/\b(religion|religious|theologian|theology|clergy|priest|rabbi|imam|pastor)\b/i,"religion",3],[/\b(church|mosque|synagogue|temple|cathedral|sacred text)\b/i,"place of worship",2],[/\b(astrologer|astrology|horoscope|birth chart|zodiac)\b/i,"astrology as sourced belief",3],[/\b(spirituality|spiritual practice|meditation tradition)\b/i,"spirituality",2]]],
 ["Local hub",[[/\b(city council|county|zoning|community board|township|neighborhood)\b/i,"local government",3],[/\b(mayor|residents|local|community|school board)\b/i,"community",2],[/\b(borough|village|town|county fair|main street)\b/i,"place",1]]],
 ["International hub",[[/\b(war|ceasefire|invasion|refugees?|sanctions)\b/i,"world conflict",3],[/\b(foreign|embassy|nato|united nations|summit|prime minister|parliament)\b/i,"world affairs",3],[/\b(border|diplomat|treaty)\b/i,"diplomacy",2]]],
];
export function detectDivisions(text:string):DivisionMatch[]{
 return DIVISION_PATTERNS.map(([division,patterns],index)=>{
  let score=0;const matchedTerms:string[]=[];
  for(const [re,label,weight] of patterns)if(re.test(text)){score+=weight;matchedTerms.push(label);}
  return{division,score,matchedTerms:uniq(matchedTerms),index};
 }).filter(d=>d.score>=2).sort((a,b)=>b.score-a.score||a.index-b.index).map(({division,score,matchedTerms})=>({division,score,matchedTerms}));
}
export const DIVISION_GUIDANCE:Record<NewsDivision,{primary:string;expert:string;reputable:string;check:string}>={
 "Music":{primary:"official credits, liner notes, label records, chart records, and performing rights registries",expert:"open catalog metadata checked against cited references",reputable:"reputable music reporting and on-the-record interviews",check:"Check release dates and credit roles exactly, and don't turn a fan wiki summary into a credit."},
 "Internet culture":{primary:"the original post or upload with its timestamp, platform records, and the creator's own dated statements",expert:"open catalog metadata and archived copies with capture dates",reputable:"reputable reporting that names the account, platform, and date",check:"Check for edits, reposts, and impersonator accounts, and don't treat view or follower counts as proof of who made something."},
 "Books":{primary:"publisher records, title and copyright pages, ISBN records, and library catalogs",expert:"open catalog metadata checked against cited references",reputable:"reputable book reporting, reviews, and author interviews",check:"Check the edition, publication date, and translator or illustrator credit, and don't credit a cover designer as the author."},
 "TV and film":{primary:"official credits, studio or network records, guild records, and festival programs",expert:"open catalog metadata checked against cited references",reputable:"reputable screen reporting with release dates",check:"Check whether a credit is for the film, the series, or one episode, and don't turn a rumored casting into a cast credit."},
 "Fashion":{primary:"house or label records, show programs, collection credits, and designer statements",expert:"museum collection records and open catalog metadata",reputable:"reputable fashion reporting that names the season and show",check:"Check the season, the house, and who designed versus who styled or modeled, and don't credit a celebrity wearer as the designer."},
 "Beauty":{primary:"brand ingredient and product records, regulator records, and the professional's own dated portfolio",expert:"open catalog metadata and scholarly ingredient research, check the venue",reputable:"reputable beauty reporting that names the product and date",check:"Check ingredient names and claims against the label, separate a sponsored claim from a tested result, and don't present a before-and-after post as proof."},
 "Art, design, and architecture":{primary:"museum collection records, catalogue raisonne entries, building records, and studio or firm records",expert:"conservation and provenance research, check the venue",reputable:"reputable art and design reporting that names the work and date",check:"Preserve attribution wording such as attributed to, workshop of, or circle of, and don't flatten it into maker."},
 "Theater and dance":{primary:"theater or company records, playbills, programs, and choreographer or playwright records",expert:"open catalog metadata and theater archives",reputable:"reputable stage reporting and reviews with performance dates",check:"Check whether a credit is for the original production or a revival, and name the company, venue, and dates."},
 "Comics and graphic storytelling":{primary:"publisher credits, indicia pages, imprint records, and creator statements",expert:"open catalog metadata checked against cited references",reputable:"reputable comics reporting that names the issue and date",check:"Separate writer, artist, inker, colorist, and letterer credits, and don't credit a character's creator for a later issue they didn't make."},
 "Games":{primary:"in-game credits, studio or publisher records, and platform store records",expert:"open catalog metadata checked against cited references",reputable:"reputable games reporting that names the title, version, and date",check:"Check the exact version and platform, and separate development, publishing, and localization credits."},
 "Politics and government":{primary:"bill text, vote records, agency releases, court filings, and election official results",expert:"nonpartisan legislative or election administration analysis",reputable:"reputable reporting with timestamps and updates",check:"Don't rely on a campaign post or a screenshot, and check for updated vote counts, amended text, and corrections."},
 "Science and space":{primary:"agency mission records, the underlying study or dataset, and observatory or lab records",expert:"scholarly studies (check the venue), systematic reviews, and scholarly indexes",reputable:"reputable reporting that links the study or mission record and its date",check:"Check the study or observation date, sample or instrument, corrections, and retractions, and don't cite a preprint as a settled result."},
 "Health and medicine":{primary:"agency guidance, clinical trial records, regulator records, and the underlying study or dataset",expert:"scholarly studies (check the venue), systematic reviews, and scholarly indexes",reputable:"reputable reporting that links the study and its date",check:"Check the study date, sample, corrections, and retractions, and don't cite older guidance as current or a trial lead as proof a treatment works."},
 "Business and economy":{primary:"SEC filings, earnings releases, BLS or BEA data, and Federal Reserve releases",expert:"audited financial statements and official statistics",reputable:"reputable business reporting with market timestamps",check:"Check whether figures are preliminary or revised, and don't mix a forecast with a reported result."},
 "Climate and environment":{primary:"NOAA, EPA, NASA, IPCC, and local emergency management records",expert:"scholarly (check the venue) climate and environmental research",reputable:"reputable reporting with forecast and observation timestamps",check:"Separate a forecast from what happened, and check for updated warnings, measurements, and corrections."},
 "Technology and AI":{primary:"company or lab primary docs, model cards, regulator filings, and NIST guidance",expert:"scholarly technical work, check the venue",reputable:"reputable reporting that names the product, version, and date",check:"Check the exact version and release date, and don't treat a demo or a benchmark claim as a deployed result."},
 "Education":{primary:"school board minutes, district or university records, and NCES or education agency data",expert:"scholarly (check the venue) education research",reputable:"reputable local and education reporting",check:"Check the school year, cohort, and whether a policy was proposed, passed, or actually implemented."},
 "Crime and courts":{primary:"court filings, dockets, opinions, and agency records",expert:"court record indexes that link the primary document",reputable:"reputable reporting that distinguishes allegations from findings",check:"Don't present an allegation as a finding, and check for amended charges, rulings, appeals, and corrections."},
 "Sports":{primary:"league, team, federation, or official box score and record book",expert:"official statistics providers",reputable:"reputable sports reporting with game timestamps",check:"Check whether a stat is official, preliminary, or later corrected, and don't rely on a fan account for records."},
 "Food and agriculture":{primary:"USDA and FDA records, inspection and recall records, farm or producer records, and the cookbook or menu itself",expert:"scholarly (check the venue) food and agriculture research",reputable:"reputable food reporting that names the product, lot, and date",check:"Check lot codes and dates on a recall, and don't present a brand name alone as proof a unit is recalled."},
 "Travel and hospitality":{primary:"FAA and DOT records, airline or operator records, airport records, and hotel or property records",expert:"official transportation statistics and operator filings",reputable:"reputable travel reporting with flight or stay timestamps",check:"Check the exact flight, date, and operator, and separate a scheduled change from a same-day disruption."},
 "Housing and cities":{primary:"building permits, deeds and property records, HUD records, court records, and city or county minutes",expert:"official housing and planning data",reputable:"reputable local and housing reporting with meeting timestamps",check:"Check the parcel, permit, and date, and whether a project was proposed, approved, or actually built."},
 "Labor and work":{primary:"BLS data, NLRB filings and election records, OSHA inspection records, and union and employer filings and contracts",expert:"scholarly (check the venue) labor research and official labor statistics",reputable:"reputable labor reporting that names the union, employer, and date",check:"Check whether a contract was proposed, ratified, or expired, separate a strike authorization from a strike, and don't present an allegation in a filing as a finding."},
 "Journalism, media, and advertising":{primary:"the original story or ad with its byline and timestamp, corrections records, and agency or outlet records",expert:"press freedom and media research, check the venue",reputable:"reputable media reporting that links the original item",check:"Check for updates and corrections after publication, separate sponsored content from editorial, and don't credit an outlet for a wire story it only republished."},
 "Philosophy, religion, and spirituality":{primary:"the text itself in a named edition or translation, organization and place-of-worship records, and the practitioner's own dated statements",expert:"scholarly (check the venue) philosophy, religious studies, and theology research",reputable:"reputable reporting that names the tradition, text, and date",check:"An astrology or religion credit is a sourced belief, practice, role, or authorship claim, never a verified prediction or fact, so cite who holds or practices it and don't present a reading as proven."},
 "Local hub":{primary:"city, county, state, school board, and election official records and minutes",expert:"local agency data and meeting records",reputable:"reputable local reporting with meeting and update timestamps",check:"This is a geographic hub, not a sector. Check the meeting date and whether an item was discussed, tabled, or approved, and look for local corrections."},
 "International hub":{primary:"government, UN, court, and agency primary documents from the places involved",expert:"scholarly and specialist regional analysis",reputable:"reputable wire and international reporting with timestamps",check:"This is a geographic hub, not a sector. Compare timestamps across outlets, watch for updates as facts change, and don't freeze the first version."},
};
export function detectTimeliness(text:string,now=new Date()):Timeliness{
 if(/\b(breaking|today|tonight|yesterday|this morning|this week|just announced|live updates?)\b/i.test(text))return "Current events";
 const years=extractClaimSignals(text).years.map(Number);
 if(!years.length)return "No date in your search";
 const latest=Math.max(...years);const nowYear=now.getUTCFullYear();
 if(latest>=nowYear)return "Current events";
 if(latest>=nowYear-2)return "Recent";
 return "Historical";
}
export function sourceTierOf(r:RelatedSource):SourceTier{
 const text=`${r.sourceClass} ${r.publisher}`.toLowerCase();
 let domain="";try{domain=new URL(r.url).hostname.replace(/^www\./,"");}catch{}
 if(/platform post/.test(text))return "Platform lead";
 if(/official|public health agency|government|court record|legislative|election official|primary document|agency guidance/.test(text)||/\.(gov|mil)$/.test(domain)||/(courtlistener|federalregister|congress\.gov|vote\.gov)/.test(domain))return "Official or primary record";
 if(/scholarly|pubmed|crossref|openalex/.test(text))return "Scholarly index, check venue";
 if(/reputable reporting/.test(text))return "Reputable reporting";
 if(/open catalog|archive copy|wikipedia|wikidata|musicbrainz/.test(text))return "Open catalog metadata";
 return "Publisher page, class unconfirmed";
}
export const tierRank=(tier:SourceTier)=>({"Official or primary record":0,"Scholarly index, check venue":1,"Reputable reporting":2,"Open catalog metadata":3,"Publisher page, class unconfirmed":4,"Platform lead":5}[tier]);
export function summarizeRelatedSources(sources:RelatedSource[]):RelatedCounts{
 const byTier:Record<SourceTier,number>={"Official or primary record":0,"Scholarly index, check venue":0,"Reputable reporting":0,"Open catalog metadata":0,"Publisher page, class unconfirmed":0,"Platform lead":0};
 for(const r of sources)byTier[r.tier||sourceTierOf(r)]++;
 return{total:sources.length,supports:sources.filter(r=>r.relation==="supports").length,contradicts:sources.filter(r=>r.relation==="contradicts").length,context:sources.filter(r=>r.relation==="context").length,byTier};
}
export function formatRelatedCounts(counts:RelatedCounts):string{
 if(!counts.total)return "No related sources located yet, so there aren't tier counts to show.";
 const tiers=(Object.entries(counts.byTier) as [SourceTier,number][]).filter(([,n])=>n>0).map(([tier,n])=>`${n} ${tier.toLowerCase()}`).join(", ");
 return `${counts.total} related source${counts.total===1?"":"s"}: ${counts.supports} supports, ${counts.contradicts} contradicts, ${counts.context} context. Tiers: ${tiers}.`;
}
const stripTags=(s:string)=>s.replace(/<[^>]+>/g," ").replace(/&quot;/g,'"').replace(/&#0?39;|&apos;/g,"'").replace(/&amp;/g,"&").replace(/\s+/g," ").trim();
export function relatedFromWikipediaHits(hits:any[],claim:string):RelatedSource[]{
 const byTitle=new Map<string,RelatedSource>();
 for(const hit of hits||[]){
  const title=String(hit?.title||"");if(!title)continue;
  const snippet=stripTags(String(hit?.snippet||""));
  const c=classifyRelatedSource(claim,title,snippet);
  if(!c.include)continue;
  const source:RelatedSource={title,url:`https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g,"_"))}`,publisher:"Wikipedia",sourceClass:"Open catalog metadata",date:String(hit?.timestamp||"").slice(0,10),relation:c.relation,note:`${c.reason} Don't cite the summary alone; check its cited references and the page date, and check that it's the same person or place, not a namesake.`};
  const prior=byTitle.get(title);
  if(!prior||(source.relation==="supports"&&prior.relation!=="supports"))byTitle.set(title,source);
 }
 return[...byTitle.values()];
}
export function relatedFromWikidataHits(hits:any[],claim:string):RelatedSource[]{
 const out:RelatedSource[]=[];const seen=new Set<string>();
 for(const hit of hits||[]){
  const title=String(hit?.label||hit?.id||"");if(!title||seen.has(title))continue;
  const description=String(hit?.description||"");
  const c=classifyRelatedSource(claim,title,description);
  if(!c.include)continue;seen.add(title);
  out.push({title,url:String(hit?.concepturi||`https://www.wikidata.org/wiki/${hit?.id||""}`),publisher:"Wikidata",sourceClass:"Open catalog metadata",date:"",relation:c.relation,note:`${description?`${description}. `:""}${c.reason} Check that it's the same person or place, not a namesake, and don't cite the label alone.`});
 }
 return out;
}
function openAlexAbstract(index:any):string{
 if(!index||typeof index!=="object")return "";
 const words:[number,string][]=[];
 for(const [word,positions] of Object.entries(index))for(const pos of (positions as number[]))words.push([pos,word]);
 return words.sort((a,b)=>a[0]-b[0]).slice(0,220).map(([,w])=>w).join(" ");
}
export function relatedFromOpenAlexWorks(payload:any,claim:string):RelatedSource[]{
 const out:RelatedSource[]=[];
 for(const work of payload?.results||[]){
  const title=String(work?.display_name||work?.title||"");if(!title)continue;
  const abstract=openAlexAbstract(work?.abstract_inverted_index);
  const c=classifyRelatedSource(claim,title,`${abstract} ${work?.publication_year||""}`);
  if(!c.include)continue;
  const doi=String(work?.doi||"").replace(/^https?:\/\/doi\.org\//,"");
  out.push({title,url:doi?`https://doi.org/${doi}`:String(work?.id||"https://openalex.org"),publisher:String(work?.primary_location?.source?.display_name||"OpenAlex"),sourceClass:"Scholarly work index, check venue, study type, and retractions",date:String(work?.publication_year||""),relation:c.relation,note:`${c.reason} OpenAlex doesn't guarantee peer review, so check the venue, date, corrections, and retractions before citing.`});
 }
 return out;
}
export function relatedFromCrossrefWorks(payload:any,claim:string):RelatedSource[]{
 const out:RelatedSource[]=[];
 for(const work of payload?.message?.items||[]){
  const title=String(work?.title?.[0]||"");if(!title)continue;
  const parts=work?.published?.["date-parts"]?.[0]||work?.["published-print"]?.["date-parts"]?.[0]||work?.["published-online"]?.["date-parts"]?.[0]||[];
  const date=parts.filter(Boolean).map((n:any,i:number)=>i===0?String(n):String(n).padStart(2,"0")).join("-");
  const abstract=stripTags(String(work?.abstract||""));
  const c=classifyRelatedSource(claim,title,`${abstract} ${date}`);
  if(!c.include)continue;
  const doi=String(work?.DOI||"");
  out.push({title,url:String(work?.URL||(doi?`https://doi.org/${doi}`:"https://www.crossref.org")),publisher:String(work?.["container-title"]?.[0]||"Crossref"),sourceClass:"Scholarly work index, check venue, study type, and retractions",date,relation:c.relation,note:`${c.reason} Crossref doesn't guarantee peer review, so check the venue, date, corrections, and retractions before citing.`});
 }
 return out;
}
export function relatedFromCourtListener(payload:any,claim:string):RelatedSource[]{
 const out:RelatedSource[]=[];
 for(const hit of payload?.results||[]){
  const title=String(hit?.caseName||hit?.case_name||"");if(!title)continue;
  const date=String(hit?.dateFiled||hit?.date_filed||"").slice(0,10);
  const snippet=stripTags(String(hit?.snippet||hit?.text||""));
  const c=classifyRelatedSource(claim,title,`${snippet} ${date}`);
  if(!c.include)continue;
  const path=String(hit?.absolute_url||"");
  out.push({title,url:path.startsWith("http")?path:`https://www.courtlistener.com${path}`,publisher:String(hit?.court||"CourtListener"),sourceClass:"Court record index, primary document to open",date,relation:c.relation,note:`${c.reason} Open the filing or opinion itself, and don't present an allegation as a finding.`});
 }
 return out;
}
export function relatedFromFederalRegister(payload:any,claim:string):RelatedSource[]{
 const out:RelatedSource[]=[];
 for(const doc of payload?.results||[]){
  const title=String(doc?.title||"");if(!title)continue;
  const date=String(doc?.publication_date||"");
  const agencies=(doc?.agencies||[]).map((a:any)=>a?.name).filter(Boolean).join(", ");
  const c=classifyRelatedSource(claim,title,`${doc?.abstract||""} ${agencies} ${date}`);
  if(!c.include)continue;
  out.push({title,url:String(doc?.html_url||"https://www.federalregister.gov"),publisher:agencies||"Federal Register",sourceClass:"Official record, Federal Register document",date,relation:c.relation,note:`${c.reason} Check whether it's a proposal, a final rule, or a correction, and note its effective date.`});
 }
 return out;
}
const decode=(s:string)=>s.replace(/&#0?64;/g,"@").replace(/&#0?39;|&apos;/g,"'").replace(/&quot;/g,'"').replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(Number(n))).trim();
export function parseMetadata(html:string,url:string,finalUrl=url):SourceMetadata{
 const meta=(n:string)=>{const m=html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${n.replace(":","\\:")}["'][^>]*content=["']([^"']*)["']`,"i"))||html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${n.replace(":","\\:")}["']`,"i"));return m?decode(m[1]||""):"";};
 const u=new URL(finalUrl);const domain=u.hostname.replace(/^www\./,"");const platform=platformOf(domain);
 const jsonLd=[...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map(s=>{try{return JSON.parse(s[1]||"{}")}catch{return{}}});
 const flat=jsonLd.flatMap(x=>Array.isArray(x)?x:[x]);
 const author=flat.map((x:any)=>x.author?.name||x.author?.[0]?.name).find(Boolean)||meta("author")||meta("article:author");
 const date=flat.map((x:any)=>x.datePublished||x.uploadDate).find(Boolean)||meta("article:published_time")||meta("date")||html.match(/<time[^>]+datetime=["']([^"']+)["']/i)?.[1]||"";
 const titleTag=decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||"");
 const canonical=canonicalOf(html.match(/<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1]||finalUrl);
 // AI labels: platform pages carry other posts and UI strings, so only this post's own title/description counts there.
 const text=(platform?`${meta("og:title")} ${meta("og:description")} ${meta("description")} ${meta("twitter:description")}`:html.replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ")).toLowerCase();
 return{url,finalUrl:canonicalOf(finalUrl),domain,publisher:meta("og:site_name")||platform||domain,title:meta("og:title")||titleTag,author:String(author||""),date:String(date||""),description:meta("og:description")||meta("description")||meta("twitter:description"),image:meta("og:image")||meta("twitter:image"),canonical,aiLabel:/ai-generated|generated with ai|made with ai|synthetic media|c2pa|content credentials/.test(text),platform,account:accountOf(new URL(canonical))||accountOf(u)||(meta("og:title").match(/\(@([A-Za-z0-9._]+)\)/)?.[1]?"@"+meta("og:title").match(/\(@([A-Za-z0-9._]+)\)/)![1]:"")};
}
const CITED:[RegExp,string,string][]=[[/associated press|\bAP\b/i,"Associated Press","https://apnews.com/search?q="],[/reuters/i,"Reuters","https://www.reuters.com/site-search/?query="],[/\bBBC\b/i,"BBC","https://www.bbc.com/search?q="],[/new york times/i,"The New York Times","https://www.nytimes.com/search?query="],[/washington post/i,"The Washington Post","https://www.washingtonpost.com/search/?query="],[/the guardian/i,"The Guardian","https://www.theguardian.com/search?q="]];
export function parseSourceDate(date:string):Date|null{const m=date.match(/(20\d{2}|19\d{2})(?:[-/ ](\d{1,2}|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[-/ ]?(\d{1,2})?)?/i);if(!m)return null;const months:Record<string,number>={jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};const mon=m[2]?(isNaN(Number(m[2]))?months[m[2].slice(0,3).toLowerCase()]??0:Number(m[2])-1):0;return new Date(Date.UTC(Number(m[1]),mon,Number(m[3]||1)));}
export function assessCurrency(r:RelatedSource,health=false,now=new Date()):Currency{
 const text=`${r.title} ${r.note} ${r.sourceClass}`.toLowerCase();
 if(/retracted publication|retraction notice|superseded|withdrawn|replaced by|no longer recommended/.test(`${r.title} ${r.note}`.toLowerCase()))return "Superseded or retracted, do not cite as current";
 if(/current guidance|agency guidance changes|search for this claim/.test(text)&&/public health agency|official/.test(text))return "Current guidance";
 if(/archive copy/.test(r.sourceClass.toLowerCase()))return "Historical context";
 const d=parseSourceDate(r.date); if(!d)return "Date not found, verify currency";
 const years=(now.getTime()-d.getTime())/(365.25*864e5);
 if(health){
   if(years<=2)return "Recent";
   if(/guideline|systematic review|meta-analysis|public health agency|official record/.test(text)&&years<=6)return "Still applicable, verify current guidance";
   if(years<=6)return "Older, check for newer guidance";
   return "Historical context";
 }
 if(years<=3)return "Recent";
 if(years<=10)return "Still applicable, verify current guidance";
 return "Historical context";
}
const currencyRank=(c:Currency)=>({"Current guidance":0,"Recent":1,"Still applicable, verify current guidance":2,"Date not found, verify currency":3,"Older, check for newer guidance":4,"Historical context":5,"Superseded or retracted, do not cite as current":6}[c]);
/** Search like Google, cite like a journalist. Related results are only
 * legitimate news, scholarly research, check the venue, primary and official
 * records, and open catalogs. No SEO or AI content farms, and a social post
 * is never an answer here, only a labeled lead in the link checker. The
 * allowlist is by domain and tier, so an unconfirmed publisher page and any
 * platform domain are filtered out before ranking, never just demoted. */
const CITABLE_DOMAINS=["wikipedia.org","wikidata.org","musicbrainz.org","openlibrary.org","doi.org","openalex.org","crossref.org","pubmed.ncbi.nlm.nih.gov","courtlistener.com","federalregister.gov","congress.gov","vote.gov","sec.gov","bls.gov","bea.gov","federalreserve.gov","noaa.gov","epa.gov","nist.gov","cdc.gov","who.int","fda.gov","nih.gov","apnews.com","reuters.com","bbc.com","bbc.co.uk","nytimes.com","washingtonpost.com","theguardian.com","npr.org","afp.com","archive.org","web.archive.org","search.cdc.gov","search.nih.gov","search.usa.gov","usa.gov"];
export function isCitableRelatedSource(r:RelatedSource):boolean{
 let domain="";try{domain=new URL(r.url).hostname.replace(/^www\./,"");}catch{return false;}
 if(platformOf(domain))return false;
 const tier=r.tier||sourceTierOf(r);
 if(tier==="Platform lead"||tier==="Publisher page, class unconfirmed")return false;
 if(/\.(gov|mil)$/.test(domain))return true;
 return CITABLE_DOMAINS.some(d=>domain===d||domain.endsWith("."+d));
}
export const TIER_LABEL:Record<SourceTier,string>={"Official or primary record":"Primary or official record","Scholarly index, check venue":"Scholarly research, check the venue","Reputable reporting":"Legitimate news source","Open catalog metadata":"Open catalog","Publisher page, class unconfirmed":"Unconfirmed publisher, not shown as an answer","Platform lead":"Social post, a lead to verify, never an answer"};
export function rankRelatedSources(sources:RelatedSource[],health=false,now=new Date()):RelatedSource[]{
 const seenUrls=new Set<string>();const seenTitles=new Set<string>();
 const relationRank=(r:Relation)=>r==="supports"?0:r==="contradicts"?1:2;
 return sources.filter(isCitableRelatedSource).filter(r=>{const url=r.url.toLowerCase();const title=r.title.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();if(seenUrls.has(url)||seenTitles.has(title))return false;seenUrls.add(url);seenTitles.add(title);return true;})
  .map(r=>({...r,tier:r.tier||sourceTierOf(r),currency:r.currency||assessCurrency(r,health,now)}))
  .sort((a,b)=>{
   const aDead=a.currency==="Superseded or retracted, do not cite as current"?1:0;
   const bDead=b.currency==="Superseded or retracted, do not cite as current"?1:0;
   return aDead-bDead||tierRank(a.tier!)-tierRank(b.tier!)||currencyRank(a.currency!)-currencyRank(b.currency!)||relationRank(a.relation)-relationRank(b.relation)||(parseSourceDate(b.date)?.getTime()||0)-(parseSourceDate(a.date)?.getTime()||0);
  });
}
// WHO the agency is uppercase only: the pronoun "who" in page metadata must
// never turn a politics claim into a health claim (live bug, Dec 25, 2026).
export const isHealthClaim=(text:string)=>/\bWHO\b/.test(text)||/covid|vaccin\w*|immuniz\w*|\bflu\b|virus|pandemic|mask|mrna|infection|disease|hospital|death rate|side effect|treatment|cure|drug|clinical|mers|sars|ebola|influenza|measles|outbreak|world health organization/i.test(text);
export function divisionLeads(claim:string,divisions:DivisionMatch[]=detectDivisions(claim)):RelatedSource[]{
 const out:RelatedSource[]=[];const query=encodeURIComponent(buildCitedArchiveQuery(claim));
 const has=(d:NewsDivision)=>divisions.some(x=>x.division===d);
 const lead=(title:string,url:string,publisher:string,sourceClass:string,note:string)=>{if(out.length<3)out.push({title,url,publisher,sourceClass,date:"",relation:"context",note});};
 if(has("Politics and government")&&/\b(bill|congress|senate|house|legislation|lawmaker)/i.test(claim))lead("Congress.gov search for this claim",`https://www.congress.gov/search?q=${query}`,"Congress.gov","Official record search lead, legislative primary documents","This search lead isn't corroboration yet. Open the bill text, vote record, or committee document and check its date and status.");
 if(has("Politics and government")&&/\b(executive order|regulation|federal agency|agency rule|federal register)/i.test(claim))lead("Federal Register search for this claim",`https://www.federalregister.gov/documents/search?conditions%5Bterm%5D=${query}`,"Federal Register","Official record search lead, government primary documents","This search lead isn't corroboration yet. Check whether the document is a proposal, a final rule, or a correction, and note its effective date.");
 if((has("Politics and government")||has("Local hub"))&&/\b(election|vote|voter|ballot|polling|registration)/i.test(claim))lead("Vote.gov, find state and local election officials","https://vote.gov/","Vote.gov","Official record lead, election officials","Election rules and deadlines come from state and local election officials, so don't rely on a post for dates or polling places.");
 if(has("Crime and courts"))lead("CourtListener search for this claim",`https://www.courtlistener.com/?q=${query}`,"CourtListener","Court record index search lead, primary document to open","This search lead isn't a finding. Open the filing, docket, or opinion itself and check for amended charges, rulings, and appeals.");
 if(has("Business and economy")&&/\b(sec|filing|shares|stock|merger|acquisition|bankruptcy)/i.test(claim))lead("SEC EDGAR search for this claim",`https://www.sec.gov/edgar/search/#/q=${query}`,"SEC EDGAR","Official record search lead, company filings","This search lead isn't corroboration yet. Open the filing itself and check its period, filing date, and any amendments.");
 if((has("Business and economy")||has("Labor and work"))&&/\b(inflation|unemployment|jobs|cpi|wages|minimum wage|union|strike)/i.test(claim))lead("Bureau of Labor Statistics search for this claim",`https://www.bls.gov/search/query.htm?query=${query}`,"Bureau of Labor Statistics","Official record search lead, government statistics","Check the reference month and whether the figure is preliminary or revised, and don't mix a forecast with a reported result.");
 if(has("Business and economy")&&/\b(interest rates?|federal reserve|fed)\b/i.test(claim))lead("Federal Reserve search for this claim",`https://www.federalreserve.gov/search.htm?query=${query}`,"Federal Reserve","Official record search lead, government primary documents","Open the release or statement itself and check its timestamp, because market reporting can move before the primary text is read closely.");
 if(has("Business and economy")&&/\b(gdp|gross domestic product|economic growth|personal income|consumer spending)\b/i.test(claim))lead("Bureau of Economic Analysis search for this claim",`https://www.bea.gov/search?search_api_fulltext=${query}`,"Bureau of Economic Analysis","Official record search lead, government statistics","Check whether the estimate is advance, second, or third, and note the reference quarter, because GDP figures are revised.");
 if(has("Climate and environment")&&/\b(hurricane|storm|flood|weather|wildfire|heat wave|drought)/i.test(claim))lead("NOAA search for this claim",`https://www.noaa.gov/search?query=${query}`,"NOAA","Official record search lead, government science agency","Separate a forecast from what happened, and check warning timestamps and updated measurements before publishing.");
 if(has("Climate and environment")&&/\b(emissions|pollution|epa|carbon|environmental)/i.test(claim))lead("EPA search for this claim",`https://www.epa.gov/search?query=${query}`,"EPA","Official record search lead, government agency","Open the agency document or dataset itself and check its date, geography, and whether it was later corrected.");
 if(has("Technology and AI")&&/\b(artificial intelligence|ai|chatbot|algorithm|model)/i.test(claim))lead("NIST artificial intelligence guidance","https://www.nist.gov/artificial-intelligence","NIST","Official record lead, government guidance","Check the exact product, version, and release date in primary docs, and don't treat a demo or benchmark claim as a deployed result.");
 if(has("Music")&&/\b(album|song|artist|concert|rapper|singer|music)/i.test(claim))lead("MusicBrainz search for this claim",`https://musicbrainz.org/search?query=${query}&type=artist&method=indexed`,"MusicBrainz","Open catalog metadata search lead","This catalog lead isn't a credit yet. Check its cited references against official credits, liner notes, or label records.");
 if(has("Local hub")&&/\b(city council|county|zoning|community board|township|mayor)/i.test(claim))lead("USA.gov search for state and local government records",`https://search.usa.gov/search?affiliate=usagov&query=${query}`,"USA.gov","Official record search lead, government records","Local minutes and records are the primary source here, so check the meeting date and whether an item was discussed, tabled, or approved.");
 return out;
}
export function relatedFromText(meta:SourceMetadata,claim:string,archivedUrl=""):RelatedSource[]{
 const out:RelatedSource[]=[];const text=`${claim} ${meta.description} ${meta.title}`;
 const citedQuery=buildCitedArchiveQuery(claim||meta.description);
 const query=encodeURIComponent(citedQuery);
 const citedNames=new Set<string>();
 for(const [re,name,base] of CITED)if(re.test(text)){citedNames.add(name);out.push({title:`${name} archive search for this claim`,url:base+query,publisher:name,sourceClass:"Reputable reporting, cited in the post",date:"",relation:"context",note:`The post cites this outlet, so this search isn't corroboration yet. We searched for ${citedQuery}. Open the original item, check its timestamp, and look for updates or corrections before publishing.`});}
 const divisions=detectDivisions(claim||meta.description);
 out.push(...divisionLeads(claim||meta.description,divisions));
 for(const [name,base] of [["Associated Press","https://apnews.com/search?q="],["Reuters","https://www.reuters.com/site-search/?query="],["BBC","https://www.bbc.com/search?q="],["The Guardian","https://www.theguardian.com/search?q="],["NPR","https://www.npr.org/search?query="]] as const){
  if(citedNames.has(name)||out.some(r=>r.publisher===name))continue;
  out.push({title:`${name} archive search for this claim`,url:base+query,publisher:name,sourceClass:"Reputable reporting, archive search lead",date:"",relation:"context",note:"Legitimate news archive search, not corroboration yet. Open the original item, check its timestamp, and look for updates or corrections before publishing."});
 }
 // Current-events layer: reputable wire archive leads with timestamps, only
 // when the claim itself reads as current and the outlet isn't already cited.
 if(detectTimeliness(claim||meta.description)==="Current events"){
  for(const [name,base] of [["Associated Press","https://apnews.com/search?q="],["Reuters","https://www.reuters.com/site-search/?query="]] as const){
   if(citedNames.has(name))continue;
   out.push({title:`${name} archive search for this claim`,url:base+query,publisher:name,sourceClass:"Reputable reporting, current-events archive lead",date:"",relation:"context",note:"This archive search isn't corroboration yet. Compare timestamps across reputable outlets and check for updates or corrections, because a newer update can change the claim."});
  }
 }
 if(archivedUrl)out.push({title:"Archived copy of this link",url:archivedUrl,publisher:"Internet Archive",sourceClass:"Archive copy",date:"",relation:"context",note:"Earliest archive capture located. The original may predate it, so don't treat the capture date as the publication date."});
 return out;
}
export function evaluateSource(meta:SourceMetadata,claim:string,archivedUrl="",blocked="",related:RelatedSource[]=[],attempts:string[]=[]):SourceCheck{
 const effectiveClaim=claim.trim()||meta.description||meta.title;
 const hay=`${meta.title} ${meta.description} ${meta.author} ${meta.account}`;
 const m=claimMatch(effectiveClaim,hay);
 const divisions=detectDivisions(effectiveClaim);
 const timeliness=detectTimeliness(effectiveClaim);
 const signals=extractClaimSignals(effectiveClaim);
 // Health rules key off the claim being published, never page metadata in
 // passing: a politics claim on a page that mentions drugs or vaccines
 // elsewhere is still a politics claim (live QA, Dec 25, 2026).
 const health=isHealthClaim(claim.trim()||meta.description||meta.title); const relatedSources=rankRelatedSources([...related,...relatedFromText(meta,effectiveClaim,archivedUrl)],health);
 const relatedCounts=summarizeRelatedSources(relatedSources);
 const missingNextChecks:string[]=[];
 if(blocked)missingNextChecks.push("Open the post yourself and paste its text, or find an archive or corroborating source. We didn't scrape around a wall.");
 if(meta.platform)missingNextChecks.push("Treat this post as a lead, not a verdict. Corroborate outside the platform before publishing.");
 if(!meta.date)missingNextChecks.push("Find the original publication date. It isn't in the metadata we could read.");
 if(!meta.author&&!meta.account)missingNextChecks.push("Identify the author or account from the original page.");
 if(claim&&m.score<35)missingNextChecks.push("Claim terms barely match the page metadata. Check the exact passage in the source.");
 if(!relatedSources.some(r=>r.relation==="supports")){
  const specific=[...signals.entities.filter(e=>!["associated press","reuters","bbc"].includes(e.toLowerCase())),...signals.numbers,...signals.years].slice(0,6);
  missingNextChecks.push(specific.length?`Find at least one independent source that directly supports ${specific.join(", ")}. A topic match alone isn't direct support.`:"Find at least one independent source that directly supports each name, date, and number in the claim.");
 }
 for(const match of divisions.slice(0,2)){
  const guidance=DIVISION_GUIDANCE[match.division];
  missingNextChecks.push(`${match.division} check: start with ${guidance.primary}, then ${guidance.expert}, then ${guidance.reputable}. ${guidance.check}`);
 }
 if(timeliness==="Current events")missingNextChecks.push("Current-events check: compare timestamps across reputable outlets and look for updates or corrections before publishing. A newer update can change the claim, so don't freeze the first version.");
 if(timeliness==="Historical")missingNextChecks.push("Historical claim: dates are shown first on related sources. Check the original record or reporting from the period, and don't cite a recent summary as if it were contemporary.");
 if(timeliness==="No date in your search")missingNextChecks.push("The claim doesn't state a date, so pin down when it happened before citing anything as current. Check each related source date and look for newer guidance, updates, or corrections.");
 if(health)missingNextChecks.push("Health claim: newest valid guidance and studies are listed first. Older sources are kept only when labeled still applicable or historical context; check for superseded guidance, corrections, and retractions before citing.");
 missingNextChecks.push("Search exact phrases from the claim for the earliest located version and any corrections.");
 const conflicts=[...missingNextChecks];
 const authenticity:AuthenticityState=meta.aiLabel?"Labeled AI":blocked?"Missing":meta.date&&(meta.author||meta.account)?"Sourced":"Missing";
 const verdict:SourceVerdict=blocked?"Needs a call first":missingNextChecks.length>1?"Publish with a note":"Sourced credits on file";
 const sourceClass=sourceClassOf(meta.domain,meta.platform);
 const independence=meta.platform?"Not independent of the poster. Corroborate outside the platform.":"Independent of the claim subject unless ownership says otherwise; verify publisher ownership for high-risk claims.";
 const divisionLine=divisions.length?`News division: ${divisions.map(d=>`${d.division} (matched: ${d.matchedTerms.join(", ")})`).join("; also ")}`:"News division: not detected yet, so we didn't guess a division.";
 const receipt=[`Culture Credit Check source receipt`,`Claim checked: ${effectiveClaim||"No claim entered"}`,divisionLine,`Timeliness: ${timeliness}. Related source dates and currency labels are shown first, and tiers run official or primary, scholarly index, check venue, reputable reporting, open catalog, then platform lead.`,`Related-source counts: ${formatRelatedCounts(relatedCounts)}`,`Lead source: ${meta.title||meta.finalUrl}`,`Publisher: ${meta.publisher} (${meta.domain})`,meta.account?`Account: ${meta.account}`:"",meta.author?`Author: ${meta.author}`:"",meta.date?`Date: ${meta.date}`:"Date: not found in metadata",meta.description?`Post text: ${meta.description}`:"",`URL: ${meta.canonical}`,archivedUrl?`Archive: ${archivedUrl}`:"Archive: none located",`Source class: ${sourceClass}`,`Independence: ${independence}`,`Authenticity evidence: ${authenticity}`,attempts.length?`Attempts: ${attempts.join("; ")}`:"",relatedSources.length?`Related sources to verify:\n${relatedSources.map((r,i)=>`${i+1}. [${r.date||"Date not found"} · ${r.currency} · ${r.tier}] [${r.relation}] ${r.title}, ${r.publisher}, ${r.sourceClass}. ${r.url} ${r.note}`).join("\n")}`:"Related sources to verify: none located yet.",`Missing next checks:\n${missingNextChecks.map(c=>`- ${c}`).join("\n")}`,`No true or false judgment is made here. Verify the related sources before publishing.`].filter(Boolean).join("\n");
 return{meta,claim:effectiveClaim,claimMatch:m.score,matchedTerms:m.matched,divisions,timeliness,relatedCounts,sourceClass,independence,archivedUrl,earliestLocated:archivedUrl?"Earliest archive capture located; original publication may predate it.":"Not located. Reverse-search media and search exact claim phrases for earliest located post.",corroborating:relatedSources.filter(r=>r.relation==="supports").map(r=>r.url),conflicting:relatedSources.filter(r=>r.relation==="contradicts").map(r=>r.url),authenticity,conflicts,verdict,receipt,blocked,relatedSources,missingNextChecks,attempts};
}
const UA="Mozilla/5.0 (compatible; CultureCreditCheck/1.0; +https://culturecreditcheck.org/check)";
async function fetchText(url:string,attempts:string[],label:string){try{const r=await fetch(url,{redirect:"follow",cache:"no-store",headers:{Accept:"text/html,application/json","Accept-Language":"en-US,en;q=0.9","Cache-Control":"no-cache", "User-Agent":UA}});attempts.push(`${label}: ${r.status}`);return{ok:r.ok,status:r.status,url:r.url||url,text:await r.text()};}catch(e){attempts.push(`${label}: failed`);return{ok:false,status:0,url,text:""};}}
function guard(url:URL){if(!/^https?:$/.test(url.protocol))throw new Error("Paste a full public http or https link.");if(/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])/.test(url.hostname))throw new Error("That link points to a private address, so we won't fetch it.");}
/** Related sources from official APIs only: legitimate news archive leads,
 * scholarly (check the venue) and scholarly indexes, primary and official records, and
 * open catalogs. No scraping, no SEO or AI content farms, and no social
 * posts presented as answers. */
export async function fetchRelatedSources(claim:string,attempts:string[]=[]):Promise<RelatedSource[]>{
 // Related sources from official APIs only. No scraping, and a social post
 // stays a lead. Direct support needs names, numbers, or dates to match, so
 // generic topic overlap lands as context.
 const related:RelatedSource[]=[];
 const effectiveClaim=claim;
 const signals=extractClaimSignals(effectiveClaim);
 const divisions=detectDivisions(effectiveClaim);
 const queries=buildRelatedQueries(effectiveClaim);
 const plainQuery=[...signals.entities.filter(e=>!["associated press","reuters","bbc"].includes(e.toLowerCase())),...signals.keyTerms.slice(0,6),...signals.numbers,...signals.years].join(" ");
 const parseJson=(text:string)=>{try{return JSON.parse(text);}catch{return null;}};
 const jobs:Promise<RelatedSource[]>[]=[];
 if(queries.length){
  for(const query of queries.slice(0,5))jobs.push(fetchText(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&srlimit=10`,attempts,"Wikipedia search").then(r=>r.ok?relatedFromWikipediaHits(parseJson(r.text)?.query?.search||[],effectiveClaim):[]));
  const wikidataTerms:string[]=[];
  for(const entity of signals.entities){
   if(["associated press","reuters","bbc","new york times","washington post","the guardian"].includes(entity.toLowerCase()))continue;
   const tokens=entity.split(/\s+/);
   if(tokens.length<=2)wikidataTerms.push(entity);
   else{wikidataTerms.push(tokens.slice(0,2).join(" "));const rest=tokens.slice(2).join(" ");if(rest)wikidataTerms.push(rest);}
  }
  for(const term of [...new Set(wikidataTerms)].slice(0,3))jobs.push(fetchText(`https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(term)}&language=en&format=json&limit=5`,attempts,"Wikidata search").then(r=>r.ok?relatedFromWikidataHits(parseJson(r.text)?.search||[],effectiveClaim):[]));
  const scholarly=plainQuery.length>2;
  if(scholarly&&plainQuery){
   jobs.push(fetchText(`https://api.openalex.org/works?search=${encodeURIComponent(plainQuery)}&per-page=5&select=id,doi,display_name,publication_year,primary_location,abstract_inverted_index`,attempts,"OpenAlex search").then(r=>r.ok?relatedFromOpenAlexWorks(parseJson(r.text),effectiveClaim):[]));
   jobs.push(fetchText(`https://api.crossref.org/works?query.bibliographic=${encodeURIComponent(plainQuery)}&rows=5&select=DOI,title,container-title,published,published-print,published-online,URL,abstract,type`,attempts,"Crossref search").then(r=>r.ok?relatedFromCrossrefWorks(parseJson(r.text),effectiveClaim):[]));
  }
  if((divisions.some(d=>d.division==="Crime and courts")||/\b(court|lawsuit|judge|jury|verdict|indicted)\b/i.test(effectiveClaim))&&plainQuery){
   jobs.push(fetchText(`https://www.courtlistener.com/api/rest/v4/search/?q=${encodeURIComponent(plainQuery)}&type=o`,attempts,"CourtListener search").then(r=>r.ok?relatedFromCourtListener(parseJson(r.text),effectiveClaim).slice(0,3):[]));
  }
  if(divisions.some(d=>d.division==="Politics and government")&&/\b(executive order|regulation|federal agency|agency rule|federal register|rule)\b/i.test(effectiveClaim)&&plainQuery){
   jobs.push(fetchText(`https://www.federalregister.gov/api/v1/documents.json?conditions%5Bterm%5D=${encodeURIComponent(plainQuery)}&per_page=3&order=newest`,attempts,"Federal Register search").then(r=>r.ok?relatedFromFederalRegister(parseJson(r.text),effectiveClaim):[]));
  }
 }
 if(plainQuery){
  jobs.push(fetchText(`https://openlibrary.org/search.json?q=${encodeURIComponent(plainQuery)}&limit=5&fields=title,author_name,first_publish_year,key`,attempts,"Open Library search").then(r=>{if(!r.ok)return[];const j=parseJson(r.text);return (j?.docs||[]).map((d:any)=>({title:String(d.title||""),url:`https://openlibrary.org${d.key||""}`,publisher:"Open Library",sourceClass:"Open catalog metadata",date:String(d.first_publish_year||""),relation:"context" as Relation,note:`Catalog record${d.author_name?.length?` by ${d.author_name.join(", ")}`:""}. Check the edition and its cited references before citing a credit.`})).filter((x:RelatedSource)=>x.title);}));
  jobs.push(fetchText(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(plainQuery)}&fl[]=title&fl[]=date&fl[]=identifier&rows=5&output=json`,attempts,"Internet Archive search").then(r=>{if(!r.ok)return[];const j=parseJson(r.text);return (j?.response?.docs||[]).map((d:any)=>({title:String(d.title||""),url:`https://archive.org/details/${d.identifier||""}`,publisher:"Internet Archive",sourceClass:"Archive copy",date:String(d.date||"").slice(0,10),relation:"context" as Relation,note:"Archive item. Check the original publication date and provenance, not just the upload date."})).filter((x:RelatedSource)=>x.title);}));
  jobs.push(fetchText(`https://musicbrainz.org/ws/2/artist/?query=${encodeURIComponent(plainQuery)}&fmt=json&limit=5`,attempts,"MusicBrainz search").then(r=>{if(!r.ok)return[];const j=parseJson(r.text);return (j?.artists||[]).map((a:any)=>({title:String(a.name||""),url:`https://musicbrainz.org/artist/${a.id||""}`,publisher:"MusicBrainz",sourceClass:"Open catalog metadata",date:"",relation:"context" as Relation,note:`${a.disambiguation?`${a.disambiguation}. `:""}Open catalog entry. Check its cited references against official credits or liner notes before citing.`})).filter((x:RelatedSource)=>x.title);}));
 }
 if(jobs.length)related.push(...(await Promise.all(jobs)).flat());
 const healthText=claim;
 if(isHealthClaim(healthText)){
  const diseaseText=claim.toLowerCase(); const disease=[...new Set(diseaseText.match(/middle east respiratory syndrome|\bmers\b|covid(?:-19)?|sars-cov-2|ebola|measles|influenza|mpox|dengue/g)||[])]; const hq=[...new Set([...disease,...terms(claim)])].slice(0,5).join(" ");
  const pm=await fetchText(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${encodeURIComponent(hq)}&retmax=5&retmode=json&sort=pub_date`,attempts,"PubMed search");
  if(pm.ok){try{const ids=JSON.parse(pm.text)?.esearchresult?.idlist||[];if(ids.length){const sum=await fetchText(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=${ids.join(",")}&retmode=json`,attempts,"PubMed summaries");if(sum.ok){const result=JSON.parse(sum.text)?.result||{};for(const id of ids){const item=result[id];if(item)related.unshift({title:item.title||`PubMed ${id}`,url:`https://pubmed.ncbi.nlm.nih.gov/${id}/`,publisher:item.fulljournalname||"PubMed",sourceClass:"Scholarly (check the venue) study index, check study type and retractions",date:item.epubdate||item.pubdate||"",relation:"context",note:`${(item.pubtype||[]).join(", ")}. Check study design, sample, date, corrections, and whether it's been retracted before citing.`});}}}}catch{}}
  for(const [name,base] of [["CDC","https://search.cdc.gov/search/?query="],["World Health Organization","https://www.who.int/home/search?indexCatalogue=genericsearchindex1&searchQuery="],["FDA","https://www.fda.gov/search?s="],["NIH","https://search.nih.gov/search?affiliate=nih&query="]] as const)related.push({title:`${name} search for this claim`,url:base+encodeURIComponent(hq),publisher:name,sourceClass:"Public health agency",date:"Current guidance",relation:"context",note:"Current guidance search. Agency guidance changes with evidence, so open the newest dated guidance and note plainly where evidence is unsettled."});
 }
 return related;
}
export async function resolveSourceLink(rawUrl:string,claim:string):Promise<SourceCheck>{
 let url:URL;try{url=new URL(rawUrl.trim());}catch{throw new Error("Paste a full public http or https link.");}guard(url);
 const domain=url.hostname.replace(/^www\./,"");const platform=platformOf(domain);const attempts:string[]=[];
 let archivedUrl="";
 const cdx=await fetchText(`https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(url.href)}&output=json&limit=1&from=1996&filter=statuscode:200`,attempts,"archive lookup");
 if(cdx.ok){try{const rows=JSON.parse(cdx.text);if(rows?.[1])archivedUrl=`https://web.archive.org/web/${rows[1][1]||""}/${rows[1][2]||""}`;}catch{}}
 const oembed:Record<string,string>={YouTube:`https://www.youtube.com/oembed?url=${encodeURIComponent(url.href)}&format=json`,TikTok:`https://www.tiktok.com/oembed?url=${encodeURIComponent(url.href)}`,Reddit:`https://www.reddit.com/oembed?url=${encodeURIComponent(url.href)}`,X:`https://publish.twitter.com/oembed?url=${encodeURIComponent(url.href)}`};
 let meta:SourceMetadata|null=null;
 if(platform&&oembed[platform]){const r=await fetchText(oembed[platform]!,attempts,`${platform} oEmbed`);if(r.ok){try{const j=JSON.parse(r.text);meta={url:url.href,finalUrl:canonicalOf(url.href),domain,publisher:j.provider_name||platform,title:j.title||"",author:j.author_name||"",date:"",description:j.title||"",image:j.thumbnail_url||"",canonical:canonicalOf(url.href),aiLabel:false,platform,account:accountOf(url)||j.author_name||""};}catch{}}}
 if(!meta){
  // Threads/Instagram share links resolve only on the canonical host with a plain agent; try both hosts.
  const candidates=[url.href];
  if(platform==="Threads")candidates.push(url.href.replace("threads.com","threads.net"),url.href.replace("threads.net","threads.com"));
  for(const candidate of [...new Set(candidates)]){
   const r=await fetchText(candidate,attempts,`${platform||domain} page`);
   if(r.ok&&r.text){const parsed=parseMetadata(r.text,url.href,r.url);if(parsed.description||parsed.title&&parsed.title!=="Threads"){meta=parsed;break;}meta=meta||parsed;}
  }
 }
 if(!meta)meta={url:url.href,finalUrl:canonicalOf(url.href),domain,publisher:platform||domain,title:"",author:"",date:"",description:"",image:"",canonical:canonicalOf(url.href),aiLabel:false,platform,account:accountOf(url)};
 if(!meta.account){const m=meta.description.match(/-\s*([A-Za-z0-9._]+) on (?:January|February|March|April|May|June|July|August|September|October|November|December)/);if(m)meta.account="@"+m[1];}
 if(!meta.date){const m=meta.description.match(/on ((?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4})/);if(m)meta.date=m[1]||"";}
 const blocked=!meta.description&&!meta.author&&!meta.account?`We tried ${attempts.join(", ")} and couldn't read post text, author, or date. This can be a login wall, paywall, bot check, or a removed post. We didn't scrape around it.`:"";
 const related=await fetchRelatedSources(claim.trim()||meta.description||meta.title,attempts);
 return evaluateSource(meta,claim,archivedUrl,blocked,related,attempts);
}
export async function checkSourceLink(rawUrl:string,claim:string):Promise<SourceCheck>{return resolveSourceLink(rawUrl,claim);}

export interface ClaimSearch { claim:string; divisions:DivisionMatch[]; timeliness:Timeliness; relatedSources:RelatedSource[]; relatedCounts:RelatedCounts; missingNextChecks:string[]; receipt:string; attempts:string[]; }
/** One-box journalist search for a name, work, claim, or trend. Corpus
 * results render first in the UI; this returns the citable sources behind
 * the claim, ranked validity first and recency second, with currency
 * labels, missing next checks, and a receipt. No true-or-false verdict, no
 * detector scores, and no AI answer replacing sources. */
export async function searchClaim(rawClaim:string):Promise<ClaimSearch>{
 const claim=rawClaim.trim();
 const attempts:string[]=[];
 const divisions=detectDivisions(claim);
 const timeliness=detectTimeliness(claim);
 const fetched=claim?await fetchRelatedSources(claim,attempts):[];
 const meta:SourceMetadata={url:"",finalUrl:"",domain:"",publisher:"",title:"",author:"",date:"",description:"",image:"",canonical:"",aiLabel:false,platform:"",account:""};
 const relatedSources=rankRelatedSources([...fetched,...relatedFromText(meta,claim)],isHealthClaim(claim)).slice(0,15);
 const relatedCounts=summarizeRelatedSources(relatedSources);
 const signals=extractClaimSignals(claim);
 const missingNextChecks:string[]=[];
 if(!relatedSources.some(r=>r.relation==="supports")){
  const specific=[...signals.entities,...signals.numbers,...signals.years].slice(0,6);
  missingNextChecks.push(specific.length?`Find at least one independent source that directly supports ${specific.join(", ")}. A topic match alone isn't direct support.`:"Find at least one independent source that directly supports each name, date, and number in the claim.");
 }
 for(const match of divisions.slice(0,2)){
  const guidance=DIVISION_GUIDANCE[match.division];
  missingNextChecks.push(`${match.division} check: start with ${guidance.primary}, then ${guidance.expert}, then ${guidance.reputable}. ${guidance.check}`);
 }
 if(timeliness==="Current events")missingNextChecks.push("Current-events check: compare timestamps across reputable outlets and look for updates or corrections before publishing.");
 if(isHealthClaim(claim))missingNextChecks.push("Health claim: newest valid guidance and studies are listed first. Check for superseded guidance, corrections, and retractions before citing.");
 missingNextChecks.push("Search exact phrases from the claim for the earliest located version and any corrections. A social post is a lead to verify, never an answer.");
 const receipt=[`Culture Credit Check search receipt`,`Searched: ${claim}`,divisions.length?`News division: ${divisions.map(d=>d.division).join("; also ")}`:"News division: not detected yet, so we didn't guess a division.",`Timeliness: ${timeliness}. Sources are ranked validity first, recency second: primary or official records, scholarly research, check the venue, legitimate news, then open catalogs. No SEO or AI content farms, and no social posts as answers.`,`Related-source counts: ${formatRelatedCounts(relatedCounts)}`,relatedSources.length?`Sources you can cite or verify with:\n${relatedSources.map((r,i)=>`${i+1}. [${r.date||"Date not found"} · ${r.currency} · ${TIER_LABEL[r.tier!]}] [${r.relation}] ${r.title}, ${r.publisher}, ${r.sourceClass}. ${r.url} ${r.note}`).join("\n")}`:"Sources you can cite or verify with: none located yet.",`Missing next checks:\n${missingNextChecks.map(c=>`- ${c}`).join("\n")}`,`No true or false judgment is made here. Verify the sources before publishing.`].join("\n");
 return{claim,divisions,timeliness,relatedSources,relatedCounts,missingNextChecks,receipt,attempts};
}
