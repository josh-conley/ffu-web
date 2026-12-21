# TODO

## Next
- [ ] **Second-chance drafts**: add the Google Sheets drafts (2020, 2022, 2023, 2025, 2026) as
      supplemental data: who was in the pool, the order, each pick (players and draft picks).
      Model as a new draft kind ('second-chance') in a hand-kept file per season, validated like
      the rest, and show it on the Drafts page and in the transaction log beside its commissioner
      batch.
- [ ] **Hosting**: GitHub repo, then GitHub Pages (custom domain?) with ffu-web's workflows: CI
      gates on push, deploy on main, and a weekly `npm run sync` during the season.
- [ ] After the 2026 final: `npm run sync`, then `LIVE_YEAR = null` in config/seasons.ts.

## Ideas (not started; pick before building)
- Records page (highest scores, biggest wins, season bests), as in ffu-web.
- A team's roster week by week (the data is there: lineups.json holds every roster every week).
- Member page: their drafts and trades.
- Real first names for managers (ffu-web's owners.ts has many of the same people).
- Co-owned rosters (Sleeper `co_owners`): none so far, not modelled.
