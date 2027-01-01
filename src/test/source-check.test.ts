import { describe, expect, it } from "vitest";
import { accountOf, assessCurrency, buildCitedArchiveQuery, buildRelatedQueries, canonicalOf, claimMatch, classifyRelatedSource, detectDivisions, detectTimeliness, DIVISION_GUIDANCE, divisionLeads, NEWS_DIVISIONS, evaluateSource, extractClaimSignals, formatRelatedCounts, isCitableRelatedSource, isHealthClaim, parseMetadata, platformOf, rankRelatedSources, relatedFromCourtListener, relatedFromCrossrefWorks, relatedFromFederalRegister, relatedFromOpenAlexWorks, relatedFromWikipediaHits, relatedFromWikidataHits, summarizeRelatedSources } from "@/lib/source-check";
describe("source link checker",()=>{
 it("recognizes social platforms and accounts",()=>{expect(platformOf("www.tiktok.com")).toBe("TikTok");expect(accountOf(new URL("https://www.instagram.com/p/DhUA4bmMNDj/"))).toBe("");expect(accountOf(new URL("https://www.instagram.com/reel/abc/"))).toBe("");expect(accountOf(new URL("https://x.com/example/status/1"))).toBe("@example");});
 it("matches claim terms",()=>{expect(claimMatch("Delia Derbyshire arranged the theme","Delia Derbyshire electronic realisation theme").score).toBeGreaterThan(50);});
 it("parses publisher author date and AI label",()=>{const m=parseMetadata('<html><head><title>T</title><meta property="og:site_name" content="Example News"><meta name="author" content="A Reporter"><meta property="article:published_time" content="2026-12-23"></head><body>AI-generated image</body></html>',"https://example.com/story");expect(m.publisher).toBe("Example News");expect(m.author).toBe("A Reporter");expect(m.aiLabel).toBe(true);});
 it("blocked source lists attempts and receipt makes no true/false judgment",()=>{const m=parseMetadata("<title></title>","https://instagram.com/p/abc");const r=evaluateSource(m,"a claim","","Blocked honestly",[],["Instagram page: 403"]);expect(r.receipt).toContain("Related sources to verify");expect(r.receipt).toContain("Missing next checks");expect(r.receipt).toContain("No true or false judgment");expect(r.receipt.toLowerCase()).not.toContain("detector score");});
 it("parses Threads share links and canonical post account",()=>{expect(platformOf("www.threads.com")).toBe("Threads");expect(accountOf(new URL("https://www.threads.com/share/IbH9j8B8l"))).toBe("");expect(accountOf(new URL("https://www.threads.com/@ka_truth/post/DhVpGtqHb9L"))).toBe("@ka_truth");expect(canonicalOf("https://www.threads.com/@ka_truth/post/DhVpGtqHb9L?xmt=abc&slof=1")).toBe("https://www.threads.com/@ka_truth/post/DhVpGtqHb9L");});
 it("related sources include cited outlet archive search",()=>{const m=parseMetadata('<meta property="og:title" content="Ka Truth (@ka_truth) on Threads"><meta property="og:description" content="In 1908 David Walker Hickman Kentucky. In 2001, the Associated Press documented 107 land takings.">',"https://www.threads.com/share/IbH9j8B8l","https://www.threads.com/@ka_truth/post/DhVpGtqHb9L?xmt=x");const r=evaluateSource(m,"");expect(m.account).toBe("@ka_truth");expect(r.relatedSources.some(x=>x.publisher==="Associated Press")).toBe(true);expect(r.missingNextChecks.join(" ")).toContain("lead, not a verdict");});
 it("ranks valid recent health sources first and labels older ones",()=>{const now=new Date("2026-12-25T00:00:00Z");const ranked=rankRelatedSources([
  {title:"Old study",url:"https://pubmed.ncbi.nlm.nih.gov/1/",publisher:"Journal",sourceClass:"Scholarly (check the venue) study index",date:"2020 Jan",relation:"context",note:""},
  {title:"New guidance",url:"https://cdc.gov/x",publisher:"CDC",sourceClass:"Public health agency",date:"Current guidance",relation:"context",note:"Current guidance search"},
  {title:"2024 guideline",url:"https://www.who.int/guideline",publisher:"WHO",sourceClass:"Public health agency guideline",date:"2024 Jun",relation:"context",note:"guideline"},
  {title:"Retracted paper",url:"https://doi.org/10.1000/retracted",publisher:"Journal",sourceClass:"Scholarly (check the venue) study index",date:"2026 Jan",relation:"context",note:"Retracted publication"}],true,now);
  expect(ranked[0]?.title).toBe("New guidance");expect(ranked.find(r=>r.title==="2024 guideline")?.currency).toContain("Still applicable");expect(ranked.at(-1)?.currency).toContain("Superseded or retracted");expect(assessCurrency({title:"Archive",url:"x",publisher:"AP",sourceClass:"Archive copy",date:"2001",relation:"context",note:""},false,now)).toBe("Historical context");expect(isHealthClaim("MERS WHO outbreak")).toBe(true);});
 it("the pronoun who never makes a politics claim a health claim",()=>{expect(isHealthClaim("White House statement on federal government policy, from the office who issued it")).toBe(false);expect(isHealthClaim("WHO guidance on flu vaccination")).toBe(true);const m=parseMetadata('<meta property="og:title" content="The White House"><meta property="og:description" content="Statements from the president who leads the executive branch">',"https://www.whitehouse.gov/");const r=evaluateSource(m,"White House statement on federal government policy");expect(r.divisions[0]?.division).toBe("Politics and government");expect(r.missingNextChecks.join(" ")).not.toContain("Health claim:");expect(r.relatedSources.some(x=>/CDC|World Health Organization|FDA/.test(x.publisher))).toBe(false);});
 it("page metadata mentioning health never makes a politics claim a health claim",()=>{const m=parseMetadata('<meta property="og:title" content="The White House"><meta property="og:description" content="Drug policy, vaccine mandates, and hospital funding statements from the president">',"https://www.whitehouse.gov/");const r=evaluateSource(m,"White House statement on federal government policy");expect(r.divisions[0]?.division).toBe("Politics and government");expect(r.missingNextChecks.join(" ")).not.toContain("Health claim:");const h=evaluateSource(m,"CDC guidance on flu vaccination");expect(h.missingNextChecks.join(" ")).toContain("Health claim:");});
 it("does not label a study retracted for a check-retractions note, and platform AI labels come from the post itself",()=>{const now=new Date("2026-12-25T00:00:00Z");expect(assessCurrency({title:"Recent MERS study",url:"x",publisher:"Journal",sourceClass:"Scholarly (check the venue) study index, check study type and retractions",date:"2026 Nov",relation:"context",note:"Check corrections, and whether it has been retracted before citing."},true,now)).toBe("Recent");const m=parseMetadata('<meta property="og:title" content="Rik (@rik) on Threads"><meta property="og:description" content="A normal post"><script>AI-generated suggested post</script><div>AI-generated</div>',"https://www.threads.com/share/GG5igxXbF","https://www.threads.com/@rik/post/abc");expect(m.aiLabel).toBe(false);});
});

