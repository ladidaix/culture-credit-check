import { writeFile, mkdir, readFile } from "node:fs/promises";
import { readCorpus, writeCorpus } from "./corpus-io.mjs";
/**
 * Corpus ingestion. License-checked sources only:
 * - Wikidata structured data (CC0): category discovery on full runs, and
 *   SPARQL selection (Africa depth, fashion/beauty/internet depth, and the
 *   news-division lanes) on every run. Every credit claim itself is a
 *   Wikidata statement, cited per claim to the entity page.
 * - MusicBrainz core data (CC0; supplementary annotations excluded).
 * - Open Library public catalog metadata, linked per work.
 * - Full runs only: BnF / DNB / National Diet Library public bibliographic
 *   metadata via their official SRU/OpenSearch APIs, linked per record.
 * - Crossref bibliographic metadata for philosophy, religion, theology,
 *   and astrology-history scholarship: title, authors, year, container,
 *   and DOI link only. No abstracts or full text are stored.
 * - arXiv bibliographic metadata via the official export.arxiv.org API:
 *   title, authors, primary category, and abstract-page link only. No
 *   abstracts, PDFs, or full text are stored.
 * - Retraction Watch via Crossref public CSV: stated reason verbatim,
 *   a retraction is not by itself a finding of fraud.
 * - Product recalls via CPSC, openFDA, and NHTSA public APIs: date,
 *   lot or model scope, and status; brand alone is never enough.
 * - Met Open Access (CC0 dataset, no key, under 80 requests a second):
 *   object title, constituent maker and role, object page. Attribution
 *   wording such as attributed to, workshop of, circle of, follower of,
 *   and manner of is preserved in role and reference, never flattened.
 * - ClinicalTrials.gov API v2: trial title, start year, lead sponsor,
 *   and overall officials with stated role. Principal investigator
 *   credit names the trial lead on file, not proof a treatment works.
 * - NASA NTRS OpenAPI: public citation title, authors, year, and
 *   citation page, with NASA STI attribution in the reference.
 * - Smithsonian Open Access and Congress.gov need api.data.gov keys;
 *   they run only when SMITHSONIAN_API_KEY or CONGRESS_API_KEY is set
 *   in the environment. No key is stored in the repo.
 * No IMDb or TMDB data or identifiers. No scraping: official APIs only,
 * rate-limited, with an identifying User-Agent.
 *
 * Modes:
 *   node scripts/ingest.mjs                 full rebuild
 *   SUPPLEMENT=1 node scripts/ingest.mjs    seed from the existing corpus,
 *     then add only the SPARQL depth/division queries, African MusicBrainz
 *     artists, and African Open Library subjects. Existing records keep
 *     their ids; re-added claims dedupe and can only fill in a missing
 *     region/country, never overwrite one.
 */
const TODAY = new Date().toISOString().slice(0,10);
const UA = "CultureCreditCheck/1.0 (https://culturecreditcheck.org)";
const sleep = ms => new Promise(r=>setTimeout(r,ms));
const rateLimitedHosts=new Set();
async function get(url, accept="application/json") {
  const host=new URL(url).hostname;
  if(rateLimitedHosts.has(host)) throw new Error("rate limited earlier, not retrying "+host);
  let last;
  for(let i=0;i<2;i++){ try{ const r=await fetch(url,{headers:{"User-Agent":UA,Accept:accept},signal:AbortSignal.timeout(Number(process.env.FETCH_TIMEOUT_MS||60000))}); if(r.ok) return accept.includes("json")?r.json():r.text(); last=new Error("HTTP "+r.status); if(r.status===429){rateLimitedHosts.add(host);throw new Error("HTTP 429 rate limit, stopping requests to "+host);} if(r.status===503) await sleep(4000*(i+1)); }catch(e){ if(String(e.message).includes("429"))throw e; last=e; await sleep(1500*(i+1)); } }
  throw new Error("fetch failed "+url+" ("+(last?.message||"unknown")+")");
}
const slug=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70)||"record";
const records=new Map();
const SUPPLEMENT=process.env.SUPPLEMENT==="1"||process.env.MERGE_ONLY==="1";
const SCALE=process.env.SCALE==="1";
/** Compact corpus encoding: dictionary-coded source labels/references and
 * shortened source URLs, so a much larger corpus stays shippable as one lazy
 * chunk. Decoding restores the exact record shape; no claim changes. */
function decodeCorpus(raw){
 if(Array.isArray(raw))return raw;
 const expandUrl=u=>u.startsWith("wQ") || u.startsWith("wL")?`https://www.wikidata.org/wiki/${u.slice(1)}`:u.startsWith("o/")?`https://openlibrary.org${u.slice(1)}`:u.startsWith("m")&&u.length>20?`https://musicbrainz.org/recording/${u.slice(1)}`:u;
 return raw.records.map(([id,lane,type,title,artist,year,region,country,language,credits])=>({id,lane,type,title,artist,year,region,country,language,kind:"control",notes:[],credits:credits.map(([role,maker,label,reference,url,accessed],i)=>({id:`${id}-${i+1}`,role,confidence:"sourced",maker,source:{label:raw.labels[label],reference:raw.refs[reference],url:expandUrl(url),sourceClass:"open-catalog",accessed}}))}));
}
function encodeCorpus(list){
 const labels=[],refs=[],labelId=new Map(),refId=new Map();
 const code=(arr,map,v)=>{if(!map.has(v)){map.set(v,arr.length);arr.push(v);}return map.get(v);};
 const shrinkUrl=u=>u.replace("https://www.wikidata.org/wiki/","w").replace("https://openlibrary.org","o").replace("https://musicbrainz.org/recording/","m");
 return {format:"compact-v1",labels,refs,records:list.map(r=>[r.id,r.lane,r.type,r.title,r.artist,r.year,r.region,r.country||"",r.language||"",r.credits.map(c=>[c.role,c.maker,code(labels,labelId,c.source.label),code(refs,refId,c.source.reference),shrinkUrl(c.source.url),c.source.accessed])])};
}

/** Twenty-five sector migration, Dec 29, 2026. Record ids never change,
 * so record URLs stay stable; only the sector moves. Local and
 * international are geographic hubs, not sectors. Science and health
 * splits by type. Existing art, comics, games, journalism, food,
 * housing, labor, and travel types move to their new sectors. */
function migrateLane(lane,type,sourceLabel=""){
 if(lane==="science-health")return type==="Hospital"?"health-medicine":"science-space";
 if(lane==="world")return "politics-government";
 if(lane==="local-community"){
  if(["Journalist","Newspaper","Magazine","Radio station"].includes(type))return "journalism-media-advertising";
  if(["Architect","Building","Bridge"].includes(type))return "housing-cities";
  if(type==="Museum")return "art-design-architecture";
  if(type==="Library")return "education";
  if(type==="Chef")return "food-agriculture";
  return "journalism-media-advertising";
 }
 if(lane==="books"){
  if(["Painting","Painter","Sculpture"].includes(type))return "art-design-architecture";
  if(["Comic","Manga"].includes(type))return "comics-graphic-storytelling";
  if(type==="Play")return "theater-dance";
 }
 if(lane==="internet-culture"){
  if(type.startsWith("Video game")||type==="Alternate reality game")return "games";
  if(type==="Photographer")return "art-design-architecture";
  if(type==="Webcomic")return "comics-graphic-storytelling";
 }
 if(lane==="music"&&type==="Opera")return "theater-dance";
 if(lane==="business-economy"){
  if(type==="Labor union")return "labor-work";
  if(type==="Airline")return "travel-hospitality";
  if(type==="Product recall"&&/food/i.test(sourceLabel))return "food-agriculture";
  if(type==="Product recall"&&/drug|device/i.test(sourceLabel))return "health-medicine";
 }
 if(lane==="technology-ai"&&type==="Video game developer")return "games";
 return lane;
}
const MERGE_ONLY=process.env.MERGE_ONLY==="1";
/** One claim per lane, source page, role, and maker. Without this, an item
 * with two publication dates (or selected by two queries) lands as two
 * records differing only by year, duplicating every credit. */
const creditIndex=new Map();
if(SUPPLEMENT){try{const existing=decodeCorpus(await readCorpus());for(const r of existing){r.lane=migrateLane(r.lane,r.type,r.credits[0]?.source?.label||"");r.credits=r.credits.map(c=>({...c,_key:`${c.role}|${c.maker}|${c.source?.url}`}));records.set(r.id,r);for(const c of r.credits)creditIndex.set(`${r.lane}|${c.source?.url}|${c.role}|${c.maker}`,r);}console.log("Seeded existing",existing.length);}catch(e){console.error("seed failed",e.message);process.exit(1)}}
function add({lane,type,title,artist,year,region="Global / not stated",country="",language="",role,maker,sourceLabel,sourceUrl,sourceClass="open-catalog",reference}) {
  lane=migrateLane(lane,type,sourceLabel);
  if(!title||!maker||!sourceUrl?.startsWith("https://")) return;
  const seen=creditIndex.get(`${lane}|${sourceUrl}|${role}|${maker}`);
  if(seen){if(seen.region.startsWith("Global")&&region&&!region.startsWith("Global"))seen.region=region;if(!seen.country&&country)seen.country=country;return;}
  const id=`${lane}-${slug(title)}-${slug(artist||maker)}-${year||"nd"}`;
  let rec=records.get(id);
  if(!rec){rec={id,lane,type,title,artist:artist||maker,year:year||0,region,country,language,kind:"control",credits:[],notes:[]};records.set(id,rec);}
  if(rec.region.startsWith("Global")&&region&&!region.startsWith("Global"))rec.region=region;
  if(!rec.country&&country)rec.country=country;
  if(!rec.language&&language)rec.language=language;
  const key=`${role}|${maker}|${sourceUrl}`;
  if(rec.credits.some(c=>c._key===key))return;
  rec.credits.push({_key:key,id:`${id}-${rec.credits.length+1}`,role,confidence:"sourced",maker,source:{label:sourceLabel,reference:reference||`${role} credit`,url:sourceUrl,sourceClass,accessed:TODAY}});
  creditIndex.set(`${lane}|${sourceUrl}|${role}|${maker}`,rec);
}

const ROLE_PROPS={P57:"Director",P58:"Screenwriter",P161:"Cast member",P162:"Producer",P170:"Creator",P50:"Author",P655:"Translator",P110:"Illustrator",P98:"Editor",P175:"Performer",P86:"Composer",P676:"Lyricist",P112:"Founder",P287:"Designer",P178:"Developer",P61:"Discoverer or inventor",P84:"Architect",P371:"Presenter",P488:"Chairperson",P1037:"Director or manager",P5769:"Editor-in-chief",P1594:"Judge",P991:"Elected candidate",P1891:"Signatory",P1346:"Winner",P169:"Chief executive officer",P137:"Operator"};
const AFRICA=["Algeria","Angola","Benin","Botswana","Burkina Faso","Burundi","Cabo Verde","Cameroon","Central African Republic","Chad","Comoros","Republic of the Congo","Democratic Republic of the Congo","Djibouti","Egypt","Equatorial Guinea","Eritrea","Eswatini","Ethiopia","Gabon","Gambia","Ghana","Guinea","Guinea-Bissau","Ivory Coast","Kenya","Lesotho","Liberia","Libya","Madagascar","Malawi","Mali","Mauritania","Mauritius","Morocco","Mozambique","Namibia","Niger","Nigeria","Rwanda","São Tomé and Príncipe","Senegal","Seychelles","Sierra Leone","Somalia","South Africa","South Sudan","Sudan","Tanzania","Togo","Tunisia","Uganda","Zambia","Zimbabwe"];
const REGION_BY_COUNTRY={France:"Europe",Germany:"Europe","United Kingdom":"Europe",Italy:"Europe",Spain:"Europe",Netherlands:"Europe",Sweden:"Europe",Denmark:"Europe",Norway:"Europe",Finland:"Europe",Poland:"Europe",Portugal:"Europe",Greece:"Europe",Ireland:"Europe",Belgium:"Europe",Switzerland:"Europe",Austria:"Europe","Czech Republic":"Europe",Hungary:"Europe",Romania:"Europe",Ukraine:"Europe",Russia:"Europe",Japan:"Asia","South Korea":"Asia",China:"Asia",India:"Asia",Thailand:"Asia",Indonesia:"Asia",Philippines:"Asia",Vietnam:"Asia",Iran:"Asia",Turkey:"Asia",Pakistan:"Asia",Bangladesh:"Asia","Sri Lanka":"Asia",Nepal:"Asia",Malaysia:"Asia",Singapore:"Asia",Taiwan:"Asia","Hong Kong":"Asia",Israel:"Asia",Lebanon:"Asia",Jordan:"Asia",Iraq:"Asia","Saudi Arabia":"Asia","United Arab Emirates":"Asia",Qatar:"Asia",Kuwait:"Asia",Myanmar:"Asia",Cambodia:"Asia","United States":"North America",Canada:"North America",Mexico:"North America",Cuba:"North America",Jamaica:"North America",Haiti:"North America","Dominican Republic":"North America","Puerto Rico":"North America","Trinidad and Tobago":"North America",Guatemala:"North America",Panama:"North America","Costa Rica":"North America",Brazil:"South America",Argentina:"South America",Chile:"South America",Colombia:"South America",Peru:"South America",Venezuela:"South America",Ecuador:"South America",Bolivia:"South America",Uruguay:"South America",Paraguay:"South America",Australia:"Oceania","New Zealand":"Oceania","Papua New Guinea":"Oceania",Fiji:"Oceania","People's Republic of China":"Asia","Kingdom of the Netherlands":"Europe","Soviet Union":"Europe","Russian Empire":"Europe","Kingdom of Egypt":"Africa",Georgia:"Asia","German Reich":"Europe",Estonia:"Europe","Kingdom of Prussia":"Europe",Bulgaria:"Europe",Azerbaijan:"Asia","Kingdom of Denmark":"Europe","Republic of Ireland":"Europe","Weimar Republic":"Europe","Tang dynasty":"Asia",Croatia:"Europe","United Kingdom of Great Britain and Ireland":"Europe","Nazi Germany":"Europe",Czechoslovakia:"Europe",Lithuania:"Europe","East Germany":"Europe","West Germany":"Europe",Serbia:"Europe","Ottoman Empire":"Asia",Belarus:"Europe",Slovakia:"Europe",Slovenia:"Europe","Holy Roman Empire":"Europe",Iceland:"Europe",Armenia:"Asia",Palestine:"Asia",Yugoslavia:"Europe",Luxembourg:"Europe","Kingdom of Italy":"Europe","Ancient Rome":"Europe","Bosnia and Herzegovina":"Europe",Latvia:"Europe",Albania:"Europe",Nicaragua:"North America","Kingdom of France":"Europe","Mandatory Palestine":"Asia","Qing dynasty":"Asia","Confederate States of America":"North America",Moldova:"Europe","Kingdom of Great Britain":"Europe",Syria:"Asia","Austria–Hungary":"Europe","German Empire":"Europe",Scotland:"Europe","United Arab Republic":"Africa",Afghanistan:"Asia","British Raj":"Asia","Dutch East Indies":"Asia",Kazakhstan:"Asia","Vatican City":"Europe","Empire of Japan":"Asia",Honduras:"North America","El Salvador":"North America","Austrian Empire":"Europe",Uzbekistan:"Asia",Cyprus:"Asia",Suriname:"South America",Montenegro:"Europe",Prussia:"Europe","Kingdom of Bavaria":"Europe",England:"Europe","North Macedonia":"Europe",Malta:"Europe","Cape Verde":"Africa",Andorra:"Europe",Tajikistan:"Asia",Kyrgyzstan:"Asia",Wales:"Europe","Falkland Islands":"South America",Guyana:"South America","French Guiana":"South America",Belize:"North America",Bahamas:"North America",Barbados:"North America","Saint Lucia":"North America",Grenada:"North America","Antigua and Barbuda":"North America",Dominica:"North America","Saint Kitts and Nevis":"North America","Saint Vincent and the Grenadines":"North America",Mongolia:"Asia","North Korea":"Asia",Laos:"Asia",Bhutan:"Asia",Maldives:"Asia",Brunei:"Asia","East Timor":"Asia",Yemen:"Asia",Oman:"Asia",Bahrain:"Asia",Turkmenistan:"Asia",Samoa:"Oceania",Tonga:"Oceania",Vanuatu:"Oceania","Solomon Islands":"Oceania",Kiribati:"Oceania",Micronesia:"Oceania","Marshall Islands":"Oceania",Palau:"Oceania",Nauru:"Oceania",Tuvalu:"Oceania","New Caledonia":"Oceania","French Polynesia":"Oceania",Guam:"Oceania",Liechtenstein:"Europe",Monaco:"Europe","San Marino":"Europe",Gibraltar:"Europe","Faroe Islands":"Europe",Greenland:"North America",Bermuda:"North America","Cayman Islands":"North America",Aruba:"North America","Curaçao":"North America",...Object.fromEntries(AFRICA.map(c=>[c,"Africa"]))};
async function wikiEntities(ids,labelsOnly=false){
 const out={};const batches=[];
 for(let i=0;i<ids.length;i+=50)batches.push(ids.slice(i,i+50));
 const fetchBatch=async(batch)=>{const u=`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${batch.join("|")}&props=${labelsOnly?"labels":"labels|claims"}&languages=en|fr|de|es|ja|ko|zh|ar|pt|it|nl|hi|sw|yo|am&format=json&maxlag=5`;try{for(let attempt=0;;attempt++){const data=await get(u);if(data.error?.code!=="maxlag"||attempt>=4){if(data.error)throw new Error("Wikidata API "+data.error.code);Object.assign(out,data.entities||{});break;}await sleep(Math.min((Number(data.error.lag)||5)+2,30)*1000);}}catch(e){if(String(e.message).includes("429"))throw e;console.error("label batch skipped",e.message.slice(0,80));}};
 if(!labelsOnly){for(const batch of batches){await fetchBatch(batch);await sleep(20);}return out;}
 // Labels only: three at a time with maxlag, stopping the host on any 429.
 for(let i=0;i<batches.length;i+=3){await Promise.all(batches.slice(i,i+3).map(fetchBatch));await sleep(30);}
 return out;
}
const labelOf=e=>{if(!e?.labels)return "";for(const l of ["en","fr","de","es","ja","ko","zh","ar","pt","it","nl","hi","sw","yo","am"])if(e.labels[l])return e.labels[l].value;return Object.values(e.labels)[0]?.value||"";};
const claimIds=(e,p)=>(e?.claims?.[p]||[]).map(c=>c.mainsnak?.datavalue?.value?.id).filter(Boolean);
const claimTime=e=>{for(const p of ["P577","P571","P585","P580"]) {const v=e?.claims?.[p]?.[0]?.mainsnak?.datavalue?.value?.time;if(v)return Number(v.slice(1,5));}return 0;};

/**
 * Turn fetched Wikidata entities into sourced credits. Country/region come
 * from, in order: the selecting query's country (origin or maker
 * citizenship, as the query states), country of origin (P495), country
 * (P17), citizenship (P27, for person records), then headquarters (P159)
 * resolved to its country. A region is never guessed from a name.
 * With personRole, the entity is itself the maker and the credit is its
 * occupation statement (P106), checked against the expected occupation ids.
 */
async function ingestEntities(lane,type,entities,meta=new Map(),personRole=null){
 const makerIds=new Set(),countryIds=new Set(),hqIds=new Set();
 for(const [qid,e] of Object.entries(entities)){
  for(const p of Object.keys(ROLE_PROPS))claimIds(e,p).forEach(id=>makerIds.add(id));
  for(const p of ["P495","P17","P27"])claimIds(e,p).forEach(id=>countryIds.add(id));
  claimIds(e,"P159").forEach(id=>hqIds.add(id));
  if(meta.get(qid)?.countryQid)countryIds.add(meta.get(qid).countryQid);
 }
 const makers=await wikiEntities([...makerIds],true);
 const hqs=await wikiEntities([...hqIds]);
 for(const h of Object.values(hqs))claimIds(h,"P17").forEach(id=>countryIds.add(id));
 const countries=await wikiEntities([...countryIds],true);
 let n=0;
 for(const [qid,e] of Object.entries(entities)){const title=labelOf(e);if(!title)continue;
  const hqCountry=claimIds(hqs[claimIds(e,"P159")[0]],"P17")[0];
  const countryQid=meta.get(qid)?.countryQid||claimIds(e,"P495")[0]||claimIds(e,"P17")[0]||claimIds(e,"P27")[0]||hqCountry;
  const country=labelOf(countries[countryQid]);
  const region=meta.get(qid)?.region||REGION_BY_COUNTRY[country]||"Global / not stated";
  const sourceUrl=`https://www.wikidata.org/wiki/${qid}`;
  if(personRole){
   if(!claimIds(e,"P106").some(id=>personRole.occupations.includes(id)))continue;
   add({lane,type,title,artist:title,year:0,region,country,role:personRole.role,maker:title,sourceLabel:"Wikidata",sourceUrl,reference:`Occupation statement (P106)`});n++;
   continue;
  }
  for(const [prop,role] of Object.entries(ROLE_PROPS))for(const mid of claimIds(e,prop)){const maker=labelOf(makers[mid]);if(!maker)continue;add({lane,type,title,artist:maker,year:claimTime(e),region,country,role,maker,sourceLabel:"Wikidata",sourceUrl,reference:`${role} statement (${prop})`});n++;}
 }
 return n;
}

const CATEGORIES=[
 ["tv-film","Film",["2023 films","2024 films","Nigerian films","Ghanaian films","Kenyan films","South African films","Moroccan films","Egyptian films","Ethiopian films","Senegalese films","Cameroonian films","Algerian films","Tunisian films","Ugandan films","Tanzanian films","Angolan films","Zimbabwean films","Malian films","Burkinabé films","Ivorian films","Indian films","Japanese films","Chinese films","Thai films","Indonesian films","Filipino films","French films","German films","Spanish films","Italian films","South Korean films","Brazilian films","Mexican films","Argentine films","Australian films"]],
 ["tv-film","Television series",["2023 television series debuts","2024 television series debuts","2025 television series debuts","Nigerian television series","South African television series","Ghanaian television series","Kenyan television series","Egyptian television series","Japanese television series","South Korean television series","Chinese television series","Thai television series","British television series","German television series","French television series","Spanish television series","Indian television series","Mexican television series","Brazilian television series","Australian television series"]],
 ["books","Book",["2023 novels","2024 novels","2025 novels","Nigerian novels","Ghanaian novels","Kenyan novels","South African novels","Egyptian novels","Moroccan novels","Ethiopian novels","Senegalese novels","Zimbabwean novels","Japanese novels","Chinese novels","Korean novels","French novels","German novels","Spanish novels","Italian novels","Indian novels","Brazilian novels","Mexican novels","Argentine novels","Australian novels"]],
 ["music","Album",["2023 albums","2024 albums","2025 albums","Nigerian albums","Ghanaian albums","South African albums","Kenyan albums","Egyptian albums","Moroccan albums","Ethiopian albums","Japanese albums","Chinese albums","French albums","German albums","Spanish albums","South Korean albums","Indian albums","Brazilian albums","Mexican albums","Australian albums"]],
 ["internet-culture","Internet work",["Internet memes","Viral videos","YouTube channels","Webcomics","Podcasts","Internet phenomena","Social media influencers","Twitch streamers","Video game YouTubers","African YouTubers","Nigerian YouTubers","South African YouTubers","Ghanaian YouTubers","Kenyan YouTubers","Asian YouTubers","European YouTubers","Latin American YouTubers","Web series","Internet celebrities","Bloggers","Podcasters","Online streamers"]],
 ["fashion","Fashion house or brand",["Fashion houses","Clothing brands","Fashion brands","Luxury brands","French fashion houses","Italian fashion houses","Japanese fashion brands","African fashion designers","Nigerian fashion designers","South African fashion designers","Ghanaian fashion designers","Kenyan fashion designers","Fashion designers","Shoe brands","Jewellery brands","Watch brands","Textile designers","Costume designers","Jewellery designers","Shoe designers"]],
 ["beauty","Beauty brand or house",["Cosmetics brands","Perfume houses","Beauty brands","Skin care brands","French cosmetics brands","Japanese cosmetics brands","South Korean cosmetics brands","African cosmetics brands","Nigerian cosmetics brands","South African cosmetics brands","Hair care brands","Fragrances","Make-up brands","Make-up artists","Hairdressers","Perfumers","Cosmetologists"]],
];
if(!SUPPLEMENT) for(const [lane,type,cats] of CATEGORIES){
 const pageIds=new Set();
 for(const cat of cats){try{const u=`https://en.wikipedia.org/w/api.php?action=query&list=categorymembers&cmtitle=${encodeURIComponent("Category:"+cat)}&cmtype=page&cmlimit=500&format=json`;const data=await get(u);for(const m of data.query?.categorymembers||[])pageIds.add(m.pageid);console.log("Category",cat,data.query?.categorymembers?.length||0);}catch(e){console.error("Category failed",cat,e.message)}await sleep(60);}
 const qids=[];const ids=[...pageIds];
 for(let i=0;i<ids.length;i+=50){try{const data=await get(`https://en.wikipedia.org/w/api.php?action=query&pageids=${ids.slice(i,i+50).join("|")}&prop=pageprops&ppprop=wikibase_item&format=json`);for(const pg of Object.values(data.query?.pages||{}))if(pg.pageprops?.wikibase_item)qids.push(pg.pageprops.wikibase_item);}catch(e){console.error("pageprops failed",e.message)}await sleep(60);}
 const entities=await wikiEntities([...new Set(qids)]);
 console.log(lane,type,"credits",await ingestEntities(lane,type,entities));
}

/**
 * SPARQL selection over Wikidata (CC0). Each query selects items that are
 * guaranteed at least one role statement; the credit itself is then read
 * from the entity's statements above. ?country, when selected, is the
 * work's country of origin or the maker's citizenship, per query, and is
 * what sets region. Caps keep the shipped JSON from bloating; ordering by
 * item id is deterministic across runs.
 */
