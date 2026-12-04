"""Checks and counts for the Stage 1 Topic Map (v5.1). Usage:
    python3 check_topic_map.py "Stage 1 Topic Map v5.md" [skills.json]
Reads the map and teaching/<topic>.json beside it; prints totals and check results; writes skills.json
(structured: parsed answer specs, mistakes, uses, figures, calc policy, full-problem steps, teaching text).
Exits 1 if any check fails."""
import re, sys, json, os
from collections import defaultdict, OrderedDict
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from answer_grammar import parse as parse_answer, GrammarError, types_in

path = sys.argv[1]; t = open(path).read(); lines = t.split('\n'); here = os.path.dirname(os.path.abspath(path))
IDRE = r'[A-F]\d{1,2}\.[a-z0-9]+(?:-[a-z0-9]+)*'
fails = []
def fail(m): fails.append(m)

# ---------------------------------------------------------------- read the tables
prereq = OrderedDict(); names = {}; calc_raw = {}; place = {}
hdr = None; topic = None; rows = OrderedDict(); fps = OrderedDict(); levels = {}
fp_table = defaultdict(list); fp_levels = {}; a3_levels = {}; figures_raw = []; mixgroups = OrderedDict()
last_fp = None
for ln in lines:
    if ln.startswith('|'):
        cells = [c.strip() for c in ln.strip().strip('|').split('|')]
        if cells[0] in ('ID', 'Topic', 'Step', 'Strand', 'Rule', 'Ruling', 'Field', 'Level', 'Column', 'Answer type',
                        'Figure type', 'Left out', 'Finding', 'Area', 'kind', 'match', 'Full problem'):
            hdr = cells; continue
        if set(cells[0]) <= set('-'): continue
        if hdr and hdr[0] == 'Topic' and hdr[1] == 'Name' and re.fullmatch(r'[A-F]\d+', cells[0]):
            prereq[cells[0]] = [] if cells[2] in ('—', '-') else [x.strip() for x in cells[2].split(',')]
            names[cells[0]] = cells[1]; calc_raw[cells[0]] = cells[3]; place[cells[0]] = [x.strip() for x in cells[4].split(',')]
        elif hdr and hdr[0] == 'Topic' and hdr[1] == 'Mix group':
            mixgroups[cells[0]] = [x.strip() for x in cells[1].split(',')]
        elif hdr and hdr[:3] == ['ID', 'Sub-skill', 'Answer'] and re.fullmatch(IDRE, cells[0]):
            if len(cells) != 5: fail(f'{cells[0]}: {len(cells)} cells (expected 5)')
            if cells[0] in rows: fail(f'duplicate ID {cells[0]}')
            rows[cells[0]] = dict(topic=topic, name=cells[1], answer=cells[2], mistakes=cells[3], notes=cells[4])
        elif hdr and hdr[:2] == ['ID', 'Level 1'] and re.fullmatch(IDRE, cells[0]):
            a3_levels[cells[0]] = cells[1:5]
        elif hdr and hdr[:2] == ['Full problem', 'Level 1']:
            fp_levels[cells[0]] = cells[1:5]
        elif hdr and hdr[0] == 'Step' and last_fp:
            row = dict(step=int(cells[0]), box=cells[1], value=cells[2], subskill=cells[3], spec=cells[4] if len(cells) > 4 else '—')
            m = re.search(r' \(skipped when ([^)]*)\)', row['box'])
            row['skipWhen'] = m.group(1) if m else None
            if m: row['box'] = row['box'].replace(m.group(0), '')
            fp_table[last_fp].append(row)
        elif hdr and hdr[0] == 'Figure type':
            figures_raw.append((cells[0], cells[1]))
    m = re.match(r'^### ([A-F]\d+) ', ln)
    if m: topic = m.group(1)
    m = re.match(r'^\*\*Full problem\*\* `([A-F]\d+\.fp-[a-z0-9-]+)`: (.*)$', ln)
    if m:
        fid = m.group(1); last_fp = fid
        if fid in fps: fail(f'duplicate full-problem ID {fid}')
        fps[fid] = dict(topic=topic, text=m.group(2))
    if ln.startswith('**Levels:**'): levels[topic] = ln
    if ln.startswith('**Full problem:**'): fail(f'full problem without ID in {topic}')
