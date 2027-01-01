import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/guide")({
  head: () => ({
    meta: [
      { title: "Newsroom guide | Culture Credit Check" },
      {
        name: "description",
        content:
          "When you're on deadline and unsure who made it, who started it, or whether a post is safe to cite, here's how Culture Credit Check shows you what you can publish.",
      },
    ],
  }),
  component: Guide,
});

const DIVISIONS: [string, string, string][] = [
  ["Music", "Who wrote, produced, or played on this record?", "Each credit with its source, conflicts side by side, and a credits block that never hides a dispute."],
  ["Internet culture", "Who started this trend, format, or meme?", "The originator credit and its source, so you don't credit the loudest account."],
  ["Books", "Who wrote or translated this, and which edition am I citing?", "Author, translator, illustrator, and editor credits with catalog sources you can link."],
  ["TV and film", "Who directed, wrote, or created this?", "Screen credits beyond the title and year, each tied to a source."],
  ["Fashion", "Who founded or designed this house or collection?", "Founder and designer credits, kept separate from beauty."],
  ["Beauty", "Who founded this brand, and what's actually sourced?", "Founder credits with sources, kept separate from fashion. Disclosure and efficacy stay separate questions."],
  ["Art, design, and architecture", "Who made, designed, or built this?", "Maker, designer, architect, museum, and collection credits, with attributed to never flattened into made by."],
  ["Theater and dance", "Who wrote, directed, choreographed, or performed this?", "Playwright, director, choreographer, actor, dancer, and company credits, sourced role by role."],
  ["Comics and graphic storytelling", "Who wrote, drew, or published this?", "Writer, artist, illustrator, and publisher credits stay separate."],
  ["Games", "Who designed, developed, or published this game?", "Designer, developer, studio, and publisher credits stay separate."],
  ["Politics and government", "What does the official record say?", "Primary-source leads like Congress.gov and the Federal Register first, then reputable reporting, with dates."],
  ["Crime and courts", "Who decided this case, and what does the record say?", "Judge credits and court-record leads, with allegations kept separate from findings."],
  ["Education", "Who founded this school or program?", "Founder, professor, teacher, library, and institution credits with catalog sources."],
  ["Labor and work", "Who organized, led, or represented these workers?", "Union, labor leader, workplace, wage, strike, and safety credits from inspectable records."],
  ["Journalism, media, and advertising", "Who reported, edited, published, or advertised this?", "Journalist, editor, outlet, media company, and agency credits, with corrections kept visible."],
  ["Philosophy, religion, and spirituality", "Who wrote, taught, led, or practiced this?", "Philosopher, theologian, clergy, astrologer, organization, and sacred-text credits. Belief and practice are sourced claims, never verified fact."],
  ["Science and space", "Who did this research, and has it been corrected?", "Researcher, study, institute, journal, mission, retraction, and correction credits. Scholarly research means check the venue."],
  ["Health and medicine", "Is this disease or vaccine claim current?", "Current agency guidance and scholarly studies (check the venue), newest first. Older sources stay only when they're still applicable, and they're labeled that way."],
  ["Climate and environment", "Who's behind this campaign or claim?", "Founder and organization credits with sources, plus agency leads."],
  ["Business and economy", "Who founded this company, and what do filings say?", "Founder credits separate from current leadership, plus filing and data leads."],
  ["Technology and AI", "Who built this, and is this content labeled?", "Designer and developer credits, plus authenticity evidence states. No detector scores, ever."],
  ["Sports", "Who founded this team or league?", "Founder, athlete, coach, official, venue, and competition credits with sources."],
  ["Food and agriculture", "Who grew, made, cooked, or sold this?", "Chef, restaurant, farmer, producer, brand, and food-safety credits stay separate."],
  ["Travel and hospitality", "Who owns, operates, or hosts this place?", "Hotel, airline, tourism, guide, destination, and landmark credits, with hosted or paid claims labeled by source."],
  ["Housing and cities", "Who designed, built, owns, or runs this place?", "Architect, planner, developer, landlord, housing association, and transit credits stay separate."],
  ["Local hub", "Who started this local paper or institution?", "A geographic hub across sectors, not a sector of its own. Founder credits keep local history named and sourced."],
  ["International hub", "Who founded this international body?", "A geographic hub across sectors, not a sector of its own. Founder credits with sources, global by default, not America-centric."],
];

