# TODO

## Next
- [ ] **Second-chance drafts**: add the Google Sheets drafts (2020, 2022, 2023, 2025, 2026) as
      supplemental data: who was in the pool, the order, each pick (players and draft picks).
      Model as a new draft kind ('second-chance') in a hand-kept file per season, validated like
      the rest, and show it on the Drafts page and in the transaction log beside its commissioner
      batch.
- [ ] **Ask Josh: the 2020 rookie draft order.** Rosters 6 and 12 have each other's slots (5 and 7)
      by the standings rule; they're the two rosters swapped after the 2019 startup. Set by hand, or
      is the 2019 roster/manager reading off? (DECISIONS "Draft order".)
- [ ] **Hosting**: GitHub repo, then GitHub Pages (custom domain?) with ffu-web's workflows: CI
      gates on push, deploy on main, and a weekly `npm run sync` during the season.
- [ ] After the 2026 final: `npm run sync`, then `LIVE_YEAR = null` in config/seasons.ts.

- [ ] **Names to fill in** (config/managers.ts, config/teamNames.ts):
      - First names for arcorey15, BauerS and CarterMcC (none in ffu-web; on the member pages they
        show by Sleeper name).
      - Team names Sleeper lacks (these teams show as the manager's Sleeper name until then): 2019 rosters 6 (Dmandre161), 8 (TCoolDaGoat), 12 (CarterMcC);
        and seasons where the manager never set one (Jacamart 2020–26, CamDelphia 2021–25, Jamauro
        2020–22, BauerS 2020–21, arcorey15/dylanhallaback/JoshC94 2020, ExtremeSolution and
        mitchreeves1887 2022, Pressthecot 2026), if they had one in the league's memory.

## Ideas (not started; pick before building)
- Records page (highest scores, biggest wins, season bests), as in ffu-web.
- A team's roster week by week (the data is there: lineups.json holds every roster every week).
- Member page: their drafts and trades.
- Real first names for managers (ffu-web's owners.ts has many of the same people).
- Co-owned rosters (Sleeper `co_owners`): none so far, not modelled.