topics = list(prereq)
strand_names = {'A': 'A. Number and Arithmetic', 'B': 'B. Algebra', 'C': 'C. Functions and Precalculus', 'D': 'D. Geometry',
                'E': 'E. Trigonometry, Vectors and Phasors', 'F': 'F. Statistics and Probability'}

# ---------------------------------------------------------------- 1 IDs
for i, r in rows.items():
    if i.split('.')[0] != r['topic']: fail(f'{i} sits under {r["topic"]}')
for f, r in fps.items():
    if f.split('.')[0] != r['topic']: fail(f'{f} sits under {r["topic"]}')
if len(topics) != 60: fail(f'{len(topics)} topics in prerequisite table')
for tp in topics:
    if not any(r['topic'] == tp for r in rows.values()): fail(f'topic {tp} has no sub-skills')
    if not any(r['topic'] == tp for r in fps.values()): fail(f'topic {tp} has no full problem')

# ---------------------------------------------------------------- 2 answer cells (grammar)
specs = {}; grammar_fail = 0; shape = defaultdict(int); typecount = defaultdict(int)
for i, r in rows.items():
    try:
        sp = parse_answer(r['answer']); specs[i] = sp
        shape['parts' if 'parts' in sp else 'typeByLevel' if 'typeByLevel' in sp else 'one type'] += 1
        for ty in set(types_in(sp)): typecount[ty] += 1
    except GrammarError as e:
        grammar_fail += 1; fail(f'{i}: answer cell does not parse: {e}')

# ---------------------------------------------------------------- 3 mistakes
VAGUE = re.compile(r"\b(sign error|arithmetic( sign)? error|carry error|misses a side|wrong bar|inconsistently|doesn't simplify|"
                   r"cross-multiplies|wrongly(?! \()|neighbouring|wrong number of|wrong total)|= \d+ or \d+", re.I)
def split_top(s):
    out = []; d = 0; cur = ''
    for ch in s:
        d += ch in '(['; d -= ch in ')]'
        if ch == ';' and d == 0: out.append(cur); cur = ''
        else: cur += ch
    out.append(cur); return [x.strip() for x in out if x.strip()]
def parse_levels(tag):
    lv = set()
    for tok in tag.split(', '):
        m = re.fullmatch(r'L([1-4])(\+|–([1-4]))?', tok)
        if not m: raise ValueError(tok)
        a = int(m.group(1)); b = 4 if m.group(2) == '+' else int(m.group(3) or a)
        lv |= set(range(a, b + 1))
    return sorted(lv)
mistakes = {}; nm = 0
for i, r in rows.items():
    out = []
    for raw in split_top(r['mistakes']):
        s = raw; route = None; lv = [1, 2, 3, 4]; kind = 'value'; part = None
        m = re.match(r'^\(([a-d])\) (.*)$', s)
        if m:
            part, s = m.group(1), m.group(2)
            if not r['answer'].startswith('parts[') or f'({part}) ' not in r['answer']: fail(f'{i}: mistake for part ({part}) but the cell has no such part')
        m = re.match(r'^(.*) → (' + IDRE + r')$', s)
        if m: s, route = m.group(1), m.group(2)
        m = re.match(r'^(.*) \[(L[^\]]+)\]$', s)
        if m:
            try: lv = parse_levels(m.group(2)); s = m.group(1)
            except ValueError: fail(f'{i}: bad level tag [{m.group(2)}]')
        if s.endswith(' (form)'): kind = 'form'; s = s[:-7]
        if re.search(r'\(form mistake\)|\[L|\(form\)', s): fail(f'{i}: mistake not in the cell format: {raw}')
        out.append(dict(text=s, kind=kind, levels=lv, routeTo=route, part=part))
    mistakes[i] = out; nm += len(out)
    if not 1 <= len(out) <= 3: fail(f'{i}: {len(out)} mistakes')
    if VAGUE.search(r['mistakes']): fail(f'{i}: vague mistake wording: {r["mistakes"]}')
