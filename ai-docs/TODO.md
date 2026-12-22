# TODO

## Next
- [ ] **Ask Josh: 8 open 2020 second-chance picks** (whose pick each was): Zach's 2021 1st, John's
      two 2021 1sts, Nathan's two 2021 2nds, Zach's two 2021 3rds (one is Marcus's), Marcus's 2022
      2nd. Fill `originalRosterId` in public/data/second-chance.json.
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
