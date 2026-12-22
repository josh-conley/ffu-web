# ONE-OFF (2026-12-21), kept for provenance: see import_second_chance.py and DECISIONS "Second-chance drafts imported".
# Parse every second-chance pick description into {season, round, pickInRound, originalRosterId},
# resolving the owner from names/abbreviations and, when the draft has happened and the slot is
# known, from the draft itself. Prints what's unresolved or conflicting.
import json, re, sys
REPO = sys.argv[2]
rows = json.load(open(f'{sys.argv[1]}/audit.json'))
# Owner words -> roster. People by first name / nickname / username, teams by name / abbreviation.
OWNERS = [
  (r'\bbob\b.*\btyler\b|\btyler\b.*\bbob\b', 11), (r'\bcam\b.*\bandrew\b', 5), (r'\bmitch\b.*\bbob\b', 11),
  (r'show ?biz ?kitten|\bsbk\b', 7), (r'flex with benefits|\bfwb\b', 7), (r'tooth tugger', 11), (r'fun raisers|\bpfr\b', 8),
  (r'definition of speed|\bdos\b', 10), (r'\bbbb\b|buffalo', 6), (r'ham steamers|joshc94', 3), (r'murdockle', 1),
  (r'\bjosh\b', 3), (r'\bjohn\b', 12), (r'\bjensen\b', 2), (r'\bmarcus\b', 8), (r'\bjonathan\b', 1), (r'\bs?hton\b|\bashton\b', 10),
  (r'\bzach\b', 7), (r'\bhersh(ey|y)?\b', 6), (r'\bdarien\b', 8), (r'\baustin\b', 7), (r'\bandrew\b', 5), (r'\bcam\b', 5),
  (r'\bbob\b', 11), (r'\btyler\b', 11), (r'\bmitch\b', 11), (r'jvermeulen|\bjake\b', 4),
]
ORD = {'1st': 1, 'first': 1, '2nd': 2, 'second': 2, '3rd': 3, 'third': 3, '4th': 4, 'fourth': 4}

def owner(text):
    t = text.lower()
    t = re.sub(r'via .*', '', t)  # "X via Y": X is the pick's team
    for pat, roster in OWNERS:
        if re.search(pat, t): return roster
    return None

def parse(text, year):
    t = text.lower()
    m = re.search(r'\b([1-4])\.(\d{2})\b', t)
    seasons = re.findall(r'\b(20\d\d)\b', t)
    season = seasons[0] if seasons else year
    if m: return season, int(m.group(1)), int(m.group(2))
    m = re.search(r'\b(1st|2nd|3rd|4th|first|second|third|fourth)\b', t) or re.search(r'round ([1-4])\b|\(([1-4])\)|^([1-4]) ', t)
    rnd = None
    if m: rnd = ORD.get(m.group(1)) if m.group(1) in ORD else int(next(g for g in m.groups() if g))
    return season, rnd, None

drafts = {}
for y in ['2020','2021','2022','2023','2024','2025','2026']:
    d = json.load(open(f'{REPO}/public/empire/data/{y}/drafts.json'))['drafts']
    drafts[y] = next((x for x in d if x['kind'] == 'rookie'), None)

out, problems = [], []
for r in rows:
    if r['kind'] != 'pick': continue
    text = r['sheet']
    if text == '2 (JoshC94 - Josh Conley)': season, rnd, slot = '2021', 2, None  # the 2020 sheet's picks tab: a 2021 2nd of Josh's
    else: season, rnd, slot = parse(text, r['year'])
    said = owner(text)
    orig, made = said, None
    d = drafts.get(season)
    if d and slot:
        p = next((p for p in d['picks'] if p['round'] == rnd and p['pickInRound'] == slot), None)
        if p:
            if said is not None and said != p['originalRosterId']: problems.append(f"{r['year']} r{r['roster']} R{r['round']}: {text!r} says roster {said}, the {season} draft says {season} {rnd}.{slot:02d} was roster {p['originalRosterId']}'s")
            orig, made = p['originalRosterId'], p['player']['name']
    elif d and orig is not None and rnd:
        p = next((p for p in d['picks'] if p['round'] == rnd and p['originalRosterId'] == orig), None)
        if p: slot, made = p['pickInRound'], p['player']['name']
    if rnd is None or orig is None:
        problems.append(f"{r['year']} r{r['roster']} R{r['round']}: {text!r} -> season {season} round {rnd} slot {slot} owner {orig} (UNRESOLVED)")
    out.append({**r, 'pick': {'season': season, 'round': rnd, 'pickInRound': slot, 'originalRosterId': orig}, 'became': made})
json.dump(out, open(f'{sys.argv[1]}/picks.json', 'w'))
print('picks', len(out), 'resolved', sum(1 for o in out if o['pick']['round'] and o['pick']['originalRosterId']), 'with a player', sum(1 for o in out if o['became']))
print('\n'.join(problems))

# 2020's future picks, whose they were: from the league's 2020 transactions, rewound (every 2020
# pick trade undone, newest first, from Sleeper's end-of-season pick ownership) to just after the
# commissioner applied the draft (Jan 30-31, 2020). It agrees with the sheet's "picks" tab wherever
# that tab is unambiguous, and settles its "(or ...)" entries. Nathan r6, Zach r7, Marcus r8, John r12.
TAB_2020 = {
    (7, 14): 12,               # Zach: 2021 1st, John's
    (12, 13): 7, (12, 14): 8,  # John: 2021 1sts, Zach's and Marcus's
    (6, 14): 8, (6, 18): 12,   # Nathan: 2021 2nds, Marcus's and John's
    (6, 19): 7, (6, 21): 12,   # Nathan: 2022 1sts, Zach's and John's
    (12, 20): 8, (12, 22): 6,  # John: 2022 1sts, Marcus's and Hersh's
    (7, 22): 8,                # Zach: 2022 2nd, Marcus's
    (6, 24): 7,                # Nathan: 2022 2nd, Zach's
    (12, 26): 6, (12, 28): 12, # John: 2022 2nds, Hersh's and his own
    (6, 23): 7, (6, 28): 12,   # Nathan: 2021 3rds, Zach's and John's
    (8, 28): 6,                # Marcus: 2021 3rd, Hersh's
}
for o in out:
    key = (o['roster'], o['round'])
    if o['year'] == '2020' and key in TAB_2020 and o['pick']['originalRosterId'] is None:
        o['pick']['originalRosterId'] = TAB_2020[key]
json.dump(out, open(f'{sys.argv[1]}/picks.json', 'w'))
still = [o for o in out if o['pick']['originalRosterId'] is None]
print('after the 2020 picks tab: open', len(still))
for o in still: print(f"  {o['year']} r{o['roster']} R{o['round']}: {o['sheet']!r}")
