"""Checks a batch order against skills.json (Topic Map v4, section 6, rule 4; skills.json v4 structure).
Usage: python3 check_batch_order.py skills.json
Every topic dependency, 'uses', routed mistake and full-problem step must be in the same or an
earlier batch. Gates may point later only for levels >= 2 (switched on later as a version bump)."""
import json, re, sys
from collections import Counter
BATCHES = {'P': ['A1','A2','A3'],
           '1': ['A4','A5','A6','A7','A8','A9','A10','F56'],
           '2': ['B11','B12','B13','B14','B15','B16','B17','B18','B19','B20','B21','B22'],
           '3': ['D37','D38','D39','D40','D41','D42','D43','D44','D45'],
           '4': ['C23','C24','C25','C26','C27','C28','C29','C30','C31','C32','C33','C34','C35','C36'],
           '5': ['E46','E47','E48','E49','E50','E51','E52','E53','E54','E55'],
           '6': ['F57','F58','F59','F60']}
ORDER = list(BATCHES); bof = {t: ORDER.index(b) for b, ts in BATCHES.items() for t in ts}
d = json.load(open(sys.argv[1])); IDRE = r'\b[A-F]\d{1,2}\.[a-z0-9]+(?:-[a-z0-9]+)*'
fails, later = [], []
assert len(bof) == 60 == len(d['topics'])
for t in d['topics']:
    for dep in t['dependsOn']:
        if bof[dep] > bof[t['id']]: fails.append(f"{t['id']} depends on {dep} (later batch)")
def refs(text):
    text = re.sub(r'\[shared\][^.;]*', '', text)  # forward pointers ('[shared] → C33.divide') are not dependencies
    return [r.split('.')[0] for r in re.findall(IDRE, text)]
for s in d['subskills']:
    b = bof[s['topic']]; gated = {n for g in s['gates'] for n in g['needs']}
    for tp in refs(s['notes'] + ' ' + ' '.join(m['routeTo'] or '' for m in s['mistakes']) + ' ' + ' '.join(s['uses'])):
        if bof[tp] > b and tp not in gated: fails.append(f"{s['id']} refers to {tp} (later batch)")
    for g in s['gates']:
        for n in g['needs']:
            if bof[n] > b:
                (fails if g['fromLevel'] == 1 else later).append(f"{s['id']} L{g['fromLevel']}+ gate on {n} (batch {ORDER[bof[n]]})")
for f in d['fullProblems']:
    for tp in refs(f['text'] + ' ' + ' '.join(x['subskill'] for x in f['steps'])):
        if bof[tp] > bof[f['topic']]: fails.append(f"{f['id']} uses {tp} (later batch)")
sub = Counter(s['topic'] for s in d['subskills']); fp = Counter(f['topic'] for f in d['fullProblems'])
for b, ts in BATCHES.items():
    print(f"Batch {b}: {sum(sub[t] for t in ts)} sub-skills, {sum(fp[t] for t in ts)} full problems")
print('Gated levels switched on in a later batch:', *later, sep='\n  ')
print('FAILS:', *fails, sep='\n  ') if fails else print('All batch-order checks pass.')
sys.exit(1 if fails else 0)
