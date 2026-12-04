"""SymPy oracle for the A3 dry run: recomputes every answer and every mistake value (and which mistakes apply)
from the stored inputs only, following the A3 table in Topic Map v5. Usage: python3 a3_oracle.py out/a3.jsonl ../skills.json"""
import json, sys
from functools import reduce
from math import gcd, floor
from sympy import Rational as R, ilcm, floor as sfloor

SK = {s['id']: s for s in json.load(open(sys.argv[2]))['subskills']}


def q(s):
    s = str(s).strip(); neg = s.startswith('-'); s = s.lstrip('-')
    if ' ' in s:
        w, f = s.split(' '); a, b = f.split('/'); v = int(w) + R(int(a), int(b))
    elif '/' in s:
        a, b = s.split('/'); v = R(int(a), int(b))
    else:
        v = R(int(s))
    return -v if neg else v


def pt(s):  # sign, whole, top, bottom as written
    neg = s.startswith('-'); t = s.lstrip('-')
    if ' ' in t:
        w, f = t.split(' '); a, b = f.split('/'); return neg, int(w), int(a), int(b), 'mixed'
    if '/' in t:
        a, b = t.split('/'); return neg, 0, int(a), int(b), 'frac'
    return neg, int(t), 0, 1, 'whole'


def k(v):  # same canonical key as fraction.js toFraction()
    v = R(v); return str(v.p) if v.q == 1 else f'{v.p}/{v.q}'


def op(x, o, y): return x + y if o == '+' else x - y if o == '-' else x * y if o == '*' else x / y
def lr(vals, ops): return reduce(lambda a, iv: op(a, ops[iv[0]], iv[1]), enumerate(vals[1:]), vals[0])
def lcm_all(xs): return reduce(lambda a, b: ilcm(a, b), xs, 1)
def comb(xs, ops): return lr([R(x) for x in xs], ops)