# A3: every level of every sub-skill has a value mistake that can happen there
for i in rows:
    if rows[i]['topic'] == 'A3':
        for L in range(1, 5):
            if not any(m['kind'] == 'value' and L in m['levels'] for m in mistakes[i]):
                fail(f'{i}: no value mistake can happen at Level {L}')
        if i not in a3_levels: fail(f'{i}: no level-table row')

# ---------------------------------------------------------------- 4 prerequisite graph
for tp, ds in prereq.items():
    for d in ds:
        if d not in prereq: fail(f'{tp} depends on unknown {d}')
closure = {}
def clo(tp, stack=()):
    if tp in stack: fail(f'cycle through {tp}'); return set()
    if tp in closure: return closure[tp]
    s = set()
    for d in prereq.get(tp, []): s |= {d} | clo(d, stack + (tp,))
    closure[tp] = s; return s
for tp in topics: clo(tp)

# ---------------------------------------------------------------- 5/6 references and the prerequisite rule
allids = set(rows) | set(fps)
GATE = re.compile(r'gate: (?:L(\d)\+ )?needs ([A-F]\d+(?:, [A-F]\d+)*)')
gates = {}; uses = {}
for i, r in rows.items():
    g = [(int(l) if l else 1, [x.strip() for x in ts.split(',')]) for l, ts in GATE.findall(r['notes'])]
    gates[i] = g
    gtops = {x for _, ts in g for x in ts}
    for x in gtops:
        if x not in prereq: fail(f'{i}: gate names unknown topic {x}')
        elif x == r['topic'] or x in closure[r['topic']]: fail(f'{i}: gate on {x} is not needed (already a prerequisite)')
    uses[i] = [x for u in re.findall(r'uses ((?:' + IDRE + r'(?:, )?)+)', r['notes']) for x in re.findall(IDRE, u)]
    refs = {m['routeTo'] for m in mistakes[i] if m['routeTo']} | set(uses[i])
    for ref in refs:
        if ref not in allids: fail(f'{i}: reference {ref} does not resolve'); continue
        rt = ref.split('.')[0]
        if rt != r['topic'] and rt not in closure[r['topic']] and rt not in gtops:
            fail(f'{i}: uses/routes to {ref}, but {rt} is not a prerequisite or gate of {r["topic"]}')
steps = {}; nstepspec = 0
STEPRE = re.compile(r'→ (' + IDRE + r')(?: \(((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\))?')
for f, r in fps.items():
    if fp_table.get(f):
        st = [dict(subskill=x['subskill'], box=x['box'], value=x['value'], spec=x['spec'], skipWhen=x['skipWhen']) for x in fp_table[f]]
    else:
        st = [dict(subskill=a, box=None, value=b or None, spec='—', skipWhen=None) for a, b in STEPRE.findall(r['text'])]
    for x in st:
        if x['spec'] in ('—', '-'):
            x['answerSpec'] = specs.get(x['subskill']); x['specFrom'] = 'subskill'
        else:
            try: x['answerSpec'] = parse_answer(x['spec']); x['specFrom'] = 'step'; nstepspec += 1
            except GrammarError as e: fail(f'{f}: step spec does not parse: {e}'); x['answerSpec'] = None
        del x['spec']
    steps[f] = st
    m = re.search(r'\*\*Answer:\*\* (.*)$', r['text'])
    r['answer'] = re.sub(r'[.\s]+$', '', m.group(1)) if m else None
    m = re.match(r'^"([^"]*)"', r['text'])
    r['question'] = m.group(1) if m else None
    if not r['question']: fail(f'{f}: no quoted question')
    if not r['answer']: fail(f'{f}: no **Answer:**')
    if not st: fail(f'{f}: no steps')
    for x in st:
        ref = x['subskill']
        if ref not in allids: fail(f'{f}: step {ref} does not resolve'); continue
        rt = ref.split('.')[0]
        if rt != r['topic'] and rt not in closure[r['topic']]: fail(f'{f}: step {ref} is outside the prerequisites of {r["topic"]}')
