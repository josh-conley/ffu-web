# CLAUDE.md — the FFU Empire section (src/empire)

Loaded whenever a session works in this folder. ffu-web's root CLAUDE.md still applies (charter,
gates, who pushes where); this file adds what is different about the Empire league.

## Two leagues, one site: the boundary
Since 2026-12-22 the Empire site is the `/empire` section of ffunion.com, living in the ffu-web
repo (it began as its own local project, `ffu-empire-web`; its history came along). **Empire and
FFU are different leagues** with different rules and data, and they must never be mixed:
- Empire code (`src/empire`, `scripts/empire`) imports only `@/empire/...` and npm packages,
  never ffu-web's config, data, selectors, hooks or components, and never `../` out of a folder.
  FFU code imports only `@/empire/EmpireApp` (the routes, in App.tsx) and `@/empire/nav` (the
  menu). ESLint enforces both directions (eslint.config.js), so a crossing fails CI.
- Its data is `public/empire/data` (served at `/empire/data/...`), its own provider, sync script
  and types. Managers are `managerId`s from Empire's own registry, never FFU's `ffuId`s.
- Something that looks shared (standings, drafts, members) is NOT shared: Empire has a median
  game, its own seeding, a toilet bowl, franchises and second-chance drafts. If a piece of UI is
  ever genuinely league-agnostic (a dialog, a button style), sharing it is a deliberate decision
  with its own DECISIONS entry, not a convenience import.
- ffu-web's Layout supplies the header (one "Empire" menu, from `nav.ts`), the tab title
  (`components/pageTitle.ts`: "Drafts · FFU Empire") and focus on navigation. Links inside the
  section go through `empirePath()` (`paths.ts`). The accent is the logo's black and white
  (`empire.css`, on the section's wrapper); Light/Dark come from ffu-web's theme picker.

## What this is
A deliberately small site for the **FFU Empire League**, the 12-team Sleeper dynasty that is the
sister league of the Fantasy Football Union, served inside the FFU site, whose stack, conventions
and look it follows. It covers four things: **this season's matchups** (live from
Sleeper), **every matchup in league history** with box scores, **every draft** (the 2019 startup
and each rookie draft), and **member history**: the Members page is keyed by the twelve franchises
(they outlive their managers), each card with its managers, former names, record and titles; each
manager has their own page (seasons, head-to-head). Standings and a transaction log come along because those four need them.


## The league, as the data shows it (details in ai-docs/DECISIONS.md)
- 2019–present, one Sleeper league per season, chained by `previous_league_id`
  (`src/config/seasons.ts`). Superflex, 4 taxi, 3 IR, FAAB waivers.
- **Median game**: every regular-season week is two results, head-to-head plus one against the
  league median. Sleeper's W-L includes both (14 weeks → 28 results).
- Playoffs: 6 teams, 3 rounds (weeks 14–16 in 2019–20, 15–17 since). Seeds per the bylaws: top 2
  division champions are 1–2 (byes), the other division champion(s) and best records fill 3–6,
  everyone 1–12 by record (`selectors/seeds.ts`, verified against every season's bracket).
  The losers bracket decides 7th–12th: a **consolation** bracket 2019–25 (winners advance), a
  **toilet bowl** from 2026 (losers advance; its final is the 12th-place game).
- **A repeat champion ends the league**: if last season's champion (the manager, not the
  roster) wins again, the league is over. No one has repeated through 2025. The defending
  champion wears a gold crown in brackets and standings, and the home page's playoff view tracks
  the bid (`selectors/reigning.ts`).
- A **franchise** is a roster slot (`rosterId` 1–12): it keeps its players and picks season to
  season while managers come and go. Draft picks can be traded.
- **Rookie draft order** = the previous season's final standings reversed (champion picks 12th,
  last place 1st); a traded pick keeps its original team's slot. Tanking is allowed.
- **Second-chance drafts**: when new members replace old ones, the departing rosters (plus those
  of any existing members who opt in) are pooled with their picks and redrafted in Google
  Sheets. Sleeper only shows the result, as a day of commissioner moves among those rosters
  (2020-01-30/31, 2022-03-16, 2023-03-05, 2025-03-31, 2026-04-02). The drafts themselves come
  from the league's sheets, imported once into `public/empire/data/second-chance.json`.

## Engineering charter
ffu-web's charter, same reasons: no "just make it work", small single-purpose units,
DRY by construction, types first with no `any`, a pure tested core, strict layering, document the
why, honesty over agreeableness. ESLint enforces `max-lines` 300, `max-lines-per-function` 80,
`complexity` 12, `no-explicit-any`.

## Architecture (strict layers)
```
config (managers registry + season registry; Sleeper ids live here only)
  → data (EmpireDataProvider: the ONLY data boundary)
      data/sleeper/      Sleeper → domain mapping, used by BOTH the sync script and the live provider
      staticProvider     the synced files in public/empire/data (validated on load: validate.ts)
      liveProvider       LIVE_YEAR straight from Sleeper in the browser
  → selectors (pure, derived, never stored: standings, H2H/median, places, careers, lineage)
  → components → pages
```
- **One identity per thing**: a manager is a `managerId` (config/managers.ts); a team is a
  `rosterId`. No Sleeper ids above the data layer.
- **Facts stored, notions derived**: Sleeper's W-L and points totals are stored as-is (points can
  differ by a few from the games: stat corrections). H2H, median record, final places, careers,
  lineage and head-to-head are derived from games every time.
- **Teams go by their team name that season, everywhere** (`teamLabel` in `selectors/names.ts`),
  falling back to the manager's Sleeper name as Sleeper does. People (member pages, head-to-head,
  lineage) go by `managerName`. See DECISIONS "Team names across the board".
- Each team-season records **how its manager is known** (`managerSource`): Sleeper's owner, or for
  managers who left (Sleeper unlinks them) whoever made its moves, else its draft picks.

## Commands
```bash
npm run empire:sync   # pull every season from Sleeper into public/empire/data (-- --year 2026 for one)
```
Everything else is ffu-web's (`npm run dev`, the gates; the section is at /empire).
`npm run empire:sync` stops, printing the line to add, if a Sleeper account isn't in config/managers.ts,
and reports any season whose derived W-L disagrees with Sleeper's.

## Season lifecycle
- In season: `LIVE_YEAR` (src/empire/config/seasons.ts) = that year → the browser reads it from Sleeper,
  re-reading the season every minute while a tab is visible.
- League renews: add the new league id to `SEASONS`, set `LIVE_YEAR`, `npm run empire:sync`.
- Season over: `npm run empire:sync`, then `LIVE_YEAR = null` (fully static until the next one).

## Look
ffu-web's design system in the Empire logo's black and white (its colors only; the logo image
itself isn't used, Josh's call): a near-black accent that flips to white in dark mode. Color only
where it means something: gold for titles, green/red results, position colors. Square corners, tables stay tables on a phone (horizontal scroll), semantic colors
(green/red, position colors). Its control styles are in `src/empire/components/controls.ts`.

On a phone (check at 375px wide): nothing may push the page wider than the screen. Wide tables
scroll inside their own box; the home page doesn't scroll sideways at all (CompactStandings).
Grid items holding text need `min-w-0`, or they won't shrink below their content.

## ai-docs/empire/
`DECISIONS.md` (why things are the way they are: add an entry rather than re-decide),
`TODO.md` (what's next; keep it current), `OPEN-QUESTIONS.md` (what only Josh can answer: add
to it when a question can't be settled now, apply and delete an entry when he answers).
