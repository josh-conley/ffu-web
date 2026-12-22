# CLAUDE.md — FFU Empire Web

Loaded into context every session. It governs how work is done in this repo.

## What this is
A deliberately small site for the **FFU Empire League**, the 12-team Sleeper dynasty that is the
sister league of the Fantasy Football Union (sibling repo `ffu-web`, which this one follows in
stack, conventions and look). It covers four things: **this season's matchups** (live from
Sleeper), **every matchup in league history** with box scores, **every draft** (the 2019 startup
and each rookie draft), and **member history**: the Members page is keyed by the twelve franchises
(they outlive their managers), each card with its managers, former names, record and titles; each
manager has their own page (seasons, head-to-head). Standings and a transaction log come along because those four need them.

Local only for now (no GitHub remote yet); see ai-docs/TODO.md for hosting.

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
- A **franchise** is a roster slot (`rosterId` 1–12): it keeps its players and picks season to
  season while managers come and go. Draft picks can be traded.
- **Rookie draft order** = the previous season's final standings reversed (champion picks 12th,
  last place 1st); a traded pick keeps its original team's slot. Tanking is allowed.
- **Second-chance drafts**: when new members replace old ones, the departing rosters (plus those
  of any existing members who opt in) are pooled with their picks and redrafted in Google
  Sheets. Sleeper only shows the result, as a day of commissioner moves among those rosters
  (2020-01-30/31, 2022-03-16, 2023-03-05, 2025-03-31, 2026-04-02). The drafts themselves come
  from the league's sheets, imported once into `public/data/second-chance.json`.

## Engineering charter
Same charter as ffu-web, same reasons: no "just make it work", small single-purpose units,
DRY by construction, types first with no `any`, a pure tested core, strict layering, document the
why, honesty over agreeableness. ESLint enforces `max-lines` 300, `max-lines-per-function` 80,
`complexity` 12, `no-explicit-any`.

## Architecture (strict layers)
```
config (managers registry + season registry; Sleeper ids live here only)
  → data (EmpireDataProvider: the ONLY data boundary)
      src/data/sleeper/  Sleeper → domain mapping, used by BOTH the sync script and the live provider
      staticProvider     the synced files in public/data (validated on load: validate.ts)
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
npm run dev        # http://localhost:5174 (ffu-web has 5173; an agent's server uses 5299)
npm run sync       # pull every season from Sleeper into public/data (-- --year 2026 for one)
npm run build      # tsc -b && vite build
npm run lint / typecheck / test / knip
```
`npm run sync` stops, printing the line to add, if a Sleeper account isn't in config/managers.ts,
and reports any season whose derived W-L disagrees with Sleeper's.

## Season lifecycle
- In season: `LIVE_YEAR` (config/seasons.ts) = that year → the browser reads it from Sleeper,
  re-reading the season every minute while a tab is visible.
- League renews: add the new league id to `SEASONS`, set `LIVE_YEAR`, `npm run sync`.
- Season over: `npm run sync`, then `LIVE_YEAR = null` (fully static until the next one).

## Gates and git
Before any commit: `npm run typecheck && npm run lint && npm test` (run them bare, never piped
into the commit). Commit after every green change. No remote yet: don't push.

## Look
ffu-web's design system in the Empire logo's black and white (its colors only; the logo image
itself isn't used, Josh's call): a
near-black accent that flips to white in dark mode, a black header with a white rule. Color only
where it means something: gold for titles, green/red results, position colors. Square corners, tables stay tables on a phone (horizontal scroll), semantic colors
(green/red, position colors). Shared control styles in `src/components/controls.ts`.

On a phone (check at 375px wide): nothing may push the page wider than the screen. Wide tables
scroll inside their own box; the home page doesn't scroll sideways at all (CompactStandings).
Grid items holding text need `min-w-0`, or they won't shrink below their content.

## ai-docs/
`DECISIONS.md` (why things are the way they are: add an entry rather than re-decide),
`TODO.md` (what's next; keep it current), `OPEN-QUESTIONS.md` (what only Josh can answer: add
to it when a question can't be settled now, apply and delete an entry when he answers).
