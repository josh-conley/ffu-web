# FFU Empire League

The `/empire` section of ffunion.com, for the FFU Empire League, a 12-team Sleeper dynasty since
2019: this week's matchups, every game in league history with box scores, every draft, and every
member's history. Until 2026-12-22 it was its own local project (`ffu-empire-web`); its git history
came with it into this repo.

```bash
npm run empire:sync   # pull the league from Sleeper into public/empire/data
npm run dev           # then open /empire
```

See `src/empire/CLAUDE.md` for how the section is built and kept apart from FFU, and this folder for
its decisions, open questions and what's next.
