# Decisions

Short notes on choices that aren't obvious from the code. Newest first. Paths in entries before
2026-12-22 are from when this was its own repo (`src/x` is now `src/empire/x`, `public/data` is
now `public/empire/data`, `npm run sync` is now `npm run empire:sync`).

## 2026-12-23: Matchups lists games only; home bracket games open before kickoff

The Matchups page repeated both brackets under a playoff week's games; Josh found it redundant, so
it now lists the week's games only, as ffu-web's does. The brackets live on the home page (in
playoff weeks) and under Standings. On the home bracket, a game opens its box score as soon as
Sleeper has paired the teams (the lineups, 0-0), not only once it kicks off, matching the Matchups
cards; a pairing only the bracket knows about stays a plain box.

## 2026-12-22: The defending champion is crowned, because a repeat ends the league

League rule (Josh): if last season's champion wins again, the league ends. The defending champion
gets a gold crown beside their name in the brackets and both standings tables (`ReigningMark`), and
the home page's playoff view leads with the bid (`RepeatWatch`): loud while alive ("If they win
again, the league ends"), a quiet line once they're out, "Back-to-back" if it happens. It follows
the manager, not the roster ("if he wins again"): a champion who leaves takes the crown with them.
Through 2025 nobody has repeated (2019 jvermeulen, 2020 themurdockle, 2021 jvermeulen, 2022
jacamart, 2023 themurdockle, 2024 extremesolution, 2025 jacamart). Since when the rule applies is
in OPEN-QUESTIONS; the crown shows for every season meanwhile.

## 2026-12-22: Moved into ffu-web, as the /empire section

Josh wanted Empire at ffunion.com/empire with one "Empire" menu in FFU's header. It moved into the
ffu-web repo (history kept) rather than staying a separate build copied into the same deploy: two
builds would mean two headers and two theme systems kept in step by hand, and a full page load
between the sites. His worry, that the two leagues' concepts get merged by accident, is answered
by an enforced boundary (ffu-web DECISIONS 2026-12-22, src/empire/CLAUDE.md), not by care.

## 2026-12-22: "Own 1st" in the losers bracket

Tanking is allowed and draft order is the standings reversed, so a losers-bracket team holding its
own next-year 1st gains from finishing low. The home page's losers bracket tags such a team "Own 1st"
(`nextFirstHolder`). Each season now stores Sleeper's `traded_picks` (`SeasonData.tradedPicks`): the
live season's as they are now, a finished season's as its league ended, which is when that season's
toilet bowl was played. Sleeper also lists picks traded away and back; their holder is the team
itself, so they count as owned. Considered and not built yet (Josh picked this one): the draft slots
each losers-bracket game decides, a projected next-year draft order, rooting interests (holding
another toilet-bowl team's 1st), a bench-points "tank meter".

## 2026-12-22: Don't wait for Sleeper to roll the week over

After a week's games, Sleeper's season-wide week (`/state/nfl` leg) moves on at once, but a
league's own `leg`, its bracket results and next week's matchups follow a day or so later. The site
no longer waits: a live season's current week is the later of the two (`seasonWeeks`), a round
whose games are final is recorded from their scores (`playedBrackets`; in a toilet bowl the loser
advances; ties wait for Sleeper's tiebreak), and the next round's known pairings show as upcoming
games (`bracketFixtures`) until Sleeper schedules them. Sleeper's own record is never rewritten:
`season.brackets` stays as Sleeper has it (the consistency check reads that), and everything shown
reads `playedBrackets`. A current week with no points yet is "not started", not "live".

## 2026-12-21: Second-chance drafts imported

Josh's Google Sheets for the 2020, 2022, 2023, 2025 and 2026 second-chance drafts (none in 2021
or 2024; dates are the summer before that season) were imported once into
`public/data/second-chance.json` (league-supplied, validated like the synced files, read through
the provider). The one-off importer and its xlsx reader are kept in `scripts/one-off/` for provenance.

- **Source of truth per sheet: the per-team tabs** (round → player or pick). The "Draft Order" tabs
  had names overwritten with "X" as picks were made, so the order *within* a round survives only
  in 2020 (names kept) and 2023 (a pick log). Rather than show it for two years and not three, the
  site shows each team's selection per round and says the within-round order isn't kept.
- **Players matched to Sleeper ids** among that roster's week-1 roster that season plus the
  commissioner moves that applied the draft (all 357 matched); otherwise by unique name in
  Sleeper's database, with a short alias list for nicknames and renames (CEH, Robby Anderson →
  Robbie Chosen). Picks keep the sheet's own wording ("2022 First Round", "Shton 1st 2024"): it's
  free text, and guessing a structure from it would invent facts.
- Tab → roster: 2020 Hershberger 6, LaRue 7, Hayden 8, Larson 12; 2022 Faramelli 10, Reeves 11;
  2023 Ham Steamers 3, Fun Raisers 8, Tooth Tuggers 11; 2025 Flex With Benefits 7, Tooth Tuggers
  11; 2026 Andrew 5, Show Biz Kitten 7, Definition of Speed 10, Lombard Gremlins 11. Each matches
  the rosters in that offseason's commissioner batch.