for f in fp_levels:
    if f not in fps: fail(f'full-problem level row for unknown {f}')
for f in fps:
    if fps[f]['topic'] == 'A3' and f not in fp_levels: fail(f'{f}: A3 full problem without a level row')
body = t.split('## 10. Totals and checks')[0]
for tok in set(re.findall(r'(?<![\w@.])' + IDRE + r'(?![\w@-])', body)):
    if tok not in allids and not tok.split('.')[1].startswith('fp-') and tok.split('.')[1] != 'json': fail(f'unresolved ID in text: {tok}')

# ---------------------------------------------------------------- 7 study order and mix groups
m = re.search(r'^\*\*Study order:\*\* (.*)$', t, re.M)
order = [x.strip() for x in m.group(1).split(',')] if m else []
if sorted(order) != sorted(topics) or len(order) != 60: fail('study order must list all 60 topics once')
pos = {tp: n for n, tp in enumerate(order)}
for tp in order:
    for d in prereq.get(tp, []):
        if pos.get(d, 99) > pos[tp]: fail(f'study order: {tp} comes before its prerequisite {d}')
for tp, ms in mixgroups.items():
    if tp not in prereq: fail(f'mix group for unknown topic {tp}')
    if len(ms) < 2: fail(f'mix group {tp} has fewer than 2 members')
    for x in ms:
        if x not in rows: fail(f'mix group {tp}: {x} is not a sub-skill')
        elif rows[x]['topic'] != tp and rows[x]['topic'] not in closure[tp]: fail(f'mix group {tp}: {x} is outside the topic and its prerequisites')

# ---------------------------------------------------------------- 8 placement and calc
calc = {}
for tp in topics:
    for p in place[tp]:
        if p not in rows or rows[p]['topic'] != tp: fail(f'{tp}: placement sample {p} not a sub-skill of {tp}')
    m = re.match(r'^(no-calc|calc from L3|calc)(?: \((.*)\))?$', calc_raw[tp])
    if not m: fail(f'{tp}: calc value "{calc_raw[tp]}"'); continue
    c = dict(policy=m.group(1), exceptions=[], note=None)
    if m.group(2):
        mm = re.match(r'^(no-calc|calc): (.*)$', m.group(2))
        if mm:
            for ex in mm.group(2).split(', '):
                e = re.fullmatch(r'(' + IDRE + r')(?: L([1-4])\+)?', ex)
                if not e: fail(f'{tp}: calc exception "{ex}"'); continue
                if e.group(1) not in rows or rows[e.group(1)]['topic'] != tp: fail(f'{tp}: calc exception {e.group(1)} not in topic')
                c['exceptions'].append(dict(subskill=e.group(1), policy=mm.group(1), fromLevel=int(e.group(2) or 1)))
        else: c['note'] = m.group(2)
    calc[tp] = c

# ---------------------------------------------------------------- 9 word-problem templates
wp = re.search(r'## 7\. Word problems(.*?)## 8\.', t, re.S).group(1)
alloc = {}
for line in wp.split('\n'):
    if re.match(r'^\| [A-F] \|', line):
        for tp, n in re.findall(r'([A-F]\d+) \((\d+)', line): alloc[tp] = int(n)
if sum(alloc.values()) != 100: fail(f'templates sum to {sum(alloc.values())}')
if len(alloc) != 27: fail(f'{len(alloc)} topics with stories')
for tp, n in alloc.items():
    if n < 3: fail(f'{tp} has {n} templates')
for tp, lv in levels.items():
    if re.search(r'word problem', lv) and tp not in alloc: fail(f'{tp}: Levels line asks for word problems but has no story templates')

