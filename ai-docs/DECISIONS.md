# Decisions

Short ADR-style notes for choices that aren't obvious from the code and would otherwise get
re-litigated. Newest first. Keep each entry to what was decided, why, and what it constrains.

---

## 2026-12-29 — Season Awards ("The Year in FFU"): completed seasons, regular-season game awards

**Decision.** A new page at `/season-awards` (Stats & More) is the yearbook for one completed
season: league champions, an awards grid, each league's final standings with promotion/relegation,
and career milestones reached that year. It is derived in `selectors/seasonAwards.ts` from the same
season files, lineups and Cup history the rest of the site reads.

- **Completed seasons only.** The picker offers years that have a champion (`finalPlacement === 1`);
  the live season joins automatically once its champion is backfilled in January. There are no
  provisional awards.
- **Game awards are regular-season.** Highest/lowest single-game score, biggest blowout and closest
  game use the regular season alone, matching Records' default and the game-type rules. UPR No. 1
  is the highest season UPR across the Union (the one cross-league rating); Top Scorer is the
  highest stored regular-season points-for.
- **Lineup awards exist where lineups do.** Best lineup setter and Most Left on the Bench use
  `seasonEfficiency` over every week in the year's lineup files; 2018–2020 have none, 2021 is
  Premier-only, all three leagues from 2022. Years without lineups say so instead of showing empty
  cards.
- **Cup champion only when one exists.** The FFU Cup started in 2026; earlier seasons omit the
  card rather than printing a placeholder.
- **Promotion/relegation is derived from final place, not the stored flags.** Final places 1–3 go
  up where the tier has a league above (`canBePromoted`), and 10–12 go down where it has one below
  (`canBeRelegated`) — the bracket rule of DECISIONS 2026-12-22, three up and three down. The
  legacy `promoted`/`relegated` flags on the season files only mark two of each and are not used
  by this page.
- **Milestones agree with Milestone Watch.** They come from `milestoneStandings`'s achieved-year
  records, filtered to the season, so a threshold's year can never drift from the Milestones page.

**Why.** Accepted from the product-owner pitch (2nd idea, 2026-12-29): the site already held every
piece, scattered across Home, Records, Milestones and Members, and a season's story had no single
page to share. Scope is intentionally completed-season-only so no award is provisional; the year
picker and selector ignore later seasons when showing an older year.

---

## 2026-12-29 — All-Play H2H: every team against every other, from weekly scores

**Decision.** A new page at `/all-play` (Stats & More menu) shows an all-play head-to-head
grid. Filters choose a **year** (All time or one season) and a **league** (All leagues or one
tier); the grid lists only teams that appear in those scoped seasons.

- **A cell is the row team's record against the column team**, counted week by week from their
  regular-season scores, whether or not they actually played each other. A pair is compared only
  in weeks both teams have a score in the same year and week. The first column shows the team
  plus its **total** all-play record, the sum of that row across every opponent in scope.