const DAVID_WALKER="In 1908 David Walker Hickman Kentucky. In 2001, the Associated Press documented 107 land takings.";
describe("related source signals and classification",()=>{
 it("extracts entities, numbers, years, dates, and quoted phrases",()=>{
  const signals=extractClaimSignals(DAVID_WALKER);
  expect(signals.entities).toContain("David Walker Hickman Kentucky");
  expect(signals.numbers).toEqual(["107"]);
  expect(signals.years).toEqual(["1908","2001"]);
  const dated=extractClaimSignals('On January 5, 2026, she called it "land takings" and counted 1,250 parcels.');
  expect(dated.dates).toContain("January 5, 2026");
  expect(dated.quotedPhrases).toContain("land takings");
  expect(dated.numbers).toContain("1250");
 });
 it("builds targeted queries and a targeted cited-archive query",()=>{
  const queries=buildRelatedQueries(DAVID_WALKER);
  expect(queries[0]).toContain('"David Walker"');
  expect(queries[0]).toContain('"Hickman Kentucky"');
  expect(queries.join(" ")).toContain('"107"');
  expect(queries.join(" ")).toContain('"land takings"');
  const apQuery=buildCitedArchiveQuery(DAVID_WALKER);
  expect(apQuery).toContain("107");
  expect(apQuery).not.toContain("Associated Press");
  expect(apQuery).not.toContain("documented");
 });
 it("keeps a partial Wikipedia match as context and earns supports only with names and numbers",()=>{
  const hits=relatedFromWikipediaHits([
   {title:"Hickman, Kentucky",snippet:"Hickman is a city in Kentucky. In 1908 David Walker was lynched there after a land dispute.",timestamp:"2025-01-02T00:00:00Z"},
   {title:"Kentucky",snippet:"Kentucky is a state in the southeastern United States.",timestamp:"2025-01-02T00:00:00Z"},
  ],DAVID_WALKER);
  expect(hits.map(h=>h.title)).toEqual(["Hickman, Kentucky"]);
  expect(hits[0]?.relation).toBe("context");
  expect(hits[0]?.note).toContain("doesn't match 107");
  const strong=relatedFromWikipediaHits([{title:"Land takings in Kentucky",snippet:"David Walker in Hickman, Kentucky in 1908 is one of 107 land takings documented in 2001.",timestamp:"2025-01-02T00:00:00Z"}],DAVID_WALKER);
  expect(strong[0]?.relation).toBe("supports");
  expect(strong[0]?.note).toContain("not a verdict");
 });
 it("marks generic Wikipedia Vaccine as context for a generic COVID claim, not supports",()=>{
  const claim="The COVID vaccine prevents severe disease and hospital visits.";
  const c=classifyRelatedSource(claim,"Vaccine","A vaccine provides immunity to disease. COVID vaccines prevent severe disease and hospital visits.");
  expect(c.include).toBe(true);
  expect(c.relation).toBe("context");
  const hits=relatedFromWikipediaHits([{title:"Vaccine",snippet:"COVID vaccines prevent severe disease and hospital visits.",timestamp:"2026-01-01T00:00:00Z"}],claim);
  expect(hits[0]?.relation).toBe("context");
 });
 it("keeps Wikidata namesakes as context with a same-person warning",()=>{
  const hits=relatedFromWikidataHits([{label:"David Walker",description:"American abolitionist",id:"Q1",concepturi:"https://www.wikidata.org/wiki/Q1"}],DAVID_WALKER);
  expect(hits[0]?.relation).toBe("context");
  expect(hits[0]?.note).toContain("not a namesake");
 });
 it("classifies scholarly, court, and Federal Register candidates by specific overlap",()=>{
  const openAlex=relatedFromOpenAlexWorks({results:[{display_name:"Land takings and David Walker in Hickman Kentucky",publication_year:2001,doi:"https://doi.org/10.1/land",primary_location:{source:{display_name:"Journal of History"}},abstract_inverted_index:{David:[0],Walker:[1],1908:[2],107:[3],land:[4],takings:[5]}}]},DAVID_WALKER);
  expect(openAlex[0]?.relation).toBe("supports");
  expect(openAlex[0]?.note).toContain("doesn't guarantee peer review");
  const crossref=relatedFromCrossrefWorks({message:{items:[{title:["Generic vaccine review"],DOI:"10.1/v","container-title":["Journal"],published:{"date-parts":[[2026,1,1]]},abstract:"<jats:p>COVID vaccine disease hospital</jats:p>"}]}},"The COVID vaccine prevents severe disease and hospital visits.");
  expect(crossref[0]?.relation).toBe("context");
  expect(crossref[0]?.date).toBe("2026-01-01");
  const court=relatedFromCourtListener({results:[{caseName:"Walker v. Hickman County",court:"Kentucky Court",dateFiled:"1908-05-01",absolute_url:"/opinion/1/walker/",snippet:"David Walker land takings in Hickman Kentucky, 107 parcels in 2001."}]},DAVID_WALKER);
  expect(court[0]?.relation).toBe("supports");
  expect(rankRelatedSources(court)[0]?.tier).toBe("Official or primary record");
  const fed=relatedFromFederalRegister({results:[{title:"Election agency rule",publication_date:"2026-12-20",html_url:"https://www.federalregister.gov/documents/x",agencies:[{name:"Election Assistance Commission"}],abstract:"The agency rule changes election ballot procedures in 2026."}]},"The federal agency rule changes election ballot procedures in 2026.");
  expect(fed[0]?.publisher).toBe("Election Assistance Commission");
  expect(rankRelatedSources(fed)[0]?.tier).toBe("Official or primary record");
 });
});
describe("news divisions, tiers, and recency",()=>{
 it.each([
  ["Music","The singer released an album before the Grammy concert and the song charted."],
  ["Internet culture","The meme went viral as the creator gained followers and subscribers."],
  ["Books","The novelist signed a book deal and the publisher set the memoir publication date."],
  ["TV and film","The film director cast the actor for the streaming series episode premiere."],
  ["Fashion","The fashion house showed its runway collection at fashion week with a couture garment."],
  ["Beauty","The makeup artist tested the lipstick, serum, and fragrance from the beauty brand."],
  ["Art, design, and architecture","The museum curator hung the painting beside the architect model in the gallery exhibition."],
  ["Theater and dance","The playwright opened the musical as the choreographer rehearsed the ballet dancers."],
  ["Comics and graphic storytelling","The cartoonist drew the graphic novel and manga panels for the comic book."],
  ["Games","The video game developer and game designer shipped the board game and esports update."],
  ["Politics and government","The Senate passed the election bill after voters challenged the ballot count."],
  ["Science and space","The telescope tracked the planet in orbit as NASA scientists published the fossil study."],
  ["Health and medicine","A clinical trial study found the vaccine reduced hospital disease among patients."],
  ["Business and economy","Earnings and revenue rose as inflation fell and the Federal Reserve held interest rates."],
  ["Climate and environment","Wildfire emissions and hurricane flooding worsened as climate carbon rose."],
  ["Technology and AI","The AI chatbot algorithm had a data breach in its software app."],
  ["Education","The school board raised tuition as students and teachers protested the curriculum."],
  ["Crime and courts","The judge sentenced the defendant after the jury verdict in the lawsuit trial."],
  ["Sports","The quarterback threw a touchdown in the championship tournament game."],
  ["Food and agriculture","The chef changed the restaurant menu after the USDA food recall and farm harvest."],
  ["Travel and hospitality","The airline delayed the flight at the airport and the hotel concierge rebooked guests."],
  ["Housing and cities","The landlord raised rent after the zoning permit and eviction filing reached HUD."],
  ["Labor and work","The union voted to strike over minimum wage, overtime, and the collective bargaining contract."],
  ["Journalism, media, and advertising","The journalist and editor-in-chief corrected the newspaper story as the advertising agency pulled the ad campaign."],
  ["Philosophy, religion, and spirituality","The philosopher debated ethics with the theologian while the astrologer read a horoscope birth chart."],
  ["Local hub","Neighborhood residents asked the mayor and county community board about the main street fair."],
  ["International hub","A ceasefire summit followed sanctions, refugees, and a foreign embassy warning."],
 ])("detects %s as the top division",(division,claim)=>{
  expect(detectDivisions(claim)[0]?.division).toBe(division);
 });
 it("covers all twenty-five sectors plus the two hubs, with guidance for every division",()=>{
  expect(NEWS_DIVISIONS).toHaveLength(27);
  expect(Object.keys(DIVISION_GUIDANCE).sort()).toEqual([...NEWS_DIVISIONS].sort());
  for(const division of NEWS_DIVISIONS){
   const guidance=DIVISION_GUIDANCE[division];
   expect(guidance.primary.length,division).toBeGreaterThan(10);
   expect(guidance.expert.length,division).toBeGreaterThan(10);
   expect(guidance.reputable.length,division).toBeGreaterThan(10);
   expect(guidance.check.length,division).toBeGreaterThan(10);
   expect(guidance.check,division).not.toContain("\u2014");
  }
  expect(DIVISION_GUIDANCE["Labor and work"].primary).toContain("NLRB");
  expect(DIVISION_GUIDANCE["Labor and work"].primary).toContain("OSHA");
  expect(DIVISION_GUIDANCE["Food and agriculture"].primary).toContain("USDA");
  expect(DIVISION_GUIDANCE["Travel and hospitality"].primary).toContain("FAA");
  expect(DIVISION_GUIDANCE["Housing and cities"].primary).toContain("permits");
  expect(DIVISION_GUIDANCE["Philosophy, religion, and spirituality"].check).toContain("sourced belief");
  expect(DIVISION_GUIDANCE["Philosophy, religion, and spirituality"].check).toContain("never a verified prediction");
  expect(DIVISION_GUIDANCE["Local hub"].check).toContain("geographic hub, not a sector");
  expect(DIVISION_GUIDANCE["International hub"].check).toContain("geographic hub, not a sector");
 });
 it("detects multiple divisions and timeliness without guessing",()=>{
  const divisions=detectDivisions("The school board election drew voters and students to the ballot count.");
  expect(divisions.map(d=>d.division)).toContain("Politics and government");
  expect(divisions.map(d=>d.division)).toContain("Education");
  expect(detectTimeliness(DAVID_WALKER,new Date("2026-12-25T00:00:00Z"))).toBe("Historical");
  expect(detectTimeliness("Breaking: the mayor announced it today.",new Date("2026-12-25T00:00:00Z"))).toBe("Current events");
  expect(detectTimeliness("The vaccine prevents disease.",new Date("2026-12-25T00:00:00Z"))).toBe("No date in your search");
 });
 it("ranks official, scholarly index, check venue, reputable, then open catalog, and filters platform leads out",()=>{
  const ranked=rankRelatedSources([
   {title:"Post",url:"https://threads.com/@x/post/1",publisher:"Threads",sourceClass:"Platform post, a lead until corroborated",date:"2026-12-25",relation:"context",note:""},
   {title:"Wiki",url:"https://en.wikipedia.org/wiki/X",publisher:"Wikipedia",sourceClass:"Open catalog metadata",date:"2026-12-25",relation:"supports",note:""},
   {title:"Wire",url:"https://apnews.com/x",publisher:"Associated Press",sourceClass:"Reputable reporting",date:"2026-12-24",relation:"context",note:""},
   {title:"Study",url:"https://doi.org/10.1/x",publisher:"Journal",sourceClass:"Scholarly work index",date:"2024",relation:"context",note:""},
   {title:"Record",url:"https://www.congress.gov/x",publisher:"Congress.gov",sourceClass:"Official record",date:"2020",relation:"context",note:""},
   {title:"Retracted",url:"https://doi.org/10.1/y",publisher:"Journal",sourceClass:"Scholarly (check the venue) study index",date:"2026",relation:"context",note:"Retracted publication"},
  ],false,new Date("2026-12-25T00:00:00Z"));
  expect(ranked.map(r=>r.title)).toEqual(["Record","Study","Wire","Wiki","Retracted"]);
  const counts=summarizeRelatedSources(ranked);
  expect(counts.total).toBe(5);
  expect(counts.byTier["Official or primary record"]).toBe(1);
  expect(formatRelatedCounts(counts)).toContain("1 supports");
  expect(formatRelatedCounts(counts)).toContain("official or primary");
 });
 it("adds per-division primary leads without flooding generic claims",()=>{
  expect(divisionLeads("The Senate passed the election bill after voters challenged the ballot count.").map(r=>r.publisher)).toEqual(expect.arrayContaining(["Congress.gov","Vote.gov"]));
  expect(divisionLeads("The judge sentenced the defendant after the jury verdict.")[0]?.publisher).toBe("CourtListener");
  const business=divisionLeads("Earnings and revenue rose as inflation fell and the Federal Reserve held interest rates.");
  expect(business.map(r=>r.publisher)).toContain("Bureau of Labor Statistics");
  expect(business.map(r=>r.publisher)).not.toContain("SEC EDGAR");
  expect(divisionLeads("GDP economic growth rose as consumer spending increased.").map(r=>r.publisher)).toContain("Bureau of Economic Analysis");
  expect(divisionLeads("The company stock merger filing named its chief executive.").map(r=>r.publisher)).toContain("SEC EDGAR");
  expect(divisionLeads("Hurricane flooding worsened as climate carbon rose.")[0]?.publisher).toBe("NOAA");
  expect(divisionLeads("Something happened somewhere.")).toEqual([]);
 });
 it("receipt names division, timeliness, tiers, and counts for the David Walker claim",()=>{
  const m=parseMetadata('<meta property="og:title" content="Ka Truth (@ka_truth) on Threads"><meta property="og:description" content="In 1908 David Walker Hickman Kentucky. In 2001, the Associated Press documented 107 land takings.">',"https://www.threads.com/share/IbH9j8B8l","https://www.threads.com/@ka_truth/post/DhVpGtqHb9L?xmt=x");
  const wiki=relatedFromWikipediaHits([{title:"Hickman, Kentucky",snippet:"In 1908 David Walker was lynched in Hickman, Kentucky after a land dispute.",timestamp:"2025-01-02T00:00:00Z"}],DAVID_WALKER);
  const r=evaluateSource(m,"","","",wiki,["Wikipedia search: 200"]);
  expect(r.divisions[0]?.division).toBe("Politics and government");
  expect(r.timeliness).toBe("Historical");
  expect(r.relatedCounts.total).toBeGreaterThanOrEqual(6);
  expect(r.receipt).toContain("News division: Politics and government");
  expect(r.receipt).toContain("Timeliness: Historical");
  expect(r.receipt).toContain("Related-source counts:");
  expect(r.receipt).toContain("Open catalog metadata");
  expect(r.receipt).not.toContain("\u2014");
  const ap=r.relatedSources.find(x=>x.publisher==="Associated Press");
  expect(decodeURIComponent(ap?.url||"")).toContain('"David Walker"');
  expect(decodeURIComponent(ap?.url||"")).toContain("107 land takings");
  expect(ap?.relation).toBe("context");
  expect(ap?.note).toContain("isn't corroboration yet");
  expect(r.missingNextChecks.join(" ")).toContain("directly supports David Walker Hickman Kentucky, 107, 1908, 2001");
  expect(r.missingNextChecks.join(" ")).toContain("lead, not a verdict");
 });
 it("adds current-events wire leads and a corrections check, and preserves health recency checks",()=>{
  const m=parseMetadata('<meta property="og:title" content="Example on Threads"><meta property="og:description" content="Breaking: the Senate passed the election bill today.">',"https://www.threads.com/@example/post/1");
  const r=evaluateSource(m,"Breaking: the Senate passed the election bill today.");
  expect(r.timeliness).toBe("Current events");
  expect(r.relatedSources.map(x=>x.publisher)).toEqual(expect.arrayContaining(["Associated Press","Reuters","Congress.gov"]));
  expect(r.missingNextChecks.join(" ")).toContain("updates or corrections");
  const health=evaluateSource(parseMetadata('<meta property="og:description" content="The COVID vaccine prevents severe disease.">',"https://www.threads.com/@example/post/2"),"The COVID vaccine prevents severe disease.");
  expect(health.divisions[0]?.division).toBe("Health and medicine");
  expect(health.missingNextChecks.join(" ")).toContain("newest valid guidance and studies are listed first");
  expect(health.missingNextChecks.join(" ")).toContain("doesn't state a date");
 });
});

