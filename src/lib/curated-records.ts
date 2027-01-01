import { CORPUS_SEED_DATE } from "@/lib/app-meta";
import { DAILY_SWEEP, DAILY_SWEEP_DEC29, DAILY_SWEEP_DEC30, DAILY_SWEEP_DEC31 } from "@/lib/daily-sweep-records";
import { LANES } from "@/lib/credit-constants";
import type { Lane, Role, SourceClass } from "@/lib/credit-constants";
import { HOMEPAGE_EXAMPLES } from "@/lib/record-logic";
import type { Claim, Credit, MissingCredit, MusicRecord, RecordKind, RecordNote, RecordType, Source, SourcedCredit, UnsourcedCredit, ConflictingCredit } from "@/lib/record-logic";
export * from "@/lib/record-logic";

/** Corpus module: server and tests only. Client code imports pure logic
 * from record-logic and reaches records through corpus-server functions,
 * so the corpus never ships to a deadline phone. */
type Draft =
  | Omit<SourcedCredit, "id">
  | Omit<UnsourcedCredit, "id">
  | Omit<ConflictingCredit, "id">
  | Omit<MissingCredit, "id">;

const OFFICIAL: SourceClass = "official-credit-metadata";
const LINER: SourceClass = "liner-notes-and-official-credit-metadata";
const CATALOG: SourceClass = "open-catalog";
const PRO: SourceClass = "performing-rights-registry";
const REPORT: SourceClass = "on-the-record-interview";
const PARTY: SourceClass = "interested-party-statement";
const COURT: SourceClass = "court-document";

function src(label: string, sourceClass: SourceClass, url: string, reference: string): Source {
  return { label, reference, url, sourceClass, accessed: CORPUS_SEED_DATE };
}
const mb = (url: string, reference: string) => src("MusicBrainz", CATALOG, url, reference);

function sourced(role: Role, maker: string, source: Source, detail?: string): Draft {
  return detail
    ? { role, confidence: "sourced", maker, source, detail }
    : { role, confidence: "sourced", maker, source };
}
type Entry = string | readonly [maker: string, detail: string];
function each(role: Role, source: Source, entries: Entry[]): Draft[] {
  return entries.map((e) =>
    typeof e === "string" ? sourced(role, e, source) : sourced(role, e[0], source, e[1]),
  );
}
function unsourced(role: Role, maker: string, note: string, detail?: string): Draft {
  return detail
    ? { role, confidence: "unsourced", maker, note, detail }
    : { role, confidence: "unsourced", maker, note };
}
function conflicting(role: Role, a: Claim, b: Claim): Draft {
  return { role, confidence: "conflicting", claims: [a, b] };
}
const NOT_ESTABLISHED =
  "Not established in the sources consulted this pass. That isn't proof that no source exists.";
function missing(role: Role, note: string = NOT_ESTABLISHED): Draft {
  return { role, confidence: "missing", note };
}
function note(text: string, source?: Source): RecordNote {
  return source ? { text, source } : { text };
}

function record(
  id: string,
  title: string,
  artist: string,
  year: number,
  type: RecordType,
  kind: RecordKind,
  drafts: Draft[],
  notes: RecordNote[],
): MusicRecord {
  return {
    id,
    lane: "music",
    region: "Curated records",
    title,
    artist,
    year,
    type,
    kind,
    credits: drafts.map((d, i) => ({ ...d, id: `${id}-${i + 1}` }) as Credit),
    notes,
  };
}

/*
 * Beta corpus: 25 real records from the owner's corpus seed of 20 December 2026.
 * Nothing here is invented. Anything the seed marks as not established, or as not to be
 * asserted, stays unsourced or missing. Source URLs are kept exactly as supplied.
 */
