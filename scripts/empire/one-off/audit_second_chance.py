# ONE-OFF (2026-12-21), kept for provenance: see import_second_chance.py and DECISIONS "Second-chance drafts imported".
# Audit: every second-chance selection, sheet text vs what the site shows.
import json, sys, importlib.util, re
spec = importlib.util.spec_from_file_location('imp', 'tools/import_sc.py')
sys.argv = ['x', sys.argv[1], sys.argv[2]]
src = open('tools/import_sc.py').read().split('report = []')[0]  # definitions only
ns = {}; exec(compile(src, 'import_sc', 'exec'), ns)
rows = []
for year, tabs in ns['TABS'].items():
    data = json.load(open(f'{sys.argv[1]}/{year}.json'))
    moved, _ = ns['batch'](year); r1 = ns['week1'](year)
    for tab, roster in tabs:
        for rnd, pos, text in ns['selections'](data[tab]):
            if pos.lower() == 'pick':
                rows.append({'year': year, 'roster': roster, 'round': rnd, 'kind': 'pick', 'sheet': ' '.join(text.split())})
                continue
            pid, how = ns['match'](text, moved.get(roster, set()) | r1.get(roster, set()))
            name = ns['full'](ns['DB'][pid]) if pid else None
            rows.append({'year': year, 'roster': roster, 'round': rnd, 'kind': 'player', 'sheet': text, 'sleeper': name, 'how': how, 'pos': pos, 'sleeperPos': ns['DB'][pid].get('position') if pid else None})
json.dump(rows, open('sheets/audit.json', 'w'))
players = [r for r in rows if r['kind'] == 'player']
diff = [r for r in players if ns['norm'](r['sheet']) != ns['norm'](r['sleeper'] or '')]
posdiff = [r for r in players if r['pos'].upper().strip() not in ('', r['sleeperPos'] or '')]
print('players', len(players), 'spelled differently', len(diff), 'position differs', len(posdiff))
for r in diff: print(f"  {r['year']} r{r['roster']} R{r['round']}: {r['sheet']!r} -> {r['sleeper']} [{r['how']}]")
print('--- position differs (sheet vs Sleeper)')
for r in posdiff: print(f"  {r['year']} R{r['round']}: {r['sheet']} sheet={r['pos']} sleeper={r['sleeperPos']}")