describe("no slop: search like Google, cite like a journalist",()=>{
 it("filters social posts, content farms, and unconfirmed publishers out of related results",()=>{
  const ranked=rankRelatedSources([
   {title:"Viral post",url:"https://www.tiktok.com/@x/video/1",publisher:"TikTok",sourceClass:"Platform post, a lead until corroborated",date:"2026-12-25",relation:"supports",note:""},
   {title:"SEO farm answer",url:"https://best-answers-now.example.com/claim",publisher:"Best Answers Now",sourceClass:"Publisher page, class unconfirmed",date:"2026-12-25",relation:"supports",note:""},
   {title:"AI summary",url:"https://ai-explained.example.net/claim",publisher:"AI Explained",sourceClass:"Scholarly (check the venue) study index",date:"2026-12-25",relation:"supports",note:""},
   {title:"Agency record",url:"https://www.cdc.gov/example",publisher:"CDC",sourceClass:"Public health agency",date:"Current guidance",relation:"context",note:"Current guidance search"},
   {title:"Wire archive",url:"https://apnews.com/search?q=claim",publisher:"Associated Press",sourceClass:"Reputable reporting, current-events archive lead",date:"",relation:"context",note:""},
   {title:"Catalog entry",url:"https://www.wikidata.org/wiki/Q1",publisher:"Wikidata",sourceClass:"Open catalog metadata",date:"",relation:"context",note:""},
  ],true,new Date("2026-12-26T00:00:00Z"));
  expect(ranked.map(r=>r.title)).toEqual(["Agency record","Wire archive","Catalog entry"]);
  expect(isCitableRelatedSource({title:"Post",url:"https://x.com/a/status/1",publisher:"X",sourceClass:"Reputable reporting",date:"",relation:"context",note:""})).toBe(false);
 });
});