function Guide() {
  return (
    <article className="mx-auto w-full max-w-5xl px-5 pb-4 sm:px-8">
      <header className="pb-8 pt-8">
        <p className="eyebrow text-muted-foreground">Newsroom guide</p>
        <h1 className="mt-5 text-4xl font-semibold leading-[1.04]">
          Know what you can publish, before you publish it
        </h1>
        <p className="mt-4 text-lg leading-relaxed">
          Search anything you're about to publish and get sources you can cite, what conflicts,
          what is missing, and a receipt. One box takes a name, work, claim, trend, or link.
        </p>
        <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
          It's free and there's no account. Search like Google, cite like a journalist: results
          are only legitimate news, scholarly research (check the venue), primary and official records, and
          open catalogs. No slop, no SEO or AI content farms, and social posts are labeled leads
          to verify, never answers. It doesn't tell you a post is true or false.
        </p>
      </header>

      <h2 className="border-t border-foreground pt-6 text-2xl font-semibold">Before and after</h2>
      <ul className="mt-4 space-y-4 text-lg leading-relaxed">
        <li>
          <strong>Before:</strong> You're writing about a song and two sites name different
          writers, so you copy the one that looks most official. <strong>After:</strong> you see
          both claims with their sources, the verdict says needs a call first, and your credits
          block carries the dispute instead of hiding it.
        </li>
        <li>
          <strong>Before:</strong> A viral post makes a COVID or disease claim and your editor
          wants it in the story today. <strong>After:</strong> you paste the link and get current
          CDC, WHO, FDA, and NIH guidance plus the newest scholarly studies (check the venue) to verify it
          with. A great source from 2024 doesn't outrank current guidance unless it's still
          applicable, and then it's labeled that way.
        </li>
        <li>
          <strong>Before:</strong> A dance, format, or phrase is everywhere and the credit goes
          to whoever posted it loudest. <strong>After:</strong> you check who originated it and
          what source backs that, before you publish the wrong name.
        </li>
        <li>
          <strong>Before:</strong> You're profiling a fashion or beauty founder and every bio
          copies the last one. <strong>After:</strong> you open the founder credit, see its
          source and date, and cite that instead of a copied bio.
        </li>
      </ul>

      <h2 className="mt-12 border-t border-foreground pt-6 text-2xl font-semibold">
        The sixty-second workflow
      </h2>
      <ol className="mt-4 list-decimal space-y-4 pl-6 text-lg leading-relaxed">
        <li>
          Search the work or maker on the{" "}
          <Link className="text-[#c2185b] underline underline-offset-4" to="/">
            home page
          </Link>
          , or paste the source or social link in the{" "}
          <Link className="text-[#c2185b] underline underline-offset-4" to="/check">
            link checker
          </Link>{" "}
          with the exact claim you want to publish.
        </li>
        <li>
          Read the verdict first. Sourced credits on file means every credit shown has a source. Publish
          with a note means something's missing, so say so in the story. Needs a call first
          means sources disagree or nothing's sourced yet, so don't print it as fact.
        </li>
        <li>
          Open the sources. Sourced means a source backs the claim. Conflicting means sources
          disagree, and both are shown. Missing means no source or no name yet. Validity ranks
          first, recency second, and currency labels flag superseded or retracted material.
        </li>
        <li>
          Copy the receipt into your notes and the credits block into your story. A disputed
          field never produces a clean credit line.
        </li>
        <li>
          If we're wrong, file a correction with an https source. Credited people get a right of
          reply. You can also propose a{" "}
          <Link className="text-[#c2185b] underline underline-offset-4" to="/notes">
            community note
          </Link>
          : source required, named contributor, and it shows only when raters from different
          perspectives agree it helps, with wiki-style version history.
        </li>
      </ol>

      <h2 className="mt-12 border-t border-foreground pt-6 text-2xl font-semibold">
        What you'd check, sector by sector
      </h2>
      <p className="mt-3 text-lg text-muted-foreground">
        Twenty-five sectors and counting are live, culture first, because that's where credit gets erased fastest. Fashion and beauty stay separate. Local and international are geographic hubs across sectors, not sectors of their own.
      </p>
      <dl className="mt-4 divide-y divide-border">
        {DIVISIONS.map(([name, question, answer]) => (
          <div key={name} className="py-4">
            <dt className="text-lg font-semibold">{name}</dt>
            <dd className="mt-1 text-base leading-relaxed">
              <em>{question}</em> {answer}
            </dd>
          </div>
        ))}
      </dl>

      <p className="mt-10 border-t border-border pt-6 text-lg leading-relaxed">
        Style rule: name the maker, role, work, and year, link the source, show conflicts
        instead of picking a winner, and never print an unsourced credit as fact. Publish safely
        means sourced and caveated. It doesn't mean indemnified, and it never means a score
        decided for you.
      </p>
    </article>
  );
}