def solve(sid, L, i):
    m = {}
    if sid == 'A3.equivalent':
        g = q(i['chain'][0]); gt, gb = map(int, i['chain'][0].split('/')); bl, m0, m1 = [], [], []
        for it in i['chain'][1:]:
            x, y = it.split('/')
            if x == '_':
                bl.append(int(y) * g); m0.append(gt + int(y) - gb); m1.append(gt)
            else:
                bl.append(int(x) / g); m0.append(gb + int(x) - gt); m1.append(gb)
        j = lambda xs: ','.join(k(x) for x in xs)
        right = j(bl)
        if all(x > 0 for x in m0): m[0] = j(m0)
        m[1] = j(m1)
    elif sid == 'A3.simplify':
        neg, _, a, b, _ = pt(i['f']); h = gcd(a, b); right = k(q(i['f'])); m[1] = k((-1 if neg else 1) * R(a // h, b))
    elif sid == 'A3.improper-to-mixed':
        neg, _, a, b, _ = pt(i['f']); w, r = divmod(a, b); s = -1 if neg else 1; right = k(q(i['f']))
        if w < b: m[0] = k(s * (r + R(w, b)))
        m[1] = k(s * (w + R(r, a)))
    elif sid == 'A3.mixed-to-improper':
        neg, w, n, d, _ = pt(i['x']); s = -1 if neg else 1; right = k(q(i['x']))
        m[0] = k(s * R(w + n, d)); m[1] = k(s * w)
        if neg: m[2] = k(-w + R(n, d))
    elif sid == 'A3.reciprocal':
        neg, w, n, d, kind = pt(i['x']); s = -1 if neg else 1; right = k(1 / q(i['x']))
        if kind == 'mixed' and L >= 3: m[0] = k(s * (w + R(d, n)))
        m[1] = k(-q(i['x']))
    elif sid == 'A3.common-denom':
        bs = [int(f.split('/')[1]) for f in i['fractions']]; right = k(lcm_all(bs))
        m[0] = k(reduce(lambda a, b: a * b, bs)); m[1] = k(reduce(gcd, bs))
    elif sid == 'A3.compare':
        c = lambda x, y: '<' if x < y else '>' if x > y else '='
        x, y = q(i['f1']), q(i['f2']); p1, p2 = pt(i['f1']), pt(i['f2']); right = c(x, y)
        if L <= 3:
            if p1[3] != p2[3]: m[0] = '>' if p1[3] > p2[3] else '<'
            m[1] = c(p1[2], p2[2])
        else:
            m[2] = c(abs(x), abs(y))
    elif sid == 'A3.order':
        fs = i['fractions']; v = [q(f) for f in fs]; ps = [pt(f) for f in fs]; ix = list(range(len(fs)))
        j = lambda order: '|'.join(k(v[t]) for t in order)
        asc = sorted(ix, key=lambda t: v[t]); right = j(asc)
        if L in (2, 3):
            if len({p[3] for p in ps}) == len(fs): m[0] = j(sorted(ix, key=lambda t: ps[t][3]))
            if len({p[2] for p in ps}) == len(fs): m[1] = j(sorted(ix, key=lambda t: ps[t][2]))
        m[2] = j(asc[::-1])
    elif sid == 'A3.add-like':
        b = int(i['terms'][0].split('/')[1]); tops = [int(t.split('/')[0]) for t in i['terms']]
        s = comb(tops, i['ops']); right = k(R(s, b))
        if all(o == '+' for o in i['ops']): m[0] = k(R(s, b * len(tops)))
        if L == 4:
            run, hit = tops[0], False
            for o, t in zip(i['ops'], tops[1:]):
                run = run + t if o == '+' else run - t
                if run < 0: run, hit = -run, True
            if hit: m[1] = k(R(run, b))
        if L >= 2 and '-' in i['ops']: m[2] = k(R(sum(tops), b))
    elif sid == 'A3.add-unlike':
        vs = [q(t) for t in i['terms']]; right = k(lr(vs, i['ops'])); Lc = lcm_all([x.q for x in vs])
        tops = comb([x.p for x in vs], i['ops']); bots = comb([x.q for x in vs], i['ops'])
        if bots > 0: m[0] = k(R(tops, bots))
        m[1] = k(R(tops, Lc))
    elif sid == 'A3.add-mixed':
        ps = [pt(t) for t in i['terms']]; F = lr([R(p[2], p[3]) for p in ps], i['ops']); W = lr([R(p[1]) for p in ps], i['ops'])
        right = k(W + F)
        if L >= 2 and F >= 1: m[0] = k(W + F - sfloor(F))
        if L >= 2 and -1 < F < 0 and W >= 1: m[1] = k(W + abs(F))
        if all(o == '+' for o in i['ops']): m[2] = k(W + R(sum(p[2] for p in ps), sum(p[3] for p in ps)))
    elif sid == 'A3.multiply':
        vs = [q(t) for t in i['terms']]; ps = [pt(t) for t in i['terms']]; right = k(reduce(lambda a, b: a * b, vs))
        wi = [t for t, p in enumerate(ps) if p[4] == 'whole']; mixed = any(p[4] == 'mixed' for p in ps)
        if L >= 2 and wi:
            m[0] = k(reduce(lambda a, b: a * b, [v for t, v in enumerate(vs) if t != wi[0]], R(1)) * (-1 if vs[wi[0]] < 0 else 1))
        if L >= 2 and mixed and not wi:
            sg = reduce(lambda a, v: a * (-1 if v < 0 else 1), vs, 1)
            pw = reduce(lambda a, p: a * p[1], [p for p in ps if p[4] == 'mixed'], 1)
            pf = reduce(lambda a, p: a * R(p[2], p[3]), ps, R(1))
            m[1] = k(sg * (pw + pf))
        if not mixed and not wi and len({v.q for v in vs}) == 1:
            m[2] = k(R(reduce(lambda a, v: a * v.p, vs, 1), vs[0].q))
    elif sid == 'A3.divide':
        vs = [q(t) for t in i['terms']]; right = k(lr(vs, i['ops'])); rest = (lambda x: x * vs[2]) if len(vs) == 3 else (lambda x: x)
        m[0] = k(rest(1 / vs[0] * vs[1])); m[1] = k(rest(vs[0] * vs[1])); m[2] = k(rest(1 / vs[0] / vs[1]))
    elif sid == 'A3.of-amount':
        n, d = map(int, i['frac'].split('/')); a = R(i['amount'])
        if i['reverse']:
            right = k(a * R(d, n)); m[2] = k(a * R(n, d))
        else:
            right = k(a * R(n, d)); m[0] = k(a / n * d)
            if L >= 2: m[1] = k(a / d)
    elif sid == 'A3.express-as-fraction':
        p = int(i['part'].split(' ')[0]); w = int(i['whole'].split(' ')[0])
        kf = int(i['fact'].split(' = ')[1].split(' ')[0]) if i['fact'] else 1; right = k(R(p, w * kf))
        if i['fact']: m[0] = k(R(p, w))
        m[1] = k(R(w * kf, p))
    else:
        raise KeyError(sid)
    tags = SK[sid]['mistakes']
    m = {n: v for n, v in m.items() if L in tags[n]['levels'] and tags[n]['kind'] == 'value'}
    return right, m


n = bad = 0; per = {}
for line in open(sys.argv[1]):
    p = json.loads(line); n += 1
    right, m = solve(p['id'], p['level'], p['inputs'])
    got = {x['index']: x['key'] for x in p['mistakes']}
    ok = right == p['right'] and got == m
    per.setdefault(p['id'], [0, 0]); per[p['id']][0] += 1
    if not ok:
        bad += 1; per[p['id']][1] += 1
        if bad <= 10: print('DISAGREE', p['id'], p['level'], p['inputs'], 'gen', p['right'], got, 'oracle', right, m)
nm = sum(1 for line in open(sys.argv[1]) for _ in json.loads(line)['mistakes'])
print(f'oracle: {n} problems, {nm} mistake values; disagreements: {bad}')
for s, (a, b) in per.items():
    if b: print(f'  {s}: {b} of {a}')