- **All leagues pools the tiers.** In a cross-league scope, teams from different tiers are compared
  in the same week (the Union's all-play record), not just within their own league.
- **Regular season only.** Playoff/postseason weeks and the FFU Cup are left out: not every team
  plays them, while every team has one regular-season score each week. A pair with no shared week
  shows a dash, as does the diagonal.
- **One derivation.** `src/selectors/allPlay.ts` reuses `weeklyScoreMaps` from
  `pairRecords.ts` (the same weekly-score map behind Compare's every-week series), so the all-play
  page and Compare can't disagree about who outscored whom in a week.
- **Filters clamp like the season pages.** Defaults are the newest season and Premier; a URL
  naming a tier that did not exist that year falls back to Premier, and All time / All leagues stay
  in the URL as `year=ALL` / `league=ALL`.

**Why.** The old site had a real-meeting H2H matrix, not all-play; a weekly-score grid answers
"who has actually been better?" across seasons and tiers, and the existing weekly-series selector
already defined the weekly comparison.

## 2026-12-29 — Game types: regular season, postseason, Cup; stats count the regular season

**Decision (Josh).** Three kinds of game, defined once in `selectors/gameTypes.ts`:
- **Regular season**: weeks 1–14 (13 in the ESPN era), every game that isn't `isPlayoff`.
- **Postseason**: every `isPlayoff` game. It has three parts: the **Playoffs** (the championship
  bracket), the **placement games** (3rd/5th/7th/9th Place) and the **Toilet Bowl** (consolation
  bracket + Last Place). "Playoffs" means the championship bracket only, never the whole postseason.
- **FFU Cup**: its own kind (the Cup rules of 2026-10-26 stand).

Record, W-L, PF, PA, win %, high/low game, lineup efficiency and the Records page count the
**regular season by default**. Members (and Compare, the team modal) keep that default. Stats and
Records get on/off toggles for the three (`?games=`, the default being no param; the last one on
stays on). On Stats, a column that belongs to one kind shows dashes while it's off: Avg UPR
(regular), Playoff Rec (postseason), Cup / Best Cup (Cup). Finishes, titles and Playoff Apps are
season results and always show. Winnings split by kind: placings are postseason money, Cup purses
Cup money, every other prize regular-season money. Members keeps the full career total (Josh): the
regular-season default there would leave a member's title money out, so the Stats default and the
Members figure differ on purpose.

**Playoff Rec** is counted from the games: the playoffs plus the 3rd and 5th Place games (Josh's
pick). It replaces the old site's placement→record lookup (1st→2-0, 3rd→1-2…), which ignored the
games actually played and gave records that can't happen (a 3rd-place finisher won the 3rd Place
game, so it was never 1-2).

**Why.** "Playoffs" had been used for the whole postseason, so stats disagreed about it: W-L, PF
and UPR were regular season only, while high/low, Lineup Eff, Records and Compare's "Playoffs"
split also counted Toilet Bowl games.

**Details / constraints.**
- Game types are read from the round name before the `bracket` field: ESPN 2018–20 file the
  5th Place game (a two-week game then) under `championship`.
- With the regular season counted, the regular season's W-L-T/PF/PA are still Sleeper's stored totals.
  Postseason and Cup games add to them from the games.
- A Cup game that is also the pair's league game that week is one game (2026-10-26): counted once
  when the regular season is on, as a Cup game when it isn't. A Cup game against someone else
  is a second game the same week, with the same score: it adds a result and its points. On
  single-game leaderboards and in Lineup Eff a team-week counts once.
- On a one-league view, a Cup game against another league counts for this league's team alone.
- Records' floors (Highest Low Scores) are a regular-season measure: none with it off.
- Head-to-head (Rivals, Compare, series lines) still counts every meeting; Compare's split
  reads Regular season / Postseason / Cup.

## 2026-12-22 — The Empire league is the /empire section, walled off from FFU

The FFU Empire League (a 12-team Sleeper dynasty, Josh's other league) had its own site, built as a
separate local project. Josh wanted it at `ffunion.com/empire` with one "Empire" menu in the header.
It now lives in this repo (`src/empire`, `public/empire/data`, `scripts/empire`, `ai-docs/empire`,
history imported), mounted by App.tsx at `/empire/*` as its own lazy chunk.

- **Why one repo, not a second build copied into the deploy:** one header, one theme picker, no
  full page load between the sites, nothing to keep in step by hand.
- **The risk Josh raised, and the answer:** the leagues look alike (standings, drafts, members) but
  their rules differ (Empire: median game, its own seeding, toilet bowl, franchises, second-chance
  drafts), so an FFU calculation reused on Empire data would be quietly wrong. ESLint
  `no-restricted-imports` forbids it both ways: Empire imports only `@/empire/...`; FFU imports
  only `@/empire/EmpireApp` (App.tsx) and `@/empire/nav` (nav.ts). Empire's data is outside
  `public/data`, so FFU's globs and providers can't see it. The Discord request bot may not touch
  the Empire folders (its prompt says so and its workflow fails the run if it does).
- **Nav:** Empire is an eighth top-level slot, the one exception to "new pages go in the menu":
  it's a whole other league, not an FFU page. Below lg the bar's padding and letter-spacing tighten
  so all eight fit at 768px. A `NavGroup` with a `section` gets its own tab titles
  ("Drafts · FFU Empire") and never carries a season into or out of it (`useNavHref`).
- **Look:** Empire keeps its black-and-white accent (`src/empire/empire.css`, on the section's
  wrapper) and follows the visitor's Light/Dark choice; the header stays FFU's.
- **Not shared (yet):** Empire keeps its own copies of a few generic pieces (Dialog, controls,
  spinner, URL state). Sharing one means a deliberate shared folder and a boundary exception.

---

## 2026-12-22 — The home page's playoff bracket, dressed in each league's color

**Decision (Josh).** Brought over from the Empire site's bracket, in each league's color: a large
"2026 Playoffs" heading with the selected league's rule; a champion banner once the final is
played; each game a card with a strip (its label, and Live with a pulsing dot / Final / its week)
over both teams' seed, logo, name, UPR and regular-season record, and score, the winner checked with
an edge in the league's color and the loser dimmed; round headers ruled in the league's color, this
week's round tagged; the championship framed and stripped in the league's color with a trophy.
Only the championship is framed: outlining the round being played as well was "a tad too much"
(Josh). Lines join the semifinals to the final, which they always feed; none join round one to two,
which is reseeded (its header says "Reseeded"), so who meets whom isn't fixed until round one ends.

The bracket also says which games move teams between leagues (Josh): **promotion** (Masters and
National) for both teams in the Championship and the winner of the 3rd Place game; **relegation**
(Premier and Masters) for both teams in the Last Place game (the two semifinal losers; the
semifinals don't repeat it, Josh) and the loser of the 9th Place game: three up, three down.
A line under each such game says so (green up, red down), and a Promoted / Relegated tag appears by a
team once its game is final. The rule is `tierStakes` / `movedBy` (selectors/playoffBracket.ts),
keyed to the bracket's own game names; which leagues can move is `canBePromoted` /
`canBeRelegated` (config). The winner's edge bar colors only the left border, so the divider under
the row keeps its own color.

## 2026-12-15 — Playoff brackets are the bylaws', scored from each team's own week

**Decision (Josh).** Once Sleeper is past week 14, the home page's live block gives way to a
Playoffs section: Standings (the seeds, by the Playoff Machine's rules) until the first playoff game, then
Bracket (the playoffs and the toilet bowl). Both brackets are built from OUR seeds
(selectors/playoffBracket.ts), never from Sleeper's winners/losers_bracket, per the bylaws: seeds
1–6 play for the title (1–2 bye), 7–12 play the toilet bowl, where losers advance (11–12 bye, shown
in red); round two is reseeded best seed v worst; a tied game goes to regular-season points for.
Results come from each team's own points that week (`fetchLiveTeamPoints`), whoever Sleeper paired
it with, so a Sleeper bracket seeded differently can't move them.

**Why.** "What Sleeper says the seeding is may not be accurate" (Josh). On 2026-12-15 Sleeper's own
brackets differed from the bylaws' seeds in all three leagues; in 2024–25 the commissioner fixed the
Sleeper brackets by hand. The bylaws are the spec, so a disagreement is for the commissioner to fix
in Sleeper, not for the site to follow.

---

## 2026-12-08 — Seeding: divisions pick the winners; everyone else is a wild card

**Decision (Josh, after clarifying with the commissioner).** Supersedes 2026-12-01 and 2026-12-06,
and the same day's earlier "division order kept / circular ties to points for" version.
1. Divisions decide their winners and nothing else. A tie for a title goes to head to head among the
   tied division mates, then points for, then the later first-round pick.
2. Seeds 1–2: the two best division winners, compared with each other.
3. Everyone else is a wild card, in ONE list by record, whatever the division. Teams level on record
   are compared all at once: head to head as a record against the whole tied group, then points
   for, then the draft. The third division winner is ranked on that list too, so its results count.
4. The third division winner is guaranteed a spot, and protected: no team from its own division is
   seeded above it (a lift, only ever inside a tie).
5. The field is that winner plus the best others on the list; seeds 3 onward follow the list.

**Why.** Every attempt to keep a division's internal order for its non-winners (one place at a time
across divisions; a division filling the places it earned; circular ties to points for) left some
team ranked against its own results. The 2026 Masters six-way 7-7 showed it: Sha'Dynasty, 3-3
against the group, below Odin's Herr and He Hate Me (3-4) because Bucky Badgers (2-4) finished
above it in North on points. Second place in a division wins nothing, so its order doesn't matter.
With no division order to keep, a tie can't go circular.

**2026 cases.** Masters: FFUcked Up, El Guapo, Sha'Dynasty (in), He Hate Me, Odin's Herr, Bucky.
Premier four-way: Jacamart, Raging (wild card), Minutemen, HCAG. HCAG/Shton/Raging (2026-12-01):
Raging, since the Diamond winner's results count.

**History.** 10 of the 14 Sleeper-era seasons reproduce. 2021 National and 2023 Premier miss as
before; 2023 Masters and 2024 Premier have the right six in a different order. Past brackets were
seeded by hand, so a miss isn't a bug to chase.

**The popover** answers "why seed N?" in the order the rules apply: any division title tie among the
teams (head to head among the tied division mates only), then the tie the seed came from, in full:
every team on the record, its record against the group, points for, and what placed it (**Div** for
a protected division winner). A title tie of exactly the same teams is shown once. A step-by-step
walkthrough of the whole seeding under the table was tried and rejected as too much to read.

---

## 2026-12-06 — A tie is broken once: the teams it leaves keep its order (superseded 2026-12-08)

**Decision (Josh).** Amends 2026-12-01. Once a tie between three or more teams has been broken, the
teams still level from it keep the order it gave them, by the same criteria. They are not
treated as a new, smaller tie. This applies in three places:
- the rest of a division after a tie for the title (this replaces "the winner left out of their tie
  groups" of 2026-12-01);
- the cross-division comparison, place by place: the tie that decided one wild card or seed also
  orders its other teams for the next place;
- the wild cards when they are seeded, which keep the order the wild-card race gave them.

A team that was not in the earlier tie but joins the level group (a division rival that moves up
to be compared) makes it a different tie, and that one is broken afresh over everyone in it. A team
taken out for another reason, such as the third division winner, which is not in the wild-card race
at all, was never part of that tie, so the 2026 Premier answer of 2026-12-01 stands.

**Why.** League members reported odd results. In a three-team circle (each 1-1 against the other
two) points for decided first place, and then the last two went to their own head to head instead
of staying on points for. The 2026 National wild-card race (Underdogs, Steel Tigers and YAC Attack,
all 5-7, all 1-1) had YAC ahead of the Steel Tigers on fewer points.

**History.** 2023 Premier no longer reproduces: three 7-7 teams tied for division 2, ffu-030 took it
on head to head (3-1), and the hand seeding put CamDelphia (1-3 in the tie) ahead of El Guapo
(2-2). Now 11 of the 15 Sleeper-era seasons match, and 9 are kept as the regression test.

---

## 2026-12-01 — Playoff seeding follows the bylaws: divisions first, the third winner out of the wild-card race, the draft last (superseded 2026-12-08)

**Decision (Josh).** Supersedes the seeding rules of 2026-11-16 (its clinch-mark and history notes
still stand). The bylaws are the spec. `selectors/playoffSeeding.ts` (with `playoffDivisions.ts`
and `playoffTiebreak.ts`) is for the live season and the Playoff Machine. Past brackets were seeded
by hand and can't be changed, so a past season that disagrees is not a bug to chase.
- Seeds 1–2: the two best division winners. The third division winner is IN. The other three
  spots go to the best non-winners: "the other division champion and the three remaining teams with
  the best record, regardless of division." The third winner is not part of that race, so its
  results against the wild-card contenders never decide between them.
- Each division is ordered on its own first: the winner, then "the remaining divisional rivals"
  ranked among themselves (the winner left out of their tie groups; amended 2026-12-06: a title tie's
  order holds for the teams it leaves). Across divisions, only the best
  remaining team of each division is compared, one place at a time (NFL wild-card style). So a team
  never passes a division rival that finished above it ("exhausting all tiebreakers before comparing
  inter-divisionally").
- Ties: head to head as a record against the whole tied group, then points for, then the team that
  picked later in round 1 of that season's draft (the draft file's `draftOrder`; the machine loads
  it). Head to head is still not re-applied within a group that's level on it.

**Why.** A league member found the old rules seeding the 2026 Premier wrong. HCAG (Diamond winner),
Shton (Diamond) and Raging (Gold) all at 7-6 beat each other in a circle. The old code compared all
three at once, so HCAG's 2-0 over Shton counted against Shton, and Raging took seed 6. By the bylaws
HCAG is in as a winner, and Shton beat Raging for the wild card. Now: HCAG 5, Shton 6, Raging out.

**Sanity check against history.** Of the 15 Sleeper-era league seasons (2021–25), these rules
reproduce 12 brackets (byes and 3v6/4v5 pairings). The old rules reproduced 11. Misses: 2021
National, 2023 Masters, and 2025 National (seeded by comparing five 7-7 teams at once). 10 matching
seasons are kept as a regression test.

---

## 2026-11-18 — Playoff odds by record: current-length seasons by default, 13-game ones opt-in

**Decision (Josh, revised the same day).** `/playoff-odds` (asked for by the commissioner, to
write about in the FFUN) is one table after N games played: per win-loss record, the share of teams
that made the playoff field, then the share after a win and after a loss in game N+1 (with the
move), then this season's teams at that record. The sample is the seasons played at the current
length (14 games, 2021 on). An "Include 2018–20" toggle pools in the 13-game ESPN seasons, with a
note that those teams had fewer games left at the same record. Tied records (one tie game in FFU
history) are a footnote, not rows. Odds from fewer than `SMALL_SAMPLE` (5) teams are greyed.

**Why.** The first version showed both eras as side-by-side columns over two tables (this week and
next); Josh found it cluttered. Lining up by games LEFT instead would compare different records
(6-3 vs 7-3) and can't share a row, so the older seasons are pooled by games played, opt-in.

"Made the playoffs" is a final placing inside `PLAYOFF_FIELD.teams` (6). It matched the
championship-bracket teams in all 20 finished league-seasons when checked.

**By UPR (added 2026-11-18, Josh).** A "By UPR" switch shows the same odds per raw-UPR range,
10 points wide, with no win/loss columns (a UPR's next value depends on the score, not just the
result). Ranges, not each league's UPR rank, by Josh's choice: rank would cancel out scoring that
varies season to season (league average after week 10: 130 in 2023, 143 in 2025), which ranges mix
together, and the page notes that. Worth knowing when writing about it: playoff spots go by
record, so UPR is the weaker predictor (after week 10, 2021–25, the top 6 by record held 69 of 84
eventual playoff teams, the top 6 by UPR 66). Its value is spotting teams better or worse than
their record. UPR mode starts at `UPR_MIN_WEEKS` (3). The page is now just "Playoff Odds".

## 2026-11-16 — Playoff seeding: division winners first, head to head, then points for (rules superseded 2026-12-01)

**Decision (Josh).** Seeding, as `selectors/playoffSeeding.ts` derives it (Playoff Machine):
- Seeds 1–2: the two best division winners. Everyone else, the third division winner included, is
  one pool for seeds 3–12. The third division winner is guaranteed a spot: if the pool leaves it
  7th or lower, it takes seed 6 and everyone from there down moves one place.
- A tie on record is broken head to head, then points for. With three or more level, each team's
  record in the games AMONG the tied teams orders them; whoever that still leaves level is ordered
  by points for. Head to head is NOT re-applied to the teams it leaves level (that variant was
  tried: it gets the 2025 Masters bracket wrong). Division winners are found the same way.
- Picked (unplayed) games add W/L and head-to-head results but no points.

**Checked against history.** Sleeper's built-in standings tiebreak is points for, then points
against; head to head only happens when the commissioner seeds by hand, so the brackets record
how the rules were applied each year. Byes and quarterfinal pairings (3v6, 4v5) were compared for
all 15 Sleeper-era league seasons: these rules reproduce all three 2025 leagues (a regression test
pins them) and 2022, but four earlier tie cases went by plain points for instead:
2021 National, 2023 Premier, 2023 Masters, 2024 Premier. All 15 sets of byes match. Reported
to Josh; the rules above are the current ones whatever earlier years did.

**Clinch marks (z bye, y division, x playoff spot, e eliminated)** are proven from record bounds
(`selectors/playoffClinch.ts`), never by enumerating outcomes (24 open games is 16.7M). The field
is always the division winners plus the best of the rest, which keeps the bounds exact about the
rules, but tiebreakers are never counted in a team's favour: a mark is always true, and can show up a
game late. Picks count as played; once the real regular season is over the marks come from the final
seeds instead.

**Constrains.** The regular-season `Standings` page still orders by win% then points for (it shows
Sleeper's table, not the seeding). Switching it to these seeds is a separate decision.

## 2026-10-26 — Cup games are part of the head-to-head series; Cup stats never touch league totals

**Decision.** (Josh) An FFU Cup game counts as a meeting in the one all-time H2H series (Compare,
Rivals, matchup-card series lines, the draw's storyline), labeled with its round, not kept as a
separate series. Everything Cup-specific is derived in `selectors/cupHistory.ts` from the same
resolved bracket the Cup page and the prize money read.

**Why / details.**
- A Cup score is the team's league score that week, so the Cup adds meetings, hardware (a diamond
  in the trophy case, per the amendment) and runs, never league W-L, points, UPR or milestones.
- Two teams from one league can be paired in the Cup in a week they also play each other in their
  league. That is one game with one result, so it is ONE meeting, tagged as a Cup game too.
- The Round of 18's dropped lowest-scoring winner won its game: a W in the series and Cup record,
  with a best finish of "Round of 18".
- On the Stats page, Cup runs follow the year range, and a league scope credits each run to the
  league the team was in that season (the bracket itself is resolved across all three).

## 2026-10-05 — Wednesday shows the current week's matchups; the home standings are gone

**Decision (Josh).** Supersedes the Wednesday half of the 2026-09-29 entry below. Wednesday now
shows the new week's matchups like every other day; only Tuesday differs (its "Week N · Final" tab).
`homeLiveSection` and `CurrentWeekStandings` were deleted, and the live week polls every day.

**Why.** By Wednesday the new week's games are the news; the full standings are a click away.

**Left behind.** `DataTable`'s `fit` mode now has no caller (it existed for those standings). Kept
for now; remove it if nothing picks it up.

## 2026-09-28 — Fonts: Inter + IBM Plex Mono, self-hosted

The Barlow / JetBrains Mono `@import` had silently never loaded, so the site had always rendered in
each OS's system font. Once #11 made Barlow load, Josh preferred the old look, but system fonts
differ per OS (San Francisco, Segoe UI, Roboto), and he wants one look everywhere. Inter is the
closest open font to San Francisco; for numbers he compared Geist Mono, Roboto Mono and IBM Plex
Mono and picked Plex. Both are self-hosted with `@fontsource` (Latin subset, only the weights the UI
uses: Inter 400–900, Plex 400–700) rather than Google Fonts: no third-party request, and they cache
with the site. Adding a weight means adding its import in `src/main.tsx`.

## 2026-08-21 — The draw announcer speaks in phrase tokens, not sentences

> **Removed 2026-09-23.** No real voice materialised, so the parked pipeline was deleted as one unit,
> as planned below (`announcer.ts`, `clipVoice.ts`, `announceClips.mjs`, `generate-draw-vo.mjs`,
> `public/audio/draw/` — 1 MB of placeholder clips that shipped with every deploy). To revive it,
> restore those paths from the parent of the removal commit (`git log --diff-filter=D -- src/lib/announcer.ts`);
> the design notes below still apply.

**Context.** The commissioner wants the streamed draw announced aloud, in the style of a game
announcer. Browser `speechSynthesis` is free and instant but sounds like a satnav; a hype voice
really needs pre-generated audio clips.

**Decision.** Build the plumbing once, against PHRASE TOKENS, and treat the voice as swappable.
`AnnouncePhrase` says what is meant — `{kind:'team'}`, `{kind:'word'}` — never a finished sentence.
`browserVoice` renders tokens to text for `speechSynthesis`; a future clip voice maps the same
tokens onto audio files. Neither the call site nor the wording logic changes between them.

**Why not go straight to clips.** The unknown was whether an announcer helps the broadcast at all,
and what its timing against the reveal should be. Browser speech answered both cheaply — and was
then rejected on quality within the hour, which is exactly the outcome the cheap step is for. The
clip path (`clipVoice` + `scripts/generate-draw-vo.mjs`) landed the same day.

**On the voice itself.** Nothing available locally sounds like a game announcer: every macOS `say`
voice is satnav-class, only compact voices are installed, and there is no ffmpeg or sox here for
post-processing. The generated set is explicitly a PLACEHOLDER. Getting the real thing means
producing the same filenames from a neural TTS or a human recording — `npm run draw-vo -- --list`
prints the exact script. No code changes.

**Switched off, kept intact (same day).** The commissioner heard it and cut the voiceover from the
live draw: no voice we could produce was close to the brief, and a bad announcer is worse than
none. The pipeline is PARKED rather than deleted — generator, clip playback, phrase tokens and
tests all still work, so landing a real voice later is a file drop plus re-wiring one effect.

This is deliberate debt, written down rather than hidden (Charter §1). The unwired modules carry a
banner saying so and pointing at how to re-enable them; without it they read as dead code and the
next person deletes them. If a real voice never materialises, delete `announcer.ts`,
`clipVoice.ts`, `announceClips.mjs`, `scripts/generate-draw-vo.mjs` and `public/audio/draw/`
together — they are one unit.

**Consequences.**
- `SPOKEN_NAMES` maps ffuId → respelling for names a synthesiser mangles (FFUcked Up, Jawn of Arc,
  bstarrr…). It lives in `announceClips.mjs` because the generator and the app both need it.
- `clipKey` is the contract between the two: the generator writes `{key}.m4a`, the player asks for
  the same key. A mismatch would be SILENT — clips just never play — so a test asserts it directly.
- Speaking always cancels first, so a fast operator can't stack two ties over each other.
- Everything is best-effort — a platform with no speech synthesis stays silent rather than throwing
  mid-broadcast, and the mute toggle covers wheel and voice together.
- **Do not clone a real announcer's voice** when the clip route is built. A generic hype voice gets
  the same energy without appropriating a person's likeness.

---

## 2026-09-30 — The Cup bracket is seeded end to end: 1 and 2 can only meet in the final

**Context.** The seeding makes every opening matchup k v 37−k (Premier #1 draws first, and the
first team drawn is the 36 seed). But the opening round was stored in DRAW order, and the engine
paired adjacent winners, so 1v36's winner would have met 2v35's; and after the Round of 18 the
quarterfinal pairing was unruled.

**Decision (Josh).** If every higher seed wins, the best remaining seeds always face the worst:
- **Round of 18: fixed seeded bracket.** winner(1v36) v winner(18v19), 2v35 v 17v20, … 9v28 v
  10v27, so chalk gives 1v18 … 9v10. `bracketSlots` (src/lib/cupDraw.mjs) puts the draw into that
  order; the CLI writes the opening round in it and the draw page places matchups by it. Adjacent
  pairing then does the rest. The nine games are STACKED in tree order by their top seed — 1, 8, 4,
  5 | 2, 7, 3, 6, then 9v10 (the odd game out) — so on screen 1 and 2 sit in opposite halves and
  chalk flows straight into the quarterfinals below. (Stacked 1, 2, 3 … the pairings were right but
  the picture put seed 2's path directly under seed 1's.) The draw's own record (sheet, check code,
  stream) stays in draw order.
- **Quarterfinals: re-seeded.** The lowest-scoring Round-of-18 winner is dropped, and it can be any
  of the nine, so no fixed tree survives it. The eight survivors are ranked by draw seed and paired
  best v worst in bracket order 1v8, 4v5, 2v7, 3v6 (`reseed: true` on the round in
  tournament.json; `pairReseeded` in selectors/tournament).
- **Semifinals and final: fixed** from the quarterfinals by adjacency: chalk gives 1v4 and 2v3,
  then 1v2.
Also: a round is only paired once the previous one is fully decided (a partial field would pair the
wrong teams, and the drop needs every winner's score).

**To confirm** with the commissioner against the amendment; the public Format & Rules copy does not
describe the pairings yet.

## 2026-09-29 — The draw sorts National itself; the page and CLI prove they agree

**Context.** Sharing `drawCup` was meant to make the streamed draw and the CLI incapable of
disagreeing. They disagreed anyway, for every seed: opponents are picked by POSITION in the pool,
and the page handed National over sorted by draft slot while the CLI kept Sleeper's `/rosters`
order. "National's order is irrelevant" was true for seeding and false for the draw.

**Decision.** `drawCup` sorts National by ffuId itself, so no caller's ordering can matter, with a
test that reordering National leaves the bracket unchanged. Masters keeps the caller's draft order,
because that order is a rule. The page also shows a **check code** (a short hash of the 18 matchups)
when the draw ends, and the sheet prints it, so the CLI's output can be matched to the stream at
a glance. Seeds are limited to letters, digits, spaces and `- _ . : #` (page and CLI alike): all
literal inside double quotes in any shell, so the command shown can be pasted anywhere, and it is
shown in its real case (the top bar used to uppercase it, and the seed is case-sensitive).

## 2026-08-21 — The streamed draw reuses the algorithm, not just the rules

**Context.** The commissioner wants the Cup draw run as a live streamed event with some fanfare,
rather than a terminal command. The obvious build — a React page that draws teams as you click — is
a trap: it would be a SECOND implementation of rules that decide a competition paying out $230, and
the two would drift the first time anything changed.

**Decision.** `src/lib/cupDraw.mjs` (moved there from `scripts/lib/` so it sits inside the
tsconfig `include`) stays the single implementation. It is plain ESM with no Node APIs, so bare
`node` runs it for the CLI and Vite bundles it for the page. The live page at `/cup/draw` calls
`drawCup(field, seed)` ONCE, up front, and everything after that is presentation over an
already-final result — the spinner picks which crests flash, never who was drawn.

Sheet formatting moved to `src/lib/drawSheet.mjs` for the same reason: the text read out on stream,
the file downloaded from the page, and the CLI's stdout are the same bytes.

**Why the result is computed up front** rather than one tie at a time: it makes the animation
provably incapable of affecting the outcome, it survives a mid-draw browser crash (reload, same
seed, same bracket), and it means the page cannot produce a bracket the CLI would not.

**Consequences.**
- A `.d.mts` declares the module's types; the algorithm file itself stays JavaScript. Converting it
  to TypeScript would break `scripts/draw-cup.mjs`, which has no TS runner.
- The page needs the field from Sleeper, so `useCupField` refuses to hand back a partial one: an
  unmapped manager or an unset draft order blocks the draw with a specific message rather than
  drawing a wrong bracket.
- The seed remains the record. The page offers a sheet/CSV download for Discord, but the official
  `tournament.json` is still written by the CLI afterwards from the same seed.
- **Viewers following along on their own devices is deliberately NOT built** — that needs shared
  server state this site has no backend for. The stream is the broadcast; `/cup/draw` is one
  operator's screen.
- `/cup/draw` is unlisted (not in `nav.ts`). It is an operator view for one night, not a page to
  browse to.

---

## 2026-08-20 — The Cup draw is seeded, and the seed is published first

**Context.** The Round of 36 draw decides a competition that pays out ($230 to a team that runs the
table). Someone will draw a brutal opening tie, and they need a way to satisfy themselves it wasn't
arranged. "The commissioner ran it" and "an AI ran it" are equally unverifiable after the fact.

**Decision.** `npm run draw-cup -- --seed <s>` conducts the draw from a seeded PRNG, and the seed is
**committed publicly before the draw happens** — a value nobody controls and nobody yet knows (e.g.
the combined final score of an announced NFL game). Same seed + same field ⇒ byte-identical bracket,
so anyone can re-run the command and diff `public/data/{year}/tournament.json`. `--seed` is required:
there is deliberately no path that produces an unreproducible result.

**Why not just draw it.** A one-off shuffle is trivial to write and impossible to audit. Committing
to the entropy source in advance costs nothing and converts "trust us" into "check it yourself" —
worth it once, for the input that shapes the entire tournament. A live Discord draw is the other
honest option (everyone watches) and composes fine with this: run the script from the committed
seed, then reveal the ties one at a time.

**Consequences.**
- `scripts/lib/cupDraw.mjs` is pure and has no I/O, so the algorithm is testable and the CLI stays a
  thin shell around Sleeper reads. Plain `.mjs`, matching the other scripts (no TS runner).
- Premier draws from all 24 Masters + National teams as ONE pool. "Pick a league, then pick a team"
  satisfies the 6/6 quota but skews the odds as the pools diverge in size; a distribution test pins
  the correct behaviour, since nothing else would catch the difference.
- Only **Premier and Masters** draft orders are read. National teams never draw — they are only ever
  drawn — so National's draft date never blocks the Cup draw.
- Run it only once both drawing tiers' orders are FINAL on Sleeper; a pre-draft order can still be
  changed by the commissioner. An already-drawn season needs `--force` to overwrite.
- Seeds 1–36 are recorded because the amendment specifies them, but **nothing consumes them yet**.
  If later rounds re-seed (best remaining vs worst remaining), they are the mechanism and the engine
  needs that rule; if later rounds follow bracket position, they are decorative. Open with the
  commissioner — see `ai-docs/TODO.md`.

---

## 2026-08-20 — The Cup is published before it is drawn

**Context.** The commissioner's amendment establishes the **FFU Cup**: a 36-team, cross-league
knockout run inside the regular season (all three tiers, single elimination, your normal weekly
lineup score is your Cup score). The inaugural running is 2026. Rounds and their NFL weeks are
announced with Draft Day; the field is not known until the draw is held some weeks later.

**Decision.** Split the Cup across three homes by *how often the fact changes*:

| Fact | Home | Why |
|---|---|---|
| Name, field size, round rules, winner's spoils, accent | `src/config/cup.ts` | Same every season |
| Which weeks the rounds fall on; who drew whom; seeds | `public/data/{year}/tournament.json` | Varies per season — the amendment says timing is variable "considering NFL bye week impacts and the FFU calendar" |
| Round sizes, winners, advancement | `src/selectors/tournament.ts` | Derived, never stored |

`Tournament.participants` is therefore allowed to be **empty**, with a new required `fieldSize`
carrying the shape. `outlineTournament` derives each round's entrants/games/eliminations from
`fieldSize` alone, so the page renders a real bracket outline months before anyone is drawn into it,
and `resolveTournament` takes over unchanged once the field lands.

**Why not fabricate placeholder teams** and feed the existing bracket renderer? That would put
invented participants into the data the resolver reads. `CupBracketOutline` renders blank slots from
the outline instead — no fake data, and both renderers take their shape from the same rounds, so
they cannot disagree.

**Consequences.**
- The tier season fetches are gated on `participants.length > 0` (`useCup`). A live season has no
  `public/data/{year}/*.json` yet, so an ungated fetch would fail the page.
- The 2025 backfill bracket is **not** published: it was a dry run of the format against real 2025
  scores, never a contested competition, and the site should only show Cups that happened. It moved
  to `src/test/fixtures/tournament-2025.json`, where it remains the engine's end-to-end test.
- Cup prize amounts live in `src/config/prizes.ts` (`SeasonPrizeSchedule.cup`) alongside every other
  payout, keyed by the round a team wins to earn it; a year with no `cup` entry renders "TBA" rather
  than a guess. The Cup pays for winning *and advancing*, so the Round of 18's lowest-scoring winner
  is not paid — `cupWinnerPurse` sums the champion's run ($230 in 2026).
- **Still unspecified by the amendment:** how the 8 survivors re-pair for the quarterfinals after the
  lowest-winner drop. The engine pairs adjacent winners (`pairAdjacent`); a round can override that
  with authored `matchups` when the commissioner rules on it.

---

## 2026-07-28 — When a season counts as "started"

**Decision.** A season is *entered* once its **draft has completed**, and *played out* once it has
been backfilled into `public/data/**`. These are two different facts and the site treats them
differently:

| | Governed by | Examples |
|---|---|---|
| **Membership** — who is in which league | draft complete | directory presence, tier trail, tier streaks, "which league is X in" |
| **Performance** — how they did | season backfilled | record, points, win%, UPR, placements, championships, averages |

**Why.** The draft is the moment the field stops being provisional: rosters are final and anyone who
signed up but didn't show has dropped out. It's also observable rather than a judgment call —
Sleeper moves `league.status` `pre_draft` → `drafting` → `in_season`, and the draft object carries
its own status — so it stays data, not a hardcoded date (Charter: "era is data, not branching").

Performance aggregates must NOT flip at the draft. Mid-season `finalPlacement` is null, and a
win% or average-finish computed over three games would swing wildly week to week, destabilising
every number on Stats and Members until January. Career stats are a record of completed play.

**Consequences.**
- Two legitimate season counts exist, differing for one year at a time: seasons *entered* vs
  seasons *played out*. They must never both render as a bare number without a label — name them
  distinctly in code (`seasonsEntered` vs the existing `CareerStats.seasons`) if the first is ever
  needed outside the home page.
- Until 2026 is drafted, its members exist only in the home page's "2026 Leagues" section, which
  reads live from Sleeper. `Members.tsx` builds its directory from `careerStats(seasons)`, and a
  member with zero completed seasons never enters that map — so a brand-new member (ffu-057,
  ffu-058) has no directory entry or detail page until the backfill. Closing that gap means feeding
  the upcoming rosters into the directory as a "Joining 2026" group; deliberately deferred.
- The "Leagues" cards (on the home page then; the Members directory since 2026-09-24) show the
  upcoming season as a **hollow** tier dot (filled = played, ring = signed
  up) and counts forward — "9th season", not "8 seasons" — so nothing implies a season was played.
  When 2026 is backfilled the dot fills in on its own.

**Not yet built.** Nothing reads `league.status` today; the hollow dot appears as soon as ids are in
`LIVE_LEAGUE_IDS`, i.e. pre-draft, which is honest ("signed up"). The draft-status plumbing only
becomes necessary when something membership-shaped (the directory group above) needs to flip at a
precise moment. See `ai-docs/TODO.md`.

---

## 2026-07-31 — Ship a self-destructing `/sw.js` to evict the old site's service worker

**Context.** The old site (`ffu-app`) built with `vite-plugin-pwa` (`registerType: 'autoUpdate'`),
which registered a service worker at `/sw.js`, scope `/`, on the apex — with workbox's default SPA
navigation fallback (`createHandlerBoundToURL("index.html")`, confirmed in that repo's `dist/sw.js`).

A service worker is scoped to the ORIGIN and outlives the site that installed it. After the apex
cutover, every visitor who had loaded `ffunion.com` before the switch still had that worker
installed, and it answered **every navigation** from its own precache — serving the old HashRouter
app regardless of what GitHub Pages now returns. Symptom (reported by the commissioner): a link to
`/lineal` rendered the old site, address bar showing `ffunion.com/lineal#/members` — a new-style
path with an old-style hash route, which only the old app can produce. Neither DNS, the CDN, nor
the new deploy was involved; the new bundle and `404.html` fallback were verified correct.

**Decision.** Ship `public/sw.js` containing a kill switch: delete all caches, `unregister()`, then
`client.navigate()` open tabs. Old registrations fetch this path during their update check, so
affected browsers heal deterministically on their next visit.

**Alternatives rejected.** Leaving `/sw.js` as a 404 does eventually unregister the worker, but it
depends on browser-specific 404 handling and update throttling — slower and less certain, for a
file that costs nothing to serve. Renaming assets or busting caches doesn't help: the worker
intercepts navigations before any of that matters.

**Consequences.**
- Keep `public/sw.js` until old registrations have aged out. It has NO `fetch` handler, and this
  repo never registers a worker, so it is inert for everyone else.
- **Rule going forward: do not add a service worker / PWA plugin to this site without a plan for
  retiring it.** This class of bug is invisible to the people shipping (their browsers are clean)
  and unfixable from the server once installed.
- Deep links to `ffunion.com/*` return HTTP 404 by design — GitHub Pages serves `public/404.html`,
  which bounces through `/?/path` for BrowserRouter. `curl` showing 404 is expected, not a fault.

## 2026-08-30 — "This Week" waits for kickoff, not for Sleeper's `season_type`

**Context.** On 30 Aug — ten days before week 1 — the home page was showing a full This Week section
(matchups + standings, every score 0.00). The gate was `seasonType === 'regular'`, and Sleeper flips
that the moment the preseason ends, not when games start.

**Decision.** Gate on `state/nfl`'s `season_start_date` (`selectors/liveWeek.ts` →
`seasonHasStarted`), compared against local midnight. A missing date fails open.

**Why.** It keeps the rule *data* rather than a date hardcoded in the app — the same reason draft
dates are read from Sleeper instead of config. Nothing to remember next August.

**Consequences.** The section appears on the calendar day Sleeper names as week 1 (a day before
Thursday kickoff in 2026), showing that week's matchups pre-game — which is the intended reading of
"this week", unlike a preview standing there for a week and a half.

## 2026-08-30 — How hard the live draft board polls

**Context.** Sleeper has no push API. The board polled picks every 12s on a plain URL — but their
CDN holds `/picks` for 30s (`s-maxage=30`, verified `cf-cache-status: HIT`), so most of those
requests could only ever return an answer up to 30s stale.

**Decision.** Polled reads (`sleeperGet(..., { fresh: true })`) add a unique query parameter, which
changes the CDN cache key and is served from origin, plus `cache: 'no-store'` for the browser's own
cache. Picks poll at **5s while the draft is live** and **60s otherwise**; the draft object (status,
order, start time) polls at 30s until the draft is complete. "Live" is `draftPhase()`: Sleeper's
status, widened by a 2h window from the scheduled start so the fast poll is already running when the
commissioner presses start.

**Alternatives rejected.** *Backing off while the draft is quiet* — tempting, and backwards: a quiet
draft is a clock running on someone, i.e. precisely when everyone is staring at the board waiting.
Latency is most visible in the lull, not least. *Polling faster than 5s* — 12 drafters × a few dozen
viewers is already a few hundred origin requests a minute; the gain past 5s isn't perceptible.

**Consequences.** Cache-busting means these reads always hit Sleeper's origin, so keep them to the
two that are genuinely live and keep the idle rate low. Everything else in the app takes the cached
answer. Hidden tabs poll nothing, and both polls stop when the draft is complete.

## 2026-09-09 — The in-progress season becomes an ordinary static season

**Context.** `LeagueDataProvider` reads only `public/data`, so a season that has not been backfilled
does not exist to Stats, Standings, Members, Records, Lineal or the Cup. That is correct for the
offseason and wrong from September to January — exactly when people visit — leaving the site
reading "through 2025" all autumn. The home page's This Week section is the one live-wired place,
deliberately kept off the provider (see the header of `src/data/liveSleeper.ts`).

**Decision.** `scripts/refresh-live-season.mjs` (`npm run refresh-season`) writes the season being
played into `public/data/{year}/{tier}.json` — the same files, same shape, same validator as every
other season — and adds its rows to `seasons.json`. Run it weekly. Nothing above the data layer
changes: 2026 is just another season.

**Completed weeks only.** The week in progress is excluded. Half a Sunday's scores are still
climbing, and a team sitting on 40 points at 2pm would set an all-time low, drag its owner's career
average and move the UPR — permanently, if it were ever committed. In-progress scores stay in This
Week, which fetches them live in the browser and never writes them down. That split is what lets
both be honest at once.

**Team rows are derived here, not mirrored.** For a finished season we store Sleeper's own
aggregates as facts (`SeasonTeam` in `src/data/types.ts`). Mid-season we can't: those aggregates
move during the week we are excluding, which would leave `teams` and `games` disagreeing inside one
file — a standings table that doesn't add up to the matchups beside it. Deriving from the games we
wrote keeps the file internally consistent, and January's backfill replaces the rows with Sleeper's
finals. Checked against 2025: derived records and points-for match Sleeper's stored aggregates
exactly for all 36 teams, so nothing is lost by deriving in the Sleeper era.

**`finalPlacement` stays absent,** which is already how the domain says "unfinished" —
`standings.ts` falls back to a live sort, and `draftBuilds.ts` excludes placement-less seasons so an
in-progress team is never counted as a failure. No new "inProgress" flag was needed.

**Alternatives rejected.** *Wait for the January backfill* — free, but the site looks a season stale
for four months. *Wire `liveSleeper` into the provider* — puts a network dependency behind every
stat on the site, and needs every page to learn a second code path.

**Verification.** `npm run refresh-season -- --verify <year>` rebuilds a completed season straight
from Sleeper and diffs its regular-season games against the backfilled file. 2025, 2024 and 2022 all
reproduce exactly (252 games each). Run it after any change to the mapping.

**Consequences.** A refresh is a commit, so the season's history is in git. The script refuses to
write a year already in `SEASONS` (it would drop playoffs and final placements), and reminds you to
add the year to `src/config/seasons.ts` once its files exist — do that only after the first refresh,
since registering a year whose data is missing 404s the site.

## 2026-09-09 — A season's data file exists from the day its leagues do

**Context.** `{tier}.json` holds four different things: league metadata, `teams`, `divisions` and
`games`. Only the last waits for football. The other three are settled the moment the commissioner
creates the leagues on Sleeper — months before week 1 — yet the file was written only once a week
had been played, so the site knew nothing about the season being played until mid-September.

**Decision.** The file is written as soon as the leagues exist, with `games: []`, and fills in
weekly. `assertSeasonData` now accepts an empty `games` array: being in the manifest no longer
implies being playable.

**The invariant that replaces it.** `hasBeenPlayed(season)` — games, OR a stored non-zero W-L-T
(the ESPN-era migration carries records without per-game rows). Everything that used to lean on
"the file exists, so it was played" now asks this instead:

- `careerStats` skips an unplayed season. Entering a league is not a season in your career record;
  without this, all 36 members gain a season, a tier-season and a 0-0 row every September.
- "Latest year" for `isActive` means the latest year PLAYED. Otherwise an unplayed file lands and
  every member in the league goes inactive at once.
- `divisionWinnerIds` awards nothing. Every team tied on 0-0-0 and 0 points ranks first, so without
  a guard an unplayed season hands a division pennant to the entire league.
- `upcomingRosters` measures movement against the last season played, not the newest on file —
  otherwise it compares the new season with itself and reports all 36 managers as having "stayed".
- `upcomingYear` reads `LIVE_LEAGUE_IDS` rather than deriving "last season + 1", which now skips
  past the live season to a year Sleeper has no leagues for, silently emptying every roster view.
- The manifest carries `hasGames`, and season-scoped pages default to the newest PLAYED year.
  Standings and Matchups would otherwise open each September on 0-0 rows and no matchups. The live
  season stays in the picker and becomes the default by itself once its first week is in. Pages that
  pass `extraYears` (Drafts) still open on the live year, which is the topical one for them.

**Consequences.** The refresh script only ever writes the year named by `LIVE_LEAGUE_IDS` — being
in `SEASONS` is no longer the test for "already backfilled", since the season in progress is
registered there from the day its file lands. `hasGames` is absent on every migrated row and reads
as true, so nothing about the backfilled years changes. Verified: adding the 2026 shell changed
zero career rows, recorded zero finishes and awarded zero pennants.

## 2026-09-19 — UPR is withheld until four weeks are played

**Decision.** `seasonUpr` returns an EMPTY map for a season with fewer than `UPR_MIN_WEEKS` (4)
regular-season weeks in the book. Callers drop the column rather than print a placeholder, and the
Standings pages explain the absence once via `UprNote`.

**Why.** Two of the formula's three inputs are a team's high and its low, so after week 1 they ARE
that week's score and UPR is a re-scaled box score; the win% term alone swings 400 points on one
result. Publishing that invites the league to argue about a number that means nothing yet. Four
weeks is the commissioner's call and matches where the league has always considered the picture to
have settled.

**Consequences.** The rule lives in the selector, so every consumer inherits it — Standings, the
Union view, `careerUpr` (a young season contributes no rating to a career average rather than a
misleading one) and the draft-build views. Every backfilled season is complete, so only the season
in progress is ever withheld; no historical number moves. The Union table can't rank on a rating it
doesn't have, so before week 4 it ranks on league placement with points for as the tiebreak — the
three leaders together, then the three seconds — and says so above the table.

**Amended 2026-09-29: three weeks.** Josh moved `UPR_MIN_WEEKS` from 4 to 3, so 2026's UPR appears
during week 4 rather than after it. The old note's "joins from week 4" read as "shown during week
4", which is when UPR was expected. The note now says "once 3 weeks are played". The live home
matchups show UPR in place of PPG from then on (`uprThroughPreviousWeek`), and PPG before it.

## 2026-09-22 — a test that reads the live data files must hold in ANY week

**Decision.** Any test that reads `public/data/<live year>/*.json` may only assert things that stay
true as the season advances. Behaviour that is true of one particular week — "no form to report
yet", "week 2 hasn't been played" — is either derived into a fixture inside the test (filter the
real file down, recompute the records) or moved down to the component that owns the rule and driven
by props.

**Why.** The Tuesday refresh Action runs `npm test` against the data it just fetched, on purpose:
some tests read the real files, so they have to pass against the refreshed data rather than the
committed data. That makes every week-specific assertion a scheduled failure with a date on it. It
happened on the job's first real run (2026-09-22): refresh, drafts, lineups, the check script,
typecheck and lint all passed, and `npm test` went red because two tests still believed the season
was one week old. The data was perfectly good; it just didn't get committed, so the site stayed a
week behind until someone looked.

**Consequences.** `MatchupsFixtures.test.tsx` derives a week-1-only season from the live file (the
idiom `Matchups.test.tsx` already used for its preseason state), and the empty-block rule is tested
in `components/recap/WeekStreaks.test.tsx` / `WeekMovers.test.tsx` instead of on the page.
`AroundTheUnion.test.tsx` carries a header note stating the invariant for whoever adds the next
assertion. Checked by replaying the real 2026 schedule out to week 14 in a scratch copy and running
the suite against it — worth repeating after any new live-data test.

## 2026-09-24 — a milestone stays up for two weeks after it falls

**Decision.** A milestone reached in week N is shown as "Recently reached", tagged Week N, until
week N+2's data lands, then drops off (`RECENT_WEEKS = 2`, widened from one week the same day so a
late or skipped newsletter still has it). Around the Union shows the window ending at whichever
week is selected; the Milestones page (not week-framed) ends it at `milestoneNewsWeek`, which is
the latest completed week for as long as nothing has been played since, so the first playoff games
retire the list rather than it lingering all offseason. The window never reaches back a season.

**Why.** The watch list tracks the *next* milestone, so the week one falls the member simply
vanished from it, which is exactly the week the FFUN wants to write it up.

**How.** `seasonsThroughWeek` rewinds the seasons to the end of any week (dropping later games,
subtracting what they added to Sleeper's stored totals, and withdrawing final placings), and
"reached" is plain career totals before vs after, via the same `totalsFor` as everything else.
No per-week milestone state is stored.

**Known limitation.** Earnings mid-season include provisional season prizes (points leader,
highest floor, etc. go to whoever leads *now*; see `prizes.ts`), so an earnings milestone can
"fall" in a week because a member took the lead, and un-fall later. This predates this change,
because career earnings on Stats/Members behave the same way mid-season. Playoff results only
reach career totals via the final placing at season's end, so milestones won in the playoffs
never show as reached in a week.

## 2026-09-24 — mid-season, only settled prize money and titles count

**Decision.** Career winnings and division titles for a season still being played only count what
is already decided. A weekly high score (tier and cross-union) is paid the week it's scored. Division
titles and the season-long prizes (most points, highest floor, highest score in a loss, and their
cross-union and cross-league versions) wait for `regularSeasonComplete`. Placements wait for the
final placing, as before.

**Why.** Before this, the selectors crowned whoever led *this week*. In a live season that credits
provisional money and pennants that can be taken back a week later, and it shows up on every
career view (Stats, Members, Milestones). It was invisible until 2026's prize sheet was transcribed,
because 2026 had no tier prizes configured.

**Checked.** Winnings, tier splits and division titles for 2018–2025 are identical before and after
the change (every season before the live one counts as complete; `games.test.ts` asserts it).

## 2026-09-24 — live projections and game status come from Sleeper's undocumented app API

**Decision.** Live box scores mark each player as played / playing / yet to play, and live
matchups show a projected final score. Both come from `api.sleeper.com` (`/scores/nfl/regular/{year}/{week}`
and `/projections/nfl/{year}/{week}`). The public v1 API has neither, so this is the feed Sleeper's
own app reads. A projection is the points scored so far plus the player's projected stat line,
scored with the league's `scoring_settings`, times the share of regulation still to play. That is
the full projection before kickoff and nothing once the game ends (`selectors/liveProjection.ts`).

**Why.** No documented source exists, and scoring projected *stats* ourselves means the projection
uses each league's custom rules (first downs, 6.5-pt TDs). A flat PPR figure would not.

**Risk and containment.** Sleeper can change the feed without notice. Everything built on it is
optional. `useNflWeek` turns a failure into "no data", and the cards and box score then render
exactly as before. The same feed also fills in live players' NFL teams (`withNflTeams`).

## 2026-09-25 — changes reach production through per-change previews and a CI-gated main

**Decision.** Anything visible on the site goes on its own `preview/<name>` branch with its own PR,
deployed by `preview-deploy.yml` to `preview-<name>.ffu-web-preview.pages.dev`. A GitHub ruleset on
`main` requires CI's `verify` check (and an up-to-date branch) before a PR can merge; the repo admin
bypasses it for docs, tooling and urgent fixes pushed directly. `deploy.yml` also runs the gates
before publishing, so a direct push that fails them never goes live. `auto/requests` stays the
Discord bot's rolling branch, kept caught up with `main` by `sync-requests.yml`.

**Why.** A second contributor (the commissioner) now makes changes through their own AI coding
sessions. One shared preview branch made every merge ship everyone's pending work at once;
per-change branches let each change ship on its own, and the ruleset makes "nothing merges red"
enforced rather than a convention. The operational rules for sessions are in `AGENTS.md` under
"Who pushes where".

## 2026-09-25 — previews are approved by telling the agent, not merged from the page

**Decision.** A preview is approved by saying so, in any words, in the agent session that made it;
the session merges once CI is green. The preview banner only links to the PR as a fallback.

**Why.** Merging from the preview page itself would need a backend (a Cloudflare Worker plus a GitHub
App for sign-in), since the static site can never hold a GitHub credential. That's real
infrastructure and a security review to save a message the person is already in position to send.
Don't re-propose it unless the chat step becomes an actual bottleneck.

## 2026-09-25 — the home page's live scores poll every 60s (supersedes "fetched once per mount")

**Decision.** The home page reads the season so far (rosters, every week) once per mount, then
re-reads **only the week in progress** every 60s through `usePoll`, one `/matchups/{week}` call per
league. Polling pauses in a hidden tab (and refetches when the tab returns), and it's off on Wednesday's
standings view, which is built only from finished weeks. There's no "scores as of" line or Refresh
button: Josh had them removed. Each poll also re-reads the NFL game clocks, and the projections are
recomputed, so a projection never sits below a score that has moved on: about **4 calls a minute** per
open tab.

`sleeperApi` keeps one promise per URL, whether in flight or answered within the caller's max age
(default 60s). That's how the season read, the poll, the projections' lineups and a box score share
one `/rosters` or `/matchups/{week}` request instead of each making their own (27 → 21 Sleeper calls
on a week-3 home load, measured). Roster owners and league settings are kept for the visit; IR for 10
minutes. A failure is never cached.

**Why 60s.** Sleeper's `/matchups` response carries `s-maxage=60`, so an ordinary read any sooner gets
the same cached bytes back. Polling faster would only add load. *(Amended 2026-09-28, below: the
polls now read past the CDN, still every 60s.)* The draft-schedule panel, which used to poll all season, now stops once every draft is
complete.

**Rejected.** *Keep reload-to-refresh*: a game-day tab goes silently stale for hours. *Poll the whole
season each tick*: 12+ calls a minute to re-read weeks that are final.

## 2026-09-28 — the live score polls read past Sleeper's CDN (amends the 2026-09-25 "Why 60s")

**Decision.** The home page's poll of the week in progress and the popped-out box score read
`/matchups/{week}` with `fresh` (a cache-busting query, as the draft board does), still once a
minute. Ordinary reads in the next 60s (a box score opened from the home page, the projections)
reuse that answer through `sleeperApi`'s in-memory cache. A box score modal on its own still reads
the ordinary, cached way.

**Why.** The 2026-09-25 note assumed the CDN's copy is at most 60s old. It isn't: the same header
allows `stale-while-revalidate=300`, and on Monday night of week 3 the cached `/matchups` was 109s
old and still "UPDATING", holding Luther Burden at 13.1 while Sleeper's origin had 16.6 (Minutemen
127.95 cached vs 131.35–131.45 fresh). Josh noticed scores lagging minutes behind Sleeper's app.
Cost: about three uncached calls a minute per open tab, which is the same traffic pattern the live
draft board already runs at far higher rates.

**Known wrinkle.** Sleeper's origin servers can disagree by a stat update for a few seconds (fresh
reads 4s apart alternated 131.45 / 131.35), so a score can occasionally step back by a fraction
of a point before settling. Accepted: it's Sleeper's own data, and it settles within a tick or two.

**Not done yet.** Sleeper's undocumented `/stats/nfl/{year}/{week}` feed (`s-maxage=4`) could give
near-real-time player points, computed with each league's scoring. Unmeasured over a full slate;
revisit only if fresh `/matchups` still feels slow.

**Amended the same day: poll hard only while games are on.** The rule lives in
`selectors/livePolling.ts` and is shared by both polls (`hooks/liveScoreRead.ts`). Each read first
checks the NFL game clocks. While any game is live, or finished less than 4h after its kickoff
(stat corrections), the poll reads fresh every 60s. Otherwise it reads the ordinary cached way and
waits for the next kickoff, at most 15 min. If the clock feed fails, it behaves as live. This
removed nearly all the week's polling (a tab left open on a Thursday used to make about 4 calls a
minute for scores that couldn't move). The game clocks keep their 60s read even though their CDN
copy only turns over every 180s: those reads are CDN hits and cost Sleeper's servers nothing, and
a longer cache on our side would stack on theirs.


## 2026-09-29 — the home page keeps Tuesday for last week's finals; standings move to Wednesday

**Decision.** Tuesday's home page still leads with the matchups, showing the week that just ended
("Week N · Final", no projections). Wednesday leads with the standings. Thursday on, the new week's
matchups. Sleeper rolls its week over on Tuesday morning, so on a Tuesday the page shows the previous
week only once the current one has no points on the board (`finishedWeekOnShow`). Before the
rollover, the current week already is the one just finished.

**Why.** Josh's call: Tuesday is when people check how their game ended, so the finals are the news;
the standings read better a day later. Keying the switch on "no points yet" rather than the clock
alone means an early-Tuesday visit, before Sleeper rolls over, doesn't jump back two weeks.

**Amended the same day: Tuesday has tabs.** While the finals are up, two tabs sit above them:
"Week N · Final" (the default) and "Week N+1", the week now starting, with its projections. The
choice is in the URL (`?week=current`), like every other tab on the site.


## 2026-09-29 — the weekly refresh must publish with its own token, not a ruleset bypass

**Decision (pending build).** `refresh-season.yml` will publish through a PR opened with a dedicated
GitHub App or fine-grained token, so the PR runs the ordinary `verify` and merges like any other
change. The `main` ruleset stays as it is: `verify` required, admin-only bypass.

**Why.** Everything tried with the built-in workflow token failed, and the reasons are GitHub's rules,
not ours. That token triggers no CI, so `verify` never runs for its pushes or PRs. A `verify` run it
starts with `workflow_dispatch` passes but doesn't count for the ruleset: pushes after it were
refused, and the bot's PR showed no checks. The Actions app can't be a bypass actor on a
personal-account repo. A deploy-key bypass would work, but it skips `verify` for bot commits.
Current state and the weekly manual step: `ai-docs/TODO.md`.


## 2026-10-13 — the Cup pick'em is the site's first back end: a Cloudflare Worker + D1

**Decision.** Members submit FFU Cup pick'em brackets to a small Cloudflare Worker with a D1
database (`workers/pickem`). The site stays static on GitHub Pages; only the Pick'em tab talks to
the Worker. Josh's calls: members only (the 36 Cup teams), one entry per team, doubling points per
round, picks hidden until the lock. A PIN on each entry was built, dropped, then brought back in a
simpler form the same night (Josh, 2026-10-13): the first save sets a 4–8 digit PIN, which saving
again or loading the bracket back needs. No cap on wrong guesses and no admin route; a member with
a problem asks in Discord and Josh deletes the entry in the D1 console. So the PIN stops a member
saving over someone else's bracket by choosing their name, not a scripted attack, and that is
accepted. It gets a fast salted hash, not PBKDF2: on a 4-digit keyspace the slow hash buys almost
nothing and would eat the free plan's 10ms CPU budget per request.

**Why this shape.** A static site can't store a submission, so something had to run server-side.
Cloudflare was already in use (previews), D1 is a real database, and a Worker is one small deploy. A Google Form was the zero-code alternative, but it
can't hold a bracket whose later rounds depend on earlier picks, and the scores would have lived
outside the site. The bracket rules live in ONE pure module (`src/lib/cupPickem.ts`) bundled into
both the page and the Worker, and the lock time is a field in the Cup's own `tournament.json`
(`pickemLocksAt`), which the Worker reads from the live site. So there is no second copy of
either to drift.

**The Cup's irregular round, handled as data.** Members also pick which Round of 18 winner is
culled as the lowest scorer. Their quarterfinals are then re-seeded with the same `pairReseeded` the
real bracket uses (`src/lib/cupPairing.ts`). A pick scores when that team won that round, whatever
path the member had it on.

## 2026-10-14 — the Cup bracket is two-sided, and its cards are the standard bracket line

**Decision.** Every Cup bracket (live, pick'em, pre-draw outline) is drawn two-sided like the draw
stage (`WingedBracket`; which side a game sits on is `bracketWings`, shared with the draw). A card
is the standard bracket line: seed, tier dot, team name, score, with the UPR going in as a small
line under the name (dropped for a few minutes, back at Josh's ask). No logo; the record is in the
matchup modal.

**Why.** Josh: compact, standard, and the whole team name visible. Nine columns at laptop width
leave ~155px each, so names wrap to a second line rather than truncate; dropping the logo is
what made the room.

## 2026-11-03 — the weekly refresh accepts stat corrections to the newest committed week

`check-season-refresh.mjs` used to fail on any change to an already-written score, on the theory
that only completed weeks are written, so they're final. They aren't quite: the NFL corrects stats
for days after a game and Sleeper rescores the week, while the refresh writes a week the Tuesday it
ends. The first one hit on 2026-11-03: week 7 (written 10/27) came back with two Premier scores down
0.1 and 0.5, and the week 8 refresh was refused. Sleeper's score is the fact we store, so the
corrected one is right.

Now a change to the **newest week already committed** is a correction: committed, shown as a
warning in the job summary, and listed in the commit message (marked "result changed" if the
winner flips). A change to any older week, or a game that disappears, still fails: by then the
week has had a full extra week to settle, so that means something is wrong. No winner-flip block:
if Sleeper's corrected score flips a result, Sleeper's standings flip too, and we store theirs.

## 2026-11-09: Themes are skins scoped under `data-theme`, on top of light/dark

Josh asked for site-wide novelty themes (retro, XP, arcade, holidays) with effects, not just
colors, on the condition that it be universal without a refactor.

- **A skin is CSS only.** `src/themes/<id>.css`, every rule scoped under `html[data-theme='<id>']`:
  it overrides the design tokens and restyles by element type and by the few utility classes that
  mark a role site-wide (`bg-accent` = selected / table head; `border` + `bg-surface` = a control).
  No component knows skins exist. The stylesheets are **unlayered**, so they beat Tailwind's
  layered utilities without `!important`.
- **Each skin sits on a mode.** `.dark` is still set for a dark skin, because the position badges
  use `dark:` variants. The picker lists Light, Dark and the skins as one flat choice, stored in
  the same `theme` localStorage key as before.
- **Lazy.** A skin's stylesheet (and font) is a separate chunk fetched when chosen; `main.tsx`
  waits for the saved skin's chunk before the first render, so there is no flash and the standard
  look pays nothing.
- **Two effect surfaces**: `body::before` for a backdrop behind the page, and the inert
  `.theme-fx` element (in `Layout`) for an overlay above it.
- **Skins don't change sizes or layout**, so the wide tables keep working. Tier, win/loss and
  position colors are never reassigned.
- **Sound is opt-in** (off by default, a switch in the picker), synthesised, never an asset lifted
  from the product a skin nods to.
- **Images that leave the site** (the Around the Union "copy image") render in the standard look,
  not the skin: they go in the newsletter.
- **Holiday skins are the default for their week** (added 2026-11-10): Thanksgiving and Christmas
  come on by themselves for the league week holding the holiday, Wednesday through the Tuesday
  after the games (`src/themes/seasonal.ts`, visitor's local date). It is a default, not a lock:
  picking any theme during the week sticks for the rest of it, and the visitor's saved choice is
  never overwritten, so it returns on the Wednesday. Almost everyone has a saved light/dark choice
  (the old toggle stored one on every visit), which is why the default has to outrank it.