function buildCorpus(): MusicRecord[] {
  const theMessage = mb(
    "https://musicbrainz.org/release/cdb0e4aa-92b2-41ca-af61-968a109c1d40",
    "Release credits",
  );
  const iceIce = mb(
    "https://musicbrainz.org/recording/b5ac134b-6478-42df-b5cc-2331d9df119b",
    "Recording credits",
  );
  const aloneAgainCourt = src(
    "Justia, federal district court opinion",
    COURT,
    "https://law.justia.com/cases/federal/district-courts/FSupp/780/182/1445286/",
    "Admission of the sample, and the injunction",
  );
  const gotTil = mb(
    "https://musicbrainz.org/release/1455a654-aef1-47df-8f0f-7f929b42c730",
    "Release credits",
  );
  const truthHurts = mb(
    "https://musicbrainz.org/release/4019b885-b24d-4154-ad70-ab853fcc0eeb",
    "Release credits",
  );
  const doctorWho = mb(
    "https://musicbrainz.org/release/dc08770f-84f2-46fd-b1a4-74c58082cff4/disc/1",
    "Release credits",
  );
  const supremes = mb(
    "https://musicbrainz.org/release/4a0bfd1b-1e65-4dd8-a3d2-b24896f51ae7",
    "Release credits",
  );
  const ringRelease = mb(
    "https://musicbrainz.org/release/b545816d-9afc-4322-b1c3-9413f73e4b18/disc/1",
    "Release credits",
  );
  const rappersDelight = mb(
    "https://musicbrainz.org/release/f4a6b071-9d80-4c13-a36a-ee2ed36d40bb",
    "Release credits",
  );
  const purpleRain = mb(
    "https://musicbrainz.org/release/c4540e8d-05c6-49ce-8099-117b764fe819",
    "Track credits on the release",
  );
  const myGirl = mb(
    "https://musicbrainz.org/release/6dbfd3ce-c1d5-4f30-90a2-a5daeef7379b/disc/1",
    "Release credits, added in retrospect",
  );
  const goodVibrations = mb(
    "https://musicbrainz.org/release/ecd0d3be-d50f-4aa6-9571-4204b7e075a2",
    "Release credits",
  );
  const uncut = src(
    "Uncut",
    REPORT,
    "https://www.uncut.co.uk/features/the-making-of-the-beach-boys-good-vibrations-34867/",
    "Feature on the making of the single",
  );
  const sledge = mb(
    "https://musicbrainz.org/release/948fee82-3e3f-46e0-9833-a0d81de99c23",
    "Release credits",
  );
  const blueInGreen = mb(
    "https://musicbrainz.org/release/080d58e3-9e03-4322-aebf-6d42605b3260",
    "Release credits",
  );
  const dock = mb(
    "https://musicbrainz.org/release/c232794a-3eec-48b1-bb9c-b5c02dc0f360",
    "Release credits",
  );
  const good4uWork = mb(
    "https://musicbrainz.org/work/18e82e0e-5542-49bf-bb40-741a55046379",
    "Work credits",
  );
  const good4uRelease = mb(
    "https://musicbrainz.org/release/82011482-18d7-4d67-b662-57154d6cbbeb",
    "Release credits",
  );
  const energy = mb(
    "https://musicbrainz.org/release/f95e09d8-1e04-43fa-b0f4-d1c3964079b2/disc/1",
    "Release credits",
  );
  const essenceApple = src(
    "Apple Music",
    OFFICIAL,
    "https://music.apple.com/us/song/essence-feat-tems/1531532767",
    "Label credits on the original version's page",
  );
  const verano = src(
    "Grammy.com",
    OFFICIAL,
    "https://www.grammy.com/awards/categories/best-musica-urbana-album/2023/",
    "Award category credits, a subset of the album's makers",
  );
  const butter = mb(
    "https://musicbrainz.org/release/ec11d46b-cc8b-4d91-8373-e7065491b4ad",
    "Release credits",
  );
  const butterGrammy = src(
    "Grammy.com",
    REPORT,
    "https://www.grammy.com/news/behind-the-scenes-bts-butter-creation-rob-grimaldi-grammy-nominated-hit-song/",
    "Feature on how the song was made",
  );
  const goldenHour = src(
    "Grammy.com",
    OFFICIAL,
    "https://www.grammy.com/awards/categories/album-of-the-year/",
    "Album of the year category credits",
  );
  const believeCategory = src(
    "Grammy.com",
    OFFICIAL,
    "https://www.grammy.com/awards/categories/best-gospel-album/",
    "Best gospel album category credits",
  );
  const believeAlbum = src(
    "Grammy.com",
    OFFICIAL,
    "https://www.grammy.com/albums/believe-for-it/",
    "Album page credits",
  );
  const ram = src(
    "Grammy.com",
    OFFICIAL,
    "https://www.grammy.com/awards/categories/album-of-the-year/2014/",
    "Album of the year category credits",
  );
  const ramRelease = mb(
    "https://musicbrainz.org/release/f6758afb-ecff-410e-8979-b131cfa3c6d3",
    "Track credits on the release",
  );
  const punisher = mb(
    "https://musicbrainz.org/release/fafd55bb-8a69-4b12-b818-d7ef3ad04873",
    "Release credits",
  );
  const motomami = src(
    "Grammy.com",
    OFFICIAL,
    "https://www.grammy.com/awards/categories/best-latin-rock-or-alternative-album/2023/",
    "Award category credits, a subset of the album's makers",
  );

  return [
    record(
      "the-message",
      "The Message",
      "Grandmaster Flash & The Furious Five",
      1982,
      "Song",
      "case",
      [
        ...each("Songwriter", theMessage, [
          "Edward Fletcher",
          "Jiggs Chase",
          "Melvin Glover",
          "Sylvia Robinson",
        ]),
        ...each("Producer", theMessage, ["Clifton Chase", "Ed Fletcher"]),
        ...each("Session musician", theMessage, [
          ["Duke Bootee", "vocals"],
          ["Melle Mel", "vocals"],
        ]),
        missing(
          "Session musician",
          "Billing versus contribution. Grandmaster Flash and the other Furious Five members are billed, but they aren't listed as writers, producers, or vocalists in the credits consulted. Their contribution isn't established.",
        ),
        missing("Engineer"),
      ],
      [
        note(
          "A biography says Fletcher, who recorded as Duke Bootee, conceived, co-wrote, and co-produced the track and played most of the instrumentation.",
          src(
            "AllMusic",
            REPORT,
            "http://www.allmusic.com/artist/duke-bootee-mn0000142982",
            "Artist biography",
          ),
        ),
        note("Names are shown as each source prints them. Variants aren't merged."),
      ],
    ),
    record(
      "ice-ice-baby",
      "Ice Ice Baby",
      "Vanilla Ice",
      1990,
      "Song",
      "case",
      [
        ...each("Songwriter", iceIce, [
          ["Floyd Brown", "lyricist and composer"],
          ["Mario Lavell Johnson", "lyricist and composer"],
          ["Vanilla Ice", "lyricist and composer"],
          ["David Bowie", "composer"],
          ["John R. Deacon", "composer"],
          ["Brian May", "composer"],
          ["Freddie Mercury", "composer"],
          ["Roger Taylor", "composer"],
        ]),
        ...each("Producer", iceIce, ["Vanilla Ice"]),
        ...each("Session musician", iceIce, [["Vanilla Ice", "vocals"]]),
        missing(
          "Songwriter",
          "Original release credits. David Bowie and the members of Queen weren't credited when the track first came out. The credits above are the current ones.",
        ),
        missing("Engineer"),
        missing("Session musician"),
      ],
      [
        note(
          'The track samples "Under Pressure". Queen and David Bowie were originally uncredited, and a settlement granted them credits.',
          src(
            "Music Copyright Infringement Resource, GW Law",
            REPORT,
            "https://blogs.law.gwu.edu/mcir/case/queen-david-bowie-v-vanilla-ice/",
            "Case summary",
          ),
        ),
      ],
    ),
    record(
      "alone-again",
      "Alone Again",
      "Biz Markie",
      1991,
      "Song",
      "case",
      [
        sourced(
          "Songwriter",
          'Raymond "Gilbert" O\'Sullivan',
          aloneAgainCourt,
          'writer of the sampled "Alone Again (Naturally)"',
        ),
        missing("Songwriter", `The track's own writer list. ${NOT_ESTABLISHED}`),
        missing("Producer"),
        missing("Engineer"),
      ],
      [
        note(
          "The sample was used without clearance, and the court enjoined distribution.",
          aloneAgainCourt,
        ),
        note(
          "Consent for the sample was sought but not secured.",
          src(
            "The Legal 500",
            REPORT,
            "https://www.legal500.com/intelligence/united-states/intellectual-property/all-samples-cleared-remembering-biz-markie%27s-contributions-to-copyright-law",
            "Legal commentary",
          ),
        ),
      ],
    ),
    record(
      "got-til-its-gone",
      "Got 'til It's Gone",
      "Janet Jackson feat. Q-Tip & Joni Mitchell",
      1997,
      "Song",
      "case",
      [
        ...each("Songwriter", gotTil, [
          "René Elizondo Jr.",
          "Janet Jackson",
          "James Harris III",
          "Kamaal Ibn John Fareed",
          "Terry Lewis",
          "Joni Mitchell",
        ]),
        ...each("Producer", gotTil, ["Janet Jackson", "Jimmy Jam", "Terry Lewis"]),
        unsourced(
          "Producer",
          "J Dilla",
          "A ghost-production rumor, not a credit. The Ringer reports that it isn't true and that Jam and Lewis imitated his bounce. Don't print it as a credit.",
        ),
        ...each("Engineer", gotTil, [
          ["Steve Hodge", "engineer and mixer"],
          ["Michael McCoy", "assistant engineer"],
          ["Xavier Smith", "assistant engineer"],
          ["Brad Yost", "assistant engineer"],
        ]),
        ...each("Arranger", gotTil, ["Janet Jackson", "Jimmy Jam", "Terry Lewis"]),
        ...each("Session musician", gotTil, [["Alex Richbourg", "drum programming"]]),
      ],
      [
        note('The track samples "Big Yellow Taxi".', gotTil),
        note(
          "Reporting on the J Dilla rumor. This record is a check that a rumor never becomes a sourced credit.",
          src(
            "The Ringer",
            REPORT,
            "https://www.theringer.com/2022/02/01/music/40-best-j-dilla-beats-common-jay-dee-de-la-soul-tribe-donuts",
            "Feature",
          ),
        ),
      ],
    ),
    record(
      "truth-hurts",
      "Truth Hurts",
      "Lizzo",
      2017,
      "Song",
      "case",
      [
        conflicting(
          "Songwriter",
          {
            maker: "Steven Cheung, Eric Frederic, Melissa Jefferson, and Jesse Saint John",
            source: truthHurts,
          },
          {
            maker: "Mina Lioness also credited, added as a songwriter in October 2019",
            source: src(
              "Capital FM",
              REPORT,
              "https://www.capitalfm.com/news/music/lizzo-truth-hurts-meme-mina-lioness-songwriter/",
              "News report",
            ),
          },
        ),
        unsourced(
          "Songwriter",
          "The Raisen brothers",
          "They claimed a writing share. Legal reporting says the claim was denied and went to court. Don't print it as a credit.",
        ),
        ...each("Producer", truthHurts, ["Ricky Reed", ["Tele", "co-producer"]]),
        ...each("Engineer", truthHurts, [
          "Ethan Shumaker",
          ["Chris Galland", "mixer"],
          ["Manny Marroquin", "mixer"],
        ]),
      ],
      [
        note(
          "Released in 2017. The writing dispute dates from 2019, when a tweet that inspired a lyric became a songwriting credit.",
        ),
        note(
          "Reporting on the Raisen brothers' claim and the lawsuit that followed.",
          src(
            "The Legal 500",
            REPORT,
            "https://www.legal500.com/intelligence/united-states/intellectual-property/performing-a-dna-test-on-lizzo's-truth-hurts-joint-works-and-derivative-works-under-copyright",
            "Legal commentary",
          ),
        ),
      ],
    ),
    record(
      "doctor-who-original-theme",
      "Doctor Who: Original Theme",
      "Ron Grainer / BBC Radiophonic Workshop",
      1963,
      "Song",
      "case",
      [
        ...each("Songwriter", doctorWho, [["Ron Grainer", "composer"]]),
        missing(
          "Songwriter",
          "A co-composer credit for Delia Derbyshire. Reporting says she received no co-composing credit and no royalties.",
        ),
        ...each("Arranger", doctorWho, ["Delia Derbyshire"]),
        ...each("Session musician", doctorWho, [
          ["Delia Derbyshire", "performer"],
          ["Dick Mills", "additional, role as listed"],
        ]),
      ],
      [
        note(
          "The archive describes Derbyshire's work as the electronic realisation of the theme. Whether that's arranging or co-composing is a question of role names, and it isn't settled here.",
          src(
            "The University of Manchester Library",
            OFFICIAL,
            "https://www.library.manchester.ac.uk/rylands/special-collections/a-to-z/detail?mms_id=992983876612101631",
            "Special collections entry",
          ),
        ),
        note(
          "Reporting on the missing co-composer credit and royalties.",
          src(
            "Classical Music",
            REPORT,
            "https://www.classical-music.com/features/tv-and-film-music/who-composed-the-theme-tune-to-doctor-who",
            "Feature",
          ),
        ),
        note(
          "Reporting on the BBC's anonymity policy, and on Grainer seeking a credit for Derbyshire.",
          src(
            "MusicTech",
            REPORT,
            "https://musictech.com/guides/essential-guide/landmark-productions-bbc-radiophonic-workshop-doctor-who-theme/",
            "Feature",
          ),
        ),
      ],
    ),
    record(
      "love-is-here-and-now-youre-gone",
      "Love Is Here and Now You're Gone",
      "The Supremes",
      1967,
      "Song",
      "case",
      [
        ...each("Songwriter", supremes, [
          ["Eddie Holland", "lyricist"],
          ["Lamont Dozier", "composer"],
          ["Brian Holland", "composer"],
        ]),
        ...each("Producer", supremes, ["Lamont Dozier", "Brian Holland"]),
        conflicting(
          "Session musician",
          {
            maker: "Carol Kaye, bass, per session contract and log research",
            source: src(
              "Guitar World",
              REPORT,
              "https://www.guitarworld.com/features/james-jamerson-carol-kaye",
              "Feature",
            ),
          },
          {
            maker: "Disputed between James Jamerson and Carol Kaye, with no session credits printed",
            source: src(
              "Journal of the Society for American Music",
              REPORT,
              "https://resolve.cambridge.org/core/services/aop-cambridge-core/content/view/57ACC9F2F2411AF36EB905769E1E53C3/S1752196318000536a.pdf/reconstructing-the-history-of-motown-session-musicians-the-carol-kayejames-jamerson-controversy.pdf",
              "Research article on the controversy",
            ),
          },
        ),
      ],
      [
        note(
          "The label's history says the track was recorded in Los Angeles, per Lamont Dozier.",
          src(
            "Classic Motown",
            PARTY,
            "https://classic.motown.com/story/the-supremes-sing-hollanddozierholland-the-supremes/",
            "Label history",
          ),
        ),
        note("No liner credit for the session bassist was found this pass."),
      ],
    ),
    record(
      "ring-of-fire",
      "Ring of Fire",
      "Johnny Cash",
      1963,
      "Song",
      "case",
      [
        conflicting(
          "Songwriter",
          {
            maker: "June Carter Cash and Merle Kilgore",
            source: mb(
              "https://musicbrainz.org/work/b00cccfb-75f1-371b-9181-8d3ed0723114",
              "Work credits, publisher Painted Desert",
            ),
          },
          {
            maker:
              "Johnny Cash, Merle Kilgore, and Curly Lewis, with June given half, per Vivian Cash's memoir (uncorroborated)",
            source: src(
              "American Songwriter",
              REPORT,
              "https://americansongwriter.com/the-meaning-behind-ring-of-fire-by-johnny-cash/",
              "Report on the memoir's claim",
            ),
          },
        ),
        ...each("Producer", ringRelease, ["Don Law", "Frank Jones"]),
      ],
      [
        note(
          "A Grammy.com piece says Kilgore helped pen the song with June Carter.",
          src(
            "Grammy.com",
            REPORT,
            "https://www.grammy.com/news/three-chords-and-an-appreciation/",
            "News feature",
          ),
        ),
        note("No performing rights registry entry was retrieved this pass."),
      ],
    ),
    record(
      "rappers-delight",
      "Rapper's Delight",
      "The Sugarhill Gang",
      1979,
      "Song",
      "case",
      [
        conflicting(
          "Songwriter",
          {
            maker:
              "Bernard Edwards, Guy O'Brien, Henry Jackson, Michael Wright, Sylvia Robinson, and Nile Rodgers",
            source: rappersDelight,
          },
          {
            maker: "Grandmaster Caz, as the writer of Hank's raps, not credited",
            source: src(
              "Britannica",
              REPORT,
              "https://www.britannica.com/topic/the-Sugarhill-Gang",
              "Reference entry",
            ),
          },
        ),
        sourced(
          "Producer",
          "Sylvia Robinson",
          src("Wikidata", CATALOG, "https://www.wikidata.org/wiki/Q944039", "Item statements"),
        ),
      ],
      [
        note(
          "Wikidata lists Nile Rodgers as composer and Bernard Edwards as lyricist. Britannica says the original credits omitted Grandmaster Caz, Love De-Luxe, and Chic, and that Chic's credit was added later. Credits changed across pressings.",
        ),
      ],
    ),
    record(
      "purple-rain",
      "Purple Rain",
      "Prince and The Revolution",
      1984,
      "Album",
      "case",
      [
        sourced(
          "Engineer",
          "Susan Rogers",
          src(
            "Grammy.com",
            REPORT,
            "https://www.grammy.com/news/susan-rogers-producers-engineers-wing-interview-prince-barenaked-ladies-berklee-college-of-music/",
            "Interview",
          ),
          "album level, not confirmed for every track",
        ),
        ...each("Engineer", purpleRain, [
          ["David Leonard", `"Let's Go Crazy" and "Purple Rain"`],
          ["David Rivkin", `"Purple Rain"`],
        ]),
        unsourced(
          "Engineer",
          "Peggy McCreary",
          "Listed on some tracks in streaming credits. The Peggy Mac and Peggy McCreary name variant is unverified.",
        ),
      ],
      [
        note(
          `Album versus track scope. MusicBrainz lists David Leonard and Susan Rogers as engineers on "Let's Go Crazy", and David Rivkin and David Leonard on the title track. Don't apply an album-level credit to every track.`,
          purpleRain,
        ),
        note(
          "Rogers's faculty biography also describes her engineering work for Prince.",
          src("Berklee", REPORT, "https://www.berklee.edu/faculty/susan-rogers", "Faculty biography"),
        ),
        note(
          "Streaming credits that list Rogers and Peggy McCreary on some tracks.",
          src(
            "Qobuz",
            OFFICIAL,
            "https://www.qobuz.com/fi-en/album/purple-rain-prince/lva82fbzo9mmc",
            "Streaming credits",
          ),
        ),
      ],
    ),
    record(
      "my-girl",
      "My Girl",
      "The Temptations",
      1964,
      "Song",
      "case",
      [
        ...each("Songwriter", myGirl, ["Smokey Robinson", "Ronald White"]),
        ...each("Producer", myGirl, ["Smokey Robinson", "Ronald White"]),
        ...each("Arranger", myGirl, ["Paul Riser"]),
        ...each("Session musician", myGirl, [
          ["David Ruffin", "lead vocals"],
          ["James Jamerson", "bass"],
          ["Benny Benjamin", "drums"],
          ["Robert White", "guitar"],
          "The Funk Brothers",
          ["Detroit Symphony", "strings"],
        ]),
        missing(
          "Session musician",
          "Original session credits. The players weren't credited on the first release, and the full roster isn't established.",
        ),
      ],
      [
        note(
          "The Library of Congress confirms Robinson and White as writers, and the Funk Brothers, James Jamerson, and Robert White as players.",
          src(
            "Library of Congress",
            REPORT,
            "https://www.loc.gov/programs/national-recording-preservation-board/recording-registry/registry-by-induction-years/2017/",
            "National Recording Registry, 2017",
          ),
        ),
        note(
          "The Funk Brothers weren't credited on an album until 1971.",
          src(
            "Smithsonian Folklife Festival",
            REPORT,
            "https://festival.si.edu/2011/rhythm-and-blues/participants/smithsonian",
            "Participant notes",
          ),
        ),
      ],
    ),
    record(
      "good-vibrations",
      "Good Vibrations",
      "The Beach Boys",
      1966,
      "Song",
      "case",
      [
        ...each("Songwriter", goodVibrations, [
          ["Mike Love", "lyricist"],
          ["Brian Wilson", "lyricist and composer"],
        ]),
        conflicting(
          "Producer",
          { maker: "The Beach Boys and Brian Wilson", source: goodVibrations },
          { maker: "Brian Wilson", source: uncut },
        ),
        ...each("Engineer", goodVibrations, [
          "Bruce Botnick",
          "Chuck Britz",
          "Larry Levine",
          "Jim Lockert",
        ]),
        ...each("Session musician", goodVibrations, [
          ["Mike Love", "vocals"],
          ["Carl Wilson", "vocals"],
        ]),
        ...each("Session musician", uncut, [
          ["Hal Blaine", "Wrecking Crew"],
          ["Paul Tanner", "theremin"],
        ]),
        conflicting(
          "Session musician",
          { maker: "Carol Kaye, with the Wrecking Crew on the sessions", source: uncut },
          {
            maker:
              "Lyle Ritz, lower bass. Carol Kaye's fuzz bass take isn't on the released hit",
            source: src(
              "Guitar World",
              REPORT,
              "https://www.guitarworld.com/artists/bassists/carol-kaye-greatest-basslines",
              "Feature",
            ),
          },
        ),
      ],
      [
        note(
          "MusicBrainz lists no bass, drums, or theremin players. A sessionography or union contract is needed to settle who is on the final master.",
        ),
      ],
    ),
    record(
      "when-a-man-loves-a-woman",
      "When a Man Loves a Woman",
      "Percy Sledge",
      1966,
      "Song",
      "case",
      [
        conflicting(
          "Songwriter",
          { maker: "Calvin Lewis, Percy Sledge, and Andrew Wright", source: sledge },
          {
            maker: "Andrew Wright and Calvin Lewis only",
            source: src(
              "Liner notes, reproduced at the Internet Archive",
              LINER,
              "https://archive.org/stream/cd_the-big-chill-more-songs-from-the-original_various-artists-creedence-clearwater-reviv_0/cd_the-big-chill-more-songs-from-the-original_various-artists-creedence-clearwater-reviv_0_djvu.txt",
              "Compilation liner notes, writers with BMI",
            ),
          },
        ),
        ...each("Producer", sledge, ["Marlin Greene", "Quin Ivy"]),
        sourced(
          "Engineer",
          "Jimmy Johnson",
          src(
            "Legacy.com",
            REPORT,
            "https://www.legacy.com/us/obituaries/name/percy-sledge-obituary?pid=179333980",
            "Associated Press obituary",
          ),
        ),
        ...each("Session musician", sledge, [
          ["Albert Lowe Jr.", "bass"],
          ["Roger Hawkins", "drums"],
          ["Spooner Oldham", "organ"],
          ["Marlin Greene", "guitar"],
        ]),
        missing("Session musician", `Horns and backing vocals. ${NOT_ESTABLISHED}`),
      ],
      [
        note(
          "The obituary says Sledge gave the writing credits to Lewis and Wright. MusicBrainz lists no engineer.",
        ),
        note(
          "A second MusicBrainz entry was consulted for the recording. The sources disagree on the session year.",
          mb(
            "https://musicbrainz.org/recording/cd1138f6-95a1-484e-9831-a6de92eca37d",
            "Recording credits",
          ),
        ),
      ],
    ),
    record(
      "blue-in-green",
      "Blue in Green",
      "Miles Davis",
      1959,
      "Song",
      "case",
      [
        conflicting(
          "Songwriter",
          { maker: "Miles Davis and Bill Evans", source: blueInGreen },
          {
            maker: "Miles Davis only, as first credited",
            source: src(
              "Liner notes, reproduced at the Internet Archive",
              LINER,
              "https://ia802806.us.archive.org/1/items/cd_the-best-of-bill-evans_bill-evans-bill-evans-quintet-bill-evans-t/cd_the-best-of-bill-evans_bill-evans-bill-evans-quintet-bill-evans-t.pdf",
              "The Best of Bill Evans, liner notes",
            ),
          },
        ),
        ...each("Producer", blueInGreen, ["Irving Townsend"]),
        ...each("Engineer", blueInGreen, ["Fred Plaut"]),
        ...each("Session musician", blueInGreen, [
          ["Miles Davis", "trumpet"],
          ["John Coltrane", "tenor saxophone"],
          ["Bill Evans", "piano"],
          ["Paul Chambers", "bass"],
          ["Jimmy Cobb", "drums"],
        ]),
      ],
      [
        note("A track from the album Kind of Blue. The composer credit differs across eras."),
        note(
          "The label's description of the legacy edition co-credits Evans.",
          src(
            "Apple Music",
            OFFICIAL,
            "https://music.apple.com/us/album/kind-of-blue-legacy-edition/300865074",
            "Label description",
          ),
        ),
        note("No performing rights registry entry or share split was retrieved this pass."),
      ],
    ),
    record(
      "dock-of-the-bay",
      "(Sittin' On) The Dock of the Bay",
      "Otis Redding",
      1968,
      "Song",
      "case",
      [
        ...each("Songwriter", dock, ["Steve Cropper", "Otis Redding"]),
        conflicting(
          "Producer",
          { maker: "Jerry Bruckheimer, Steve Cropper, and Don Simpson, as listed", source: dock },
          {
            maker: "Steve Cropper, who co-wrote, recorded, and completed the final mix",
            source: src(
              "Stax Records",
              PARTY,
              "https://staxrecords.com/from-the-vault/with-a-little-help-from-my-friends/",
              "Label history",
            ),
          },
        ),
        missing(
          "Engineer",
          "Not established. Don't assign it to Steve Cropper on the strength of the final mix.",
        ),
        ...each("Session musician", dock, [
          ["Donald Dunn", "bass"],
          ["Al Jackson Jr.", "drums"],
          ["Steve Cropper", "guitar"],
          ["Isaac Hayes", "keyboards"],
          ["Booker T. Jones", "keyboards"],
          ["Wayne Jackson", "trumpet"],
        ]),
      ],
      [
        note("Recorded in 1967 and released in 1968."),
        note(
          "The Bruckheimer and Simpson producer listing is likely database contamination. No other source here backs it, so treat it as unsourced.",
        ),
      ],
    ),
    record(
      "good-4-u",
      "good 4 u",
      "Olivia Rodrigo",
      2021,
      "Song",
      "case",
      [
        ...each("Songwriter", good4uWork, [
          ["Daniel Nigro", "writer and lyricist"],
          ["Olivia Rodrigo", "writer and lyricist"],
          ["Josh Farro", "writer"],
          ["Hayley Williams", "writer"],
        ]),
        missing(
          "Songwriter",
          "The writer list at first release, before Hayley Williams and Josh Farro were added. The report of the change is a search citation only, and the page wasn't read this pass.",
        ),
        ...each("Producer", good4uRelease, [
          "Daniel Nigro",
          ["Alexander 23", "listed as both producer and co-producer"],
        ]),
      ],
      [
        note('The work entry says the song quotes "Misery Business".', good4uWork),
        note(
          "Cited for Williams and Farro being added in August 2021. Search citation only, page not read.",
          src(
            "Variety",
            REPORT,
            "https://variety.com/2021/music/news/olivia-rodrigo-paramore-good4-u-misery-business-1235048791",
            "News report, not read this pass",
          ),
        ),
      ],
    ),
    record(
      "energy",
      "ENERGY",
      "Beyoncé feat. BEAM",
      2022,
      "Song",
      "case",
      [
        conflicting(
          "Songwriter",
          {
            maker:
              "Denisia Andrews, Beyoncé, Brittany Coney, Skrillex, The-Dream, and others on the source's list",
            source: energy,
          },
          {
            maker: "The label's list, which also names Chad Hugo and Pharrell Williams",
            source: src(
              "Apple Music",
              OFFICIAL,
              "https://music.apple.com/na/song/energy-feat-beam/1630005852",
              "Label credits",
            ),
          },
        ),
        missing(
          "Songwriter",
          "A credit for the Kelis element. Not established, and not to be asserted without verification.",
        ),
        ...each("Producer", energy, [
          "Al Cres",
          "BEAM",
          "Beyoncé",
          "Skrillex",
          ["NOVA Wav", "additional producer"],
        ]),
        ...each("Performer", energy, ["Beyoncé", ["BEAM", "featured performer"]]),
        missing("Engineer", "Recording, mix, and mastering engineers aren't established in the sources consulted this pass. That gap stays missing rather than inferred from album-level credits."),
        ...each("Session musician", energy, [["Big Freedia", "additional vocals"]]),
      ],
      [
        note('A track from the album RENAISSANCE. MusicBrainz lists a sample of "Explode".', energy),
        note("The full writer list wasn't copied into this corpus pass. Read it at the source."),
      ],
    ),
    record(
      "essence",
      "Essence",
      "Wizkid feat. Tems",
      2020,
      "Song",
      "case",
      [
        conflicting(
          "Songwriter",
          {
            maker:
              "Wizkid, Richard Isong, Tems, Oniko Evawero Okiemute, and Uzezi Oniko, with Justin Bieber on the remix only",
            source: mb(
              "https://musicbrainz.org/artist/5b2a8faa-ffee-4706-a1a8-58f109bc8ca2/works",
              "Work credits",
            ),
          },
          { maker: "Justin Bieber also listed, on the original version's page", source: essenceApple },
        ),
        ...each("Producer", essenceApple, ["P2J", "Legendury Beatz"]),
      ],
      [
        note(
          "The registry's own report names Wizkid, Tems, and P2J, and treats the Justin Bieber remix as a separate version.",
          src(
            "BMI",
            PRO,
            "https://www.bmi.com/news/wizkid-tems-and-p2j-capture-the-essence-of-success-in-platinum",
            "Registry news item",
          ),
        ),
        note(
          "The album was released in 2020 on RCA and Starboy.",
          mb(
            "https://musicbrainz.org/release-group/a29e4711-741e-4576-af2d-bf00ab8a5538",
            "Release group",
          ),
        ),
      ],
    ),
    record(
      "un-verano-sin-ti",
      "Un Verano Sin Ti",
      "Bad Bunny",
      2022,
      "Album",
      "case",
      [
        missing("Songwriter"),
        conflicting(
          "Producer",
          {
            maker: "22 album producers, including Tainy, MAG, and La Paciencia",
            source: src(
              "Grammy.com",
              OFFICIAL,
              "https://www.grammy.com/albums/un-verano-sin-ti/",
              "Album page credits",
            ),
          },
          { maker: "MAG and Tainy", source: verano },
        ),
        ...each("Engineer", verano, ["Josh Gudwin", "La Paciencia"]),
        missing("Arranger"),
        missing("Session musician"),
      ],
      [
        note(
          "The award category names a subset of the album's producers and doesn't label it as one.",
        ),
        note(
          "Released on 6 May 2022 on Rimas.",
          mb(
            "https://musicbrainz.org/release-group/e992b449-141b-4aea-b07b-9b2a478a8570",
            "Release group",
          ),
        ),
      ],
    ),
    record(
      "butter",
      "Butter",
      "BTS",
      2021,
      "Song",
      "control",
      [
        ...each("Songwriter", butter, [
          "Jenna Andrews",
          "Alex Bilowitz",
          "Sebastian Garcia",
          "Rob Grimaldi",
          "Stephen Kirk",
          "Ron Perry",
          "RM",
        ]),
        ...each("Producer", butterGrammy, ["Rob Grimaldi", "Stephen Kirk", "Ron Perry"]),
        missing("Producer", `Vocal production. ${NOT_ESTABLISHED}`),
      ],
      [
        note(
          "Wikidata names only Rob Grimaldi as producer, with no reference. Treat that field as incomplete.",
          src("Wikidata", CATALOG, "https://www.wikidata.org/wiki/Q106928594", "Item statements"),
        ),
      ],
    ),
    record(
      "golden-hour",
      "Golden Hour",
      "Kacey Musgraves",
      2018,
      "Album",
      "control",
      [
        ...each("Songwriter", goldenHour, ["Ian Fitchuk", "Kacey Musgraves", "Daniel Tashian"]),
        ...each("Producer", goldenHour, ["Ian Fitchuk", "Kacey Musgraves", "Daniel Tashian"]),
        ...each("Engineer", goldenHour, [
          "Craig Alvin",
          "Shawn Everett",
          ["Greg Calbi", "mastering"],
          ["Steve Fallone", "mastering"],
        ]),
        sourced(
          "Session musician",
          "Todd Lombardo",
          mb(
            "https://musicbrainz.org/recording/7a1750af-8601-46e4-a9b0-bd107748a9d9",
            "Recording credits",
          ),
          `guitar on "High Horse"`,
        ),
      ],
      [
        note(
          "The award summary's producer scope may differ from the liner notes. Check the liner notes before the corpus is locked.",
        ),
        note(
          "Released on 30 March 2018 on MCA Nashville.",
          mb(
            "https://musicbrainz.org/release-group/56713bde-f9de-4097-bbe3-41d9d7af32c4",
            "Release group",
          ),
        ),
      ],
    ),
    record(
      "believe-for-it",
      "Believe For It",
      "CeCe Winans",
      2021,
      "Album",
      "control",
      [
        ...each("Songwriter", believeAlbum, [
          ["Dwan Hill", "title track"],
          ["Kyle Lee", "title track"],
          ["CeCe Winans", "title track"],
          ["Mitch Wong", "title track"],
        ]),
        ...each("Producer", believeCategory, [
          "Dwan Hill",
          ["Lee Kyle", "name as printed in the source"],
        ]),
        ...each("Engineer", believeCategory, ["Paul Corley", "Tre Corley", "Sean Moffitt"]),
        missing("Arranger"),
        missing("Session musician"),
      ],
      [
        note(
          "A live album. One source prints Lee Kyle and another prints Kyle Lee. The name order isn't normalized here.",
        ),
        note(
          "Release year 2021.",
          mb(
            "https://musicbrainz.org/series/fabcae7e-07e1-4a27-8f42-4cbbf492a2fa",
            "Series entry",
          ),
        ),
      ],
    ),
    record(
      "random-access-memories",
      "Random Access Memories",
      "Daft Punk",
      2013,
      "Album",
      "control",
      [
        ...each("Producer", ram, [
          "Thomas Bangalter",
          "Julian Casablancas",
          "Guy-Manuel de Homem-Christo",
          "DJ Falcon",
          "Todd Edwards",
        ]),
        ...each("Engineer", ram, [
          "Peter Franco",
          "Mick Guzauski",
          "Florian Lagatta",
          "Guillaume Le Braz",
          "Daniel Lerner",
          ["Antoine Chabert", "mastering"],
          ["Bob Ludwig", "mastering"],
        ]),
        ...each("Arranger", ramRelease, [
          ["Doug Walter", `conductor on "Giorgio by Moroder"`],
        ]),
        ...each("Session musician", ramRelease, [
          ["Nathan East", `bass on "Get Lucky"`],
          ["Omar Hakim", `drums on "Get Lucky"`],
          ["Paul Jackson Jr.", `guitar on "Get Lucky"`],
          ["Nile Rodgers", `guitar on "Get Lucky"`],
          ["Chris Caswell", `keyboard on "Get Lucky"`],
          ["Giorgio Moroder", `spoken vocals and arranger, as listed, on "Giorgio by Moroder"`],
        ]),
      ],
      [note("Re-verify the MusicBrainz credits live before the beta.")],
    ),
    record(
      "punisher",
      "Punisher",
      "Phoebe Bridgers",
      2020,
      "Album",
      "control",
      [
        ...each("Songwriter", punisher, [
          ["Phoebe Bridgers", "title track"],
          ["Conor Oberst", "title track"],
          ["Marshall Vore", "title track"],
        ]),
        ...each("Producer", punisher, ["Tony Berg", "Phoebe Bridgers", "Ethan Gruska"]),
        ...each("Engineer", punisher, [
          "Joseph Lorge",
          "Will Maclellan",
          ["Mike Mogis", "mixer"],
        ]),
        missing("Arranger"),
        ...each("Session musician", punisher, [
          ["Rob Moose", "strings on the title track"],
          ["Marshall Vore", "percussion on the title track"],
        ]),
      ],
      [
        note("The writer credits here cover the title track only, not the whole album."),
        note(
          "Released on 18 June 2020 on Dead Oceans.",
          mb(
            "https://musicbrainz.org/release-group/cf75fd5a-ca84-4371-94d7-27410360f06b",
            "Release group",
          ),
        ),
      ],
    ),
    record(
      "motomami",
      "MOTOMAMI",
      "ROSALÍA",
      2022,
      "Album",
      "control",
      [
        missing("Songwriter"),
        ...each("Producer", motomami, [
          ["Noah Goldstein", "award category credit"],
          ["ROSALÍA", "award category credit"],
        ]),
        ...each("Engineer", motomami, [
          ["Manny Marroquin", "engineer or mixer, award category credit"],
          ["David Rodríguez", "engineer or mixer, award category credit"],
        ]),
        missing("Session musician"),
      ],
      [
        note(
          "The category credit is an award subset. The full track producers, songwriters, and session players aren't established this pass, and nothing is inferred from the subset.",
        ),
        note(
          "Released on 18 March 2022 on Columbia.",
          mb(
            "https://musicbrainz.org/release-group/f455f658-dd55-4790-8cd3-99c7c273018a",
            "Release group",
          ),
        ),
      ],
    ),
    record("renaissance-beyonce","Renaissance","Beyoncé",2022,"Album","control",
      [sourced("Performer","Beyoncé",src("Wikipedia",CATALOG,"https://en.wikipedia.org/wiki/Renaissance_(Beyonc%C3%A9_album)","Album article, check cited references")),missing("Songwriter"),missing("Producer"),missing("Engineer")],
      [note("Credits-first name record. Full songwriter, producer, and engineer credits aren't established this pass, so they stay missing rather than inferred.")]),
    record("lemonade-beyonce","Lemonade","Beyoncé",2016,"Album","control",
      [sourced("Performer","Beyoncé",src("Wikipedia",CATALOG,"https://en.wikipedia.org/wiki/Lemonade_(Beyonc%C3%A9_album)","Album article, check cited references")),missing("Songwriter"),missing("Producer"),missing("Engineer")],
      [note("Credits-first name record. Full credits stay missing until sourced line by line.")]),
    record("cowboy-carter-beyonce","Cowboy Carter","Beyoncé",2024,"Album","control",
      [sourced("Performer","Beyoncé",src("Wikidata",CATALOG,"https://www.wikidata.org/wiki/Q124504661","2024 studio album by Beyoncé")),missing("Songwriter"),missing("Producer"),missing("Engineer")],
      [note("Credits-first name record. Full credits stay missing until sourced line by line.")]),
  ];
}

export const CURATED: MusicRecord[] = [
  ...buildCorpus(),
  ...DAILY_SWEEP,
  ...DAILY_SWEEP_DEC29,
  ...DAILY_SWEEP_DEC30,
  ...DAILY_SWEEP_DEC31,
];
