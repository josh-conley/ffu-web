# TODO

## Next
- [ ] **Ask Josh: 4 2020 second-chance picks the league's record doesn't support** (whose pick each
      was): Zach lists three 2021 3rds but held two after the draft (Jonathan's, Marcus's), so of
      "2021 3rd Round rookie draft slot" and "2021 3rd Round" one is Marcus's and one is unaccounted
      for; Zach's "2022 3rd Round pick" (he held his own and John's); Marcus's "2022, 2nd round" (he
      held no 2022 2nd). Fill `originalRosterId` in public/data/second-chance.json.
- [ ] **Second-chance draft pools**: the sheets also list everything that went into each pool
      (with its old team), including what nobody drafted. Not imported yet (DECISIONS
      "Second-chance drafts imported").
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