- The sheets' pools (everything that went in, including what nobody drafted) aren't imported yet.
- **Picks are structured** (`pick`: season, round, slot, original team), read from the sheets'
  free text (`scripts/one-off/parse_second_chance_picks.py`): owners from names, nicknames and
  abbreviations (Shton, Austin-SBK, Bob (Tyler), DoS, BBB...); "X via Y" means the pick was Y's. Where
  the draft has since been held and the slot is known, the draft says whose it was and who was taken
  with it. 2020's future picks (the tabs just say "2021 First Round") come from the league's own
  record: Sleeper's end-of-2020 pick ownership with every 2020 pick trade undone, newest first (42,
  all consistent), which gives the allocation right after the commissioner applied the draft. It
  agrees with the 2020 sheet's "picks" tab wherever that's unambiguous and settles its "(or ...)"s.
  158 of 162 picks have an owner; 4 conflict with that record and are asked of Josh (TODO).
- The 2020 tabs carry a few selections past the numbered rounds (Zach 31-32, John 30-32); they're
  imported as the rounds they continue.
- **"Typos" turned out to be clipping**: every player is stored under Sleeper's exact name (380/380;
  the sheets misspelled 28, all matched, nearly all confirmed by the commissioner's moves). The
  nameplate body was 3px too short and cut descenders (Aiyuk read "Aivuk"); fixed.

Sheets: 2020 1G0j7obCn_oy7Tc_ixisC-DWic-oRlJx0M9HfUh87TyQ, 2022 1Ksykctn6ySLX9z-YJQAR4s2wyJe60Ds0c5nFQhTl_ig,
2023 1wp9UCQiagzkmgaFZ5ACqDor9argXWMyOTAjTP8jpx9c, 2025 1PUzsxGAJY6KSXqZrxwZMD5RXVxzYefEa56jWetDwmnQ,
2026 1vc2imbJOyc4cygHyFTX1ZpvmnVEyU1mbSOoIIx9MduY (docs.google.com/spreadsheets/d/<id>).

## 2026-12-21: Draft order, pick values, tanking

From Josh: **rookie draft order is the previous season's final standings, reversed**: the champion
picks 12th in every round, the toilet bowl's last place 1st. A pick keeps that slot whoever holds
it: it's the original team's finish that counts. Checked against the data: every rookie draft
2021-2026 matches exactly. **2020 doesn't**: rosters 6 and 12 hold each other's slots (5 and 7), the
same two rosters CarterMcC and Dmandre161 swapped after the 2019 startup. Asked Josh (open in
TODO); it doesn't affect anything shown, because a held draft's picks are read from the draft.

So a traded pick has a value (`pickValue`): the pick it became once its draft is held; its slot
once the season before has a final standing ("will be 1.04"); nothing before that. The trade log
shows it beside the pick.

**Tanking is allowed** (Josh). The seasons with almost no points (2022 Yensen and jvermeulen, 2023
JoshC94, 2024 DaKoons86, 2026 TheMurdockle) are deliberate, and are shown like any other.

## 2026-12-21: Seeds by the bylaws; consolation bracket vs toilet bowl

Josh supplied the 2024 and 2026 playoff bylaws: the top 2 division champions are seeds 1-2; the
other division champion and the three best remaining records fill 3-6; everyone is seeded 1-12 by
record. `selectors/seeds.ts` implements that (ties on points for, Sleeper's tiebreaker). Checked
against Sleeper's actual brackets for every season, 2019-2026 (4 divisions in 2019-20, 3 since):
the byes are always seeds 1-2 and round one always 3 v 6 and 4 v 5. The sync now re-checks it
(`seedingDiscrepancies`). The site shows seeds in Standings (whose regular-season order IS the
seeding), on bracket slots and on playoff matchup cards. 2025's bracket carries `t1_original`: the
commissioner swapped two round-one teams, and the corrected bracket matches the bylaws.

The losers bracket changed format: a **consolation** bracket 2019-25 (seeds 7-8 get the byes,
winners advance, its final is for 7th) and a **toilet bowl** in 2026 (bylaws: seeds 11-12 get the
byes, losers advance, the final is the 12th-place game in week 17). Sleeper stores both the same
way, so `consolationFormat` reads it from who got the byes. Places come from the games' scores (the
higher score always takes the better place); only a tied game falls back on Sleeper's `w`, which
in a toilet bowl is the team that advanced by losing. That reading of `w` is an assumption until a
toilet-bowl game finishes (2026 week 15); every place that isn't a tie doesn't depend on it.

## 2026-12-21: Team names across the board

Josh: seeing a team name on some pages and a username on others was confusing; use team names
across the board. (Earlier the same day it briefly went the other way, everything by manager; he
reversed that.) So:

