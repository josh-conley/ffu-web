# ONE-OFF (2026-12-21): imported the league's second-chance draft Google Sheets into
# public/empire/data/second-chance.json. Kept for provenance, not part of any pipeline. To re-run: export
# each sheet as .xlsx, convert with xlsx_to_json.py beside this file into <dir>/<year>.json, run
#   python3 -I import_second_chance.py <dir> <repo root>
# (after `npm run sync`, which it reads from), then audit_second_chance.py and
# parse_second_chance_picks.py, and assemble. Sheet links: DECISIONS "Second-chance drafts imported".
#
# What it does: Matches each drafted player to a Sleeper id using the commissioner moves that
# applied that draft in Sleeper (the players moved onto that roster), falling back to an exact
# name match in Sleeper's player database. Prints anything it couldn't match.
import json, re, sys, difflib, datetime
SHEETS, REPO = sys.argv[1], sys.argv[2]
TABS = {
  '2020': [('Team Hershberger', 6), ('Team LaRue', 7), ('Team Hayden', 8), ('Team Larson', 12)],
  '2022': [('Team Faramelli', 10), ('Team Reeves', 11)],
  '2023': [('Ham Steamers', 3), ('Fun Raisers', 8), ('Tooth Tuggers', 11)],
  '2025': [('Flex With Benefits', 7), ('Tooth Tuggers', 11)],
  '2026': [('Andrew - TBD', 5), ('Show Biz Kitten', 7), ('Definition of Speed', 10), ('Lombard Gremlins', 11)],
}
DB = json.load(open(f'{REPO}/.cache/players-nfl.json'))
def norm(s):
    s = s.lower().replace('.', '').replace("'", '').replace('’', '')
    s = re.sub(r'\b(jr|sr|ii|iii|iv|v)\b', '', s)
    return re.sub(r'[^a-z]', '', s)
def full(p): return p.get('full_name') or f"{p.get('first_name','')} {p.get('last_name','')}".strip()
BY_NAME = {}
for pid, p in DB.items():
    if p.get('position') in ('QB','RB','WR','TE','K','DEF'):
        BY_NAME.setdefault(norm(full(p)), []).append(pid)

def selections(rows):
    """Each round's selection, in order. After the numbered rounds, a tab can carry a few more with
    no number (2020: Zach's rounds 31-32, John's 30-32): they continue the count, up to the next
    titled section (a duplicate layout further down)."""
    out, last, started = [], 0, False
    for r in rows[2:]:
        if len(r) < 2: continue
        rd = r[1].strip()
        if re.fullmatch(r'\d+(\.0)?', rd):
            n = int(float(rd))
            if n <= last: break
            last, started = n, True
            if len(r) > 3 and r[3].strip(): out.append((n, r[2].strip(), r[3].strip()))
            continue
        if not started: continue
        if rd: break  # a titled section: the duplicate layout below
        if len(r) > 3 and r[3].strip():
            last += 1
            out.append((last, r[2].strip(), r[3].strip()))
    return out

def batch(year):
    tx = json.load(open(f'{REPO}/public/empire/data/{year}/transactions.json'))['transactions']
    com = [t for t in tx if t['type'] == 'commissioner' and t['week'] == 1]
    if not com: return {}, None
    first = min(t['created'] for t in com)
    day = datetime.datetime.fromtimestamp(first / 1000).date()
    moved = {}
    for t in com:
        for m in t['players']:
            if m['to'] is not None: moved.setdefault(m['to'], set()).add(m['playerId'])
    return moved, day.isoformat()

# Nicknames, renames and misspellings difflib can't safely bridge (checked by hand).
ALIASES = {'ceh': 'clydeedwardshelaire', 'robbyanderson': 'robbiechosen', 'robbieanderson': 'robbiechosen', 'kenaanallen': 'keenanallen',
           'tylerbagent': 'tysonbagent', 'mohammedsanu': 'mohamedsanu', 'michaelpennix': 'michaelpenix', 'emanualwilson': 'emanuelwilson'}

def week1(year):
    lu = json.load(open(f'{REPO}/public/empire/data/{year}/lineups.json'))['weeks']
    wk = next((w for w in lu if w['week'] == 1), None)
    out = {}
    for t in (wk['teams'] if wk else []):
        out[t['rosterId']] = {p['playerId'] for p in t['starters'] + t['bench'] if p['playerId']}
    return out

def match(name, candidates):
    key = ALIASES.get(norm(name), norm(name))
    cands = {pid: norm(full(DB[pid])) for pid in candidates if pid in DB}
    exact = [pid for pid, n in cands.items() if n == key]
    if exact: return exact[0], 'batch'
    close = difflib.get_close_matches(key, list(cands.values()), n=1, cutoff=0.8)
    if close: return next(pid for pid, n in cands.items() if n == close[0]), 'batch~'
    db = BY_NAME.get(key, [])
    if len(db) == 1: return db[0], 'db'
    fuzzy = difflib.get_close_matches(key, list(BY_NAME), n=2, cutoff=0.88)
    if len(fuzzy) >= 1 and len(BY_NAME[fuzzy[0]]) == 1 and (len(fuzzy) == 1 or difflib.SequenceMatcher(None, key, fuzzy[1]).ratio() < 0.88):
        return BY_NAME[fuzzy[0]][0], 'db~'
    return None, 'none' if not db else f'ambiguous {db}'

report = []
for year, tabs in TABS.items():
    data = json.load(open(f'{SHEETS}/{year}.json'))
    moved, day = batch(year)
    roster1 = week1(year)
    sel_out = []
    for tab, roster in tabs:
        for rnd, pos, text in selections(data[tab]):
            if pos.lower() == 'pick':
                sel_out.append({'round': rnd, 'rosterId': roster, 'kind': 'pick', 'name': text, 'position': None, 'playerId': None})
                continue
            pid, how = match(text, moved.get(roster, set()) | roster1.get(roster, set()))
            if how not in ('batch',): report.append(f'{year} {tab} R{rnd} {text!r} -> {pid} ({how}{": " + full(DB[pid]) if pid else ""})')
            position = (DB[pid].get('position') if pid else None) or (pos or None)
            sel_out.append({'round': rnd, 'rosterId': roster, 'kind': 'player', 'name': full(DB[pid]) if pid else text, 'position': position, 'playerId': pid})
    out = {'schemaVersion': 1, 'year': year, 'appliedOn': day, 'teams': [r for _, r in tabs],
           'rounds': max(s['round'] for s in sel_out), 'selections': sel_out}
    json.dump(out, open(f'{SHEETS}/out-{year}.json', 'w'))
    n_players = sum(1 for s in sel_out if s['kind'] == 'player'); n_matched = sum(1 for s in sel_out if s['playerId'])
    print(year, 'applied', day, 'selections', len(sel_out), 'players', n_players, 'matched', n_matched, 'picks', len(sel_out) - n_players)
print('\n'.join(report))