const SPARQL_PREFIX="PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wdt: <http://www.wikidata.org/prop/direct/> ";
async function sparqlItems(where,limit){
 const q=`${SPARQL_PREFIX}SELECT DISTINCT ?item ?country WHERE { ${where} } ORDER BY ?item LIMIT ${limit} OFFSET ${Number(process.env.SCALE_OFFSET||0)}`;
 const data=await get("https://query.wikidata.org/sparql?format=json&query="+encodeURIComponent(q),"application/sparql-results+json");
 const meta=new Map();
 for(const b of data.results?.bindings||[]){
  const qid=b.item.value.split("/").pop();
  if(!meta.has(qid))meta.set(qid,{countryQid:b.country?.value.split("/").pop()});
 }
 return meta;
}
const africaOrigin=instance=>`?item wdt:P31 wd:${instance}; wdt:P495 ?country. ?country wdt:P30 wd:Q15.`;
const makerCitizenAfrica=(instance,prop)=>`?item wdt:P31 wd:${instance}; wdt:${prop} ?maker. ?maker wdt:P27 ?country. ?country wdt:P30 wd:Q15.`;
const founderCitizenAfrica=industries=>`?item wdt:P112 ?maker; wdt:P452 ?industry. VALUES ?industry { ${industries.map(i=>"wd:"+i).join(" ")} } ?maker wdt:P27 ?country. ?country wdt:P30 wd:Q15.`;
const industryFounder=industries=>`?item wdt:P112 ?maker; wdt:P452 ?industry. VALUES ?industry { ${industries.map(i=>"wd:"+i).join(" ")} } OPTIONAL { ?item wdt:P17 ?country. }`;
const instanceRole=(instance,props)=>`?item wdt:P31 wd:${instance}; ${props.map(p=>`wdt:${p}`).join("|")} ?maker. OPTIONAL { ?item wdt:P17 ?country. } OPTIONAL { ?item wdt:P495 ?country. }`;
const personWhere=(occupations,africa)=>`?item wdt:P106 ?occupation. VALUES ?occupation { ${occupations.map(o=>"wd:"+o).join(" ")} } ${africa?"?item wdt:P27 ?country. ?country wdt:P30 wd:Q15.":"OPTIONAL { ?item wdt:P27 ?country. }"}`;
const OCC={
 fashionDesigner:["Q3501317"], fashionCraft:["Q18611810","Q2519376","Q67175841","Q1323191"],
 beauty:["Q935666","Q55187","Q579021","Q2752318","Q11325221","Q107198"],
 internet:["Q17125263","Q57414145","Q50279140","Q8246794","Q15077007","Q2906862","Q2045208"],
 athlete:["Q2066131"], diplomat:["Q193391"],
 // Climate/environment occupations, verified by label Dec 26, 2026:
 // environmentalist, conservationist, ecologist, climatologist, climate
 // activist, environmental scientist, environmental journalist.
 environmentalist:["Q3578589"], conservationist:["Q16060693"],
 ecologist:["Q15839134"], climatologist:["Q1113838"],
 climateActivist:["Q61048378"], environmentalScientist:["Q16529590"],
 environmentalJournalist:["Q107235593"],
 // Crime/courts occupations, verified by label Dec 26, 2026: judge,
 // lawyer, prosecutor, jurist, chief justice.
 judge:["Q16533"], lawyer:["Q40348"], prosecutor:["Q600751"],
 jurist:["Q185351"], chiefJustice:["Q3188089"],
 // Politics/government occupations, verified by label Dec 27, 2026:
 // politician, political scientist.
 politician:["Q82955"], politicalScientist:["Q1238570"],
 // Business/economy occupations, verified by label Dec 27, 2026:
 // economist, entrepreneur, businessperson, chief executive officer,
 // banker, investor.
 economist:["Q188094"], entrepreneur:["Q131524"],
 businessperson:["Q43845"], chiefExecutive:["Q484876"],
 banker:["Q806798"], investor:["Q557880"],
 // Beauty/fashion depth occupations, verified by label Dec 27, 2026:
 // aesthetician, visagiste, model, fashion model, tailor, seamster,
 // hatter, cobbler, jeweler, goldsmith, weaver, embroiderer, modiste.
 aesthetician:["Q12367504"], visagiste:["Q21653400"],
 model:["Q4610556"], fashionModel:["Q3357567"],
 tailor:["Q242468"], seamster:["Q67205775"], hatter:["Q1639239"],
 cobbler:["Q152355"], jeweler:["Q336221"], goldsmith:["Q211423"],
 weaver:["Q437512"], embroiderer:["Q1509440"], modiste:["Q18199649"],
 // Technology/AI depth occupations, verified by label Dec 27, 2026:
 // computer scientist, software engineer, programmer, software
 // developer, artificial intelligence researcher, data scientist, web
 // developer, computer engineer, electrical engineer, inventor,
 // roboticist, cryptographer.
 computerScientist:["Q82594"], softwareEngineer:["Q1709010"],
 programmer:["Q5482740"], softwareDeveloper:["Q183888"],
 aiResearcher:["Q15976092"], dataScientist:["Q29169143"],
 webDeveloper:["Q6859454"], computerEngineer:["Q10272926"],
 electricalEngineer:["Q1326886"], inventor:["Q205375"],
 roboticist:["Q3437279"], cryptographer:["Q15442776"],
 // Climate depth two occupations, verified by label Dec 28, 2026:
 // meteorologist, botanist, zoologist, marine biologist, ornithologist,
 // oceanographer, hydrologist, glaciologist, environmental engineer,
 // park ranger, forester, arborist, geologist, geophysicist, agronomist,
 // entomologist, herpetologist, ichthyologist, mycologist, animal rights
 // advocate, wildlife photographer, landscape architect.
 meteorologist:["Q2310145"], botanist:["Q2374149"], zoologist:["Q350979"],
 marineBiologist:["Q3640160"], ornithologist:["Q1225716"],
 oceanographer:["Q3546255"], hydrologist:["Q3644587"],
 glaciologist:["Q15623737"], environmentalEngineer:["Q19377727"],
 parkRanger:["Q1479935"], forester:["Q1895303"], arborist:["Q776268"],
 geologist:["Q520549"], geophysicist:["Q12094958"], agronomist:["Q1781198"],
 entomologist:["Q3055126"], herpetologist:["Q16271064"],
 ichthyologist:["Q4205432"], mycologist:["Q2487799"],
 animalRightsAdvocate:["Q11966252"], wildlifePhotographer:["Q64213888"],
 landscapeArchitect:["Q2815948"],
 // Sports depth occupations, verified by label Dec 28, 2026:
 // association football player, basketball player, baseball player,
 // tennis player, ice hockey player, American football player,
 // cricketer, rugby union player, swimmer, athletics competitor, sport
 // cyclist, boxer, golfer, gymnast, artistic gymnast, alpine skier,
 // amateur wrestler, professional wrestler, racing driver, racing
 // automobile driver, judoka, weightlifter, rower, fencer, volleyball
 // player, handball player, field hockey player, table tennis player,
 // badminton player, marathon runner, triathlete, mixed martial arts
 // fighter, figure skater, speed skater, snowboarder, surfer,
 // skateboarder, equestrian, jockey; and the sports professionals:
 // coach, association football coach, basketball coach, referee, sports
 // journalist, sports commentator, sports agent, sports executive,
 // athletic director, sports official.
 footballer:["Q937857"], basketballPlayer:["Q3665646"],
 baseballPlayer:["Q10871364"], tennisPlayer:["Q10833314"],
 iceHockeyPlayer:["Q11774891"], americanFootballPlayer:["Q19204627"],
 cricketer:["Q12299841"], rugbyUnionPlayer:["Q14089670"],
 swimmer:["Q10843402"], athleticsCompetitor:["Q11513337"],
 sportCyclist:["Q2309784"], boxer:["Q11338576"], golfer:["Q11303721"],
 gymnast:["Q16947675","Q13381572"], alpineSkier:["Q4144610"],
 wrestler:["Q12369333","Q13474373"],
 racingDriver:["Q378622","Q10349745"], judoka:["Q6665249"],
 weightlifter:["Q13381376"], rower:["Q13382576"], fencer:["Q13381863"],
 volleyballPlayer:["Q15117302"], handballPlayer:["Q12840545"],
 fieldHockeyPlayer:["Q10843263"], tableTennisPlayer:["Q13382519"],
 badmintonPlayer:["Q13141064"], marathonRunner:["Q13382460"],
 triathlete:["Q15306067"], mmaFighter:["Q11607585"],
 figureSkater:["Q13219587"], speedSkater:["Q10866633"],
 snowboarder:["Q15709642"], surfer:["Q13561328"],
 skateboarder:["Q17502714"], equestrian:["Q2730732"],
 jockey:["Q846750"],
 coach:["Q41583"], footballCoach:["Q628099"],
 basketballCoach:["Q5137571"], referee:["Q202648"],
 sportsJournalist:["Q11313148"], sportsCommentator:["Q2986228"],
 sportsAgent:["Q144662"], sportsExecutive:["Q26481809"],
 athleticDirector:["Q4813766"], sportsOfficial:["Q15986539"],
 // World depth occupations, verified by label Dec 28, 2026:
 // ambassador, consul, foreign minister, humanitarian, interpreter,
 // geographer, cartographer, explorer, linguist, human rights
 // defender. Diplomat Q193391 above is the existing world occupation.
 ambassador:["Q121998"], consul:["Q207978"],
 foreignMinister:["Q7330070"], humanitarian:["Q22336956"],
 interpreter:["Q11085831"], geographer:["Q901402"],
 cartographer:["Q1734662"], explorer:["Q11900058"],
 linguist:["Q14467526"], humanRightsDefender:["Q1476215"],
};
// [lane, type, label, where, limit, personRole?]
const SPARQL_QUERIES=[
 // Africa depth across the culture lanes
 ["tv-film","Film","Africa films (origin)",africaOrigin("Q11424"),220],
 ["tv-film","Television series","Africa TV (origin)",africaOrigin("Q5398426"),120],
 ["books","Book","Africa books (origin, authored)",`${africaOrigin("Q571")} ?item wdt:P50 ?maker.`,160],
 ["books","Book","Africa literary works (origin, authored)",`?item wdt:P495 ?country; wdt:P50 ?maker. ?country wdt:P30 wd:Q15. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. } FILTER NOT EXISTS { ?item wdt:P31 wd:Q11424. }`,220],
 ["music","Album","Africa albums (performer citizenship)",makerCitizenAfrica("Q482994","P175"),180],
 ["music","Song","Africa songs (performer citizenship)",makerCitizenAfrica("Q7366","P175"),120],
 ["fashion","Fashion designer","Africa fashion designers",personWhere(OCC.fashionDesigner,true),180,{role:"Fashion designer",occupations:OCC.fashionDesigner}],
 ["fashion","Fashion house or brand","Africa fashion brands (founder citizenship)",founderCitizenAfrica(["Q12684","Q11828862"]),100],
 ["beauty","Beauty brand or house","Africa beauty brands (founder citizenship)",founderCitizenAfrica(["Q12752882","Q1601153","Q1979901"]),80],
 ["beauty","Beauty professional","Africa beauty professionals",personWhere(OCC.beauty,true),100,{role:"Beauty professional",occupations:OCC.beauty}],
 ["internet-culture","Internet creator","Africa internet creators",personWhere(OCC.internet,true),180,{role:"Internet creator",occupations:OCC.internet}],
 ["internet-culture","Website","Africa websites (origin, founded)",`${africaOrigin("Q35127")} ?item wdt:P112 ?maker.`,80],
 ["internet-culture","Web series","Africa web series (origin)",africaOrigin("Q526877"),60],
 // Fashion / beauty / internet depth, global
 ["fashion","Fashion designer","Fashion designers",personWhere(OCC.fashionDesigner,false),180,{role:"Fashion designer",occupations:OCC.fashionDesigner}],
 ["fashion","Fashion designer","Textile, jewellery, shoe, costume designers",personWhere(OCC.fashionCraft,false),140,{role:"Designer",occupations:OCC.fashionCraft}],
 ["fashion","Fashion house or brand","Fashion and clothing brands (industry)",industryFounder(["Q12684","Q11828862"]),200],
 ["beauty","Beauty professional","Make-up artists, hairdressers, perfumers",personWhere(OCC.beauty,false),180,{role:"Beauty professional",occupations:OCC.beauty}],
 ["beauty","Beauty brand or house","Cosmetics and perfume brands (industry)",industryFounder(["Q12752882","Q1601153","Q1979901"]),180],
 ["internet-culture","Internet creator","Streamers, bloggers, podcasters, influencers",personWhere(OCC.internet,false),200,{role:"Internet creator",occupations:OCC.internet}],
 ["internet-culture","Webcomic","Webcomics (creator)",instanceRole("Q213369",["P170","P50"]),100],
 ["internet-culture","Podcast","Podcasts (creator, presenter)",instanceRole("Q20899",["P170","P371","P112"]),100],
 // News-division lanes. Culture/entertainment maps to the six culture
 // lanes above and deliberately has no query of its own.
 ["politics-government","Political party","Political parties (founder)",instanceRole("Q7278",["P112"]),140],
 ["politics-government","Government agency","Government agencies (founder, creator)",instanceRole("Q327333",["P112","P170"]),100],
 ["politics-government","Election","Elections (successful candidate)",instanceRole("Q40231",["P991"]),100],
 ["science-health","Scholarly article","Scholarly articles (author)",`?item wdt:P50 ?maker; wdt:P1433 ?journal. OPTIONAL { ?item wdt:P495 ?country. }`,160],
 ["science-health","Research institute","Research institutes (founder)",instanceRole("Q31855",["P112"]),100],
 ["science-health","Hospital","Hospitals (founder)",instanceRole("Q16917",["P112"]),80],
 ["science-health","Scientific journal","Scientific journals (founder, editor-in-chief)",instanceRole("Q5633421",["P112","P5769","P98"]),80],
 ["business-economy","Company","Companies (founder)",`?item wdt:P31 wd:Q783794; wdt:P112 ?maker. OPTIONAL { ?item wdt:P17 ?country. } FILTER NOT EXISTS { ?item wdt:P452 wd:Q12684. } FILTER NOT EXISTS { ?item wdt:P452 wd:Q12752882. }`,180],
 ["business-economy","Bank","Banks (founder)",instanceRole("Q22687",["P112"]),80],
 ["climate-environment","Environmental organization","Environmental organizations (founder)",instanceRole("Q1785733",["P112"]),120],
 ["climate-environment","Report","Climate reports (author)",`?item wdt:P31 wd:Q10870555; wdt:P921 wd:Q125928; wdt:P50 ?maker. OPTIONAL { ?item wdt:P495 ?country. }`,80],
 ["climate-environment","National park","National parks (founder, architect)",instanceRole("Q46169",["P112","P84"]),60],
 ["climate-environment","Environmental professional","Environmental professionals",personWhere([...OCC.environmentalist,...OCC.conservationist,...OCC.climatologist,...OCC.climateActivist],false),180,{role:"Environmental professional",occupations:[...OCC.environmentalist,...OCC.conservationist,...OCC.climatologist,...OCC.climateActivist]}],
 ["climate-environment","Written work","Climate written works (main subject, author)",`?item wdt:P921 wd:Q125928; wdt:P50 ?maker. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. } FILTER NOT EXISTS { ?item wdt:P31 wd:Q10870555. } OPTIONAL { ?item wdt:P495 ?country. }`,120],
 ["technology-ai","Software","Software (developer, creator)",instanceRole("Q7397",["P178","P170"]),160],
 ["technology-ai","Programming language","Programming languages (designer, developer)",instanceRole("Q9143",["P287","P178","P170"]),80],
 ["technology-ai","Website","Websites (founder, developer)",instanceRole("Q35127",["P112","P178"]),120],
 ["education","University","Universities (founder)",instanceRole("Q3918",["P112"]),140],
 ["education","School","Schools (founder)",instanceRole("Q3914",["P112"]),100],
 ["crime-courts","Legal case","Legal cases (judge)",instanceRole("Q2334719",["P1594"]),140],
 ["crime-courts","Law firm","Law firms (founder)",instanceRole("Q613142",["P112"]),100],
 ["sports","Sports team","Sports teams (founder)",`?item wdt:P31/wdt:P279* wd:Q12973014; wdt:P112 ?maker. OPTIONAL { ?item wdt:P17 ?country. }`,140],
 ["sports","Stadium","Stadiums (architect)",instanceRole("Q483110",["P84"]),80],
 ["sports","Athlete","Athletes",personWhere(OCC.athlete,false),120,{role:"Athlete",occupations:OCC.athlete}],
 ["local-community","Newspaper","Newspapers (founder, editor-in-chief)",instanceRole("Q11032",["P112","P5769","P98"]),160],
 ["local-community","Museum","Museums (founder, director)",instanceRole("Q33506",["P112","P1037"]),120],
 ["local-community","Library","Libraries (founder)",instanceRole("Q7075",["P112"]),80],
 ["local-community","Radio station","Radio stations (founder)",instanceRole("Q14350",["P112"]),80],
 ["world","International organization","International organizations (founder)",instanceRole("Q484652",["P112"]),120],
 ["world","Treaty","Treaties (signatory)",instanceRole("Q131569",["P1891"]),100],
 ["world","Diplomat","Diplomats",personWhere(OCC.diplomat,false),100,{role:"Diplomat",occupations:OCC.diplomat}],
];

// SCALE=1 (with SUPPLEMENT=1): global depth queries with large caps. The
// data ceiling is far above these caps (Wikidata alone holds about 268k
// films with a director and 302k albums with a performer, counted
// Dec 26, 2026); caps here are set by bundle size and ingest time, and
// every claim still comes from an entity statement cited per claim.
if(false)SPARQL_QUERIES.push(
 ["tv-film","Film","Scale films (director)",instanceRole("Q11424",["P57"]),3000],
 ["tv-film","Television series","Scale TV series (creator, director)",instanceRole("Q5398426",["P170","P57"]),1500],
 ["music","Album","Scale albums (performer)",instanceRole("Q482994",["P175"]),4000],
 ["music","Song","Scale songs (performer, composer)",instanceRole("Q7366",["P175","P86"]),1500],
 ["books","Book","Scale literary works (author)",`?item wdt:P31 wd:Q7725634; wdt:P50 ?maker. OPTIONAL { ?item wdt:P495 ?country. }`,2000],
 ["science-health","Scholarly article","Scale scholarly articles (author)",`?item wdt:P50 ?maker; wdt:P1433 ?journal. OPTIONAL { ?item wdt:P495 ?country. }`,2000],
 ["fashion","Fashion designer","Scale fashion designers",personWhere(OCC.fashionDesigner,false),1000,{role:"Fashion designer",occupations:OCC.fashionDesigner}],
 ["fashion","Fashion house or brand","Scale fashion brands (industry)",industryFounder(["Q12684","Q11828862"]),800],
 ["beauty","Beauty professional","Scale beauty professionals",personWhere(OCC.beauty,false),800,{role:"Beauty professional",occupations:OCC.beauty}],
 ["beauty","Beauty brand or house","Scale beauty brands (industry)",industryFounder(["Q12752882","Q1601153","Q1979901"]),800],
 ["internet-culture","Internet creator","Scale internet creators",personWhere(OCC.internet,false),1000,{role:"Internet creator",occupations:OCC.internet}],
 ["internet-culture","Webcomic","Scale webcomics (creator)",instanceRole("Q213369",["P170","P50"]),600],
 ["internet-culture","Podcast","Scale podcasts (creator, presenter)",instanceRole("Q20899",["P170","P371","P112"]),600],
 ["politics-government","Political party","Scale political parties (founder)",instanceRole("Q7278",["P112"]),800],
 ["politics-government","Government agency","Scale government agencies (founder, creator)",instanceRole("Q327333",["P112","P170"]),800],
 ["politics-government","Election","Scale elections (successful candidate)",instanceRole("Q40231",["P991"]),600],
 ["science-health","Research institute","Scale research institutes (founder)",instanceRole("Q31855",["P112"]),800],
 ["science-health","Hospital","Scale hospitals (founder)",instanceRole("Q16917",["P112"]),600],
 ["science-health","Scientific journal","Scale scientific journals (founder, editor)",instanceRole("Q5633421",["P112","P5769","P98"]),600],
 ["business-economy","Company","Scale companies (founder)",`?item wdt:P31 wd:Q783794; wdt:P112 ?maker. OPTIONAL { ?item wdt:P17 ?country. }`,1500],
 ["business-economy","Bank","Scale banks (founder)",instanceRole("Q22687",["P112"]),600],
 ["climate-environment","Environmental organization","Scale environmental organizations (founder)",instanceRole("Q1785733",["P112"]),600],
 ["technology-ai","Software","Scale software (developer, creator)",instanceRole("Q7397",["P178","P170"]),1500],
 ["technology-ai","Website","Scale websites (founder, developer)",instanceRole("Q35127",["P112","P178"]),800],
 ["education","University","Scale universities (founder)",instanceRole("Q3918",["P112"]),1000],
 ["education","School","Scale schools (founder)",instanceRole("Q3914",["P112"]),800],
 ["crime-courts","Legal case","Scale legal cases (judge)",instanceRole("Q2334719",["P1594"]),1000],
 ["crime-courts","Law firm","Scale law firms (founder)",instanceRole("Q613142",["P112"]),600],
 ["sports","Sports team","Scale sports teams (founder)",`?item wdt:P31/wdt:P279* wd:Q12973014; wdt:P112 ?maker. OPTIONAL { ?item wdt:P17 ?country. }`,1000],
 ["sports","Athlete","Scale athletes",personWhere(OCC.athlete,false),800,{role:"Athlete",occupations:OCC.athlete}],
 ["local-community","Newspaper","Scale newspapers (founder, editor)",instanceRole("Q11032",["P112","P5769","P98"]),1000],
 ["local-community","Museum","Scale museums (founder, director)",instanceRole("Q33506",["P112","P1037"]),1000],
 ["local-community","Library","Scale libraries (founder)",instanceRole("Q7075",["P112"]),600],
 ["local-community","Radio station","Scale radio stations (founder)",instanceRole("Q14350",["P112"]),600],
 ["world","International organization","Scale international organizations (founder)",instanceRole("Q484652",["P112"]),600],
 ["world","Treaty","Scale treaties (signatory)",instanceRole("Q131569",["P1891"]),500],
 ["world","Diplomat","Scale diplomats",personWhere(OCC.diplomat,false),800,{role:"Diplomat",occupations:OCC.diplomat}],
);
const ONLY=MERGE_ONLY?["__merge_only__"]:(process.env.SUPPLEMENT_ONLY||"").split(",").map(x=>x.trim()).filter(Boolean);
for(const [lane,type,label,where,limit,personRole] of SPARQL_QUERIES){
 if(SCALE&&!label.startsWith("Scale"))continue;
 if(ONLY.length&&!ONLY.some(o=>label.toLowerCase().includes(o.toLowerCase())))continue;
 try{
  const meta=await sparqlItems(where,limit);
  const entities=await wikiEntities([...meta.keys()]);
  console.log("SPARQL",label,"items",meta.size,"credits",await ingestEntities(lane,type,entities,meta,personRole||null));
 }catch(e){console.error("SPARQL failed",label,e.message)}
 await sleep(400);
}


/**
 * SCALE credit rows: one SPARQL row per credit (item, role property, maker),
 * then labels from the SPARQL label service. Fetching full claims for tens of
 * thousands of entities is the bottleneck (a 50-entity claims batch can be
 * 16 MB), so scale mode never does it. Every credit still cites the item's
 * Wikidata page with the role property named in the reference.
 * [lane, type, label, where, roleProps, rowLimit, personRole?]
 */
