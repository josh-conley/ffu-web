# Decisions

Short notes on choices that aren't obvious from the code. Newest first.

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

**No playoff seeds.** Sleeper's v1 API doesn't store seeds, and reconstructing them didn't work:
division winners always make the field, but byes and seed order don't follow any single rule across
2021, 2024 and 2026 (2025's bracket even carries `t1_original`, a manual swap). The brackets are
shown exactly as Sleeper recorded them; the regular-season table orders by record then points,
which is Sleeper's standings order, and says it isn't the seeding.

**The losers bracket is a consolation bracket.** Its game winners advance (checked against the
scores in 2019 and 2025), so its placement games decide 7th, 9th and 11th. Final places 1–12 come
from the two brackets' placement games.

**Second-chance drafts are commissioner batches.** In Sleeper they appear only as a day's worth of
commissioner moves among the rosters involved. The transaction log folds a commissioner's moves on
one day into one entry. The draft itself (pool, order, picks) happened in Google Sheets and isn't
in Sleeper: to be added as supplemental data (TODO). Existing members can opt in, so a batch can
include a long-time member's roster (2023: roster 3).

**Players.** The sync downloads Sleeper's 5 MB player database to `.cache/` (once a day) and writes
only the ~1,250 players the files mention. In the live season a player picked up since the last
sync is looked up in the full database, only when one is on screen.