# ---------------------------------------------------------------- 10 figures (section 8.3)
figure = defaultdict(list)
for ftype, used in figures_raw:
    for tok in [x.strip() for x in used.split(',')]:
        m = re.fullmatch(r'([A-F]\d+) \(all\)', tok)
        ids = [i for i in rows if rows[i]['topic'] == m.group(1)] if m else [tok]
        for i in ids:
            if i not in rows: fail(f'figure table names unknown {i}')
            else: figure[i].append(ftype)

# ---------------------------------------------------------------- 11 teaching text (map 3.3)
teaching = {}; tdir = os.path.join(here, 'teaching'); probe_ids = []
SLOTRE = re.compile(r'\{([A-Za-z0-9]+)\}')
BASE = r'(?:int|fraction|mixed|text|quantity|bool|op)'
TYPERE = re.compile(r'^(?:list of )?' + BASE + r'(?: or ' + BASE + r')*$')
def words(x): return len(SLOTRE.sub('X', x).split())
def bylevel(obj, what, i):
    """A field that is one value, or an object keyed "1-2", "3-4" ... covering Levels 1-4 once."""
    if not isinstance(obj, dict): return [obj]
    cover = []
    for k in obj:
        m = re.fullmatch(r'([1-4])(?:-([1-4]))?', k)
        if not m: fail(f'{i}: {what} level key "{k}"'); continue
        cover += range(int(m.group(1)), int(m.group(2) or m.group(1)) + 1)
    if sorted(cover) != [1, 2, 3, 4]: fail(f'{i}: {what} levels do not cover 1-4 once')
    return list(obj.values())
def check_sub(i, e):
    known = set(e.get('slots', {})) | {'right', 'wrong'}; ans = set(e.get('answerSlots', []))
    if ans - set(e.get('slots', {})): fail(f'{i}: answerSlots not declared as slots: {ans - set(e["slots"])}')
    def slots_ok(text, where):
        bad = set(SLOTRE.findall(text)) - known
        if bad: fail(f'{i}: {where} uses undeclared slots {bad}')
    inp = e.get('inputs')
    if not isinstance(inp, dict) or not inp: fail(f'{i}: no inputs schema')
    else:
        for k, ty in inp.items():
            if not TYPERE.match(ty): fail(f'{i}: input {k} has type "{ty}" (not in the 3.3 vocabulary)')
    for q in bylevel(e.get('question', ''), 'question', i):
        if not q: fail(f'{i}: no question stem')
        slots_ok(q, 'question')
    if not 1 <= len(e['method']) <= 3 or sum(len(x.split()) for x in e['method']) > 40: fail(f'{i}: method card over limits')
    ex = e.get('example', {})
    if ex.get('level') not in (1, 2) or not ex.get('inputs'): fail(f'{i}: worked example needs level 1-2 and inputs')
    elif isinstance(inp, dict) and set(ex['inputs']) - set(inp): fail(f'{i}: worked-example inputs {set(ex["inputs"]) - set(inp)} not in the inputs schema')
    if 'lines' in ex: fail(f'{i}: worked example stores lines (it is the solution filled from its inputs)')
    for sol in bylevel(e.get('solution', []), 'solution', i):
        if not isinstance(sol, list) or not 2 <= len([x for x in sol if not x.startswith('?')]) or len(sol) > 6:
            fail(f'{i}: solution needs 2+ fixed lines and at most 6 in all'); continue
        for ln in sol: slots_ok(ln, 'solution')
        last = sol[-1]; bold = re.findall(r'\*\*(.+?)\*\*', last)
        if last.startswith('?') or not bold or not any('{right}' in x or set(SLOTRE.findall(x)) & ans for x in bold):
            fail(f'{i}: solution must end with a fixed line whose bold part holds {{right}} or an answer slot')
    msgs = e.get('messages', [])
    if len(msgs) != len(mistakes[i]): fail(f'{i}: {len(msgs)} messages for {len(mistakes[i])} mistakes')
    def check_msg(mm, where):
        if not isinstance(mm, dict) or set(mm) - {'nudge', 'answer', 'mistakes'} or not mm.get('nudge') or not mm.get('answer'):
            fail(f'{i}: {where} needs a nudge and an answer'); return
        for part in ('nudge', 'answer'):
            t = mm[part]; slots_ok(t, f'{where} {part}')
            if words(t) > 25: fail(f'{i}: {where} {part} has {words(t)} words')
            if not SLOTRE.search(t) and 'For example' not in t: fail(f'{i}: {where} {part} has neither slots nor "For example"')
        if '{right}' in mm['nudge'] or set(SLOTRE.findall(mm['nudge'])) & ans: fail(f'{i}: {where} nudge gives the answer away')
        if '{right}' not in mm['answer'] and not set(SLOTRE.findall(mm['answer'])) & ans: fail(f'{i}: {where} answer never shows the answer')
    for n, mm in enumerate(msgs): check_msg(mm, f'message {n + 1}')
    for c in e.get('combined', []):
        ms = c.get('mistakes', [])
        if len(ms) < 2 or len(set(ms)) != len(ms) or not all(isinstance(x, int) and 1 <= x <= len(mistakes[i]) for x in ms):
            fail(f'{i}: combined message names mistakes {ms} (2 or more, counted from 1 in cell order)')
        check_msg(c, f'combined {ms}')