const SCALE_CREDIT_QUERIES=[
 ["tv-film","Film","Scale films","?item wdt:P31 wd:Q11424.",["P57","P58","P161","P162"],70000],
 ["tv-film","Television series","Scale TV series","?item wdt:P31 wd:Q5398426.",["P170","P57","P161"],20000],
 ["music","Album","Scale albums","?item wdt:P31 wd:Q482994.",["P175","P86","P162"],60000],
 ["music","Song","Scale songs","?item wdt:P31 wd:Q7366.",["P175","P86","P676"],20000],
 ["books","Book","Scale literary works","?item wdt:P31 wd:Q7725634.",["P50","P655","P110","P98"],40000],
 ["science-health","Scholarly article","Scale scholarly articles","?item wdt:P1433 ?journal.",["P50"],40000],
 ["fashion","Fashion designer","Scale fashion designers",personWhere(OCC.fashionDesigner,false),[],4800,{role:"Fashion designer"}],
 ["fashion","Fashion house or brand","Scale fashion brands","?item wdt:P452 ?industry. VALUES ?industry { wd:Q12684 wd:Q11828862 }",["P112","P287"],6000],
 ["beauty","Beauty professional","Scale beauty professionals",personWhere(OCC.beauty,false),[],4000,{role:"Beauty professional"}],
 ["beauty","Beauty brand or house","Scale beauty brands","?item wdt:P452 ?industry. VALUES ?industry { wd:Q12752882 wd:Q1601153 wd:Q1979901 }",["P112"],4800],
 ["internet-culture","Internet creator","Scale internet creators",personWhere(OCC.internet,false),[],4800,{role:"Internet creator"}],
 ["internet-culture","Webcomic","Scale webcomics","?item wdt:P31 wd:Q213369.",["P170","P50"],3200],
 ["internet-culture","Podcast","Scale podcasts","?item wdt:P31 wd:Q20899.",["P170","P371","P112"],3200],
 ["politics-government","Political party","Scale political parties","?item wdt:P31 wd:Q7278.",["P112"],4800],
 ["politics-government","Government agency","Scale government agencies","?item wdt:P31 wd:Q327333.",["P112","P170"],4800],
 ["politics-government","Election","Scale elections","?item wdt:P31 wd:Q40231.",["P991"],3200],
 ["science-health","Research institute","Scale research institutes","?item wdt:P31 wd:Q31855.",["P112"],4800],
 ["science-health","Hospital","Scale hospitals","?item wdt:P31 wd:Q16917.",["P112"],3200],
 ["science-health","Scientific journal","Scale scientific journals","?item wdt:P31 wd:Q5633421.",["P112","P5769","P98"],3200],
 ["business-economy","Company","Scale companies","?item wdt:P31 wd:Q783794.",["P112","P169"],20000],
 ["business-economy","Bank","Scale banks","?item wdt:P31 wd:Q22687.",["P112"],3200],
 ["climate-environment","Environmental organization","Scale climate environmental organizations","?item wdt:P31/wdt:P279* wd:Q1785733.",["P112","P488","P1037"],1000],
 ["technology-ai","Software","Scale software","?item wdt:P31 wd:Q7397.",["P178","P170"],20000],
 ["technology-ai","Website","Scale websites","?item wdt:P31 wd:Q35127.",["P112","P178"],6000],
 ["education","University","Scale universities","?item wdt:P31 wd:Q3918.",["P112"],6000],
 ["education","School","Scale schools","?item wdt:P31 wd:Q3914.",["P112"],4800],
 ["crime-courts","Legal case","Scale legal cases","?item wdt:P31 wd:Q2334719.",["P1594"],6000],
 ["crime-courts","Law firm","Scale law firms","?item wdt:P31 wd:Q613142.",["P112"],3200],
 ["sports","Sports team","Scale sports teams","?item wdt:P31/wdt:P279* wd:Q12973014.",["P112"],6000],
 ["sports","Athlete","Scale athletes",personWhere(OCC.athlete,false),[],4000,{role:"Athlete"}],
 ["local-community","Newspaper","Scale newspapers","?item wdt:P31 wd:Q11032.",["P112","P5769","P98"],6000],
 ["local-community","Museum","Scale museums","?item wdt:P31 wd:Q33506.",["P112","P1037"],6000],
 ["local-community","Library","Scale libraries","?item wdt:P31 wd:Q7075.",["P112"],3200],
 ["local-community","Radio station","Scale radio stations","?item wdt:P31 wd:Q14350.",["P112"],3200],
 ["world","International organization","Scale international organizations","?item wdt:P31 wd:Q484652.",["P112"],3200],
 ["world","Treaty","Scale treaties","?item wdt:P31 wd:Q131569.",["P1891"],4800],
 ["world","Diplomat","Scale diplomats",personWhere(OCC.diplomat,false),[],4000,{role:"Diplomat"}],
 // Climate depth, Dec 26, 2026: narrow, bounded queries only. The earlier
 // climate scale queries timed out and two were malformed (industry set to
 // a Wikipedia category, movement set to global warming), so they are
 // replaced, not retried at larger caps. Every label contains "climate"
 // so SUPPLEMENT_ONLY=climate runs exactly this lane. Selection is by
 // instance, main subject (P921), industry, or occupation; the credit
 // itself is still the named Wikidata statement on the item page.
 ["climate-environment","Written work","Scale climate written works (main subject)","?item wdt:P921 wd:Q125928. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. } FILTER NOT EXISTS { ?item wdt:P31 wd:Q10870555. }",["P50","P655","P110","P98"],1000],
 ["climate-environment","Written work","Scale climate global-warming written works (main subject)","?item wdt:P921 wd:Q7942. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. } FILTER NOT EXISTS { ?item wdt:P31 wd:Q10870555. }",["P50"],600],
 ["climate-environment","Written work","Scale climate environmental-protection written works (main subject)","?item wdt:P921 wd:Q832237. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. } FILTER NOT EXISTS { ?item wdt:P31 wd:Q10870555. }",["P50"],400],
 ["climate-environment","Scholarly article","Scale climate scholarly articles (main subject)","?item wdt:P921 wd:Q125928; wdt:P1433 ?journal.",["P50"],400],
 ["climate-environment","Report","Scale climate reports (main subject)","?item wdt:P31 wd:Q10870555; wdt:P921 wd:Q125928.",["P50"],200],
 ["climate-environment","Film","Scale climate films (main subject)","?item wdt:P31 wd:Q11424; wdt:P921 ?subject. VALUES ?subject { wd:Q125928 wd:Q832237 }",["P57","P58"],200],
 ["climate-environment","Protected area","Scale climate protected areas","?item wdt:P31 wd:Q473972.",["P137","P112"],1500],
 ["climate-environment","National park","Scale climate national parks","?item wdt:P31 wd:Q46169.",["P137","P112","P84"],1200],
 ["climate-environment","Nature reserve","Scale climate nature reserves","?item wdt:P31 wd:Q179049.",["P137","P112"],600],
 ["climate-environment","Wind farm","Scale climate wind farms","?item wdt:P31 wd:Q194356.",["P137","P112"],1200],
 ["climate-environment","Solar power plant","Scale climate solar power plants","?item wdt:P31 wd:Q2298412.",["P137","P112"],400],
 ["climate-environment","Hydroelectric power station","Scale climate hydroelectric power stations","?item wdt:P31 wd:Q15911738.",["P137"],600],
 ["climate-environment","Company","Scale climate solar-energy companies (industry)","?item wdt:P452 wd:Q40015.",["P112","P169"],200],
 ["climate-environment","Environmental professional","Scale climate environmentalists",personWhere(OCC.environmentalist,false),[],1000,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate conservationists",personWhere(OCC.conservationist,false),[],700,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate ecologists",personWhere(OCC.ecologist,false),[],700,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate climatologists",personWhere(OCC.climatologist,false),[],700,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate activists",personWhere(OCC.climateActivist,false),[],500,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate environmental scientists",personWhere(OCC.environmentalScientist,false),[],700,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate environmental journalists",personWhere(OCC.environmentalJournalist,false),[],150,{role:"Environmental professional"}],
 // Crime and courts depth, Dec 26, 2026: the lane was the thinnest at
 // 1,531 credits (legal cases and law firms only). Narrow, bounded
 // queries like the climate pass; every label contains "courts depth"
 // so SUPPLEMENT_ONLY="courts depth" runs exactly this lane. Instance
 // and main-subject QIDs verified by label the same day: court Q41487,
 // legal case Q2334719, constitution Q7755, statute Q820655, prison
 // Q40357, police Q35535, law Q7748, crime Q83267. Pool sizes counted
 // before capping (courts 455 rows, constitutions 2,456, prisons
 // 1,375, statutes 484, police 102, law works 442, crime works 102;
 // legal cases with a judge 32,244 including subclasses, judges
 // 49,069, lawyers 126,595, prosecutors 3,597, jurists 145,038), so
 // person and case caps are samples, never a census.
 ["crime-courts","Court","Scale courts depth courts","?item wdt:P31/wdt:P279* wd:Q41487.",["P112","P488","P1037"],600],
 ["crime-courts","Legal case","Scale courts depth legal cases (subclasses)","?item wdt:P31/wdt:P279* wd:Q2334719.",["P1594"],2500],
 ["crime-courts","Constitution","Scale courts depth constitutions","?item wdt:P31 wd:Q7755.",["P50","P1891"],1200],
 ["crime-courts","Statute","Scale courts depth statutes","?item wdt:P31 wd:Q820655.",["P50","P1891"],600],
 ["crime-courts","Prison","Scale courts depth prisons","?item wdt:P31 wd:Q40357.",["P137","P112","P84"],1000],
 ["crime-courts","Police force","Scale courts depth police forces","?item wdt:P31/wdt:P279* wd:Q35535.",["P112","P1037"],200],
 ["crime-courts","Written work","Scale courts depth law written works (main subject)","?item wdt:P921 wd:Q7748. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],600],
 ["crime-courts","Written work","Scale courts depth crime written works (main subject)","?item wdt:P921 wd:Q83267. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],200],
 ["crime-courts","Legal professional","Scale courts depth judges",personWhere(OCC.judge,false),[],1000,{role:"Legal professional"}],
 ["crime-courts","Legal professional","Scale courts depth lawyers",personWhere(OCC.lawyer,false),[],1000,{role:"Legal professional"}],
 ["crime-courts","Legal professional","Scale courts depth prosecutors",personWhere(OCC.prosecutor,false),[],500,{role:"Legal professional"}],
 ["crime-courts","Legal professional","Scale courts depth jurists",personWhere(OCC.jurist,false),[],600,{role:"Legal professional"}],
 ["crime-courts","Legal professional","Scale courts depth chief justices",personWhere(OCC.chiefJustice,false),[],100,{role:"Legal professional"}],
 // Politics and government depth, Dec 27, 2026: the lane held only
 // political parties, government agencies, and elections (6,594 credits).
 // Narrow, bounded queries like the climate and courts passes; every
 // label contains "politics depth" so SUPPLEMENT_ONLY="politics depth"
 // runs exactly this lane. QIDs verified by label the same day:
 // political party Q7278, government agency Q327333, election Q40231,
 // legislature Q11204, referendum Q43109, politics Q7163, politician
 // Q82955, political scientist Q1238570. Person caps are samples,
 // never a census.
 ["politics-government","Political party","Scale politics depth political parties (subclasses)","?item wdt:P31/wdt:P279* wd:Q7278.",["P112","P488"],1500],
 ["politics-government","Government agency","Scale politics depth government agencies (subclasses)","?item wdt:P31/wdt:P279* wd:Q327333.",["P112","P170","P1037"],1500],
 ["politics-government","Election","Scale politics depth elections (subclasses)","?item wdt:P31/wdt:P279* wd:Q40231.",["P991","P1346"],1500],
 ["politics-government","Legislature","Scale politics depth legislatures","?item wdt:P31/wdt:P279* wd:Q11204.",["P112","P488"],800],
 ["politics-government","Referendum","Scale politics depth referendums","?item wdt:P31/wdt:P279* wd:Q43109.",["P991","P1346"],400],
 ["politics-government","Written work","Scale politics depth politics written works (main subject)","?item wdt:P921 wd:Q7163. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],800],
 ["politics-government","Politician","Scale politics depth politicians",personWhere(OCC.politician,false),[],1500,{role:"Politician"}],
 ["politics-government","Political scientist","Scale politics depth political scientists",personWhere(OCC.politicalScientist,false),[],800,{role:"Political scientist"}],
 // Business and economy depth, Dec 27, 2026: the lane was the thinnest
 // at 3,708 credits (plain companies and banks, plus region airlines,
 // banks, and labor unions). Narrow, bounded queries like the climate,
 // courts, and politics passes; every label contains "business depth"
 // so SUPPLEMENT_ONLY="business depth" runs exactly this lane. QIDs
 // verified by label the same day: business Q4830453, public company
 // Q891723, privately held company Q1589009, holding company Q219577,
 // multinational corporation Q161726, state-owned enterprise Q270791,
 // subsidiary company Q658255, cooperative Q4539, investment company
 // Q1752459, credit union Q745877, hedge fund Q105611, private equity
 // firm Q5418962, venture capital firm Q3487908, bank Q22687, central
 // bank Q66344, stock exchange Q11691, insurance company Q2143354,
 // airline Q46970, labor union Q178790, trade association Q2178147,
 // economics Q8134; occupations in OCC above. Pool sizes counted
 // before capping (businesses 28,241 rows, public companies 3,795,
 // other company types about 2,242 combined, bank subclasses 305,
 // central banks 189, stock exchanges 51, insurance companies 159,
 // airlines 278, labor unions 822, trade associations 329, economics
 // works 908, business works 560, economists 81,064, entrepreneurs
 // 56,265, businesspeople 96,225, chief executives 6,688, bankers
 // 15,165, investors 1,334), so caps are samples, never a census. A
 // companies-including-all-subclasses query timed out at the source
 // (HTTP 500) and was narrowed to the named company types above
 // instead of retried broad; plain company and bank instances are
 // already covered by the scale queries, so these add new types,
 // subclasses, and occupations, not the same first page.
 ["business-economy","Business","Scale business depth businesses","?item wdt:P31 wd:Q4830453.",["P112","P169"],2500],
 ["business-economy","Public company","Scale business depth public companies","?item wdt:P31 wd:Q891723.",["P112","P169"],1500],
 ["business-economy","Company","Scale business depth company types","?item wdt:P31 ?type. VALUES ?type { wd:Q1589009 wd:Q219577 wd:Q161726 wd:Q270791 wd:Q658255 wd:Q4539 wd:Q1752459 wd:Q745877 wd:Q105611 wd:Q5418962 wd:Q3487908 }",["P112","P169"],2000],
 ["business-economy","Bank","Scale business depth banks (subclasses)","?item wdt:P31/wdt:P279+ wd:Q22687.",["P112","P169"],400],
 ["business-economy","Central bank","Scale business depth central banks","?item wdt:P31/wdt:P279* wd:Q66344.",["P112","P169","P488"],250],
 ["business-economy","Stock exchange","Scale business depth stock exchanges","?item wdt:P31/wdt:P279* wd:Q11691.",["P112","P169","P488"],200],
 ["business-economy","Insurance company","Scale business depth insurance companies","?item wdt:P31/wdt:P279* wd:Q2143354.",["P112","P169"],250],
 ["business-economy","Airline","Scale business depth airlines (subclasses)","?item wdt:P31/wdt:P279* wd:Q46970.",["P112","P169"],400],
 ["business-economy","Labor union","Scale business depth labor unions (subclasses)","?item wdt:P31/wdt:P279* wd:Q178790.",["P112","P488","P1037"],1000],
 ["business-economy","Trade association","Scale business depth trade associations","?item wdt:P31/wdt:P279* wd:Q2178147.",["P112","P488","P1037"],500],
 ["business-economy","Written work","Scale business depth economics written works (main subject)","?item wdt:P921 wd:Q8134. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],1000],
 ["business-economy","Written work","Scale business depth business written works (main subject)","?item wdt:P921 wd:Q4830453. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],700],
 ["business-economy","Business professional","Scale business depth economists",personWhere(OCC.economist,false),[],1200,{role:"Business professional"}],
 ["business-economy","Business professional","Scale business depth entrepreneurs",personWhere(OCC.entrepreneur,false),[],1200,{role:"Business professional"}],
 ["business-economy","Business professional","Scale business depth businesspeople",personWhere(OCC.businessperson,false),[],1200,{role:"Business professional"}],
 ["business-economy","Business professional","Scale business depth chief executives",personWhere(OCC.chiefExecutive,false),[],800,{role:"Business professional"}],
 ["business-economy","Business professional","Scale business depth bankers",personWhere(OCC.banker,false),[],800,{role:"Business professional"}],
 ["business-economy","Business professional","Scale business depth investors",personWhere(OCC.investor,false),[],800,{role:"Business professional"}],
 // Beauty and fashion depth, Dec 27, 2026: beauty (4,590 credits) and
 // fashion (6,730) were the thinnest lanes, and they stay separate.
 // Narrow, bounded queries like the climate, courts, politics, and
 // business passes; every label contains "beauty fashion depth" so
 // SUPPLEMENT_ONLY="beauty fashion depth" runs exactly this pass.
 // QIDs verified by label the same day: perfume Q131746, cosmetics
 // Q131207, beauty salon Q1195245, fashion house Q1941779, textile
 // company Q90412699, fashion magazine Q9397629, clothing Q11460,
 // fashion Q12684, clothing industry Q11828862; occupations in OCC
 // above plus make-up artist Q935666, hairdresser Q55187, perfumer
 // Q579021, cosmetologist Q2752318, nail technician Q11325221,
 // barber Q107198, fashion designer Q3501317, textile designer
 // Q18611810, jewelry designer Q2519376, shoe designer Q67175841,
 // costume designer Q1323191. Pool sizes counted before capping
 // (perfumes 97, cosmetics subclasses 103, beauty salons 8,
 // cosmetics written works 24, aestheticians 107, visagistes 51,
 // make-up artists 5,186, hairdressers 1,333, perfumers 411,
 // cosmetologists 121, nail technicians 22, barbers 307, fashion
 // houses 145, textile companies 28, fashion magazines 8, fashion
 // written works 91, clothing subclasses 6,743, fashion-industry
 // company subclasses 225, fashion designers 7,375, textile
 // designers 701, jewelry designers 4,321, shoe designers 440,
 // costume designers 9,957, fashion models 2,893, models 29,285,
 // tailors 1,919, seamsters 865, hatters 316, cobblers 1,311,
 // jewelers 1,688, goldsmiths 5,101, weavers 1,356, embroiderers
 // 1,055, modistes 239), so caps are samples, never a census. A
 // beauty-industry company-subclasses count timed out at the source
 // and was left out instead of retried broad; plain beauty brands
 // are already covered by the scale queries.
 ["beauty","Perfume","Scale beauty fashion depth perfumes","?item wdt:P31/wdt:P279* wd:Q131746.",["P170","P112"],300],
 ["beauty","Cosmetics","Scale beauty fashion depth cosmetics","?item wdt:P31/wdt:P279* wd:Q131207.",["P170","P112"],300],
 ["beauty","Beauty salon","Scale beauty fashion depth beauty salons","?item wdt:P31/wdt:P279* wd:Q1195245.",["P112"],100],
 ["beauty","Written work","Scale beauty fashion depth cosmetics written works (main subject)","?item wdt:P921 wd:Q131207. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],200],
 ["beauty","Beauty professional","Scale beauty fashion depth aestheticians",personWhere(OCC.aesthetician,false),[],300,{role:"Beauty professional"}],
 ["beauty","Beauty professional","Scale beauty fashion depth visagistes",personWhere(OCC.visagiste,false),[],200,{role:"Beauty professional"}],
 ["beauty","Beauty professional","Scale beauty fashion depth make-up artists",personWhere(["Q935666"],false),[],6000,{role:"Beauty professional"}],
 ["beauty","Beauty professional","Scale beauty fashion depth hairdressers",personWhere(["Q55187"],false),[],2000,{role:"Beauty professional"}],
 ["beauty","Beauty professional","Scale beauty fashion depth perfumers",personWhere(["Q579021"],false),[],800,{role:"Beauty professional"}],
 ["beauty","Beauty professional","Scale beauty fashion depth cosmetologists",personWhere(["Q2752318"],false),[],400,{role:"Beauty professional"}],
 ["beauty","Beauty professional","Scale beauty fashion depth barbers",personWhere(["Q107198"],false),[],600,{role:"Beauty professional"}],
 ["beauty","Beauty professional","Scale beauty fashion depth nail technicians",personWhere(["Q11325221"],false),[],100,{role:"Beauty professional"}],
 ["fashion","Fashion house","Scale beauty fashion depth fashion houses","?item wdt:P31/wdt:P279* wd:Q1941779.",["P112","P287"],400],
 ["fashion","Textile company","Scale beauty fashion depth textile companies","?item wdt:P31/wdt:P279* wd:Q90412699.",["P112"],200],
 ["fashion","Fashion magazine","Scale beauty fashion depth fashion magazines","?item wdt:P31/wdt:P279* wd:Q9397629.",["P112","P5769","P98"],200],
 ["fashion","Written work","Scale beauty fashion depth fashion written works (main subject)","?item wdt:P921 wd:Q12684. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],300],
 ["fashion","Garment","Scale beauty fashion depth garments","?item wdt:P31/wdt:P279* wd:Q11460.",["P287","P170"],3000],
 ["fashion","Company","Scale beauty fashion depth fashion industry companies","?item wdt:P452 ?industry. VALUES ?industry { wd:Q12684 wd:Q11828862 } ?item wdt:P31/wdt:P279* wd:Q783794.",["P112","P287"],600],
 ["fashion","Fashion designer","Scale beauty fashion depth fashion designers",personWhere(OCC.fashionDesigner,false),[],8000,{role:"Fashion designer"}],
 ["fashion","Designer","Scale beauty fashion depth textile designers",personWhere(["Q18611810"],false),[],1000,{role:"Designer"}],
 ["fashion","Designer","Scale beauty fashion depth jewelry designers",personWhere(["Q2519376"],false),[],5000,{role:"Designer"}],
 ["fashion","Designer","Scale beauty fashion depth shoe designers",personWhere(["Q67175841"],false),[],800,{role:"Designer"}],
 ["fashion","Designer","Scale beauty fashion depth costume designers",personWhere(["Q1323191"],false),[],3000,{role:"Designer"}],
 ["fashion","Model","Scale beauty fashion depth fashion models",personWhere(OCC.fashionModel,false),[],3500,{role:"Model"}],
 ["fashion","Model","Scale beauty fashion depth models",personWhere(OCC.model,false),[],3000,{role:"Model"}],
 ["fashion","Fashion professional","Scale beauty fashion depth tailors",personWhere(OCC.tailor,false),[],2500,{role:"Fashion professional"}],
 ["fashion","Fashion professional","Scale beauty fashion depth seamsters",personWhere(OCC.seamster,false),[],1200,{role:"Fashion professional"}],
 ["fashion","Fashion professional","Scale beauty fashion depth hatters",personWhere(OCC.hatter,false),[],600,{role:"Fashion professional"}],
 ["fashion","Fashion professional","Scale beauty fashion depth cobblers",personWhere(OCC.cobbler,false),[],1800,{role:"Fashion professional"}],
 ["fashion","Fashion professional","Scale beauty fashion depth jewelers",personWhere(OCC.jeweler,false),[],2200,{role:"Fashion professional"}],
 ["fashion","Fashion professional","Scale beauty fashion depth goldsmiths",personWhere(OCC.goldsmith,false),[],3000,{role:"Fashion professional"}],
 ["fashion","Fashion professional","Scale beauty fashion depth weavers",personWhere(OCC.weaver,false),[],1800,{role:"Fashion professional"}],
 ["fashion","Fashion professional","Scale beauty fashion depth embroiderers",personWhere(OCC.embroiderer,false),[],1500,{role:"Fashion professional"}],
 ["fashion","Fashion professional","Scale beauty fashion depth modistes",personWhere(OCC.modiste,false),[],500,{role:"Fashion professional"}],
 // Technology and AI depth, Dec 27, 2026: the lane was the thinnest at
 // 6,068 credits (plain software and websites only). Narrow, bounded
 // queries like the climate, courts, politics, business, and beauty and
 // fashion passes; every label contains "technology depth" so
 // SUPPLEMENT_ONLY="technology depth" runs exactly this pass. QIDs
 // verified by label the same day: software Q7397, application software
 // Q166142, mobile app Q620615, operating system Q9135, web browser
 // Q6368, programming language Q9143, website Q35127, search engine
 // Q19541, social networking service Q3220391, technology company
 // Q18388277, information technology industry Q110702998, software
 // industry Q880371, information technology Q11661, video game
 // developer Q210167, computer Q68, robot Q11012, artificial
 // intelligence Q11660, machine learning Q2539, computer science
 // Q21198; occupations in OCC above. Pool sizes counted before capping
 // (software subclasses 79,208 rows, application software 8,003, mobile
 // apps 2,108, operating systems 1,370, web browsers 199, programming
 // languages 2,319, website subclasses 4,394, search engines 191,
 // social networking services 313, technology companies 2,641,
 // IT and software industry companies 1,932, video game developer
 // organizations 871, computers 72, robots 36, smartphones 0 with a
 // creator or founder statement so no smartphone query, AI written
 // works 811, machine learning written works 165, computer science
 // written works 60, computer scientists 40,535, software engineers
 // 1,759, programmers 5,200, software developers 1,981, AI researchers
 // 1,319, data scientists 1,102, web developers 530, computer
 // engineers 568, electrical engineers 11,066, inventors 9,789,
 // roboticists 344, cryptographers 426), so caps are samples, never a
 // census. Plain software and plain websites are already covered by
 // the scale queries, so these add subclasses, named types, written
 // works, and occupations, not the same first page.
 ["technology-ai","Software","Scale technology depth software (subclasses)","?item wdt:P31/wdt:P279+ wd:Q7397.",["P178","P170"],6000],
 ["technology-ai","Application software","Scale technology depth application software","?item wdt:P31/wdt:P279* wd:Q166142.",["P178","P170"],3000],
 ["technology-ai","Mobile app","Scale technology depth mobile apps","?item wdt:P31/wdt:P279* wd:Q620615.",["P178","P170"],2200],
 ["technology-ai","Operating system","Scale technology depth operating systems","?item wdt:P31/wdt:P279* wd:Q9135.",["P178","P170"],1500],
 ["technology-ai","Web browser","Scale technology depth web browsers","?item wdt:P31/wdt:P279* wd:Q6368.",["P178","P170"],300],
 ["technology-ai","Programming language","Scale technology depth programming languages","?item wdt:P31/wdt:P279* wd:Q9143.",["P287","P178","P170"],2500],
 ["technology-ai","Website","Scale technology depth websites (subclasses)","?item wdt:P31/wdt:P279+ wd:Q35127.",["P112","P178"],3000],
 ["technology-ai","Search engine","Scale technology depth search engines","?item wdt:P31/wdt:P279* wd:Q19541.",["P112","P178","P170"],300],
 ["technology-ai","Social networking service","Scale technology depth social networking services","?item wdt:P31/wdt:P279* wd:Q3220391.",["P112","P178"],400],
 ["technology-ai","Technology company","Scale technology depth technology companies","?item wdt:P31/wdt:P279* wd:Q18388277.",["P112","P169"],2500],
 ["technology-ai","Company","Scale technology depth IT and software industry companies","?item wdt:P452 ?industry. VALUES ?industry { wd:Q110702998 wd:Q880371 wd:Q11661 }",["P112","P169"],2000],
 ["technology-ai","Video game developer","Scale technology depth video game developer organizations","?item wdt:P31/wdt:P279* wd:Q210167.",["P112","P169"],1000],
 ["technology-ai","Computer","Scale technology depth computers","?item wdt:P31/wdt:P279* wd:Q68.",["P170","P112"],200],
 ["technology-ai","Robot","Scale technology depth robots","?item wdt:P31/wdt:P279* wd:Q11012.",["P170","P112"],200],
 ["technology-ai","Written work","Scale technology depth artificial intelligence written works (main subject)","?item wdt:P921 wd:Q11660. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],1000],
 ["technology-ai","Written work","Scale technology depth machine learning written works (main subject)","?item wdt:P921 wd:Q2539. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],300],
 ["technology-ai","Written work","Scale technology depth computer science written works (main subject)","?item wdt:P921 wd:Q21198. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],200],
 ["technology-ai","Technology professional","Scale technology depth computer scientists",personWhere(OCC.computerScientist,false),[],4000,{role:"Technology professional"}],
 ["technology-ai","Technology professional","Scale technology depth software engineers",personWhere(OCC.softwareEngineer,false),[],2000,{role:"Technology professional"}],
 ["technology-ai","Technology professional","Scale technology depth programmers",personWhere(OCC.programmer,false),[],3000,{role:"Technology professional"}],
 ["technology-ai","Technology professional","Scale technology depth software developers",personWhere(OCC.softwareDeveloper,false),[],2200,{role:"Technology professional"}],
 ["technology-ai","Technology professional","Scale technology depth artificial intelligence researchers",personWhere(OCC.aiResearcher,false),[],1500,{role:"Technology professional"}],
 ["technology-ai","Technology professional","Scale technology depth data scientists",personWhere(OCC.dataScientist,false),[],1300,{role:"Technology professional"}],
 ["technology-ai","Technology professional","Scale technology depth web developers",personWhere(OCC.webDeveloper,false),[],800,{role:"Technology professional"}],
 ["technology-ai","Technology professional","Scale technology depth computer engineers",personWhere(OCC.computerEngineer,false),[],800,{role:"Technology professional"}],
 ["technology-ai","Technology professional","Scale technology depth electrical engineers",personWhere(OCC.electricalEngineer,false),[],2000,{role:"Technology professional"}],
 ["technology-ai","Technology professional","Scale technology depth inventors",personWhere(OCC.inventor,false),[],2000,{role:"Technology professional"}],
 ["technology-ai","Technology professional","Scale technology depth roboticists",personWhere(OCC.roboticist,false),[],500,{role:"Technology professional"}],
 ["technology-ai","Technology professional","Scale technology depth cryptographers",personWhere(OCC.cryptographer,false),[],600,{role:"Technology professional"}],
 // Climate and environment depth two, Dec 28, 2026: the sector held
 // 7,756 credits and was the thinnest news sector. New types, industries,
 // main subjects, and occupations only; the Dec 26 climate queries
 // (environmental organizations, climate change and global warming and
 // environmental protection written works, protected areas, national
 // parks, nature reserves, wind and solar and hydroelectric plants,
 // solar-energy companies, and the first seven occupations) are not
 // rerun. Every label contains "climate depth two" so
 // SUPPLEMENT_ONLY="climate depth two" runs exactly this pass. QIDs
 // verified by label Dec 28, 2026: botanical garden Q167346, zoo Q43501,
 // public aquarium Q2281788, biosphere reserve Q158454, marine
 // protected area Q1367500, wildlife refuge Q1377575, dam Q12323,
 // geothermal power station Q30565277, biomass-fired power station
 // Q55364050, tidal power station Q25509593, nuclear power plant
 // Q134447, weather station Q190107, wastewater treatment plant
 // Q15242449, desalination plant Q51932686, conservation organization
 // Q1899015, animal welfare organization Q1487973, nature center
 // Q16761700, protected area Q473972, national park Q46169, wind power
 // industry Q8024050, renewable energy industry Q48767813, waste
 // management industry Q83283234, recycling industry Q17776248, hydro
 // power industry Q96107472, renewable energy Q12705, biodiversity
 // Q47041, sustainability Q219416, pollution Q58734, ecology Q7150,
 // conservation biology Q641498, deforestation Q169940, endangered
 // species Q11394; occupations in OCC above. Pool sizes counted before
 // capping (botanical gardens 455 rows, zoos 232, public aquariums 65,
 // biosphere reserves 36, marine protected areas 65, wildlife refuges
 // 873, dams 846, geothermal power stations 31, biomass-fired power
 // stations 15, tidal power stations 2, nuclear power plants 254,
 // weather stations 2,624, wastewater treatment plants 59, desalination
 // plants 6, conservation organizations 102, animal welfare
 // organizations 26, nature centers 24, protected area subclasses
 // 14,504, national park subclasses 786, the five industries 40
 // combined, renewable energy written works 355, biodiversity 572,
 // sustainability 32, pollution 62, ecology 198, conservation biology 7,
 // deforestation 14, endangered species 5, meteorologists 3,808,
 // botanists 66,898, zoologists 19,683, marine biologists 2,096,
 // ornithologists 5,894, oceanographers 1,636, hydrologists 1,415,
 // glaciologists 335, environmental engineers 533, park rangers 161,
 // foresters 3,048, arborists 77, geologists 19,988, geophysicists
 // 2,882, agronomists 11,731, entomologists 26,728, herpetologists
 // 4,900, ichthyologists 4,114, mycologists 4,692, animal rights
 // advocates 240, wildlife photographers 85, landscape architects
 // 3,363), so caps are samples, never a census.
 ["climate-environment","Botanical garden","Scale climate depth two botanical gardens","?item wdt:P31/wdt:P279* wd:Q167346.",["P112","P137","P488","P1037"],600],
 ["climate-environment","Zoo","Scale climate depth two zoos","?item wdt:P31/wdt:P279* wd:Q43501.",["P112","P137","P1037"],300],
 ["climate-environment","Public aquarium","Scale climate depth two public aquariums","?item wdt:P31/wdt:P279* wd:Q2281788.",["P112","P137","P1037"],100],
 ["climate-environment","Biosphere reserve","Scale climate depth two biosphere reserves","?item wdt:P31/wdt:P279* wd:Q158454.",["P137","P112"],100],
 ["climate-environment","Marine protected area","Scale climate depth two marine protected areas","?item wdt:P31/wdt:P279* wd:Q1367500.",["P137","P112"],100],
 ["climate-environment","Wildlife refuge","Scale climate depth two wildlife refuges","?item wdt:P31/wdt:P279* wd:Q1377575.",["P137","P112"],1000],
 ["climate-environment","Dam","Scale climate depth two dams","?item wdt:P31/wdt:P279* wd:Q12323.",["P137","P112","P84"],1000],
 ["climate-environment","Geothermal power station","Scale climate depth two geothermal power stations","?item wdt:P31/wdt:P279* wd:Q30565277.",["P137","P112"],100],
 ["climate-environment","Biomass-fired power station","Scale climate depth two biomass-fired power stations","?item wdt:P31/wdt:P279* wd:Q55364050.",["P137","P112"],50],
 ["climate-environment","Tidal power station","Scale climate depth two tidal power stations","?item wdt:P31/wdt:P279* wd:Q25509593.",["P137","P112"],20],
 ["climate-environment","Nuclear power plant","Scale climate depth two nuclear power plants","?item wdt:P31/wdt:P279* wd:Q134447.",["P137","P112"],300],
 ["climate-environment","Weather station","Scale climate depth two weather stations","?item wdt:P31/wdt:P279* wd:Q190107.",["P137","P112"],1200],
 ["climate-environment","Wastewater treatment plant","Scale climate depth two wastewater treatment plants","?item wdt:P31/wdt:P279* wd:Q15242449.",["P137","P112"],100],
 ["climate-environment","Desalination plant","Scale climate depth two desalination plants","?item wdt:P31/wdt:P279* wd:Q51932686.",["P137","P112"],20],
 ["climate-environment","Conservation organization","Scale climate depth two conservation organizations","?item wdt:P31/wdt:P279* wd:Q1899015.",["P112","P488","P1037"],200],
 ["climate-environment","Animal welfare organization","Scale climate depth two animal welfare organizations","?item wdt:P31/wdt:P279* wd:Q1487973.",["P112","P488","P1037"],100],
 ["climate-environment","Nature center","Scale climate depth two nature centers","?item wdt:P31/wdt:P279* wd:Q16761700.",["P112","P137"],50],
 ["climate-environment","Protected area","Scale climate depth two protected areas (subclasses)","?item wdt:P31/wdt:P279+ wd:Q473972.",["P137","P112"],4000],
 ["climate-environment","National park","Scale climate depth two national parks (subclasses)","?item wdt:P31/wdt:P279+ wd:Q46169.",["P137","P112","P84"],900],
 ["climate-environment","Company","Scale climate depth two clean energy and waste industry companies","?item wdt:P452 ?industry. VALUES ?industry { wd:Q8024050 wd:Q48767813 wd:Q83283234 wd:Q17776248 wd:Q96107472 }",["P112","P169"],100],
 ["climate-environment","Written work","Scale climate depth two renewable energy written works (main subject)","?item wdt:P921 wd:Q12705. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],400],
 ["climate-environment","Written work","Scale climate depth two biodiversity written works (main subject)","?item wdt:P921 wd:Q47041. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],700],
 ["climate-environment","Written work","Scale climate depth two sustainability written works (main subject)","?item wdt:P921 wd:Q219416. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],100],
 ["climate-environment","Written work","Scale climate depth two pollution written works (main subject)","?item wdt:P921 wd:Q58734. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],100],
 ["climate-environment","Written work","Scale climate depth two ecology written works (main subject)","?item wdt:P921 wd:Q7150. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],300],
 ["climate-environment","Written work","Scale climate depth two conservation biology written works (main subject)","?item wdt:P921 wd:Q641498. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],50],
 ["climate-environment","Written work","Scale climate depth two deforestation written works (main subject)","?item wdt:P921 wd:Q169940. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],50],
 ["climate-environment","Written work","Scale climate depth two endangered species written works (main subject)","?item wdt:P921 wd:Q11394. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],20],
 ["climate-environment","Environmental professional","Scale climate depth two meteorologists",personWhere(OCC.meteorologist,false),[],1500,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two botanists",personWhere(OCC.botanist,false),[],2000,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two zoologists",personWhere(OCC.zoologist,false),[],1500,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two marine biologists",personWhere(OCC.marineBiologist,false),[],2200,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two ornithologists",personWhere(OCC.ornithologist,false),[],1500,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two oceanographers",personWhere(OCC.oceanographer,false),[],1700,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two hydrologists",personWhere(OCC.hydrologist,false),[],1500,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two glaciologists",personWhere(OCC.glaciologist,false),[],400,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two environmental engineers",personWhere(OCC.environmentalEngineer,false),[],600,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two park rangers",personWhere(OCC.parkRanger,false),[],200,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two foresters",personWhere(OCC.forester,false),[],1500,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two arborists",personWhere(OCC.arborist,false),[],100,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two geologists",personWhere(OCC.geologist,false),[],1500,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two geophysicists",personWhere(OCC.geophysicist,false),[],1500,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two agronomists",personWhere(OCC.agronomist,false),[],1500,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two entomologists",personWhere(OCC.entomologist,false),[],1500,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two herpetologists",personWhere(OCC.herpetologist,false),[],1500,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two ichthyologists",personWhere(OCC.ichthyologist,false),[],1500,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two mycologists",personWhere(OCC.mycologist,false),[],1500,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two animal rights advocates",personWhere(OCC.animalRightsAdvocate,false),[],300,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two wildlife photographers",personWhere(OCC.wildlifePhotographer,false),[],100,{role:"Environmental professional"}],
 ["climate-environment","Environmental professional","Scale climate depth two landscape architects",personWhere(OCC.landscapeArchitect,false),[],1500,{role:"Environmental professional"}],
 // Sports depth, Dec 28, 2026: sports (9,042 credits) was the thinnest
 // news sector after the climate depth two pass, with plain teams,
 // stadiums, and generic athletes only. Narrow, bounded queries like
 // the climate, technology, business, politics, courts, and beauty and
 // fashion passes; every label contains "sports depth" so
 // SUPPLEMENT_ONLY="sports depth" runs exactly this pass. QIDs verified
 // by label the same day: sports league Q623109, sports club Q847017,
 // sports governing body Q2485448, sports venue Q1076486, sports
 // competition Q13406554, sporting event Q16510064, championship
 // Q1079023, golf course Q1048525, race track Q1777138, velodrome
 // Q830528, ice rink Q1282870, ski resort Q130003, sport Q349,
 // association football Q2736, basketball Q5372, baseball Q5369, tennis
 // Q847, athletics Q542, Olympic Games Q5389, boxing Q32112, golf
 // Q5377, ice hockey Q41466, American football Q41323; occupations in
 // OCC above. Pool sizes counted before capping, items carrying a
 // maker statement for types and written works, occupation holders for
 // people (sports leagues 127, sports clubs 872, governing bodies 565,
 // sports venue subclasses 96,008, sports competitions exact instance
 // 948, sporting events exact instance 10,207, championships 6,073,
 // golf courses 166, race tracks 114, velodromes 41, ice rinks 112,
 // ski resorts 116, written works by main subject sport 323, football
 // 351, basketball 40, baseball 53, tennis 53, athletics 17, Olympic
 // Games 39, boxing 31, golf 19, ice hockey 72, American football 15,
 // footballers 394,047, basketball players 259,825, baseball players
 // 44,043, tennis players 15,994, ice hockey players 43,338, American
 // football players 49,449, cricketers 41,615, rugby union players
 // 27,660, swimmers 18,787, athletics competitors 52,465, sport
 // cyclists 49,106, boxers 19,759, golfers 6,079, gymnasts 9,807,
 // alpine skiers 6,747, wrestlers 21,029, racing drivers 14,213,
 // judoka 10,299, weightlifters 6,177, rowers 19,445, fencers 6,983,
 // volleyball players 21,865, handball players 15,713, field hockey
 // players 6,946, table tennis players 4,063, badminton players
 // 37,636, marathon runners 2,025, triathletes 2,704, mixed martial
 // arts fighters 4,848, figure skaters 6,607, speed skaters 4,403,
 // snowboarders 1,573, surfers 1,062, skateboarders 635, equestrians
 // 3,011, jockeys 3,246, coaches 11,477, football coaches 44,342,
 // basketball coaches 10,316, referees 1,790, sports journalists
 // 4,035, sports commentators 2,638, sports agents 354, sports
 // executives 3,863, athletic directors 331, sports officials 2,023),
 // so caps are samples, never a census. The sports competition
 // subclass count timed out at the source, so competitions and
 // sporting events use exact instance instead of subclasses.
 ["sports","Sports league","Scale sports depth sports leagues","?item wdt:P31/wdt:P279* wd:Q623109.",["P112","P488","P1037"],300],
 ["sports","Sports club","Scale sports depth sports clubs","?item wdt:P31/wdt:P279* wd:Q847017.",["P112","P488","P1037"],1200],
 ["sports","Sports governing body","Scale sports depth sports governing bodies","?item wdt:P31/wdt:P279* wd:Q2485448.",["P112","P488","P1037"],800],
 ["sports","Sports venue","Scale sports depth sports venues (subclasses)","?item wdt:P31/wdt:P279* wd:Q1076486.",["P112","P137","P84"],3500],
 ["sports","Sports competition","Scale sports depth sports competitions","?item wdt:P31 wd:Q13406554.",["P112","P137","P1346"],1200],
 ["sports","Sporting event","Scale sports depth sporting events","?item wdt:P31 wd:Q16510064.",["P112","P137","P1346"],1500],
 ["sports","Championship","Scale sports depth championships","?item wdt:P31/wdt:P279* wd:Q1079023.",["P112","P137","P1346"],1500],
 ["sports","Golf course","Scale sports depth golf courses","?item wdt:P31/wdt:P279* wd:Q1048525.",["P112","P137","P84"],300],
 ["sports","Race track","Scale sports depth race tracks","?item wdt:P31/wdt:P279* wd:Q1777138.",["P112","P137","P84"],300],
 ["sports","Velodrome","Scale sports depth velodromes","?item wdt:P31/wdt:P279* wd:Q830528.",["P112","P137","P84"],100],
 ["sports","Ice rink","Scale sports depth ice rinks","?item wdt:P31/wdt:P279* wd:Q1282870.",["P112","P137","P84"],300],
 ["sports","Ski resort","Scale sports depth ski resorts","?item wdt:P31/wdt:P279* wd:Q130003.",["P112","P137","P84"],300],
 ["sports","Written work","Scale sports depth sport written works (main subject)","?item wdt:P921 wd:Q349. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],500],
 ["sports","Written work","Scale sports depth football written works (main subject)","?item wdt:P921 wd:Q2736. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],500],
 ["sports","Written work","Scale sports depth basketball written works (main subject)","?item wdt:P921 wd:Q5372. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],100],
 ["sports","Written work","Scale sports depth baseball written works (main subject)","?item wdt:P921 wd:Q5369. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],100],
 ["sports","Written work","Scale sports depth tennis written works (main subject)","?item wdt:P921 wd:Q847. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],100],
 ["sports","Written work","Scale sports depth athletics written works (main subject)","?item wdt:P921 wd:Q542. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],50],
 ["sports","Written work","Scale sports depth Olympic Games written works (main subject)","?item wdt:P921 wd:Q5389. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],100],
 ["sports","Written work","Scale sports depth boxing written works (main subject)","?item wdt:P921 wd:Q32112. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],100],
 ["sports","Written work","Scale sports depth golf written works (main subject)","?item wdt:P921 wd:Q5377. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],50],
 ["sports","Written work","Scale sports depth ice hockey written works (main subject)","?item wdt:P921 wd:Q41466. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],150],
 ["sports","Written work","Scale sports depth American football written works (main subject)","?item wdt:P921 wd:Q41323. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],50],
 ["sports","Athlete","Scale sports depth footballers",personWhere(OCC.footballer,false),[],3000,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth basketball players",personWhere(OCC.basketballPlayer,false),[],2000,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth baseball players",personWhere(OCC.baseballPlayer,false),[],1200,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth tennis players",personWhere(OCC.tennisPlayer,false),[],1200,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth ice hockey players",personWhere(OCC.iceHockeyPlayer,false),[],1200,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth American football players",personWhere(OCC.americanFootballPlayer,false),[],1200,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth cricketers",personWhere(OCC.cricketer,false),[],1000,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth rugby union players",personWhere(OCC.rugbyUnionPlayer,false),[],1000,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth swimmers",personWhere(OCC.swimmer,false),[],1000,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth athletics competitors",personWhere(OCC.athleticsCompetitor,false),[],1500,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth sport cyclists",personWhere(OCC.sportCyclist,false),[],1200,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth boxers",personWhere(OCC.boxer,false),[],900,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth golfers",personWhere(OCC.golfer,false),[],700,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth gymnasts",personWhere(OCC.gymnast,false),[],700,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth alpine skiers",personWhere(OCC.alpineSkier,false),[],600,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth wrestlers",personWhere(OCC.wrestler,false),[],900,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth racing drivers",personWhere(OCC.racingDriver,false),[],900,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth judoka",personWhere(OCC.judoka,false),[],600,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth weightlifters",personWhere(OCC.weightlifter,false),[],600,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth rowers",personWhere(OCC.rower,false),[],800,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth fencers",personWhere(OCC.fencer,false),[],600,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth volleyball players",personWhere(OCC.volleyballPlayer,false),[],900,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth handball players",personWhere(OCC.handballPlayer,false),[],800,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth field hockey players",personWhere(OCC.fieldHockeyPlayer,false),[],600,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth table tennis players",personWhere(OCC.tableTennisPlayer,false),[],500,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth badminton players",personWhere(OCC.badmintonPlayer,false),[],800,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth marathon runners",personWhere(OCC.marathonRunner,false),[],500,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth triathletes",personWhere(OCC.triathlete,false),[],500,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth mixed martial arts fighters",personWhere(OCC.mmaFighter,false),[],600,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth figure skaters",personWhere(OCC.figureSkater,false),[],600,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth speed skaters",personWhere(OCC.speedSkater,false),[],500,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth snowboarders",personWhere(OCC.snowboarder,false),[],500,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth surfers",personWhere(OCC.surfer,false),[],500,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth skateboarders",personWhere(OCC.skateboarder,false),[],400,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth equestrians",personWhere(OCC.equestrian,false),[],500,{role:"Athlete"}],
 ["sports","Athlete","Scale sports depth jockeys",personWhere(OCC.jockey,false),[],600,{role:"Athlete"}],
 ["sports","Sports professional","Scale sports depth coaches",personWhere(OCC.coach,false),[],1000,{role:"Sports professional"}],
 ["sports","Sports professional","Scale sports depth football coaches",personWhere(OCC.footballCoach,false),[],1200,{role:"Sports professional"}],
 ["sports","Sports professional","Scale sports depth basketball coaches",personWhere(OCC.basketballCoach,false),[],700,{role:"Sports professional"}],
 ["sports","Sports professional","Scale sports depth referees",personWhere(OCC.referee,false),[],600,{role:"Sports professional"}],
 ["sports","Sports professional","Scale sports depth sports journalists",personWhere(OCC.sportsJournalist,false),[],700,{role:"Sports professional"}],
 ["sports","Sports professional","Scale sports depth sports commentators",personWhere(OCC.sportsCommentator,false),[],600,{role:"Sports professional"}],
 ["sports","Sports professional","Scale sports depth sports agents",personWhere(OCC.sportsAgent,false),[],300,{role:"Sports professional"}],
 ["sports","Sports professional","Scale sports depth sports executives",personWhere(OCC.sportsExecutive,false),[],700,{role:"Sports professional"}],
 ["sports","Sports professional","Scale sports depth athletic directors",personWhere(OCC.athleticDirector,false),[],300,{role:"Sports professional"}],
 ["sports","Sports professional","Scale sports depth sports officials",personWhere(OCC.sportsOfficial,false),[],600,{role:"Sports professional"}], // World depth, Dec 28, 2026: world (11,314 credits) was the second
 // thinnest sector after beauty, whose open-catalog pools were mostly
 // exhausted by the Dec 27 beauty and fashion pass (make-up artists
 // 5,186 against a 6,000 cap), with plain international organizations,
 // treaties, and diplomats only. Narrow, bounded queries like the
 // sports, climate, technology, business, politics, courts, and beauty
 // and fashion passes; every label contains "world depth" so
 // SUPPLEMENT_ONLY="world depth" runs exactly this pass. QIDs verified
 // by label the same day: embassy Q3917681, consulate Q7843791,
 // consulate general Q372690, diplomatic mission Q213283,
 // intergovernmental organization Q245065, non-governmental
 // organization Q79913, aid agency Q336473, military alliance
 // Q1127126, international court Q1262438, peace treaty Q625298,
 // armistice Q107706, international organization Q484652, treaty
 // Q131569, international relations Q166542, diplomacy Q1889, foreign
 // policy Q181648, international law Q4394526, human rights Q8458,
 // globalization Q7181, geopolitics Q159385; occupations in OCC
 // above. Pool sizes counted before capping, items carrying a maker
 // statement for types and written works, occupation holders for
 // people (embassies 9,316, consulates 1,875, consulates general
 // 1,233, diplomatic missions 12,080, intergovernmental organizations
 // 169, non-governmental organization subclasses 16,717, aid agencies
 // 123, military alliances 9, international courts 9, peace treaties
 // 260, armistices 13, international organization subclasses 459,
 // treaty subclasses 3,144, written works by main subject
 // international relations 173, diplomacy 69, foreign policy 191,
 // international law 94, human rights 221, globalization 118,
 // geopolitics 90, diplomats 60,452, ambassadors 2,181, consuls 786,
 // foreign ministers 377, humanitarians 645, interpreters 3,298,
 // geographers 18,734, cartographers 6,145, explorers 7,648,
 // linguists 36,109, human rights defenders 5,353), so caps are
 // samples, never a census. Specific mission types run before the
 // diplomatic mission subclasses so records keep their precise type;
 // overlapping claims dedupe on lane, source page, role, and maker.
 ["world","Embassy","Scale world depth embassies","?item wdt:P31/wdt:P279* wd:Q3917681.",["P112","P488","P1037","P137"],4000],
 ["world","Consulate","Scale world depth consulates","?item wdt:P31/wdt:P279* wd:Q7843791.",["P112","P488","P1037","P137"],2000],
 ["world","Consulate general","Scale world depth consulates general","?item wdt:P31/wdt:P279* wd:Q372690.",["P112","P488","P1037","P137"],1500],
 ["world","Diplomatic mission","Scale world depth diplomatic missions","?item wdt:P31/wdt:P279* wd:Q213283.",["P112","P488","P1037","P137"],6000],
 ["world","Intergovernmental organization","Scale world depth intergovernmental organizations","?item wdt:P31/wdt:P279* wd:Q245065.",["P112","P488","P1037"],300],
 ["world","Non-governmental organization","Scale world depth non-governmental organizations (subclasses)","?item wdt:P31/wdt:P279* wd:Q79913.",["P112","P488","P1037"],6000],
 ["world","Aid agency","Scale world depth aid agencies","?item wdt:P31/wdt:P279* wd:Q336473.",["P112","P488","P1037"],300],
 ["world","Military alliance","Scale world depth military alliances","?item wdt:P31/wdt:P279* wd:Q1127126.",["P112","P488","P1037"],100],
 ["world","International court","Scale world depth international courts","?item wdt:P31/wdt:P279* wd:Q1262438.",["P112","P488","P1037"],100],
 ["world","Peace treaty","Scale world depth peace treaties","?item wdt:P31/wdt:P279* wd:Q625298.",["P1891"],500],
 ["world","Armistice","Scale world depth armistices","?item wdt:P31/wdt:P279* wd:Q107706.",["P1891"],100],
 ["world","International organization","Scale world depth international organizations (subclasses)","?item wdt:P31/wdt:P279+ wd:Q484652.",["P112","P488","P1037"],800],
 ["world","Treaty","Scale world depth treaties (subclasses)","?item wdt:P31/wdt:P279+ wd:Q131569.",["P1891"],4000],
 ["world","Written work","Scale world depth international relations written works (main subject)","?item wdt:P921 wd:Q166542. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],300],
 ["world","Written work","Scale world depth diplomacy written works (main subject)","?item wdt:P921 wd:Q1889. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],150],
 ["world","Written work","Scale world depth foreign policy written works (main subject)","?item wdt:P921 wd:Q181648. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],300],
 ["world","Written work","Scale world depth international law written works (main subject)","?item wdt:P921 wd:Q4394526. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],200],
 ["world","Written work","Scale world depth human rights written works (main subject)","?item wdt:P921 wd:Q8458. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],300],
 ["world","Written work","Scale world depth globalization written works (main subject)","?item wdt:P921 wd:Q7181. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],200],
 ["world","Written work","Scale world depth geopolitics written works (main subject)","?item wdt:P921 wd:Q159385. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],200],
 ["world","Diplomat","Scale world depth diplomats",personWhere(OCC.diplomat,false),[],8000,{role:"Diplomat"}],
 ["world","Diplomat","Scale world depth ambassadors",personWhere(OCC.ambassador,false),[],2500,{role:"Diplomat"}],
 ["world","Diplomat","Scale world depth consuls",personWhere(OCC.consul,false),[],1000,{role:"Diplomat"}],
 ["world","Diplomat","Scale world depth foreign ministers",personWhere(OCC.foreignMinister,false),[],500,{role:"Diplomat"}],
 ["world","World professional","Scale world depth humanitarians",personWhere(OCC.humanitarian,false),[],800,{role:"World professional"}],
 ["world","World professional","Scale world depth interpreters",personWhere(OCC.interpreter,false),[],2500,{role:"World professional"}],
 ["world","World professional","Scale world depth geographers",personWhere(OCC.geographer,false),[],4000,{role:"World professional"}],
 ["world","World professional","Scale world depth cartographers",personWhere(OCC.cartographer,false),[],2000,{role:"World professional"}],
 ["world","World professional","Scale world depth explorers",personWhere(OCC.explorer,false),[],2500,{role:"World professional"}],
 ["world","World professional","Scale world depth linguists",personWhere(OCC.linguist,false),[],4000,{role:"World professional"}],
 ["world","World professional","Scale world depth human rights defenders",personWhere(OCC.humanRightsDefender,false),[],3000,{role:"World professional"}],
];
// Region depth, Dec 27, 2026: target 100,000 sourced credits per region
// (Africa, Asia, Europe, North America, South America, Oceania).
// Continent QIDs verified by label Dec 27, 2026: Africa Q15, Asia Q48,
// Europe Q46, North America Q49, South America Q18, Oceania Q55643.
// Selection forces a stated country on the continent (country of origin
// P495 for works, country P17 for organizations, citizenship P27 for
// people), so every row carries its region from the source statement,
// never guessed from a name. Re-adding an existing claim fills its
// missing region instead of duplicating it. Every label contains
// "region depth" so SUPPLEMENT_ONLY="region depth" runs exactly this
// pass; SUPPLEMENT_ONLY="region depth Africa" runs one region.
// Wikidata structured data is CC0, cited per claim to the item page.
const CONTINENTS=[["Africa","Q15"],["Asia","Q48"],["Europe","Q46"],["North America","Q49"],["South America","Q18"],["Oceania","Q55643"]];
for(const [region,continent] of CONTINENTS){
 const origin=instance=>`?item wdt:P31 wd:${instance}; wdt:P495 ?country. ?country wdt:P30 wd:${continent}.`;
 const located=instance=>`?item wdt:P31 wd:${instance}; wdt:P17 ?country. ?country wdt:P30 wd:${continent}.`;
 const locatedSub=instance=>`?item wdt:P31/wdt:P279* wd:${instance}; wdt:P17 ?country. ?country wdt:P30 wd:${continent}.`;
 const citizen=occupations=>`?item wdt:P106 ?occupation. VALUES ?occupation { ${occupations.map(o=>"wd:"+o).join(" ")} } ?item wdt:P27 ?country. ?country wdt:P30 wd:${continent}.`;
 const R={region};
 SCALE_CREDIT_QUERIES.push(
  ["tv-film","Film",`Scale region depth ${region} films`,origin("Q11424"),["P57","P58","P161","P162"],8000,null,R],
  ["tv-film","Television series",`Scale region depth ${region} TV series`,origin("Q5398426"),["P170","P57","P161"],4000,null,R],
  ["music","Album",`Scale region depth ${region} albums`,origin("Q482994"),["P175","P86","P162"],8000,null,R],
  ["music","Song",`Scale region depth ${region} songs`,origin("Q7366"),["P175","P86","P676"],4000,null,R],
  ["books","Book",`Scale region depth ${region} literary works`,origin("Q7725634"),["P50","P655","P110","P98"],8000,null,R],
  ["business-economy","Company",`Scale region depth ${region} companies`,located("Q783794"),["P112","P169"],5000,null,R],
  ["technology-ai","Software",`Scale region depth ${region} software`,origin("Q7397"),["P178","P170"],3000,null,R],
  ["technology-ai","Website",`Scale region depth ${region} websites`,origin("Q35127"),["P112","P178"],3000,null,R],
  ["education","University",`Scale region depth ${region} universities`,located("Q3918"),["P112"],3000,null,R],
  ["education","School",`Scale region depth ${region} schools`,located("Q3914"),["P112"],3000,null,R],
  ["local-community","Newspaper",`Scale region depth ${region} newspapers`,located("Q11032"),["P112","P5769","P98"],3000,null,R],
  ["local-community","Museum",`Scale region depth ${region} museums`,located("Q33506"),["P112","P1037"],3000,null,R],
  ["local-community","Library",`Scale region depth ${region} libraries`,located("Q7075"),["P112"],2000,null,R],
  ["sports","Sports team",`Scale region depth ${region} sports teams`,locatedSub("Q12973014"),["P112"],3000,null,R],
  ["politics-government","Political party",`Scale region depth ${region} political parties`,locatedSub("Q7278"),["P112","P488"],3000,null,R],
  ["politics-government","Government agency",`Scale region depth ${region} government agencies`,locatedSub("Q327333"),["P112","P170","P1037"],3000,null,R],
  ["science-health","Hospital",`Scale region depth ${region} hospitals`,located("Q16917"),["P112"],2000,null,R],
  ["science-health","Research institute",`Scale region depth ${region} research institutes`,located("Q31855"),["P112"],2000,null,R],
  ["fashion","Fashion designer",`Scale region depth ${region} fashion designers`,citizen(OCC.fashionDesigner),[],3000,{role:"Fashion designer"},R],
  ["beauty","Beauty professional",`Scale region depth ${region} beauty professionals`,citizen(OCC.beauty),[],3000,{role:"Beauty professional"},R],
  ["internet-culture","Internet creator",`Scale region depth ${region} internet creators`,citizen(OCC.internet),[],3000,{role:"Internet creator"},R],
  ["sports","Athlete",`Scale region depth ${region} athletes`,citizen(OCC.athlete),[],4000,{role:"Athlete"},R],
  ["politics-government","Politician",`Scale region depth ${region} politicians`,citizen(OCC.politician),[],4000,{role:"Politician"},R],
  ["world","Diplomat",`Scale region depth ${region} diplomats`,citizen(OCC.diplomat),[],3000,{role:"Diplomat"},R],
  ["crime-courts","Legal professional",`Scale region depth ${region} judges`,citizen(OCC.judge),[],3000,{role:"Legal professional"},R],
  ["crime-courts","Legal professional",`Scale region depth ${region} lawyers`,citizen(OCC.lawyer),[],3000,{role:"Legal professional"},R],
 );
}

// Region maker depth, Dec 27, 2026: country of origin (P495) is rare on
// albums and songs (Africa albums returned 10 rows), so works also enter
// by maker citizenship (P27) on the continent. The region then states
// where the maker is a citizen, exactly as the query says, and the
// credit itself is still the named statement on the item page.
for(const [region,continent] of CONTINENTS){
 const makerCitizen=(instance,prop)=>`?item wdt:P31 wd:${instance}; wdt:${prop} ?maker. ?maker wdt:P27 ?country. ?country wdt:P30 wd:${continent}.`;
 const R={region};
 SCALE_CREDIT_QUERIES.push(
  ["music","Album",`Scale region maker depth ${region} albums by performer citizenship`,makerCitizen("Q482994","P175"),["P175","P86","P162"],8000,null,R],
  ["music","Song",`Scale region maker depth ${region} songs by performer citizenship`,makerCitizen("Q7366","P175"),["P175","P86","P676"],8000,null,R],
  ["tv-film","Film",`Scale region maker depth ${region} films by director citizenship`,makerCitizen("Q11424","P57"),["P57","P58","P161","P162"],8000,null,R],
  ["books","Book",`Scale region maker depth ${region} literary works by author citizenship`,makerCitizen("Q7725634","P50"),["P50","P655","P110","P98"],8000,null,R],
  ["tv-film","Television series",`Scale region maker depth ${region} TV by creator citizenship`,makerCitizen("Q5398426","P170"),["P170","P57","P161"],4000,null,R],
 );
}

// Region depth two, Dec 27, 2026: new work types and
// occupations not in the first region pass, same stated-country rule.
// QIDs verified by label Dec 27, 2026: painting Q3305213, sculpture
// Q860861, video game Q7889, comic Q1004, manga Q8274, play Q25379,
// opera Q1344, musical play Q2743, building Q41176, record label
// Q18127, publishing house Q2085381, magazine Q41298, television
// channel Q2001305, film festival Q220505, music festival Q868557,
// airline Q46970, NGO Q79913, labor union Q178790, stadium Q483110,
// bridge Q12280, web series Q526877, programming language Q9143,
// podcast Q20899, webcomic Q213369, radio station Q14350, bank Q22687;
// occupations writer Q36180, journalist Q1930187, actor Q33999, singer
// Q177220, musician Q639669, film director Q2526255, painter Q1028181,
// photographer Q33231, architect Q42973, scientist Q901, professor
// Q121594, teacher Q37226, chef Q3499072, poet Q49757, novelist
// Q6625963, composer Q36834. Labels contain "region depth two".
for(const [region,continent] of CONTINENTS){
 const origin=instance=>`?item wdt:P31 wd:${instance}; wdt:P495 ?country. ?country wdt:P30 wd:${continent}.`;
 const located=instance=>`?item wdt:P31 wd:${instance}; wdt:P17 ?country. ?country wdt:P30 wd:${continent}.`;
 const citizen=occupations=>`?item wdt:P106 ?occupation. VALUES ?occupation { ${occupations.map(o=>"wd:"+o).join(" ")} } ?item wdt:P27 ?country. ?country wdt:P30 wd:${continent}.`;
 const makerCitizen=(instance,prop)=>`?item wdt:P31 wd:${instance}; wdt:${prop} ?maker. ?maker wdt:P27 ?country. ?country wdt:P30 wd:${continent}.`;
 const R={region};
 SCALE_CREDIT_QUERIES.push(
  ["books","Painting",`Scale region depth two ${region} paintings by creator citizenship`,makerCitizen("Q3305213","P170"),["P170"],6000,null,R],
  ["books","Sculpture",`Scale region depth two ${region} sculptures by creator citizenship`,makerCitizen("Q860861","P170"),["P170"],3000,null,R],
  ["internet-culture","Video game",`Scale region depth two ${region} video games`,origin("Q7889"),["P178","P287","P170"],6000,null,R],
  ["books","Comic",`Scale region depth two ${region} comics`,origin("Q1004"),["P50","P110","P170"],3000,null,R],
  ["books","Manga",`Scale region depth two ${region} manga`,origin("Q8274"),["P50","P110","P170"],3000,null,R],
  ["books","Play",`Scale region depth two ${region} plays by author citizenship`,makerCitizen("Q25379","P50"),["P50","P86"],3000,null,R],
  ["music","Opera",`Scale region depth two ${region} operas by composer citizenship`,makerCitizen("Q1344","P86"),["P86","P676"],3000,null,R],
  ["tv-film","Musical",`Scale region depth two ${region} musicals`,origin("Q2743"),["P86","P50","P676"],2000,null,R],
  ["local-community","Building",`Scale region depth two ${region} buildings`,located("Q41176"),["P84"],6000,null,R],
  ["music","Record label",`Scale region depth two ${region} record labels`,located("Q18127"),["P112"],3000,null,R],
  ["books","Publishing house",`Scale region depth two ${region} publishing houses`,located("Q2085381"),["P112"],3000,null,R],
  ["local-community","Magazine",`Scale region depth two ${region} magazines`,located("Q41298"),["P112","P5769","P98"],3000,null,R],
  ["tv-film","Television channel",`Scale region depth two ${region} television channels`,located("Q2001305"),["P112"],2000,null,R],
  ["tv-film","Film festival",`Scale region depth two ${region} film festivals`,located("Q220505"),["P112"],2000,null,R],
  ["music","Music festival",`Scale region depth two ${region} music festivals`,located("Q868557"),["P112"],2000,null,R],
  ["business-economy","Airline",`Scale region depth two ${region} airlines`,located("Q46970"),["P112","P169"],2000,null,R],
  ["business-economy","Bank",`Scale region depth two ${region} banks`,located("Q22687"),["P112"],3000,null,R],
  ["world","Non-governmental organization",`Scale region depth two ${region} NGOs`,located("Q79913"),["P112"],3000,null,R],
  ["business-economy","Labor union",`Scale region depth two ${region} labor unions`,located("Q178790"),["P112"],2000,null,R],
  ["sports","Stadium",`Scale region depth two ${region} stadiums`,located("Q483110"),["P84","P112"],3000,null,R],
  ["local-community","Bridge",`Scale region depth two ${region} bridges`,located("Q12280"),["P84"],3000,null,R],
  ["internet-culture","Web series",`Scale region depth two ${region} web series`,origin("Q526877"),["P170","P57","P161"],2000,null,R],
  ["technology-ai","Programming language",`Scale region depth two ${region} programming languages`,origin("Q9143"),["P287","P178","P170"],1000,null,R],
  ["internet-culture","Podcast",`Scale region depth two ${region} podcasts`,origin("Q20899"),["P170","P371","P112"],3000,null,R],
  ["internet-culture","Webcomic",`Scale region depth two ${region} webcomics`,origin("Q213369"),["P170","P50"],2000,null,R],
  ["local-community","Radio station",`Scale region depth two ${region} radio stations`,located("Q14350"),["P112"],3000,null,R],
  ["books","Writer",`Scale region depth two ${region} writers`,citizen(["Q36180","Q6625963","Q49757"]),[],5000,{role:"Writer"},R],
  ["local-community","Journalist",`Scale region depth two ${region} journalists`,citizen(["Q1930187"]),[],5000,{role:"Journalist"},R],
  ["tv-film","Actor",`Scale region depth two ${region} actors`,citizen(["Q33999"]),[],5000,{role:"Actor"},R],
  ["music","Musician",`Scale region depth two ${region} musicians`,citizen(["Q639669","Q177220","Q36834"]),[],5000,{role:"Musician"},R],
  ["tv-film","Film director",`Scale region depth two ${region} film directors`,citizen(["Q2526255"]),[],4000,{role:"Film director"},R],
  ["books","Painter",`Scale region depth two ${region} painters`,citizen(["Q1028181"]),[],4000,{role:"Painter"},R],
  ["internet-culture","Photographer",`Scale region depth two ${region} photographers`,citizen(["Q33231"]),[],3000,{role:"Photographer"},R],
  ["local-community","Architect",`Scale region depth two ${region} architects`,citizen(["Q42973"]),[],3000,{role:"Architect"},R],
  ["science-health","Scientist",`Scale region depth two ${region} scientists`,citizen(["Q901"]),[],5000,{role:"Scientist"},R],
  ["education","Professor",`Scale region depth two ${region} professors`,citizen(["Q121594","Q37226"]),[],4000,{role:"Professor or teacher"},R],
  ["local-community","Chef",`Scale region depth two ${region} chefs`,citizen(["Q3499072"]),[],2000,{role:"Chef"},R],
 );
}

// Researcher depth, Dec 27, 2026: researcher occupation Q1650915,
// verified by label Dec 27, 2026 ("person who engages in research").
// Same stated-citizenship region rule; labels contain "researcher depth".
for(const [region,continent] of CONTINENTS){
 const citizen=occupations=>`?item wdt:P106 ?occupation. VALUES ?occupation { ${occupations.map(o=>"wd:"+o).join(" ")} } ?item wdt:P27 ?country. ?country wdt:P30 wd:${continent}.`;
 SCALE_CREDIT_QUERIES.push(
  ["science-health","Researcher",`Scale researcher depth ${region} researchers`,citizen(["Q1650915"]),[],5000,{role:"Researcher"},{region}],
 );
}
SCALE_CREDIT_QUERIES.push(
 ["science-health","Researcher","Scale researcher depth researchers global",personWhere(["Q1650915"],false),[],8000,{role:"Researcher"}],
);

// Offset depth, Dec 28, 2026: beauty (7,307 credits), education
// (12,687), and business and economy (15,045) were the three thinnest
// sectors after the world pass. Their first pages were capped samples
// of much larger pools, so this pass pages past those caps with a
// per-query offset (opts.offset, deterministic ORDER BY in
// ingestScaleCredits when offset is set) and adds the adjacent types
// and occupations the earlier passes had not covered. Every label
// contains "offset depth" so SUPPLEMENT_ONLY="offset depth" runs
// exactly this pass. QIDs verified by label Dec 28, 2026: tattoo
// artist Q1861368, beauty contest Q2658935, hair salon Q11265853;
// educational institution Q2385804, college Q189004, academy Q162633,
// primary school Q9842, high school Q9826, textbook Q83790, education
// Q8434, academic Q3400985, librarian Q182436, head teacher Q1056391,
// professor Q121594, teacher Q37226; accountant Q326653, merchant
// Q215536, trader Q3704253, chief financial officer Q623268, chief
// operating officer Q623279, manager Q2462658. Pool sizes counted
// before capping Dec 28, 2026 (beauty professionals combined 5,187,
// beauty brands by industry and founder 404, tattoo artists 435,
// beauty contests 34, hair salons 4; professors and teachers 34,431,
// academics 41,228, librarians 30,488, head teachers 9,194,
// educational institutions including subclasses 9,293, colleges 710,
// academies 738, primary schools 308, high schools 275, textbooks
// 699, education written works 825, universities by founder 514,
// schools by founder 1,081; economists 81,072, entrepreneurs 56,275,
// businesspeople 96,233, businesses by founder or chief executive
// 28,260, merchants 29,665, managers 13,533, accountants 4,027,
// traders 1,337, chief financial officers 248, chief operating
// officers 210), so caps are samples, never a census. Beauty pools
// are mostly exhausted in the open catalog, which is why its page is
// small; fashion and beauty stay separate sectors. One count query
// (secondary schools) returned HTTP 429 and was left out instead of
// retried. Re-added claims dedupe corpus-wide and can only fill a
// missing region, never overwrite one.
SCALE_CREDIT_QUERIES.push(
 ["beauty","Beauty professional","Scale beauty offset depth professionals page two",personWhere(OCC.beauty,false),[],2000,{role:"Beauty professional"},{offset:4000}],
 ["beauty","Beauty professional","Scale beauty offset depth tattoo artists",personWhere(["Q1861368"],false),[],600,{role:"Beauty professional"}],
 ["beauty","Beauty contest","Scale beauty offset depth beauty contests","?item wdt:P31/wdt:P279* wd:Q2658935.",["P112","P170"],200],
 ["beauty","Hair salon","Scale beauty offset depth hair salons","?item wdt:P31/wdt:P279* wd:Q11265853.",["P112"],200],
 ["beauty","Company","Scale beauty offset depth beauty industry companies","?item wdt:P452 ?industry. VALUES ?industry { wd:Q12752882 wd:Q1601153 wd:Q1979901 } ?item wdt:P31/wdt:P279* wd:Q783794.",["P112"],2000],
 ["education","Professor","Scale education offset depth professors and teachers page two",personWhere(["Q121594","Q37226"],false),[],8000,{role:"Professor or teacher"},{offset:8000}],
 ["education","Academic","Scale education offset depth academics page two",personWhere(["Q3400985"],false),[],8000,{role:"Education professional"},{offset:8000}],
 ["education","Librarian","Scale education offset depth librarians",personWhere(["Q182436"],false),[],6000,{role:"Education professional"}],
 ["education","Head teacher","Scale education offset depth head teachers",personWhere(["Q1056391"],false),[],4000,{role:"Education professional"}],
 ["education","Educational institution","Scale education offset depth educational institutions page two","?item wdt:P31/wdt:P279* wd:Q2385804.",["P112"],6000,null,{offset:3000}],
 ["education","College","Scale education offset depth colleges","?item wdt:P31/wdt:P279* wd:Q189004.",["P112"],1000],
 ["education","Academy","Scale education offset depth academies","?item wdt:P31/wdt:P279* wd:Q162633.",["P112"],1000],
 ["education","Primary school","Scale education offset depth primary schools","?item wdt:P31/wdt:P279* wd:Q9842.",["P112"],600],
 ["education","High school","Scale education offset depth high schools","?item wdt:P31/wdt:P279* wd:Q9826.",["P112"],600],
 ["education","Textbook","Scale education offset depth textbooks","?item wdt:P31/wdt:P279* wd:Q83790.",["P50"],1000],
 ["education","Written work","Scale education offset depth education written works (main subject)","?item wdt:P921 wd:Q8434. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],1000],
 ["business-economy","Business professional","Scale business offset depth economists page two",personWhere(OCC.economist,false),[],6000,{role:"Business professional"},{offset:1200}],
 ["business-economy","Business professional","Scale business offset depth entrepreneurs page two",personWhere(OCC.entrepreneur,false),[],6000,{role:"Business professional"},{offset:1200}],
 ["business-economy","Business professional","Scale business offset depth businesspeople page two",personWhere(OCC.businessperson,false),[],6000,{role:"Business professional"},{offset:1200}],
 ["business-economy","Business professional","Scale business offset depth chief executives page two",personWhere(OCC.chiefExecutive,false),[],3000,{role:"Business professional"},{offset:800}],
 ["business-economy","Business professional","Scale business offset depth bankers page two",personWhere(OCC.banker,false),[],4000,{role:"Business professional"},{offset:800}],
 ["business-economy","Business","Scale business offset depth businesses page two","?item wdt:P31 wd:Q4830453.",["P112","P169"],6000,null,{offset:2500}],
 ["business-economy","Public company","Scale business offset depth public companies page two","?item wdt:P31 wd:Q891723.",["P112","P169"],2500,null,{offset:1500}],
 ["business-economy","Business professional","Scale business offset depth merchants",personWhere(["Q215536"],false),[],6000,{role:"Business professional"}],
 ["business-economy","Business professional","Scale business offset depth managers",personWhere(["Q2462658"],false),[],4000,{role:"Business professional"}],
 ["business-economy","Business professional","Scale business offset depth accountants",personWhere(["Q326653"],false),[],4000,{role:"Business professional"}],
 ["business-economy","Business professional","Scale business offset depth traders",personWhere(["Q3704253"],false),[],2000,{role:"Business professional"}],
 ["business-economy","Business professional","Scale business offset depth chief financial and operating officers",personWhere(["Q623268","Q623279"],false),[],1000,{role:"Business professional"}],
);

// News depth two, Dec 28, 2026: crime and courts (21,533 credits) and
// politics and government (28,683) were the two thinnest news sectors
// after the offset pass, and politics/science/news is the standing
// build direction. Science and health already holds 69,315 credits, so
// this pass pages past the capped first samples in politics and crime
// with per-query offsets and adds the adjacent occupations earlier
// passes had not covered. Every label contains "news depth two" so
// SUPPLEMENT_ONLY="news depth two" runs exactly this pass. QIDs verified
// by label and description Dec 28, 2026: civil servant Q212238, mayor
// Q30185, minister Q83307, governor Q132050, senator Q15686806, member
// of parliament Q486839, political activist Q11499147, campaign manager
// Q5027838, detective Q842782, police officer Q384593, sheriff Q578478,
// criminologist Q8142883, forensic scientist Q15941468, public defender
// Q6528049, attorney general Q1501926, solicitor Q14284, barrister
// Q808967, notary Q189010. Caps are samples, never a census. Re-added
// claims dedupe corpus-wide and can only fill a missing region, never
// overwrite one.
SCALE_CREDIT_QUERIES.push(
 ["politics-government","Politician","Scale politics news depth two politicians page two",personWhere(OCC.politician,false),[],6000,{role:"Politician"},{offset:6000}],
 ["politics-government","Political scientist","Scale politics news depth two political scientists page two",personWhere(OCC.politicalScientist,false),[],3000,{role:"Political scientist"},{offset:800}],
 ["politics-government","Government professional","Scale politics news depth two civil servants",personWhere(["Q212238"],false),[],4000,{role:"Government professional"}],
 ["politics-government","Politician","Scale politics news depth two mayors ministers governors",personWhere(["Q30185","Q83307","Q132050"],false),[],4000,{role:"Politician"}],
 ["politics-government","Politician","Scale politics news depth two senators and members of parliament",personWhere(["Q15686806","Q486839"],false),[],4000,{role:"Politician"}],
 ["politics-government","Government professional","Scale politics news depth two political activists and campaign managers",personWhere(["Q11499147","Q5027838"],false),[],2000,{role:"Government professional"}],
 ["politics-government","Political party","Scale politics news depth two political parties page two","?item wdt:P31/wdt:P279* wd:Q7278.",["P112","P488"],3000,null,{offset:1500}],
 ["politics-government","Government agency","Scale politics news depth two government agencies page two","?item wdt:P31/wdt:P279* wd:Q327333.",["P112","P170","P1037"],3000,null,{offset:1500}],
 ["politics-government","Election","Scale politics news depth two elections page two","?item wdt:P31/wdt:P279* wd:Q40231.",["P991","P1346"],3000,null,{offset:1500}],
 ["politics-government","Legislature","Scale politics news depth two legislatures page two","?item wdt:P31/wdt:P279* wd:Q11204.",["P112","P488"],2000,null,{offset:800}],
 ["politics-government","Written work","Scale politics news depth two politics written works page two","?item wdt:P921 wd:Q7163. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],2000,null,{offset:800}],
 ["crime-courts","Legal professional","Scale crime news depth two judges page two",personWhere(OCC.judge,false),[],4000,{role:"Legal professional"},{offset:1000}],
 ["crime-courts","Legal professional","Scale crime news depth two lawyers page two",personWhere(OCC.lawyer,false),[],6000,{role:"Legal professional"},{offset:1000}],
 ["crime-courts","Legal professional","Scale crime news depth two prosecutors page two",personWhere(OCC.prosecutor,false),[],2000,{role:"Legal professional"},{offset:500}],
 ["crime-courts","Legal professional","Scale crime news depth two jurists page two",personWhere(OCC.jurist,false),[],2000,{role:"Legal professional"},{offset:600}],
 ["crime-courts","Law enforcement professional","Scale crime news depth two detectives police officers sheriffs",personWhere(["Q842782","Q384593","Q578478"],false),[],4000,{role:"Law enforcement professional"}],
 ["crime-courts","Legal professional","Scale crime news depth two criminologists and forensic scientists",personWhere(["Q8142883","Q15941468"],false),[],1000,{role:"Legal professional"}],
 ["crime-courts","Legal professional","Scale crime news depth two public defenders attorneys general solicitors barristers notaries",personWhere(["Q6528049","Q1501926","Q14284","Q808967","Q189010"],false),[],3000,{role:"Legal professional"}],
 ["crime-courts","Legal case","Scale crime news depth two legal cases page two","?item wdt:P31/wdt:P279* wd:Q2334719.",["P1594"],4000,null,{offset:2500}],
 ["crime-courts","Court","Scale crime news depth two courts page two","?item wdt:P31/wdt:P279* wd:Q41487.",["P112","P488","P1037"],1500,null,{offset:600}],
 ["crime-courts","Prison","Scale crime news depth two prisons page two","?item wdt:P31 wd:Q40357.",["P137","P112","P84"],2000,null,{offset:1000}],
 ["crime-courts","Written work","Scale crime news depth two law written works page two","?item wdt:P921 wd:Q7748. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],1500,null,{offset:600}],
);

// Internet depth, Dec 28, 2026: internet culture (27,956 credits) was
// the thinnest buildable sector, since beauty pools are mostly
// exhausted and fashion and beauty stay separate. This pass pages past
// the capped first samples of the existing internet queries with
// per-query offsets and adds the adjacent occupations and work types
// earlier passes had not covered. Every label contains "internet
// depth" so SUPPLEMENT_ONLY="internet depth" runs exactly this pass.
// QIDs verified by label and description Dec 28, 2026: content creator
// Q109459317, digital creator Q111263847, TikToker Q94791573, VTuber
// Q55155641, vlogger Q4110598, professional gamer Q4379701,
// speedrunner Q65010019, Let's Player Q88214548, video game designer Q18882335, video game
// developer (person) Q58287519, video game artist Q3191582, level
// designer Q63852516, game programmer Q863368, modder Q107636670, machinima maker Q50280805,
// esports commentator Q63349295, video game journalist Q48375857,
// online community manager Q2633287, social media manager Q2296674,
// webmaster Q41674; podcast episode Q61855877, YouTube channel
// Q17558136, blog Q30849, vlog Q674926, internet meme Q2927074, viral
// video Q1030329, video game series Q7058673, online game Q116634,
// browser game Q848991, mobile game Q1121542, alternate reality game
// Q438419, video game mod Q865493, wiki Q171, internet forum Q168210.
// Existing internet occupations verified the same day: YouTuber
// Q17125263, online streamer Q57414145, Twitch streamer Q50279140,
// blogger Q8246794, podcaster Q15077007, influencer Q2906862, internet
// celebrity Q2045208, photographer Q33231, video game Q7889, web
// series Q526877, webcomic Q213369, podcast Q20899. Pool sizes counted
// before capping Dec 28, 2026 (existing internet occupations 20,614
// people combined; content creators 1,143, digital creators 284,
// TikTokers 755, VTubers 752, vloggers 968, professional gamers
// 3,747, video game designers 471, developers 1,324, artists 126,
// game programmers 250, esports commentators 84, video game
// journalists 177, photographers 99,757; video games 47,876 credit
// rows direct and 55,398 including subclasses, podcast episodes
// 17,812 rows, web series 4,700, webcomics 586, podcasts 13, YouTube
// channels 257, blogs 334, internet memes 116, viral videos 22, video
// game series 1,353, online games 18, browser games 42, mobile games
// 6, alternate reality games 16, video game mods 88, wikis 51,
// internet forums 29), so caps are samples, never a census. The
// podcast show pool is 13 rows, which is why episodes carry the
// format. Re-added claims dedupe corpus-wide and can only fill a
// missing region, never overwrite one.
SCALE_CREDIT_QUERIES.push(
 ["internet-culture","Internet creator","Scale internet depth creators page two",personWhere(OCC.internet,false),[],8000,{role:"Internet creator"},{offset:4800}],
 ["internet-culture","Internet creator","Scale internet depth creators page three",personWhere(OCC.internet,false),[],8000,{role:"Internet creator"},{offset:12800}],
 ["internet-culture","Internet creator","Scale internet depth content creators tiktokers vtubers vloggers",personWhere(["Q109459317","Q111263847","Q94791573","Q55155641","Q4110598"],false),[],4000,{role:"Internet creator"}],
 ["internet-culture","Internet creator","Scale internet depth professional gamers and speedrunners",personWhere(["Q4379701","Q65010019","Q88214548"],false),[],4000,{role:"Internet creator"}],
 ["internet-culture","Video game professional","Scale internet depth video game designers developers artists programmers",personWhere(["Q18882335","Q58287519","Q3191582","Q63852516","Q863368","Q107636670","Q50280805"],false),[],3000,{role:"Video game professional"}],
 ["internet-culture","Internet creator","Scale internet depth esports commentators and video game journalists",personWhere(["Q63349295","Q48375857"],false),[],400,{role:"Internet creator"}],
 ["internet-culture","Internet creator","Scale internet depth community and social media managers webmasters",personWhere(["Q2633287","Q2296674","Q41674"],false),[],400,{role:"Internet creator"}],
 ["internet-culture","Photographer","Scale internet depth photographers page two",personWhere(["Q33231"],false),[],6000,{role:"Photographer"},{offset:10000}],
 ["internet-culture","Video game","Scale internet depth video games page two","?item wdt:P31 wd:Q7889.",["P178","P287","P170"],8000,null,{offset:8000}],
 ["internet-culture","Video game","Scale internet depth video games page three","?item wdt:P31 wd:Q7889.",["P178","P287","P170"],8000,null,{offset:16000}],
 ["internet-culture","Video game","Scale internet depth video games page four","?item wdt:P31 wd:Q7889.",["P178","P287","P170"],8000,null,{offset:24000}],
 ["internet-culture","Podcast episode","Scale internet depth podcast episodes","?item wdt:P31 wd:Q61855877.",["P170","P371","P50"],8000],
 ["internet-culture","Web series","Scale internet depth web series page two","?item wdt:P31 wd:Q526877.",["P170","P57","P161"],3000,null,{offset:2000}],
 ["internet-culture","Webcomic","Scale internet depth webcomics page two","?item wdt:P31 wd:Q213369.",["P170","P50"],400,null,{offset:400}],
 ["internet-culture","Podcast","Scale internet depth podcasts","?item wdt:P31 wd:Q20899.",["P170","P371","P112"],100],
 ["internet-culture","YouTube channel","Scale internet depth youtube channels","?item wdt:P31 wd:Q17558136.",["P112","P170"],400],
 ["internet-culture","Blog","Scale internet depth blogs","?item wdt:P31 wd:Q30849.",["P112","P170","P50"],500],
 ["internet-culture","Internet meme","Scale internet depth internet memes","?item wdt:P31 wd:Q2927074.",["P170","P50"],200],
 ["internet-culture","Viral video","Scale internet depth viral videos","?item wdt:P31 wd:Q1030329.",["P170","P57"],100],
 ["internet-culture","Video game series","Scale internet depth video game series","?item wdt:P31 wd:Q7058673.",["P178","P170","P112"],1500],
 ["internet-culture","Video game","Scale internet depth online browser and mobile games","?item wdt:P31 ?type. VALUES ?type { wd:Q116634 wd:Q848991 wd:Q1121542 }",["P178","P287","P170"],200],
 ["internet-culture","Alternate reality game","Scale internet depth alternate reality games","?item wdt:P31 wd:Q438419.",["P170","P178"],100],
 ["internet-culture","Video game mod","Scale internet depth video game mods","?item wdt:P31 wd:Q865493.",["P170","P178"],200],
 ["internet-culture","Wiki","Scale internet depth wikis and internet forums","?item wdt:P31 ?type. VALUES ?type { wd:Q171 wd:Q168210 }",["P112","P170"],200],
 ["internet-culture","Vlog","Scale internet depth vlogs","?item wdt:P31 wd:Q674926.",["P170","P112"],100],
);

// Thin sectors depth, Dec 28, 2026: after the internet pass, education
// (33,180 credits), fashion (33,862), climate and environment
// (34,342), and technology and AI (36,553) were the thinnest buildable
// sectors; beauty (7,735) pools are mostly exhausted and fashion and
// beauty stay separate. This pass pages past the capped samples those
// sectors already hold, at smaller caps than the offset pass because
// its 8,000-row ordered professors and teachers query timed out at
// the source. Every label contains "thin sectors depth" so
// SUPPLEMENT_ONLY="thin sectors depth" runs exactly this pass. No new
// QIDs: every occupation and type below was verified by label in the
// Dec 27-28, 2026 passes above, and pool sizes counted then
// (professors and teachers 34,431, academics 41,228, librarians
// 30,488, head teachers 9,194, educational institutions 9,293) mean
// these caps are samples, never a census. Re-added claims dedupe
// corpus-wide and can only fill a missing region, never overwrite one.
SCALE_CREDIT_QUERIES.push(
 ["education","Professor","Scale education thin sectors depth professors and teachers retry page two",personWhere(["Q121594","Q37226"],false),[],4000,{role:"Professor or teacher"},{offset:8000}],
 ["education","Professor","Scale education thin sectors depth professors and teachers page three",personWhere(["Q121594","Q37226"],false),[],4000,{role:"Professor or teacher"},{offset:12000}],
 ["education","Academic","Scale education thin sectors depth academics page three",personWhere(["Q3400985"],false),[],4000,{role:"Education professional"},{offset:16000}],
 ["education","Academic","Scale education thin sectors depth academics page four",personWhere(["Q3400985"],false),[],4000,{role:"Education professional"},{offset:20000}],
 ["education","Librarian","Scale education thin sectors depth librarians page two",personWhere(["Q182436"],false),[],4000,{role:"Education professional"},{offset:6000}],
 ["education","Head teacher","Scale education thin sectors depth head teachers page two",personWhere(["Q1056391"],false),[],3000,{role:"Education professional"},{offset:4000}],
 ["education","Educational institution","Scale education thin sectors depth educational institutions page three","?item wdt:P31/wdt:P279* wd:Q2385804.",["P112"],2000,null,{offset:9000}],
 ["fashion","Fashion designer","Scale fashion thin sectors depth fashion designers page two",personWhere(OCC.fashionDesigner,false),[],4000,{role:"Fashion designer"},{offset:8000}],
 ["fashion","Designer","Scale fashion thin sectors depth jewelry designers page two",personWhere(["Q2519376"],false),[],3000,{role:"Designer"},{offset:5000}],
 ["fashion","Model","Scale fashion thin sectors depth fashion models page two",personWhere(OCC.fashionModel,false),[],3000,{role:"Model"},{offset:3500}],
 ["fashion","Model","Scale fashion thin sectors depth models page two",personWhere(OCC.model,false),[],3000,{role:"Model"},{offset:3000}],
 ["fashion","Designer","Scale fashion thin sectors depth costume designers page two",personWhere(["Q1323191"],false),[],2000,{role:"Designer"},{offset:3000}],
 ["fashion","Garment","Scale fashion thin sectors depth garments page two","?item wdt:P31/wdt:P279* wd:Q11460.",["P287","P170"],3000,null,{offset:3000}],
 ["fashion","Fashion professional","Scale fashion thin sectors depth goldsmiths page two",personWhere(OCC.goldsmith,false),[],2000,{role:"Fashion professional"},{offset:3000}],
 ["fashion","Fashion professional","Scale fashion thin sectors depth tailors page two",personWhere(OCC.tailor,false),[],2000,{role:"Fashion professional"},{offset:2500}],
 ["climate-environment","Protected area","Scale climate thin sectors depth protected areas page two","?item wdt:P31/wdt:P279+ wd:Q473972.",["P137","P112"],3000,null,{offset:4000}],
 ["climate-environment","Environmental professional","Scale climate thin sectors depth botanists page two",personWhere(OCC.botanist,false),[],2000,{role:"Environmental professional"},{offset:2000}],
 ["climate-environment","Environmental professional","Scale climate thin sectors depth marine biologists page two",personWhere(OCC.marineBiologist,false),[],2000,{role:"Environmental professional"},{offset:2200}],
 ["climate-environment","Environmental professional","Scale climate thin sectors depth meteorologists page two",personWhere(OCC.meteorologist,false),[],1500,{role:"Environmental professional"},{offset:1500}],
 ["climate-environment","Environmental professional","Scale climate thin sectors depth zoologists page two",personWhere(OCC.zoologist,false),[],1500,{role:"Environmental professional"},{offset:1500}],
 ["climate-environment","Environmental professional","Scale climate thin sectors depth oceanographers page two",personWhere(OCC.oceanographer,false),[],1500,{role:"Environmental professional"},{offset:1700}],
 ["climate-environment","Environmental professional","Scale climate thin sectors depth foresters page two",personWhere(OCC.forester,false),[],1500,{role:"Environmental professional"},{offset:1500}],
 ["climate-environment","Environmental professional","Scale climate thin sectors depth geologists page two",personWhere(OCC.geologist,false),[],1500,{role:"Environmental professional"},{offset:1500}],
 ["climate-environment","Environmental professional","Scale climate thin sectors depth entomologists page two",personWhere(OCC.entomologist,false),[],1500,{role:"Environmental professional"},{offset:1500}],
 ["climate-environment","Environmental professional","Scale climate thin sectors depth landscape architects page two",personWhere(OCC.landscapeArchitect,false),[],1500,{role:"Environmental professional"},{offset:1500}],
 ["technology-ai","Software","Scale technology thin sectors depth software page two","?item wdt:P31/wdt:P279+ wd:Q7397.",["P178","P170"],4000,null,{offset:6000}],
 ["technology-ai","Technology professional","Scale technology thin sectors depth computer scientists page two",personWhere(OCC.computerScientist,false),[],3000,{role:"Technology professional"},{offset:4000}],
 ["technology-ai","Technology professional","Scale technology thin sectors depth programmers page two",personWhere(OCC.programmer,false),[],2000,{role:"Technology professional"},{offset:3000}],
 ["technology-ai","Website","Scale technology thin sectors depth websites page two","?item wdt:P31/wdt:P279+ wd:Q35127.",["P112","P178"],2000,null,{offset:3000}],
 ["technology-ai","Application software","Scale technology thin sectors depth application software page two","?item wdt:P31/wdt:P279* wd:Q166142.",["P178","P170"],2000,null,{offset:3000}],
 // Sector expansion, Dec 29, 2026: twenty-five sectors. Every label
 // contains "sector expansion" so SUPPLEMENT_ONLY="sector expansion"
 // runs exactly this pass. QIDs verified by label Dec 29, 2026.
 ["theater-dance","Playwright","Scale sector expansion playwrights",personWhere(["Q214917"],false),[],8000,{role:"Writer"}],
 ["theater-dance","Dancer","Scale sector expansion dancers",personWhere(["Q5716684"],false),[],8000,{role:"Performer"}],
 ["theater-dance","Choreographer","Scale sector expansion choreographers",personWhere(["Q2490358"],false),[],3000,{role:"Creator"}],
 ["theater-dance","Stage actor","Scale sector expansion stage actors",personWhere(["Q2259451"],false),[],8000,{role:"Actor"}],
 ["theater-dance","Theatre director","Scale sector expansion theatre directors",personWhere(["Q3387717"],false),[],4000,{role:"Director"}],
 ["theater-dance","Theatre","Scale sector expansion theatres","?item wdt:P31/wdt:P279* wd:Q11635.",["P112","P1037","P84"],6000],
 ["comics-graphic-storytelling","Cartoonist","Scale sector expansion cartoonists",personWhere(["Q1114448"],false),[],8000,{role:"Illustrator"}],
 ["comics-graphic-storytelling","Comics artist","Scale sector expansion comics artists",personWhere(["Q715301","Q3285854","Q3285832"],false),[],8000,{role:"Illustrator"}],
 ["comics-graphic-storytelling","Comic","Scale sector expansion comics","?item wdt:P31/wdt:P279* wd:Q1004.",["P50","P110","P170"],12000],
 ["comics-graphic-storytelling","Manga","Scale sector expansion manga","?item wdt:P31/wdt:P279* wd:Q8274.",["P50","P110","P170"],6000],
 ["games","Video game","Scale sector expansion video games","?item wdt:P31/wdt:P279* wd:Q7889.",["P178","P170"],30000],
 ["games","Board game","Scale sector expansion board games","?item wdt:P31/wdt:P279* wd:Q131436.",["P170","P178"],6000],
 ["games","Game designer","Scale sector expansion game designers",personWhere(["Q3630699"],false),[],6000,{role:"Designer"}],
 ["games","Video game developer","Scale sector expansion video game developers",personWhere(["Q58287519"],false),[],8000,{role:"Video game professional"}],
 ["food-agriculture","Restaurant","Scale sector expansion restaurants","?item wdt:P31/wdt:P279* wd:Q11707.",["P112","P137"],12000],
 ["food-agriculture","Farmer","Scale sector expansion farmers",personWhere(["Q131512"],false),[],8000,{role:"Creator"}],
 ["food-agriculture","Agronomist","Scale sector expansion agronomists",personWhere(["Q1781198"],false),[],4000,{role:"Researcher"}],
 ["food-agriculture","Chef","Scale sector expansion chefs",personWhere(["Q3499072"],false),[],8000,{role:"Chef"}],
 ["travel-hospitality","Hotel","Scale sector expansion hotels","?item wdt:P31/wdt:P279* wd:Q27686.",["P112","P137","P84"],12000],
 ["travel-hospitality","Airline","Scale sector expansion airlines","?item wdt:P31/wdt:P279* wd:Q46970.",["P112","P137"],4000],
 ["travel-hospitality","Airport","Scale sector expansion airports","?item wdt:P31/wdt:P279* wd:Q1248784.",["P112","P137","P84"],8000],
 ["housing-cities","Urban planner","Scale sector expansion urban planners",personWhere(["Q131062"],false),[],6000,{role:"Architect"}],
 ["housing-cities","Housing association","Scale sector expansion housing associations","?item wdt:P31/wdt:P279* wd:Q8207109.",["P112","P137"],4000],
 ["housing-cities","Building","Scale sector expansion buildings page two","?item wdt:P31/wdt:P279* wd:Q41176.",["P84"],20000,null,{offset:6000}],
 ["labor-work","Labor union","Scale sector expansion labor unions","?item wdt:P31/wdt:P279* wd:Q178790.",["P112","P488"],8000],
 ["labor-work","Trade unionist","Scale sector expansion trade unionists",personWhere(["Q15627169"],false),[],8000,{role:"Business professional"}],
 ["labor-work","Labor leader","Scale sector expansion labor leaders",personWhere(["Q50768646"],false),[],3000,{role:"Business professional"}],
 ["journalism-media-advertising","Advertising agency","Scale sector expansion advertising agencies","?item wdt:P31/wdt:P279* wd:Q216931.",["P112","P169"],6000],
 ["journalism-media-advertising","Media proprietor","Scale sector expansion media proprietors",personWhere(["Q1420621"],false),[],3000,{role:"Business professional"}],
 ["journalism-media-advertising","Journalist","Scale sector expansion journalists page two",personWhere(["Q1930187"],false),[],20000,{role:"Journalist"},{offset:21000}],
 ["health-medicine","Hospital","Scale sector expansion hospitals page two","?item wdt:P31/wdt:P279* wd:Q16917.",["P112","P137"],12000,null,{offset:3200}],
 ["science-space","Scholarly article","Scale sector expansion scholarly articles page two","?item wdt:P1433 ?journal.",["P50"],60000,null,{offset:40000}],
 ["science-space","Researcher","Scale sector expansion researchers page two",personWhere(["Q1650915"],false),[],20000,{role:"Researcher"},{offset:21000}],
 ["art-design-architecture","Painting","Scale sector expansion paintings page two","?item wdt:P31/wdt:P279* wd:Q3305213.",["P170"],30000,null,{offset:24000}],

);


// Philosophy, religion and spirituality, Dec 28, 2026: one new sector
// after world, so culture stays first and the six culture sectors are
// unchanged. Philosophy, religion, theology, and astrology share the
// sector because journalists check them on the same beats and the same
// people and texts cross between them; astrology is a named sub-lane in
// the taxonomy, not a separate sector. Honesty rule: an astrology or
// religion credit is a sourced belief, practice, role, or authorship
// claim. Sourced means an inspectable source supports that credit, not
// that a belief, reading, or prediction is true, and no query below
// models a prediction as a verified fact. QIDs verified by label
// Dec 28, 2026: philosopher, ethicist, logician, metaphysician,
// theologian, historian of religion, astrologer, priest, Catholic
// priest, rabbi, imam, pastor, bishop, monk, Buddhist monk, nun,
// religious leader, clergy, cleric, missionary, prophet, saint,
// ayatollah, pope, cardinal, archbishop, deacon, chaplain, Christian
// minister; religious organization, church building, mosque,
// synagogue, temple, cathedral, monastery, convent, shrine, religious
// text, religious denomination, religious movement, philosophy
// journal; main subjects philosophy, religion, religious studies,
// theology, and astrology. Every label contains
// "philosophy religion spirituality" so
// SUPPLEMENT_ONLY="philosophy religion spirituality" runs exactly this
// pass. Caps are bounded samples, never a census.
SCALE_CREDIT_QUERIES.push(
 ["philosophy-religion-spirituality","Philosopher","Scale philosophy religion spirituality philosophers",personWhere(["Q4964182"],false),[],6000,{role:"Philosopher"}],
 ["philosophy-religion-spirituality","Philosopher","Scale philosophy religion spirituality ethicists logicians metaphysicians",personWhere(["Q5403434","Q14565331","Q16743941"],false),[],2000,{role:"Philosopher"}],
 ["philosophy-religion-spirituality","Theologian","Scale philosophy religion spirituality theologians and historians of religion",personWhere(["Q1234713","Q55737401","Q17488357"],false),[],4000,{role:"Theologian"}],
 ["philosophy-religion-spirituality","Astrologer","Scale philosophy religion spirituality astrologers",personWhere(["Q155647"],false),[],3000,{role:"Astrologer"}],
 ["philosophy-religion-spirituality","Religious professional","Scale philosophy religion spirituality clergy and religious leaders",personWhere(["Q42603","Q250867","Q133485","Q125482","Q152002","Q29182","Q733786","Q854997","Q191808","Q15995642","Q177826","Q2259532","Q219477","Q42857","Q43115","Q184402","Q19546","Q45722","Q49476","Q161944","Q208762","Q1423891"],false),[],8000,{role:"Religious professional"}],
 ["philosophy-religion-spirituality","Religious organization","Scale philosophy religion spirituality religious organizations","?item wdt:P31/wdt:P279* wd:Q1530022.",["P112","P170","P488","P1037"],3000],
 ["philosophy-religion-spirituality","Church","Scale philosophy religion spirituality churches","?item wdt:P31 wd:Q16970.",["P112","P84","P137","P170"],2000],
 ["philosophy-religion-spirituality","Mosque","Scale philosophy religion spirituality mosques","?item wdt:P31 wd:Q32815.",["P112","P84","P137","P170"],1000],
 ["philosophy-religion-spirituality","Synagogue","Scale philosophy religion spirituality synagogues","?item wdt:P31 wd:Q34627.",["P112","P84","P137","P170"],500],
 ["philosophy-religion-spirituality","Temple","Scale philosophy religion spirituality temples","?item wdt:P31 wd:Q44539.",["P112","P84","P137","P170"],1000],
 ["philosophy-religion-spirituality","Cathedral","Scale philosophy religion spirituality cathedrals","?item wdt:P31 wd:Q2977.",["P112","P84","P137","P170"],500],
 ["philosophy-religion-spirituality","Monastery","Scale philosophy religion spirituality monasteries and convents","?item wdt:P31 ?type. VALUES ?type { wd:Q44613 wd:Q1128397 }",["P112","P84","P137","P170"],500],
 ["philosophy-religion-spirituality","Religious text","Scale philosophy religion spirituality religious texts","?item wdt:P31/wdt:P279* wd:Q179461.",["P50","P655","P110","P98","P170"],3000],
 ["philosophy-religion-spirituality","Religious denomination or movement","Scale philosophy religion spirituality denominations and movements","?item wdt:P31 ?type. VALUES ?type { wd:Q13414953 wd:Q1826286 }",["P112","P170"],2000],
 ["philosophy-religion-spirituality","Philosophy journal","Scale philosophy religion spirituality philosophy journals","?item wdt:P31 wd:Q116871548.",["P112","P5769","P98"],1000],
 ["philosophy-religion-spirituality","Scholarly article","Scale philosophy religion spirituality scholarly articles main subject","?item wdt:P921 ?subject; wdt:P1433 ?journal. VALUES ?subject { wd:Q5891 wd:Q9174 wd:Q34187 wd:Q34178 wd:Q34362 }",["P50"],8000],
 ["philosophy-religion-spirituality","Written work","Scale philosophy religion spirituality written works main subject","?item wdt:P921 ?subject. VALUES ?subject { wd:Q5891 wd:Q9174 wd:Q34187 wd:Q34178 wd:Q34362 } FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50","P655","P110","P98"],6000],
);

// Labor and work depth, Dec 29, 2026: labor and work held 8,194
// credits (labor unions, trade unionists, and labor leaders from the
// sector expansion pass), the thinnest buildable sector; beauty at
// 7,735 is thinner but its open-catalog pools are documented
// exhausted above. Narrow, bounded queries like the earlier depth
// passes; every label contains "labor depth" so
// SUPPLEMENT_ONLY="labor depth" runs exactly this pass. QIDs verified
// by label via wbsearchentities Dec 29, 2026: labor movement Q208701,
// labor union Q178790, trade unionism Q49780, strike Q49776, labour
// economics Q28161, occupational health and safety Q629029, minimum
// wage Q186228, collective bargaining Q452421, labor law Q628967,
// industrial relations Q932071, working class Q191159, unemployment
// Q41171, child labour Q192571, gig economy Q51711208, wage Q6821213,
// salary Q194489, trade union federation Q10280784, employers'
// organization Q627272, labor dispute Q5782934, trade unionist
// Q15627169, labor leader Q50768646, union organizer Q7886765, labor
// economist Q21546011, miner Q820037, coal miner Q21468747,
// construction worker Q811122, electrician Q165029, plumber Q252924,
// carpenter Q154549, welder Q836328, machinist Q196721, truck driver
// Q508846, stevedore Q1537445, steelworker Q137964886, factory worker
// Q87285943, mill worker Q137184239, textile worker Q66035178,
// mechanic Q327029, blacksmith Q1639825, railway worker Q7063944,
// ironworker Q3069732, pipefitter Q5407416, boilermaker Q520895.
// Person credits use the Labor professional role. Caps are bounded
// samples, never a census, and re-added claims dedupe corpus-wide.
SCALE_CREDIT_QUERIES.push(
 ["labor-work","Written work","Scale labor depth labor movement written works (main subject)","?item wdt:P921 wd:Q208701. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],2000],
 ["labor-work","Written work","Scale labor depth trade unionism written works (main subject)","?item wdt:P921 ?subject. VALUES ?subject { wd:Q49780 wd:Q178790 } FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],1500],
 ["labor-work","Written work","Scale labor depth strike written works (main subject)","?item wdt:P921 wd:Q49776. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],1000],
 ["labor-work","Written work","Scale labor depth labour economics written works (main subject)","?item wdt:P921 wd:Q28161. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],1500],
 ["labor-work","Written work","Scale labor depth occupational safety written works (main subject)","?item wdt:P921 wd:Q629029. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],1500],
 ["labor-work","Written work","Scale labor depth wages and bargaining written works (main subject)","?item wdt:P921 ?subject. VALUES ?subject { wd:Q186228 wd:Q452421 wd:Q6821213 wd:Q194489 } FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],1500],
 ["labor-work","Written work","Scale labor depth labor law and industrial relations written works (main subject)","?item wdt:P921 ?subject. VALUES ?subject { wd:Q628967 wd:Q932071 } FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],1500],
 ["labor-work","Written work","Scale labor depth working class and unemployment written works (main subject)","?item wdt:P921 ?subject. VALUES ?subject { wd:Q191159 wd:Q41171 wd:Q192571 wd:Q51711208 } FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],2000],
 ["labor-work","Scholarly article","Scale labor depth scholarly articles (main subject)","?item wdt:P921 ?subject; wdt:P1433 ?journal. VALUES ?subject { wd:Q208701 wd:Q49780 wd:Q49776 wd:Q28161 wd:Q629029 wd:Q186228 wd:Q452421 wd:Q628967 wd:Q932071 wd:Q191159 wd:Q41171 }",["P50"],6000],
 ["labor-work","Trade union federation","Scale labor depth trade union federations","?item wdt:P31/wdt:P279* wd:Q10280784.",["P112","P488","P1037"],3000],
 ["labor-work","Employers' organization","Scale labor depth employers organizations","?item wdt:P31/wdt:P279* wd:Q627272.",["P112","P488","P1037"],2000],
 ["labor-work","Labor union","Scale labor depth labor unions page two","?item wdt:P31/wdt:P279* wd:Q178790.",["P112","P488"],4000,null,{offset:8000}],
 ["labor-work","Strike","Scale labor depth strikes","?item wdt:P31/wdt:P279* wd:Q49776.",["P112","P488","P1037"],1000],
 ["labor-work","Labor dispute","Scale labor depth labor disputes","?item wdt:P31/wdt:P279* wd:Q5782934.",["P112","P488","P1037"],1000],
 ["labor-work","Trade unionist","Scale labor depth trade unionists page two",personWhere(["Q15627169"],false),[],4000,{role:"Labor professional"},{offset:8000}],
 ["labor-work","Labor leader","Scale labor depth labor leaders page two",personWhere(["Q50768646"],false),[],2000,{role:"Labor professional"},{offset:3000}],
 ["labor-work","Union organizer","Scale labor depth union organizers",personWhere(["Q7886765"],false),[],3000,{role:"Labor professional"}],
 ["labor-work","Labor economist","Scale labor depth labor economists",personWhere(["Q21546011"],false),[],3000,{role:"Labor professional"}],
 ["labor-work","Miner","Scale labor depth miners",personWhere(["Q820037","Q21468747"],false),[],4000,{role:"Labor professional"}],
 ["labor-work","Construction worker","Scale labor depth construction workers",personWhere(["Q811122"],false),[],3000,{role:"Labor professional"}],
 ["labor-work","Electrician","Scale labor depth electricians",personWhere(["Q165029"],false),[],3000,{role:"Labor professional"}],
 ["labor-work","Carpenter","Scale labor depth carpenters",personWhere(["Q154549"],false),[],3000,{role:"Labor professional"}],
 ["labor-work","Labor professional","Scale labor depth plumbers welders and machinists",personWhere(["Q252924","Q836328","Q196721"],false),[],4000,{role:"Labor professional"}],
 ["labor-work","Labor professional","Scale labor depth truck drivers stevedores and railway workers",personWhere(["Q508846","Q1537445","Q7063944"],false),[],4000,{role:"Labor professional"}],
 ["labor-work","Labor professional","Scale labor depth steelworkers factory mill and textile workers",personWhere(["Q137964886","Q87285943","Q137184239","Q66035178"],false),[],4000,{role:"Labor professional"}],
 ["labor-work","Labor professional","Scale labor depth mechanics blacksmiths ironworkers pipefitters and boilermakers",personWhere(["Q327029","Q1639825","Q3069732","Q5407416","Q520895"],false),[],5000,{role:"Labor professional"}],
);

// Travel and hospitality depth, Dec 29, 2026 daily sweep: travel and
// hospitality held 14,764 credits, the thinnest buildable sector;
// beauty at 7,735 is thinner but its open-catalog pools are documented
// exhausted above. Every label contains "travel depth" so
// SUPPLEMENT_ONLY="travel depth" runs exactly this pass. QIDs verified
// by label via wbsearchentities Dec 29, 2026: travel writer Q3579035,
// explorer Q11900058, tour guide Q1039099, travel guide (profession)
// Q2073907, hotel manager Q1631120, flight attendant Q101539, airline
// pilot Q122767683, travel agency Q217107, tourist attraction Q570116,
// cruise ship Q39804, railway station Q55488, tourism Q49389,
// hospitality industry Q1495452, travel Q61509, concierge Q2664461,
// travel blogger Q100954464, mountaineer Q9149093, sailor Q45199, sea
// captain Q849424, airport terminal Q849706, bus station Q494829, port
// Q44782, resort Q875157, hostel Q654772, motel Q216212, bed and
// breakfast Q367914, hotel chain Q1631129, guide book Q223638, aviation
// Q765633, hotel Q27686, airline Q46970, airport Q1248784. Person
// credits use existing roles only (Writer, Creator, Business
// professional, Operator, Internet creator). Caps are bounded samples,
// never a census, and re-added claims dedupe corpus-wide.
SCALE_CREDIT_QUERIES.push(
 ["travel-hospitality","Written work","Scale travel depth tourism written works (main subject)","?item wdt:P921 ?subject. VALUES ?subject { wd:Q49389 wd:Q61509 } FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],2000],
 ["travel-hospitality","Written work","Scale travel depth hospitality and aviation written works (main subject)","?item wdt:P921 ?subject. VALUES ?subject { wd:Q1495452 wd:Q765633 } FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],1500],
 ["travel-hospitality","Scholarly article","Scale travel depth scholarly articles (main subject)","?item wdt:P921 ?subject; wdt:P1433 ?journal. VALUES ?subject { wd:Q49389 wd:Q61509 wd:Q1495452 wd:Q765633 }",["P50"],6000],
 ["travel-hospitality","Guide book","Scale travel depth guide books","?item wdt:P31/wdt:P279* wd:Q223638.",["P50","P110","P98"],3000],
 ["travel-hospitality","Travel agency","Scale travel depth travel agencies","?item wdt:P31/wdt:P279* wd:Q217107.",["P112","P137","P169"],3000],
 ["travel-hospitality","Tourist attraction","Scale travel depth tourist attractions","?item wdt:P31/wdt:P279* wd:Q570116.",["P112","P137","P84"],8000],
 ["travel-hospitality","Cruise ship","Scale travel depth cruise ships","?item wdt:P31/wdt:P279* wd:Q39804.",["P112","P137"],2000],
 ["travel-hospitality","Railway station","Scale travel depth railway stations","?item wdt:P31/wdt:P279* wd:Q55488.",["P112","P137","P84"],8000],
 ["travel-hospitality","Airport terminal","Scale travel depth airport terminals and bus stations","?item wdt:P31 ?type. VALUES ?type { wd:Q849706 wd:Q494829 }",["P112","P137","P84"],2000],
 ["travel-hospitality","Port","Scale travel depth ports","?item wdt:P31/wdt:P279* wd:Q44782.",["P112","P137"],2000],
 ["travel-hospitality","Resort","Scale travel depth resorts hostels motels and bed and breakfasts","?item wdt:P31 ?type. VALUES ?type { wd:Q875157 wd:Q654772 wd:Q216212 wd:Q367914 }",["P112","P137","P84"],3000],
 ["travel-hospitality","Hotel chain","Scale travel depth hotel chains","?item wdt:P31/wdt:P279* wd:Q1631129.",["P112","P169","P137"],1000],
 ["travel-hospitality","Hotel","Scale travel depth hotels page two","?item wdt:P31/wdt:P279* wd:Q27686.",["P112","P137","P84"],8000,null,{offset:12000}],
 ["travel-hospitality","Airline","Scale travel depth airlines page two","?item wdt:P31/wdt:P279* wd:Q46970.",["P112","P137"],2000,null,{offset:4000}],
 ["travel-hospitality","Airport","Scale travel depth airports page two","?item wdt:P31/wdt:P279* wd:Q1248784.",["P112","P137","P84"],4000,null,{offset:8000}],
 ["travel-hospitality","Travel writer","Scale travel depth travel writers",personWhere(["Q3579035"],false),[],4000,{role:"Writer"}],
 ["travel-hospitality","Explorer","Scale travel depth explorers",personWhere(["Q11900058"],false),[],4000,{role:"Creator"}],
 ["travel-hospitality","Tour guide","Scale travel depth tour guides",personWhere(["Q1039099","Q2073907"],false),[],2000,{role:"Business professional"}],
 ["travel-hospitality","Hotel manager","Scale travel depth hotel managers and concierges",personWhere(["Q1631120","Q2664461"],false),[],2000,{role:"Business professional"}],
 ["travel-hospitality","Flight attendant","Scale travel depth flight attendants and airline pilots",personWhere(["Q101539","Q122767683"],false),[],2000,{role:"Operator"}],
 ["travel-hospitality","Sea captain","Scale travel depth sea captains and sailors",personWhere(["Q849424","Q45199"],false),[],4000,{role:"Operator"}],
 ["travel-hospitality","Mountaineer","Scale travel depth mountaineers",personWhere(["Q9149093"],false),[],4000,{role:"Creator"}],
 ["travel-hospitality","Travel blogger","Scale travel depth travel bloggers",personWhere(["Q100954464"],false),[],1000,{role:"Internet creator"}],
);

// Food and housing depth, Dec 29, 2026: food and agriculture held
// 15,277 credits and housing and cities 15,575, the thinnest buildable
// sectors after travel; beauty at 7,736 pools are documented exhausted.
// Every label contains "food housing depth" so
// SUPPLEMENT_ONLY="food housing depth" runs exactly this pass. QIDs
// verified by label via wbsearchentities Dec 29, 2026: butcher Q329737,
// restaurateur Q3427922, sommelier Q191493, bartender Q808266,
// beekeeper Q852389, cookbook Q605076, dish Q746549, winery Q156362,
// brewery Q131734, bakery Q274393, cafe Q30022, farm Q131596,
// vineyard Q22715, agriculture Q11451, food Q2095, cooking Q38695,
// winegrower Q897317, horticulturist Q3140857, fisher Q331432,
// cookbook writer Q27431213, food critic Q1495660, culinary writer
// Q11500768, gastronomy Q171141, viticulture Q253140, restaurant chain
// Q18534542, agricultural cooperative Q2996615, farmers market
// Q1522620, architect Q42973, civil engineer Q13582652, carpenter
// Q154549, house Q3947, apartment building Q13402009, skyscraper
// Q11303, bridge Q12280, park Q22698, urban planning Q69883,
// architecture Q12271, housing Q1247867, real estate developer
// Q17487600, surveyor Q294126, construction worker Q811122, public
// housing Q6532502, neighborhood Q123705, dam Q12323, architectural
// firm Q4387609. Architect credit stays separate from developer,
// operator, and founder credit. Caps are bounded samples, never a
// census, and re-added claims dedupe corpus-wide.
SCALE_CREDIT_QUERIES.push(
 ["food-agriculture","Written work","Scale food housing depth agriculture written works (main subject)","?item wdt:P921 ?subject. VALUES ?subject { wd:Q11451 wd:Q253140 } FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],3000],
 ["food-agriculture","Written work","Scale food housing depth food and cooking written works (main subject)","?item wdt:P921 ?subject. VALUES ?subject { wd:Q2095 wd:Q38695 wd:Q171141 } FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],3000],
 ["food-agriculture","Scholarly article","Scale food housing depth scholarly articles (main subject)","?item wdt:P921 ?subject; wdt:P1433 ?journal. VALUES ?subject { wd:Q11451 wd:Q2095 wd:Q38695 wd:Q171141 wd:Q253140 }",["P50"],8000],
 ["food-agriculture","Cookbook","Scale food housing depth cookbooks","?item wdt:P31/wdt:P279* wd:Q605076.",["P50","P110","P98"],6000],
 ["food-agriculture","Dish","Scale food housing depth dishes","?item wdt:P31/wdt:P279* wd:Q746549.",["P170","P112"],6000],
 ["food-agriculture","Winery","Scale food housing depth wineries and vineyards","?item wdt:P31 ?type. VALUES ?type { wd:Q156362 wd:Q22715 }",["P112","P137"],4000],
 ["food-agriculture","Brewery","Scale food housing depth breweries","?item wdt:P31/wdt:P279* wd:Q131734.",["P112","P137"],4000],
 ["food-agriculture","Bakery","Scale food housing depth bakeries and cafes","?item wdt:P31 ?type. VALUES ?type { wd:Q274393 wd:Q30022 }",["P112","P137"],4000],
 ["food-agriculture","Farm","Scale food housing depth farms","?item wdt:P31/wdt:P279* wd:Q131596.",["P112","P137"],4000],
 ["food-agriculture","Restaurant chain","Scale food housing depth restaurant chains","?item wdt:P31/wdt:P279* wd:Q18534542.",["P112","P169","P137"],2000],
 ["food-agriculture","Agricultural cooperative","Scale food housing depth agricultural cooperatives and farmers markets","?item wdt:P31 ?type. VALUES ?type { wd:Q2996615 wd:Q1522620 }",["P112","P137"],2000],
 ["food-agriculture","Restaurant","Scale food housing depth restaurants page two","?item wdt:P31/wdt:P279* wd:Q11707.",["P112","P137"],8000,null,{offset:12000}],
 ["food-agriculture","Farmer","Scale food housing depth farmers page two",personWhere(["Q131512"],false),[],6000,{role:"Food professional"},{offset:8000}],
 ["food-agriculture","Chef","Scale food housing depth chefs page two",personWhere(["Q3499072"],false),[],6000,{role:"Chef"},{offset:8000}],
 ["food-agriculture","Restaurateur","Scale food housing depth restaurateurs sommeliers and bartenders",personWhere(["Q3427922","Q191493","Q808266"],false),[],4000,{role:"Food professional"}],
 ["food-agriculture","Food writer","Scale food housing depth cookbook writers food critics and culinary writers",personWhere(["Q27431213","Q1495660","Q11500768"],false),[],3000,{role:"Writer"}],
 ["food-agriculture","Food professional","Scale food housing depth butchers beekeepers winegrowers horticulturists and fishers",personWhere(["Q329737","Q852389","Q897317","Q3140857","Q331432"],false),[],6000,{role:"Food professional"}],
 ["housing-cities","Written work","Scale food housing depth urban planning written works (main subject)","?item wdt:P921 ?subject. VALUES ?subject { wd:Q69883 wd:Q1247867 } FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],3000],
 ["housing-cities","Written work","Scale food housing depth architecture written works (main subject)","?item wdt:P921 wd:Q12271. FILTER NOT EXISTS { ?item wdt:P31 wd:Q13442814. }",["P50"],3000],
 ["housing-cities","Scholarly article","Scale food housing depth housing scholarly articles (main subject)","?item wdt:P921 ?subject; wdt:P1433 ?journal. VALUES ?subject { wd:Q69883 wd:Q1247867 wd:Q12271 }",["P50"],8000],
 ["housing-cities","House","Scale food housing depth houses","?item wdt:P31/wdt:P279* wd:Q3947.",["P84","P112"],12000],
 ["housing-cities","Apartment building","Scale food housing depth apartment buildings and skyscrapers","?item wdt:P31 ?type. VALUES ?type { wd:Q13402009 wd:Q11303 }",["P84","P112","P137"],6000],
 ["housing-cities","Bridge","Scale food housing depth bridges and dams","?item wdt:P31 ?type. VALUES ?type { wd:Q12280 wd:Q12323 }",["P84","P112","P137"],8000],
 ["housing-cities","Park","Scale food housing depth parks","?item wdt:P31/wdt:P279* wd:Q22698.",["P84","P112","P137"],6000],
 ["housing-cities","Public housing","Scale food housing depth public housing and neighborhoods","?item wdt:P31 ?type. VALUES ?type { wd:Q6532502 wd:Q123705 }",["P84","P112","P137"],4000],
 ["housing-cities","Architectural firm","Scale food housing depth architectural firms","?item wdt:P31/wdt:P279* wd:Q4387609.",["P112","P169"],4000],
 ["housing-cities","Building","Scale food housing depth buildings page three","?item wdt:P31/wdt:P279* wd:Q41176.",["P84"],12000,null,{offset:26000}],
 ["housing-cities","Architect","Scale food housing depth architects",personWhere(["Q42973"],false),[],12000,{role:"Architect"}],
 ["housing-cities","Urban planner","Scale food housing depth urban planners page two",personWhere(["Q131062"],false),[],4000,{role:"Architect"},{offset:6000}],
 ["housing-cities","Housing professional","Scale food housing depth civil engineers surveyors and developers",personWhere(["Q13582652","Q294126","Q17487600"],false),[],6000,{role:"Housing professional"}],
 ["housing-cities","Housing professional","Scale food housing depth carpenters and construction workers",personWhere(["Q154549","Q811122"],false),[],6000,{role:"Housing professional"}],
);

async function ingestScaleCredits(lane,type,label,where,props,limit,personRole,opts={}){ limit=Math.min(limit,Number(process.env.SCALE_CAP||limit));
 const propClause=personRole?"":`VALUES ?prop { ${props.map(p=>"wdt:"+p).join(" ")} } ?item ?prop ?maker.`;
 // Country/year via COALESCE over distinct variables, never two OPTIONALs
 // binding the same variable, which can multiply rows. Person queries
 // already bind ?country from
 // citizenship in personWhere, so they get no extra clause.
 const metaClause=(personRole||opts.region)?`OPTIONAL { ?item wdt:P577 ?d1. } OPTIONAL { ?item wdt:P571 ?d2. } BIND(YEAR(COALESCE(?d1,?d2)) AS ?year)`:`OPTIONAL { ?item wdt:P495 ?c1. } OPTIONAL { ?item wdt:P17 ?c2. } BIND(COALESCE(?c1,?c2) AS ?country) OPTIONAL { ?item wdt:P577 ?d1. } OPTIONAL { ?item wdt:P571 ?d2. } BIND(YEAR(COALESCE(?d1,?d2)) AS ?year)`;
 // Labels come from the SPARQL label service in the same request. The
 // wbgetentities label batches this replaced fail silently under maxlag
 // (HTTP 200 with an error body), which zeroed every climate query on
 // Dec 26, 2026 while rows still returned.
 const offset=Number(opts.offset??process.env.SCALE_OFFSET??0);
 // Offset paging needs a deterministic order, or page two is a random
 // resample. Ordering is only added when an offset is set, so the
 // existing first-page queries keep their exact prior behavior.
 const order=offset>0?`ORDER BY ?item${personRole?"":" ?maker ?prop"} `:"";
 const q=`${SPARQL_PREFIX}PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX bd: <http://www.bigdata.com/rdf#> SELECT ?item ?itemLabel ?maker ?makerLabel ?prop ?country ?countryLabel ?year WHERE { ${where} ${propClause} ${metaClause} SERVICE wikibase:label { bd:serviceParam wikibase:language "en,fr,de,es,ja,ko,zh,ar,pt,it,nl,hi,sw,yo,am". } } ${order}LIMIT ${limit} OFFSET ${offset}`;
 const data=await get("https://query.wikidata.org/sparql?format=json&query="+encodeURIComponent(q),"application/sparql-results+json");
 const rows=data.results?.bindings||[];
 const boundLabel=b=>{const v=b?.value||"";return /^Q\d+$/.test(v)?"":v;};
 let n=0;
 for(const b of rows){
  const qid=b.item.value.split("/").pop();
  const title=boundLabel(b.itemLabel);if(!title)continue;
  const country=boundLabel(b.countryLabel);
  const region=opts.region||REGION_BY_COUNTRY[country]||"Global / not stated";
  const year=Number(b.year?.value)||0;
  const sourceUrl=`https://www.wikidata.org/wiki/${qid}`;
  if(personRole){add({lane,type,title,artist:title,year:0,region,country,role:personRole.role,maker:title,sourceLabel:"Wikidata",sourceUrl,reference:"Occupation statement (P106)"});n++;continue;}
  const prop=b.prop.value.split("/").pop();
  const role=ROLE_PROPS[prop];if(!role)continue;
  const maker=boundLabel(b.makerLabel);if(!maker)continue;
  add({lane,type,title,artist:maker,year,region,country,role,maker,sourceLabel:"Wikidata",sourceUrl,reference:`${role} statement (${prop})`});n++;
 }
 console.log("Scale credits",label,"rows",rows.length,"credits",n);
 if(rows.length&&!n)throw new Error("rows returned but zero credits ingested for "+label);
 return n;
}
let checkpointCount=0;
async function checkpoint(tag){ if(++checkpointCount%Number(process.env.CHECKPOINT_EVERY||1))return;
 const list=[...records.values()].map(r=>({...r,credits:r.credits.map(({_key,...c})=>c)})).filter(r=>r.credits.length);
 await writeCorpus(encodeCorpus(list));
 console.log("Checkpoint",tag,"records",list.length,"credits",list.reduce((n,r)=>n+r.credits.length,0));
}
if(SCALE){
 for(const [lane,type,label,where,props,limit,personRole,opts] of SCALE_CREDIT_QUERIES){
  if(ONLY.length&&!ONLY.some(o=>label.toLowerCase().includes(o.toLowerCase())))continue;
  try{await ingestScaleCredits(lane,type,label,where,props,limit,personRole||null,opts||{});await checkpoint(label);}
  catch(e){console.error("Scale credits failed",label,e.message.slice(0,120));}
  await sleep(400);
 }
}

// MusicBrainz core data CC0; supplementary annotations excluded. Regional artist area preserved.
if(SUPPLEMENT&&!SCALE&&(!ONLY.length||process.env.SUPPLEMENT_MB==="1")){
 // African depth: top artists by area, then their recordings (browse API).
 for(const area of ["Nigeria","Ghana","South Africa","Kenya","Egypt","Morocco","Senegal","Ethiopia","Cameroon","Algeria","Mali","Tanzania","Uganda","Angola","Zimbabwe","Ivory Coast"]){
  try{
   const data=await get(`https://musicbrainz.org/ws/2/artist/?query=${encodeURIComponent(`area:"${area}"`)}&fmt=json&limit=8`);
   let n=0;
   for(const a of data.artists||[]){
    await sleep(1100);
    try{
     const recs=await get(`https://musicbrainz.org/ws/2/recording/?artist=${a.id}&inc=artist-credits&fmt=json&limit=5`);
     for(const r of recs.recordings||[]){const credits=r["artist-credit"]||[];const artist=credits.map(c=>c.name).join(" ");
      for(const c of credits){add({lane:"music",type:"Song",title:r.title,artist,year:Number((r["first-release-date"]||"").slice(0,4))||0,region:"Africa",country:area,role:"Performer",maker:c.name,sourceLabel:"MusicBrainz",sourceUrl:`https://musicbrainz.org/recording/${r.id}`,reference:"Recording artist credit"});n++;}}
    }catch(e){console.error("MusicBrainz recordings failed",area,a.name,e.message)}
   }
   console.log("MusicBrainz Africa",area,"artists",data.artists?.length||0,"credits",n);
  }catch(e){console.error("MusicBrainz failed",area,e.message)}
  await sleep(1100);
 }
}else if(!SUPPLEMENT){
 for(let offset=0;offset<1500;offset+=100){
  try{ const data=await get(`https://musicbrainz.org/ws/2/recording/?query=${encodeURIComponent("date:[2015 TO 2026]")}&fmt=json&limit=100&offset=${offset}`);
   for(const r of data.recordings||[]){ const credits=r["artist-credit"]||[]; const artist=credits.map(c=>c.name).join(" ");
    for(const c of credits) add({lane:"music",type:"Song",title:r.title,artist,year:Number((r["first-release-date"]||"").slice(0,4))||0,region:c.artist?.area?.name||"Global / not stated",country:c.artist?.area?.name||"",role:"Performer",maker:c.name,sourceLabel:"MusicBrainz",sourceUrl:`https://musicbrainz.org/recording/${r.id}`,reference:"Recording artist credit"});
   } console.log("MusicBrainz",offset,data.recordings?.length||0);
  }catch(e){console.error("MusicBrainz failed",offset,e.message)}
  await sleep(1200);
 }
}

// MusicBrainz scale: global recordings by date range, 1 request per second
// per MusicBrainz rules, stopping on any 429 (handled in get()).
if(SCALE&&process.env.SKIP_MB!=="1"){
 for(const range of ["date:[2020 TO 2026]","date:[2015 TO 2019]"]){
  for(let offset=0;offset<20000;offset+=100){
   try{ const data=await get(`https://musicbrainz.org/ws/2/recording/?query=${encodeURIComponent(range)}&fmt=json&limit=100&offset=${offset}`);
    let n=0;
    for(const r of data.recordings||[]){ const credits=r["artist-credit"]||[]; const artist=credits.map(c=>c.name).join(" ");
     for(const c of credits){const area=c.artist?.area?.name||"";add({lane:"music",type:"Song",title:r.title,artist,year:Number((r["first-release-date"]||"").slice(0,4))||0,region:REGION_BY_COUNTRY[area]||"Global / not stated",country:area,role:"Performer",maker:c.name,sourceLabel:"MusicBrainz",sourceUrl:`https://musicbrainz.org/recording/${r.id}`,reference:"Recording artist credit"});n++;}
    } console.log("MusicBrainz scale",range,offset,"credits",n);
   }catch(e){console.error("MusicBrainz scale failed",range,offset,e.message);break;}
   await sleep(1200);
  }
 }
}
// Open Library public catalog metadata; author/translator fields only.
const OL_SUBJECTS=SUPPLEMENT
 ?[["Nigerian fiction","Nigeria"],["Ghanaian fiction","Ghana"],["Kenyan fiction","Kenya"],["South African fiction","South Africa"],["Egyptian fiction","Egypt"],["Moroccan fiction","Morocco"],["Ethiopian fiction","Ethiopia"],["Senegalese fiction","Senegal"],["Zimbabwean fiction","Zimbabwe"],["Cameroonian fiction","Cameroon"],["Ugandan fiction","Uganda"],["Tanzanian fiction","Tanzania"],["Algerian fiction","Algeria"],["Angolan fiction","Angola"],["African poetry",""],["African drama",""]]
 :[["fiction",""],["poetry",""],["history",""],["science",""],["art",""],["music",""],["biography",""],["philosophy",""],["drama",""],["essays",""],["travel",""],["children",""],["fantasy",""],["mystery",""],["romance",""],["comics",""]];
const OL_RUNS=process.env.SKIP_OL==="1"?[]:SCALE?[["fiction",60],["poetry",20],["history",30],["science",30],["art",15],["music",15],["biography",30],["philosophy",15],["drama",15],["fantasy",20],["mystery",20],["comics",15],["romance",20],["children",15],["travel",15],["essays",15]].flatMap(([subject,pages])=>Array.from({length:pages},(_,i)=>[subject,"",i*100])):(ONLY.length?[]:OL_SUBJECTS.map(([subject,country])=>[subject,country,0]));
for(const [subject,country,olOffset] of OL_RUNS){
 try{ const data=await get(`https://openlibrary.org/search.json?q=${encodeURIComponent(`subject:"${subject}"`)}&limit=100&offset=${olOffset}&fields=key,title,author_name,first_publish_year,translator,language`);
  const region=country?"Africa":subject.startsWith("African")?"Africa":"Global / not stated";
  for(const b of data.docs||[]){ for(const a of b.author_name||[]) add({lane:"books",type:"Book",title:b.title,artist:a,year:b.first_publish_year||0,region,country,language:(b.language||[]).join(", "),role:"Author",maker:a,sourceLabel:"Open Library",sourceUrl:`https://openlibrary.org${b.key}`,reference:`Catalog author field (subject: ${subject})`});
   for(const t of b.translator||[]) add({lane:"books",type:"Book",title:b.title,artist:(b.author_name||[])[0]||t,year:b.first_publish_year||0,region,country,language:(b.language||[]).join(", "),role:"Translator",maker:t,sourceLabel:"Open Library",sourceUrl:`https://openlibrary.org${b.key}`,reference:`Catalog translator field (subject: ${subject})`}); }
  console.log("OpenLibrary",subject,olOffset,data.docs?.length||0);
 }catch(e){console.error("OpenLibrary failed",subject,e.message)}
 await sleep(700);
}
// Regional national catalogs via public SRU/OpenSearch. Bibliographic metadata, per-record source URL. Full runs only.
const xmlTag=(x,t)=>[...x.matchAll(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`,"g"))].map(m=>m[1].replace(/<!\[CDATA\[|\]\]>/g,"").replace(/<[^>]+>/g,"").trim());
const decode=s=>s.replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'");
async function regional(name,url,parse){
 try{ const xml=await get(url,"application/xml"); const n=parse(xml); console.log(name,n); }
 catch(e){console.error(name,"failed",e.message)}
}
for(const author of SUPPLEMENT?[]:["Camus","Sartre","Beauvoir","Duras","Césaire","Senghor","Diop","Hugo","Proust","Colette"]){
 await regional("BnF "+author,`https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&query=${encodeURIComponent(`bib.author all "${author}"`)}&maximumRecords=50&recordSchema=dublincore`,xml=>{
  let n=0; for(const rec of xml.split("<srw:record>").slice(1)){ const title=decode(xmlTag(rec,"dc:title")[0]||"").split("/")[0].trim(); const creators=xmlTag(rec,"dc:creator").map(decode); const id=xmlTag(rec,"dc:identifier").find(x=>x.includes("catalogue.bnf.fr")); const date=xmlTag(rec,"dc:date")[0]||"";
   for(const maker of creators) {add({lane:"books",type:"Book",title,artist:maker,year:Number(date.match(/\d{4}/)?.[0])||0,region:"Europe",country:"France",language:"French",role:"Author",maker:maker.replace(/\s*\([^)]*\)\s*$/,""),sourceLabel:"Bibliothèque nationale de France",sourceUrl:(id||"").replace("http://","https://"),reference:"BnF catalog creator field"});n++;} } return n;});
 await sleep(500);
}
for(const author of SUPPLEMENT?[]:["Goethe","Schiller","Kafka","Mann","Hesse","Brecht","Grass","Böll","Fontane","Lessing"]){
 await regional("DNB "+author,`https://services.dnb.de/sru/dnb?version=1.1&operation=searchRetrieve&query=${encodeURIComponent("per="+author)}&maximumRecords=50&recordSchema=oai_dc`,xml=>{
  let n=0; for(const rec of xml.split("<record>").slice(1)){ const title=decode(xmlTag(rec,"dc:title")[0]||"").split("/")[0].trim(); const creators=xmlTag(rec,"dc:creator").map(decode); const idn=xmlTag(rec,"dc:identifier").find(x=>/^[0-9X]{9,}$/.test(x.trim())); const date=xmlTag(rec,"dc:date")[0]||"";
   if(!idn)continue; for(const maker of creators){add({lane:"books",type:"Book",title,artist:maker,year:Number(date.match(/\d{4}/)?.[0])||0,region:"Europe",country:"Germany",language:"German",role:"Author",maker:maker.replace(/\s*\[[^\]]*\]\s*$/,""),sourceLabel:"Deutsche Nationalbibliothek",sourceUrl:`https://d-nb.info/${idn.trim()}`,reference:"DNB catalog creator field"});n++;} } return n;});
 await sleep(500);
}
for(const creator of SUPPLEMENT?[]:["夏目漱石","芥川龍之介","太宰治","川端康成","三島由紀夫","紫式部","清少納言","森鴎外","樋口一葉","宮沢賢治"]){
 await regional("NDL "+creator,`https://ndlsearch.ndl.go.jp/api/opensearch?creator=${encodeURIComponent(creator)}&cnt=50`,xml=>{
  let n=0; for(const item of xml.split("<item>").slice(1)){ const title=decode(xmlTag(item,"title")[0]||""); const link=decode(xmlTag(item,"link")[0]||""); const creators=xmlTag(item,"dc:creator").map(decode); const date=xmlTag(item,"dc:date")[0]||xmlTag(item,"dcterms:issued")[0]||"";
   for(const maker of creators.length?creators:[creator]){add({lane:"books",type:"Book",title,artist:maker,year:Number(date.match(/\d{4}/)?.[0])||0,region:"Asia",country:"Japan",language:"Japanese",role:"Author",maker,sourceLabel:"National Diet Library, Japan",sourceUrl:link,reference:"NDL Search creator field"});n++;} } return n;});
 await sleep(500);
}
/**
 * arXiv, Dec 28, 2026: official API at export.arxiv.org, metadata only
 * (title, author names, primary category, published year, abstract-page
 * link). Abstracts and full text are never stored; a preprint is labeled
 * a preprint, never peer-reviewed. One request at a time with at least
 * 3.1 seconds between requests, per arXiv API terms (one request every
 * three seconds, single connection), identifying User-Agent, and the
 * shared 429 host stop in get(). Sector comes from the paper's primary
 * category, so a paper lands in exactly one sector and re-added author
 * claims dedupe by sector, abstract page, role, and maker. Papers with
 * more than 50 authors are skipped whole rather than truncated, so no
 * author list is silently partial; selection is a bounded recent sample
 * per category, never a census. ARXIV_START pages past earlier samples.
 * Runs on full runs and when SUPPLEMENT_ONLY names arxiv.
 */
const ARXIV_CATEGORIES=[
 ["cs.AI",1000],["cs.CL",1000],["cs.LG",1000],["cs.CV",800],
 ["cs.IR",600],["cs.SI",600],["cs.HC",600],["cs.CY",600],
 ["stat.ML",600],["eess.SP",600],["eess.IV",600],
 ["q-bio.NC",600],["q-bio.GN",400],
 ["econ.EM",400],["econ.GN",400],["econ.TH",400],["q-fin.ST",400],
 ["physics.ao-ph",600],["physics.geo-ph",400],
 ["astro-ph.GA",600],["quant-ph",600],["cond-mat.mtrl-sci",600],
 ["math.ST",400],
];
function arxivLane(primary){
 if(["cs.SI","cs.HC","cs.CY"].includes(primary))return "internet-culture";
 if(primary.startsWith("cs.")||primary.startsWith("eess.")||primary==="stat.ML")return "technology-ai";
 if(primary.startsWith("econ.")||primary.startsWith("q-fin."))return "business-economy";
 if(primary==="physics.ao-ph"||primary==="physics.geo-ph")return "climate-environment";
 return "science-space";
}
const runArxiv=!SUPPLEMENT||ONLY.some(o=>o.toLowerCase().includes("arxiv"));
if(runArxiv){
 const arxivStart=Number(process.env.ARXIV_START||0);
 const perCategory=Number(process.env.ARXIV_PER_CATEGORY||0);
 const queries=[["id_list","2612.11008",1],...ARXIV_CATEGORIES.map(([cat,cap])=>["cat",cat,perCategory||cap])];
 for(const [kind,value,cap] of queries){
  try{
   const params=kind==="id_list"
    ?`id_list=${encodeURIComponent(value)}&max_results=1`
    :`search_query=${encodeURIComponent("cat:"+value)}&start=${arxivStart}&max_results=${cap}&sortBy=submittedDate&sortOrder=descending`;
   const xml=await get(`https://export.arxiv.org/api/query?${params}`,"application/atom+xml");
   let papers=0,credits=0,skipped=0;
   for(const entry of xml.split("<entry>").slice(1)){
    const absUrl=decode(xmlTag(entry,"id")[0]||"").replace("http://arxiv.org/abs/","https://arxiv.org/abs/").replace(/v\d+$/,"");
    const title=decode(xmlTag(entry,"title")[0]||"").replace(/\s+/g," ").trim();
    const primary=entry.match(/<arxiv:primary_category[^>]*term="([^"]+)"/)?.[1]||(kind==="cat"?value:"");
    const authors=xmlTag(entry,"name").map(decode).map(a=>a.replace(/\s+/g," ").trim()).filter(Boolean);
    const year=Number((xmlTag(entry,"published")[0]||"").slice(0,4))||0;
    if(!absUrl.startsWith("https://arxiv.org/abs/")||!title||!authors.length)continue;
    if(authors.length>50){skipped++;continue;}
    const lane=arxivLane(primary);
    for(const maker of authors){add({lane,type:"Preprint",title,artist:authors[0],year,role:"Author",maker,sourceLabel:"arXiv",sourceUrl:absUrl,reference:`arXiv author field (primary category ${primary})`});credits++;}
    papers++;
   }
   console.log("arXiv",kind,value,"papers",papers,"author credits",credits,"skipped over 50 authors",skipped);
  }catch(e){console.error("arXiv failed",kind,value,e.message)}
  await sleep(3100);
 }
}


/**
 * Crossref, Dec 28, 2026: official api.crossref.org metadata only
 * (title, author names, year, container title, DOI link). Abstracts
 * and full text are never stored. A work is kept only when the query
 * term appears in its title or container title, so relevance ranking
 * alone never files a work in this sector. Astrology-history results
 * are scholarship about a belief and practice; an author credit says
 * who wrote the work, never that astrology is verified fact. Runs on
 * full runs and when SUPPLEMENT_ONLY names philosophy religion
 * spirituality or crossref. One request at a time, identifying
 * User-Agent, shared 429 host stop in get().
 */
const runCrossref=!SUPPLEMENT||ONLY.some(o=>/crossref|philosophy religion spirituality/i.test(o));
if(runCrossref){
 const crossrefQueries=[
  ["philosophy",/philosoph/i,1000],
  ["theology",/theolog/i,1000],
  ["religious studies",/religion|religious/i,1000],
  ["astrology history",/astrolog/i,1000],
 ];
 for(const [term,keep,rows] of crossrefQueries){
  try{
   const params=new URLSearchParams({["query.bibliographic"]:term,filter:"type:journal-article",rows:String(rows),select:"DOI,title,author,published,container-title"});
   const data=await get(`https://api.crossref.org/works?${params}`);
   let works=0,credits=0;
   for(const item of data.message?.items||[]){
    const title=(item.title?.[0]||"").replace(/\s+/g," ").trim();
    const container=(item["container-title"]?.[0]||"").trim();
    if(!title||!item.DOI||!(keep.test(title)||keep.test(container)))continue;
    const authors=(item.author||[]).map(a=>[a.given,a.family].filter(Boolean).join(" ").trim()||a.name||"").filter(Boolean);
    if(!authors.length||authors.length>50)continue;
    const year=Number(item.published?.["date-parts"]?.[0]?.[0])||0;
    const sourceUrl=`https://doi.org/${item.DOI}`;
    for(const maker of authors){add({lane:"philosophy-religion-spirituality",type:"Scholarly article",title,artist:authors[0],year,role:"Author",maker,sourceLabel:"Crossref",sourceUrl,reference:`Crossref author field${container?` (${container})`:""}`});credits++;}
    works++;
   }
   console.log("Crossref",term,"works",works,"author credits",credits);
  }catch(e){console.error("Crossref failed",term,e.message)}
  await sleep(1000);
 }
}

/**
 * Retractions and corrections, Dec 28, 2026: Retraction Watch database
 * as published by Crossref (public CSV on GitLab, updated working days;
 * citation requested, given in DATA_SOURCES.md). Metadata only: title,
 * authors, journal, dates, DOI links, and the stated reason verbatim.
 * A retraction is not by itself a finding of fraud, and the reference
 * says so on every record. Newest rows first, capped; RETRACTION_ROWS
 * pages the cap. Runs on full runs and SUPPLEMENT_ONLY=retractions.
 */
const runRetractions=!SUPPLEMENT||ONLY.some(o=>/retraction/i.test(o));
if(runRetractions){
 try{
  const csv=await get("https://gitlab.com/crossref/retraction-watch-data/-/raw/main/retraction_watch.csv","text/csv");
  const rows=[];let row=[],field="",quoted=false;
  for(let i=0;i<csv.length;i++){const ch=csv[i];
   if(quoted){if(ch==='"'){if(csv[i+1]==='"'){field+='"';i++;}else quoted=false;}else field+=ch;}
   else if(ch==='"')quoted=true;
   else if(ch===","){row.push(field);field="";}
   else if(ch==="\n"){row.push(field.replace(/\r$/,""));rows.push(row);row=[];field="";}
   else field+=ch;
  }
  const head=rows.shift();const col=n=>head.indexOf(n);
  const cap=Number(process.env.RETRACTION_ROWS||8000);let works=0,credits=0;
  for(const r of rows){
   if(works>=cap)break;
   const nature=(r[col("RetractionNature")]||"").trim();
   if(!/^(Retraction|Correction|Expression of concern|Reinstatement)$/i.test(nature))continue;
   const title=(r[col("Title")]||"").replace(/\s+/g," ").trim();
   const authors=(r[col("Author")]||"").split(";").map(a=>a.trim()).filter(Boolean);
   const journal=(r[col("Journal")]||"").trim();
   const reason=(r[col("Reason")]||"").replace(/;+$/,"").trim();
   const rDate=(r[col("RetractionDate")]||"").trim().split(" ")[0];
   const oDate=(r[col("OriginalPaperDate")]||"").trim().split(" ")[0];
   const year=Number(oDate.split("/")[2])||0;
   const doi=(r[col("RetractionDOI")]||"").trim();
   const oDoi=(r[col("OriginalPaperDOI")]||"").trim();
   const useDoi=/^10\./.test(doi)?doi:(/^10\./.test(oDoi)?oDoi:"");
   if(!title||!authors.length||authors.length>50||!useDoi)continue;
   const sourceUrl=`https://doi.org/${useDoi}`;
   const reference=`${nature} notice dated ${rDate||"not stated"}. Stated reason: ${reason||"not stated"}. A retraction is not by itself a finding of fraud.`;
   for(const maker of authors){add({lane:"science-space",type:`${nature} record`,title,artist:authors[0],year,role:"Author",maker,sourceLabel:"Retraction Watch via Crossref",sourceUrl,reference});credits++;}
   if(journal){add({lane:"science-space",type:`${nature} record`,title,artist:authors[0],year,role:"Notice journal",maker:journal,sourceLabel:"Retraction Watch via Crossref",sourceUrl,reference});credits++;}
   works++;
  }
  console.log("Retraction Watch works",works,"credits",credits);
 }catch(e){console.error("Retraction Watch failed",e.message)}
}

/**
 * Product recalls, Dec 28, 2026: official public APIs only. CPSC
 * SaferProducts (consumer products, per-recall URL), openFDA enforcement
 * reports (food, drug, device; status and lot fields as published, no
 * per-recall URL so the API record link is used), and NHTSA recalls by
 * vehicle for a sample of common makes and models. Every reference
 * carries date, lot or model scope, and status where published, and
 * says brand alone does not show a unit is recalled. Runs on full runs
 * and SUPPLEMENT_ONLY=recalls.
 */
const runRecalls=!SUPPLEMENT||ONLY.some(o=>/recall/i.test(o));
if(runRecalls){
 const brandNote="Check model, lot, and date before reporting a unit as recalled; brand alone is not enough.";
 try{
  const data=await get("https://www.saferproducts.gov/RestWebServices/Recall?format=json&RecallDateStart=2023-01-01");
  let n=0;
  for(const r of Array.isArray(data)?data:[]){
   const title=(r.Title||"").replace(/\s+/g," ").trim();
   const firm=(r.Manufacturers?.[0]?.Name||r.Importers?.[0]?.Name||r.Distributors?.[0]?.Name||"").trim();
   if(!title||!firm||!r.URL?.startsWith("https://"))continue;
   const date=(r.RecallDate||"").slice(0,10);const year=Number(date.slice(0,4))||0;
   const hazard=(r.Hazards?.[0]?.Name||"").trim();
   const units=(r.NumberOfUnits||"").trim();
   add({lane:"business-economy",type:"Product recall",title,artist:firm,year,region:"North America",country:"United States",role:"Recalling firm",maker:firm,sourceLabel:"CPSC SaferProducts",sourceUrl:r.URL,reference:`CPSC recall ${r.RecallNumber||""} dated ${date||"not stated"}${hazard?`. Hazard: ${hazard}`:""}${units?`. Units: ${units}`:""}. ${brandNote}`});n++;
  }
  console.log("CPSC recalls",n);
 }catch(e){console.error("CPSC failed",e.message)}
 for(const kind of ["food","drug","device"]){
  try{
   const data=await get(`https://api.fda.gov/${kind}/enforcement.json?limit=1000&sort=report_date:desc`);
   let n=0;
   for(const r of data.results||[]){
    const title=(r.product_description||"").replace(/\s+/g," ").trim().slice(0,220);
    const firm=(r.recalling_firm||"").trim();
    if(!title||!firm||!r.recall_number)continue;
    const date=r.report_date?`${r.report_date.slice(0,4)}-${r.report_date.slice(4,6)}-${r.report_date.slice(6,8)}`:"";
    const year=Number(date.slice(0,4))||0;
    const lot=(r.code_info||"").replace(/\s+/g," ").trim().slice(0,160);
    const sourceUrl=`https://api.fda.gov/${kind}/enforcement.json?search=recall_number:%22${encodeURIComponent(r.recall_number)}%22`;
    add({lane:"business-economy",type:"Product recall",title,artist:firm,year,region:"North America",country:"United States",role:"Recalling firm",maker:firm,sourceLabel:`openFDA ${kind} enforcement`,sourceUrl,reference:`FDA recall ${r.recall_number}, ${r.classification||"class not stated"}, status ${r.status||"not stated"}, report date ${date||"not stated"}${lot?`. Lot or code info: ${lot}`:""}. Reason: ${(r.reason_for_recall||"not stated").replace(/\s+/g," ").trim().slice(0,200)}. ${brandNote}`});n++;
   }
   console.log("openFDA",kind,"recalls",n);
  }catch(e){console.error("openFDA failed",kind,e.message)}
  await sleep(1000);
 }
 const vehicles=[["tesla","model 3"],["tesla","model y"],["ford","f-150"],["chevrolet","silverado"],["toyota","camry"],["toyota","rav4"],["honda","civic"],["honda","cr-v"],["hyundai","elantra"],["kia","telluride"],["jeep","wrangler"],["ram","1500"],["nissan","rogue"],["subaru","outback"],["volkswagen","atlas"],["bmw","x5"],["mercedes-benz","c-class"],["audi","q5"],["gmc","sierra"],["dodge","charger"]];
 for(const [make,model] of vehicles)for(const modelYear of [2022,2023,2024,2025]){
  try{
   const data=await get(`https://api.nhtsa.gov/recalls/recallsByVehicle?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}&modelYear=${modelYear}`);
   let n=0;
   for(const r of data.results||[]){
    const firm=(r.Manufacturer||"").trim();if(!firm||!r.NHTSACampaignNumber)continue;
    const title=`${r.ModelYear||modelYear} ${r.Make||make} ${r.Model||model} recall: ${(r.Component||"component not stated").toLowerCase()}`;
    const sourceUrl=`https://api.nhtsa.gov/recalls/campaignNumber?campaignNumber=${encodeURIComponent(r.NHTSACampaignNumber)}`;
    add({lane:"business-economy",type:"Vehicle recall",title,artist:firm,year:Number(r.ModelYear)||modelYear,region:"North America",country:"United States",role:"Manufacturer",maker:firm,sourceLabel:"NHTSA recalls",sourceUrl,reference:`NHTSA campaign ${r.NHTSACampaignNumber}, report received ${r.ReportReceivedDate||"not stated"}. Component: ${r.Component||"not stated"}. Check model year and VIN scope; brand alone is not enough.`});n++;
   }
   if(n)console.log("NHTSA",make,model,modelYear,n);
  }catch(e){console.error("NHTSA failed",make,model,modelYear,e.message)}
  await sleep(300);
 }
}

/**
 * One record per source entity: maker-split records for the same work or
 * institution (same lane, title, year, and source page) merge into one
 * record carrying every credit. The first record's id and artist survive;
 * region/country fill in from any merged record that states them.
 * MERGE_ONLY=1 reseeds from the existing corpus and runs only this step.
 */
/** Sector expansion first sources, Dec 29, 2026. Runs on full runs and
 * SUPPLEMENT_ONLY="sector expansion sources". Caps are env-tunable so
 * the daily sweep can page deeper without code edits. */
const runExpansionSources=!SUPPLEMENT||ONLY.some(o=>/sector expansion sources/i.test(o));
if(runExpansionSources){
 // Met Open Access CC0 slice. Constituent role is preserved; any
 // attribution qualifier in artistPrefix or constituent role becomes
 // Attributed maker, never a flat maker credit.
 try{
  if(process.env.SKIP_MET==="1")throw new Error("skipped by env");
  const cap=Number(process.env.MET_CAP||30000), start=Number(process.env.MET_START||0);
  const ids=(await get("https://collectionapi.metmuseum.org/public/collection/v1/objects")).objectIDs.slice(start,start+cap);
  let n=0, done=0;
  for(let i=0;i<ids.length;i+=48){
   const batch=ids.slice(i,i+48);
   const objs=await Promise.all(batch.map(id=>get(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`).catch(()=>null)));
   for(const o of objs){
    if(!o?.title)continue;
    const year=Number(String(o.objectDate||"").match(/\d{4}/)?.[0])||0;
    const prefix=(o.artistPrefix||"").trim();
    const constituents=o.constituents?.length?o.constituents:(o.artistDisplayName?[{role:o.artistRole||"Artist",name:o.artistDisplayName}]:[]);
    for(const c of constituents){
     if(!c.name)continue;
     const qualified=/attributed|workshop|circle|follower|manner|after|school of/i.test(`${prefix} ${c.role||""}`);
     add({lane:"art-design-architecture",type:o.objectName||"Artwork",title:o.title,artist:constituents[0].name,year,region:"Global / not stated",country:o.country||"",role:qualified?"Attributed maker":"Creator",maker:c.name,sourceLabel:"Met Open Access",sourceUrl:o.objectURL||`https://www.metmuseum.org/art/collection/search/${o.objectID}`,reference:`Met Open Access CC0 constituent field: ${prefix?prefix+" ":""}${c.role||"Artist"} ${c.name}. Attribution wording preserved exactly; department ${o.department||"not stated"}.`});n++;
    }
   }
   done+=batch.length;
   if(done%2400===0)console.log("Met Open Access",done,"objects",n,"credits");
   await sleep(650);
  }
  console.log("Met Open Access credits",n);
 }catch(e){console.error("Met Open Access failed",e.message)}
 // ClinicalTrials.gov PI and sponsor credits.
 try{
  if(process.env.SKIP_CLINICAL==="1")throw new Error("skipped by env");
  const pages=Number(process.env.CLINICAL_PAGES||45);
  let token="", n=0;
  for(let page=0;page<pages;page++){
   const url=`https://clinicaltrials.gov/api/v2/studies?pageSize=1000&fields=NCTId,BriefTitle,StartDate,LeadSponsorName,OverallOfficialName,OverallOfficialRole,OverallOfficialAffiliation${token?`&pageToken=${encodeURIComponent(token)}`:""}`;
   const data=await get(url);
   for(const study of data.studies||[]){
    const ps=study.protocolSection||{};
    const nct=ps.identificationModule?.nctId, title=ps.identificationModule?.briefTitle;
    if(!nct||!title)continue;
    const year=Number(String(ps.statusModule?.startDateStruct?.date||"").slice(0,4))||0;
    const sourceUrl=`https://clinicaltrials.gov/study/${nct}`;
    const officials=ps.contactsLocationsModule?.overallOfficials||[];
    for(const off of officials){
     if(!off.name)continue;
     const pi=/PRINCIPAL_INVESTIGATOR/i.test(off.role||"");
     add({lane:"health-medicine",type:"Clinical trial",title,artist:off.name,year,region:"Global / not stated",role:"Researcher",maker:off.name,sourceLabel:"ClinicalTrials.gov",sourceUrl,reference:`ClinicalTrials.gov overall official field: ${pi?"principal investigator":String(off.role||"official").toLowerCase().replaceAll("_"," ")}${off.affiliation?`, ${off.affiliation}`:""}. Trial lead on file, not proof a treatment works.`});n++;
    }
    const sponsor=ps.sponsorCollaboratorsModule?.leadSponsor?.name;
    if(sponsor){add({lane:"health-medicine",type:"Clinical trial",title,artist:officials[0]?.name||sponsor,year,region:"Global / not stated",role:"Operator",maker:sponsor,sourceLabel:"ClinicalTrials.gov",sourceUrl,reference:"ClinicalTrials.gov lead sponsor field. Sponsor credit is not investigator credit."});n++;}
   }
   token=data.nextPageToken||"";
   console.log("ClinicalTrials.gov page",page+1,"credits",n);
   if(!token)break;
   await sleep(500);
  }
 }catch(e){console.error("ClinicalTrials.gov failed",e.message)}
 // NASA NTRS public citations.
 try{
  if(process.env.SKIP_NASA==="1")throw new Error("skipped by env");
  const pages=Number(process.env.NASA_PAGES||120);
  let n=0;
  for(let page=0;page<pages;page++){
   const data=await get(`https://ntrs.nasa.gov/api/citations/search?q=${encodeURIComponent(process.env.NASA_QUERY||"space")}&page.size=100&page.from=${page*100}`);
   for(const r of data.results||[]){
    if(!r.title||!r.id)continue;
    const year=Number(String(r.distributionDate||r.submittedDate||"").slice(0,4))||0;
    const authors=(r.authorAffiliations||[]).map(a=>a.meta?.author?.name?.trim()).filter(Boolean);
    for(const maker of [...new Set(authors)].slice(0,20)){
     add({lane:"science-space",type:r.stiTypeDetails||"NASA citation",title:r.title,artist:authors[0],year,region:"North America",country:"United States",role:"Author",maker,sourceLabel:"NASA NTRS",sourceUrl:`https://ntrs.nasa.gov/citations/${r.id}`,reference:"NASA Scientific and Technical Information Program citation author field. Data provided by NASA STI Program."});n++;
    }
   }
   if(page%20===19)console.log("NASA NTRS pages",page+1,"credits",n);
   await sleep(350);
  }
  console.log("NASA NTRS credits",n);
 }catch(e){console.error("NASA NTRS failed",e.message)}
 // Key-gated sources: never store keys, skip cleanly without them.
 if(process.env.SMITHSONIAN_API_KEY){
  try{
   let n=0;
   for(let start=0;start<Number(process.env.SMITHSONIAN_CAP||20000);start+=100){
    const q=encodeURIComponent("online_media_type:Images AND unit_code:SAAM OR unit_code:CHNDM OR unit_code:NPG");
    const data=await get(`https://api.si.edu/openaccess/api/v1.0/search?q=${q}&rows=100&start=${start}&api_key=${encodeURIComponent(process.env.SMITHSONIAN_API_KEY)}`);
    for(const row of data.response?.rows||[]){
     const c=row.content||{}, title=c.descriptiveNonRepeating?.title?.content||row.title;
     const makers=c.freetext?.name||[];
     if(!title)continue;
     for(const m of makers){
      const qualified=/attributed|workshop|circle|follower|manner/i.test(`${m.label||""} ${m.content||""}`);
      add({lane:"art-design-architecture",type:"Smithsonian object",title,artist:makers[0].content,year:0,role:qualified?"Attributed maker":"Creator",maker:m.content,sourceLabel:"Smithsonian Open Access",sourceUrl:c.descriptiveNonRepeating?.record_link||`https://www.si.edu/object/${row.id}`,reference:`Smithsonian Open Access CC0 name field: ${m.label||"Maker"} ${m.content}. Attribution wording preserved.`});n++;
     }
    }
    await sleep(400);
   }
   console.log("Smithsonian Open Access credits",n);
  }catch(e){console.error("Smithsonian failed",e.message)}
 }else console.log("Smithsonian Open Access skipped: SMITHSONIAN_API_KEY not set");
 if(process.env.CONGRESS_API_KEY){
  try{
   let n=0;
   for(let offset=0;offset<Number(process.env.CONGRESS_CAP||5000);offset+=250){
    const data=await get(`https://api.congress.gov/v3/bill?format=json&limit=250&offset=${offset}&api_key=${encodeURIComponent(process.env.CONGRESS_API_KEY)}`);
    for(const b of data.bills||[]){
     const sponsor=b.sponsors?.[0];
     if(!b.title||!sponsor?.fullName)continue;
     add({lane:"politics-government",type:"Bill",title:b.title,artist:sponsor.fullName,year:Number(b.introducedDate?.slice(0,4))||0,region:"North America",country:"United States",role:"Politician",maker:sponsor.fullName,sourceLabel:"Congress.gov",sourceUrl:b.url||"https://www.congress.gov/",reference:`Congress.gov sponsor field for ${b.type||"bill"} ${b.number||""}, congress ${b.congress||"not stated"}. Sponsor credit is not passage.`});n++;
    }
    await sleep(400);
   }
   console.log("Congress.gov credits",n);
  }catch(e){console.error("Congress.gov failed",e.message)}
 }else console.log("Congress.gov skipped: CONGRESS_API_KEY not set");
}

/** Parallel source prep merge, Dec 29, 2026: prep agents fetch distinct
 * license-checked sources into JSONL files (one add() row per line) so
 * fetching parallelizes while merging stays sequential through the same
 * add() dedupe gate as every other source. Run with SUPPLEMENT=1
 * SUPPLEMENT_ONLY=__prep__ PREP_FILES=a.jsonl,b.jsonl. Rows missing a
 * title, maker, role, or https source URL are rejected by add().
 * Superseded Dec 30, 2026 by scripts/merge-prep.mjs, which streams
 * the compact shards with identical semantics; this path expands the
 * whole corpus and ran out of memory at 2,572,247 credits. */
if(process.env.PREP_FILES){
 for(const file of process.env.PREP_FILES.split(",").map(x=>x.trim()).filter(Boolean)){
  let rows=0,kept=0;
  const before=creditIndex.size;
  for(const line of (await readFile(file,"utf8")).split("\n")){
   if(!line.trim())continue;
   rows++;
   try{const r=JSON.parse(line);add({lane:r.lane,type:r.type,title:r.title,artist:r.artist,year:Number(r.year)||0,region:r.region||"Global / not stated",country:r.country||"",language:r.language||"",role:r.role,maker:r.maker,sourceLabel:r.sourceLabel,sourceUrl:r.sourceUrl,reference:r.reference});}
   catch(e){console.error("prep row skipped",file,e.message.slice(0,80));}
  }
  kept=creditIndex.size-before;
  console.log("Prep merge",file,"rows",rows,"new credits",kept);
 }
}

function mergeRecords(list){
 const byKey=new Map();
 for(const r of list){
  const key=`${r.lane}|${r.title.toLowerCase()}|${r.year}|${r.credits[0]?.source?.url||""}`;
  const kept=byKey.get(key);
  if(!kept){byKey.set(key,r);continue;}
  if(kept.region.startsWith("Global")&&!r.region.startsWith("Global"))kept.region=r.region;
  if(!kept.country&&r.country)kept.country=r.country;
  if(!kept.language&&r.language)kept.language=r.language;
  for(const c of r.credits){
   if(kept.credits.some(k=>k.role===c.role&&k.maker===c.maker&&k.source?.url===c.source?.url))continue;
   kept.credits.push({...c,id:`${kept.id}-${kept.credits.length+1}`});
  }
 }
 // Corpus-wide claim dedupe: one claim per lane, source page, role, and
 // maker, even when duplicate records differ by title or year. The first
 // record keeps the claim; region/country transfer from a dropped
 // duplicate so attribution is never lost. Empty records drop out.
 const claimOwner=new Map();let dropped=0;
 for(const r of byKey.values()){
  r.credits=r.credits.filter(c=>{
   const k=`${r.lane}|${c.source?.url}|${c.role}|${c.maker}`;
   const owner=claimOwner.get(k);
   if(!owner){claimOwner.set(k,r);return true;}
   if(owner.region.startsWith("Global")&&!r.region.startsWith("Global"))owner.region=r.region;
   if(!owner.country&&r.country)owner.country=r.country;
   dropped++;return false;
  });
 }
 if(dropped)console.log("Duplicate claims dropped",dropped);
 return [...byKey.values()].filter(r=>r.credits.length);
}
// Prep merge: add() already deduped every prep row against the seeded
// corpus and within the prep files, and the seeded corpus was merged
// when written, so the full mergeRecords copy pass is redundant here
// and OOM-killed the Dec 29, 2026 merge at 1.6M credits. Strip keys
// in place and free the claim index before encoding.
let out;
if(process.env.PREP_FILES){creditIndex.clear();out=[...records.values()].filter(r=>r.credits.length);for(const r of out)for(const c of r.credits)delete c._key;}
else out=mergeRecords([...records.values()].map(r=>({...r,credits:r.credits.map(({_key,...c})=>c)})).filter(r=>r.credits.length));
await mkdir(new URL("../src/data/",import.meta.url),{recursive:true});
await writeCorpus(encodeCorpus(out));
const counts={},regions={};
for(const r of out){counts[r.lane]=(counts[r.lane]||0)+r.credits.length;regions[r.region]=(regions[r.region]||0)+r.credits.length;}
console.log(JSON.stringify({records:out.length,credits:out.reduce((n,r)=>n+r.credits.length,0),counts,regions},null,2));