- **A team is named by its team name that season**, everywhere a team appears: cards, box scores,
  brackets, standings, drafts, transactions, champions. That season's, not the franchise's latest,
  so history reads as it was ("Belichick Breakfast Club" in 2019, "Ham Steamers" from 2021).
- **No team name** (the manager never set one, or Sleeper lost it when they left): config/teamNames.ts
  if the league supplied one, else the manager's Sleeper name, which is exactly what Sleeper shows
  for such a team. In a draft, the Sleeper name of whoever ran the team at the draft.
- **People stay people**: the Members list, member pages, head-to-head opponents and franchise
  lineage name the person (`managerName`: first name from ffu-web's owners.ts, last initial only
  when two share a first name, else their Sleeper name). A person has had several team names, so
  none can stand for them. Standings and Drafts carry a Manager column beside Team.

`teamLabel` / `rosterName` (selectors/names.ts) are the one place the team rule lives.

Then (same day): **the manager's Sleeper username goes beside a team's name**, "Ham Steamers
(JoshC94)" (`TeamName`), except where the label already is the username. Hovering or focusing it
opens a card about the person (years, record, titles, every team name they've used, franchises).
It's a tooltip (portalled, fixed, nothing focusable inside); the username itself is the link to the
member page. Inside a matchup card (a button) and in the box-score dialog (the modal's top layer
sits above any portal) the username is plain text: no link in a button, no card under a modal.
Standings and Drafts lost their Manager column to it.

## 2026-12-21: Founding decisions

**One Sleeper mapping, two transports.** `src/data/sleeper` turns Sleeper's responses into the
domain model. The sync script (Node, writes public/data) and the live provider (browser, LIVE_YEAR)
both call it, each passing its own `get`. A live season and a synced one are therefore the same
shape from the same code, and swapping a year between them is a config change. ffu-web keeps a
separate live path because its season contract predates live support; starting fresh, one path was
simpler and DRY.

**Managers are a hand-kept registry; franchises are roster slots.** `config/managers.ts` lists
every person with their Sleeper account ids. The sync refuses an unknown account (prints the line
to add) rather than invent an identity. In the live season an unregistered owner is shown by their
Sleeper name (`managerSource: 'unregistered'`) rather than dropped.

**Recovering managers Sleeper no longer lists.** When a manager leaves, Sleeper unlinks them from
past seasons' rosters, so 2019's rosters 6, 7, 8 and 12 have no owner. The league kept other
evidence: every waiver/free-agent move records who made it. A roster with no owner takes whoever
made its latest move that season, else whoever made more than half of its draft picks
(`managerSource` 'moves' / 'draft', shown as "inferred"). 2019 result: r6 Dmandre161, r7 DaKoons86
(one move, week 1), r8 TCoolDaGoat, r12 CarterMcC. Mid-season changes of manager would show as two
creators on one roster; the data has none.

**Draft managers can differ from season managers.** The 2019 startup's picks for roster 6 were
made by CarterMcC and for roster 12 by Dmandre161, but in season each ran the other roster: they
swapped teams after the startup. A draft therefore credits each team to whoever made most of its
picks (falling back to the season's manager when nobody did, as for orphaned rosters on autopick
in the 2019 rookie draft). Sleeper's empty `picked_by` counts against a majority, so the
commissioner making one pick for an orphan doesn't make it his team.

**Slot ownership comes from `/draft/<id>`, never from round-one picks.** The league's draft list
omits `slot_to_roster_id` for both 2019 drafts; round one's picks say who *made* each pick, which
is wrong once a first-rounder is traded (roster 3 made three of the 2019 rookie draft's first
round). The normalizer refuses a draft with picks and no slot map rather than guess.

**The median game.** `league_average_match: 1` means each regular-season week also scores a game
against the week's median (the mean of the 6th and 7th scores). Sleeper's W-L includes those games;
the site stores Sleeper's W-L and derives the split. `npm run sync` checks that head-to-head plus
median reproduces Sleeper's W-L for every team-season: it does, for all of 2019–2026.

**Points totals are stored facts.** Sleeper's season points differ from summing the games by up to
~4 points (stat corrections applied to games after totals froze, mostly 2019–20), the same as in
ffu-web. Totals show Sleeper's number; the sync only flags gaps over 5.

**Playoff seeds and the losers bracket: superseded** by "Seeds by the bylaws" (2026-12-21, below
in time, above on the page). The first take here was that seeds couldn't be reconstructed and that
every losers bracket was a consolation bracket; both were wrong.

**Second-chance drafts are commissioner batches.** In Sleeper they appear only as a day's worth of
commissioner moves among the rosters involved. The transaction log folds a commissioner's moves on
one day into one entry. The draft itself (pool, order, picks) happened in Google Sheets and isn't
in Sleeper: to be added as supplemental data (TODO). Existing members can opt in, so a batch can
include a long-time member's roster (2023: roster 3).

**Players.** The sync downloads Sleeper's 5 MB player database to `.cache/` (once a day) and writes
only the ~1,250 players the files mention. In the live season a player picked up since the last
sync is looked up in the full database, only when one is on screen.