for fn in sorted(os.listdir(tdir)) if os.path.isdir(tdir) else []:
    tj = json.load(open(os.path.join(tdir, fn))); tp = tj['topic']
    if tp not in prereq: fail(f'teaching/{fn}: unknown topic'); continue
    scope = tj.get('scope', 'full')
    if scope not in ('full', 'probe'): fail(f'teaching/{fn}: scope must be full or probe')
    if 'whereUsed' in tj and len(tj['whereUsed'].split()) > 20: fail(f'{tp}: "Where this is used" over 20 words')
    teaching[tp] = tj
    for i in tj['subskills']:
        if i not in rows or rows[i]['topic'] != tp: fail(f'teaching/{fn}: {i} is not a sub-skill of {tp}')
    for i in [x for x in rows if rows[x]['topic'] == tp]:
        e = tj['subskills'].get(i)
        if not e:
            if scope == 'full': fail(f'{i}: no teaching text in teaching/{fn}')
            continue
        if scope == 'probe': probe_ids.append(i)
        check_sub(i, e)

# ---------------------------------------------------------------- 12 marking flags from section 5
sec5 = re.search(r'## 5\. Conventions and marking rulings(.*?)\n## 6\.', t, re.S).group(1)
def ids_in_row(label):
    m = re.search(r'^\| \*\*' + re.escape(label) + r'\*\* \|(.*)$', sec5, re.M)
    return m.group(1) if m else ''
rounding_skill = [x for x in re.findall(IDRE, ids_in_row('Extra decimal places'))]
range_row = ids_in_row('Out-of-range angles')
range_skill = sorted({i for tp in re.findall(r'\b([A-F]\d+)\b(?!\.)', range_row.split('Exception')[1].split(')')[0]) for i in rows if rows[i]['topic'] == tp}
                     | set(re.findall(IDRE, range_row)))
if not rounding_skill or not range_skill: fail('could not read the marking-flag sub-skills from section 5')

# ---------------------------------------------------------------- totals
by = defaultdict(lambda: defaultdict(int)); fpb = defaultdict(int)
for i, r in rows.items(): by[r['topic'][0]][r['topic']] += 1
for f, r in fps.items(): fpb[r['topic'][0]] += 1
tot = ['| Strand | Topics | Sub-skills | Full problems | Sub-skills in each topic |', '|---|---|---|---|---|']
for s in 'ABCDEF':
    tps = [tp for tp in topics if tp[0] == s]
    tot.append(f'| {strand_names[s]} | {len(tps)} | {sum(by[s].values())} | {fpb[s]} | ' + ', '.join(f'{tp} {by[s][tp]}' for tp in tps) + ' |')
