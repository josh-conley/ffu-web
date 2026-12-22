# TODO

Questions waiting on Josh are in OPEN-QUESTIONS.md, not here.

## Next
- [ ] **Second-chance draft pools**: the sheets also list everything that went into each pool
      (with its old team), including what nobody drafted. Not imported yet (DECISIONS
      "Second-chance drafts imported").
- [ ] **Hosting**: GitHub repo, then GitHub Pages or Cloudflare with ffu-web's workflows: CI gates
      on push, deploy on main, and a weekly `npm run sync` during the season (where: OPEN-QUESTIONS).
- [ ] After the 2026 final: `npm run sync`, then `LIVE_YEAR = null` in config/seasons.ts.

## Ideas (not started; pick before building)
- Records page (highest scores, biggest wins, season bests), as in ffu-web.
- A team's roster week by week (the data is there: lineups.json holds every roster every week).
- Member page: their drafts and trades.
- Co-owned rosters (Sleeper `co_owners`): none so far, not modelled.
