# TODO

Questions waiting on Josh are in OPEN-QUESTIONS.md, not here.

## Next
- [ ] **Second-chance draft pools**: the sheets also list everything that went into each pool
      (with its old team), including what nobody drafted. Not imported yet (DECISIONS
      "Second-chance drafts imported").
- [ ] After the 2026 final: `npm run empire:sync`, then `LIVE_YEAR = null` in config/seasons.ts.
      (The live season is read from Sleeper in the browser, so no weekly sync is needed in season;
      if one is wanted later, it's a step in ffu-web's refresh-season.yml.)
- [ ] **Shared generic UI, if wanted**: Empire keeps its own copies of a few league-agnostic pieces
      that ffu-web also has (Dialog, controls, LoadingSpinner, useUrlState, useAsyncData). Sharing
      any of them would mean a small shared folder both sides may import, and an exception in the
      eslint boundary; a deliberate call with a DECISIONS entry, not an incidental import.

## Ideas (not started; pick before building)
- Records page (highest scores, biggest wins, season bests), as in ffu-web.
- A team's roster week by week (the data is there: lineups.json holds every roster every week).
- Member page: their drafts and trades.
- Co-owned rosters (Sleeper `co_owners`): none so far, not modelled.