tot.append(f'| **Total** | **{len(topics)}** | **{len(rows)}** | **{len(fps)}** | |')
tot.append('')
nform = sum(1 for v in mistakes.values() for m in v if m['kind'] == 'form')
ntag = sum(1 for v in mistakes.values() for m in v if m['levels'] != [1, 2, 3, 4])
nroute = sum(1 for v in mistakes.values() for m in v if m['routeTo'])
npart = sum(1 for v in mistakes.values() for m in v if m['part'])
full_t = sorted(tp for tp in teaching if teaching[tp].get('scope', 'full') == 'full')
tot.append(f'Answer cells: {len(rows)} parsed by the grammar, {grammar_fail} failures; {shape["one type"]} have one type, {shape["typeByLevel"]} use `typeByLevel`, {shape["parts"]} use `parts`. '
           f'Common mistakes: {nm} ({nform} form mistakes, {ntag} tagged with levels, {nroute} routed, {npart} tied to a part). Level gates: {sum(1 for g in gates.values() if g)} sub-skills. '
           f'Full-problem steps: {sum(len(v) for v in steps.values())}, {nstepspec} with their own answer cell. '
           f'Teaching text written: {sum(1 for i in rows if rows[i]["topic"] in full_t)} sub-skills ({", ".join(full_t)}); probe drafts: {len(probe_ids)}.')
print('\n'.join(tot)); print()
print('Sub-skills using each type (anywhere in the cell):', ', '.join(f'{k} {v}' for k, v in sorted(typecount.items(), key=lambda x: -x[1])))
if fails:
    print('FAILURES:'); print('\n'.join(fails))
else:
    print('ALL CHECKS PASS')
if len(sys.argv) > 2:
    def tsub(i):
        tp = rows[i]['topic']
        return teaching[tp]['subskills'].get(i) if tp in teaching else None
    def tmsg(i, n):
        e = tsub(i); return e['messages'][n] if e and n < len(e.get('messages', [])) else None
    js = dict(
        source=os.path.basename(path),
        studyOrder=order,
        markingFlags=dict(roundingIsSkill=rounding_skill, rangeIsSkill=range_skill),
        topics=[dict(id=tp, name=names[tp], dependsOn=prereq[tp], calc=calc.get(tp), placement=place[tp], storyTemplates=alloc.get(tp, 0),
                     mixGroup=mixgroups.get(tp), whereUsed=teaching.get(tp, {}).get('whereUsed'),
                     teachingScope=teaching[tp].get('scope', 'full') if tp in teaching else None) for tp in topics],
        subskills=[dict(id=i, topic=r['topic'], name=r['name'], answer=r['answer'], answerSpec=specs.get(i),
                        mistakes=[dict(m, message=tmsg(i, n)) for n, m in enumerate(mistakes[i])],
                        uses=uses[i], figure=figure.get(i), notes=r['notes'],
                        shared='[shared]' in r['notes'] or bool(re.search(r'\[shared\]', next((l for l in lines if l.startswith('### ' + r['topic'] + ' ')), ''))),
                        ee='[EE]' in r['notes'],
                        gates=[dict(fromLevel=l, needs=ts) for l, ts in gates[i]],
                        levelTable=a3_levels.get(i),
                        teaching=({k: v for k, v in tsub(i).items() if k != 'messages'} if tsub(i) else None))
                   for i, r in rows.items()],
        fullProblems=[dict(id=f, topic=r['topic'], question=r['question'], text=r['text'], steps=steps[f], answer=r['answer'], levels=fp_levels.get(f)) for f, r in fps.items()])
    json.dump(js, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
open('/tmp/totals.md', 'w').write('\n'.join(tot))
# Review-bundle coverage (v5.1): sub-skills that appear as a step in at least one full problem or review bundle
_covered = {st['subskill'] for f in fps for st in steps.get(f, [])}
print(f"Review coverage: {len(_covered & set(rows))} of {len(rows)} sub-skills appear as a step in a full problem or review bundle "
      f"(target 100% once bundles are written; reported only for now)")
sys.exit(1 if fails else 0)
