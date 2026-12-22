# Open questions for Josh

Things only Josh (or the league) can answer. Each says what the data shows, what's being asked, and
where the answer goes. When one is answered, apply it, note it in DECISIONS.md if it's a call, and
delete it here.

## Second-chance draft picks (2020)

Whose pick each of these was. The 2020 team tabs don't say; the league's record (Sleeper's
end-of-2020 pick ownership with every 2020 pick trade undone, see DECISIONS "Second-chance drafts
imported") settled every other 2020 pick, but doesn't fit these. Until answered they show only
their year and round. Answer goes in `public/empire/data/second-chance.json` (`pick.originalRosterId`; Nathan
6, Zach 7, Marcus 8, John 12, Jonathan 1, Jensen 2, Josh 3, Jake 4).

1. **Zach's 2021 3rds.** His tab lists three: "2021 3rd Round rookie draft slot" (round 20),
   "2021 3rd Round" (round 27) and "2021 3rd Round (The Murdockle)" (round 28, Jonathan's). After
   the draft he held only two 2021 3rds: Jonathan's and Marcus's. So of rounds 20 and 27, one is
   Marcus's, and the other matches nothing. Which is which, and is the other a mistake on the tab?
2. **Zach's "2022 3rd Round pick"** (round 31, unnumbered on the tab). After the draft he held two
   2022 3rds, his own and John's. Which one is this?
3. **Marcus's "2022, 2nd round"** (round 27). After the draft he held no 2022 2nd (Zach had
   Marcus's own). What was this pick?

## Draft order

4. **The 2020 rookie draft order.** Every rookie draft 2021-2026 is the previous season's final
   standings reversed (champion picks 12th). 2020's is too, except rosters 6 and 12 hold each other's
   slots (5 and 7). Those are the two rosters CarterMcC and Dmandre161 swapped after the 2019
   startup (see below). Was the 2020 order set by hand, or is that swap read the wrong way round?

## 2019 managers

5. **CarterMcC and Dmandre161.** Sleeper no longer lists owners for 2019's rosters 6 and 12. The
   startup draft's picks for roster 6 were made by CarterMcC and for roster 12 by Dmandre161, but
   every 2019 in-season move on roster 6 was Dmandre161's and on roster 12 CarterMcC's, so the site
   has them swapping teams after the startup (DECISIONS "Draft managers can differ"). Right?

## Names

Answers go in `src/config/managers.ts` (first names) and `src/config/teamNames.ts` (team names).

6. **First names** for arcorey15, BauerS and CarterMcC (ffu-web doesn't have them; they show by
   username on member pages).
7. **Team names Sleeper doesn't have.** 2019: Dmandre161's (roster 6), TCoolDaGoat's (roster 8),
   CarterMcC's (roster 12); they show as the username. Also seasons where the manager never set one
   in Sleeper (Jacamart 2020-26, CamDelphia 2021-25, Jamauro 2020-22, BauerS 2020-21,
   arcorey15 / dylanhallaback / JoshC94 2020, ExtremeSolution and mitchreeves1887 2022,
   Pressthecot 2026), if they had one in the league's memory.

## League rules

8. **Scoring change after 2019.** Interceptions went from -1 to -2 and special-teams and
   fumble-recovery touchdowns from 0 to 6. Intended? (Matters only for cross-season comparisons,
   e.g. a records page.)
9. **Bylaws for 2019-2023**, if they exist. The data fits the 2024/2026 seeding rule every season,
   so this is confirmation, not a gap.
10. **Since when does a repeat champion end the league?** The site crowns the defending champion in
    every season. If the rule came in later than 2019, earlier crowns could say "defending champion"
    without the league-ending note.
