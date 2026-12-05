"""Independent SymPy recomputation for B11-B14 (generator self-check; the real oracle lives in oracle/).
Reads out/<Topic>.jsonl written by `node tools/stress.mjs B11 B12 B13 B14`, recomputes every answer from `inputs`
following data/specs/<Topic>.md, and prints disagreements.  Usage: python3 -I tests/gen/B11-B14-oracle.py [B11 ...]
"""
import json, re, sys, math
from pathlib import Path
from sympy import Rational as Q, Symbol, sqrt, simplify, expand, sympify, pi, floor, ceiling, solve, Eq, nsimplify, Integer
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application

SITE = Path(__file__).resolve().parents[2]
LET = {c: Symbol(c, positive=True) for c in 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'}
def P(s):
    s = str(s).replace('^', '**').replace('√', 'sqrt').replace('÷', '/').replace('π', 'pi').replace('−', '-')
    loc = dict(LET); loc['sqrt'] = sqrt; loc['pi'] = pi
    return parse_expr(s, local_dict=loc, transformations=standard_transformations + (implicit_multiplication_application,))
def R(s): return Q(str(s))
def same_expr(a, b): return simplify(P(a) - P(b)) == 0
def poly(terms):  # [{c, m}] -> sympy
    tot = 0
    for t in terms:
        mono = 1
        if t['m']:
            for f in t['m'].split('*'):
                l, _, p = f.partition('^'); mono *= LET[l] ** (int(p) if p else 1)
        tot += R(t['c']) * mono
    return tot
def dec(v):  # exact decimal text of a rational
    v = Q(v)
    if v.q == 1: return str(v.p)
    d = v.q; k = 0
    while d % 2 == 0: d //= 2
    while d % 5 == 0: d //= 5
    assert d == 1, v
    k = 0
    while (10 ** k) % v.q: k += 1
    n = v * 10 ** k; s = str(abs(int(n))).rjust(k + 1, '0'); s = s[:-k] + '.' + s[-k:]
    s = s.rstrip('0').rstrip('.')
    return ('-' if v < 0 else '') + s
def frac(v): v = Q(v); return str(v.p) if v.q == 1 else f'{v.p}/{v.q}'
def interval_of(op, k):
    k = frac(k)
    return {'<': f'(-inf, {k})', '<=': f'(-inf, {k}]', '>': f'({k}, inf)', '>=': f'[{k}, inf)'}[op]
FLIP = {'<': '>', '<=': '>=', '>': '<', '>=': '<='}
def round_sf(v, sf):
    v = Q(v)
    if v == 0: return '0'
    e = int(math.floor(math.log10(abs(float(v)))))
    # exact correction of e
    while abs(v) >= Q(10) ** (e + 1): e += 1
    while abs(v) < Q(10) ** e: e -= 1
    dp = sf - 1 - e
    scaled = abs(v) * Q(10) ** dp
    n = int(floor(scaled)); n += 1 if scaled - n >= Q(1, 2) else 0
    if len(str(n)) > sf:  # carried into a new digit: one fewer decimal place
        dp -= 1; scaled = abs(v) * Q(10) ** dp; n = int(floor(scaled)); n += 1 if scaled - n >= Q(1, 2) else 0
    if dp > 0: s = str(n).rjust(dp + 1, '0'); s = s[:-dp] + '.' + s[-dp:]
    else: s = str(n * 10 ** (-dp))
    return ('-' if v < 0 else '') + s

# ------------------------------------------------------------------ B11
def b11(sub, L, x, val):
    if sub == 'B11.notation':
        k, a, b, c = x['kind'], x.get('a'), x.get('b'), x.get('c')
        right = {'coef': lambda: c * a, 'sq': lambda: a * a, 'power': lambda: c * a * a, 'negsq': lambda: -a * a, 'mix': lambda: a * b * b, 'sqsum': lambda: (a + b) ** 2,
                 'means': lambda: f"{x['v']}^{{{a}}}", 'means2': lambda: f"{c}{x['v']}{x['w']}"}[k]()
        return f'\\({right}\\)'
    if sub == 'B11.write-expr':
        p = x['p']; v, w, k, m = p.get('v'), p.get('w'), p.get('k'), p.get('m')
        S = lambda t: LET[t]
        e = {'plus': lambda: S(v) + k, 'less': lambda: S(v) - k, 'times': lambda: k * S(v), 'div': lambda: S(v) / k, 'subfrom': lambda: k - S(v),
             'kSum': lambda: k * (S(v) + m), 'timesLess': lambda: m * S(v) - k, 'prodMinus': lambda: S(v) * S(w) - k, 'diffTimes': lambda: k * (S(v) - S(w)),
             'lots': lambda: k * S(v) + m * S(w), 'sqPlus': lambda: S(v) ** 2 + k, 'sumOver': lambda: (S(v) + k) / m, 'sqSum': lambda: (S(v) + S(w)) ** 2,
             'cubeLess': lambda: S(v) ** 3 - k, 'fracLess': lambda: S(v) / m - k, 'taxi': lambda: k + m * S(v), 'tickets': lambda: k * S(v) + m * S(w),
             'rect': lambda: 2 * (S(v) + k) + 2 * S(v), 'reel': lambda: k - S(v) * S(w)}[x['t']]()
        return ('expr', e)
    if sub == 'B11.collect':
        if x.get('ctx') == 'tri': return ('expr', sum(poly(s) for s in x['sides']))
        if x.get('ctx') == 'rect': return ('expr', 2 * poly(x['sides'][0]) + 2 * poly(x['sides'][1]))
        return ('expr', poly(x['terms']))
    if sub == 'B11.substitute':
        g = {k: R(v) for k, v in x['vals'].items()}; f = x['form']
        r = {'lin': lambda: x['a'] * g['v'] + x['b'], 'lin2': lambda: x['a'] * g['v'] + x['b'] * g['w'], 'kminus': lambda: x['k'] - x['a'] * g['v'],
             'sq': lambda: x['a'] * g['v'] ** 2 + x['b'] * g['v'] + x['c'], 'negsq': lambda: -g['v'] ** 2 + x['k'], 'frac': lambda: (g['v'] + g['w']) / x['k'],
             'v': lambda: g['u'] + g['a'] * g['t'], 's': lambda: g['u'] * g['t'] + Q(1, 2) * g['a'] * g['t'] ** 2, 'P': lambda: g['I'] ** 2 * g['R'],
             'F': lambda: Q(9, 5) * g['C'] + 32, 'E': lambda: Q(1, 2) * g['m'] * g['v'] ** 2}[f]()
        return frac(r) if L <= 2 else dec(r)
    if sub == 'B11.expand-single':
        return ('expr', sum(poly([p['k']]) * poly(p['in']) for p in x['parts']), 'expanded')
    if sub == 'B11.common-factor':
        g = poly([x['g']]); a, b = poly([x['in'][0]]), poly([x['in'][1]])
        return ('boxes-expr', [g, a, b])
    if sub == 'B11.show-that':
        k = x['kind']
        if k in ('mult', 'multMinus'): return [str(x['m'])]
        if k == 'consec': j = x['j']; return [str((j * (j - 1) // 2) // j)]
        if k == 'oddPair': return [str((x['m'] + 1) // 2)]
        if k == 'nsq': return [str(x['p'])]
        if k == 'nsqMinus': return ['1']
        if k == 'twoN': return [str(x['p']), '1']
        if k == 'sqdiff':
            n = LET['n']; e = expand((n + x['a']) ** 2 - (n + x['b']) ** 2); return [str(e.coeff(n)), str(e.subs(n, 0))]
        if k == 'oddsq': n = LET['n']; return [str(expand((2 * n + 1) ** 2 - (2 * n - 1) ** 2).coeff(n))]
        if k == 'oddsq1': return ['1']
    if sub == 'B11.fp-simplify-sub':
        v = Symbol('t'); e = x['a'] * (x['b'] * v + x['c']) - x['d'] * (x['e'] * v + x['f']); r = e.subs(v, R(x['x']))
        return frac(r) if L <= 2 else dec(r)

# ------------------------------------------------------------------ B12
def items_val(items):
    a = b = Q(0)
    for it in items:
        for t in it['in']:
            c = R(it['k']) * R(t['c']) / it['d']
            if t['m']: a += c
            else: b += c
    return a, b
def b12(sub, L, x, val):
    if sub == 'B12.one-step':
        a, b = R(x['a']), R(x['b'])
        return frac({'add': b - a, 'sub': b + a, 'mul': b / a, 'div': b * a}[x['form']])
    if sub in ('B12.two-step', 'B12.both-sides', 'B12.brackets', 'B12.fractions'):
        la, lb = items_val(x['l']); ra, rb = items_val(x['r'])
        return frac((rb - lb) / (la - ra))
    if sub == 'B12.form-solve':
        tot = {'line': 180, 'point': 360, 'tri': 180}.get(x['kind'])
        X = Symbol('X'); exprs = [p * X + q for p, q in x['e']]
        if x['kind'] == 'rect': s = solve(Eq(2 * (exprs[0] + exprs[1]), x['P']), X)[0]
        else: s = solve(Eq(sum(exprs), tot), X)[0]
        vals = [e.subs(X, s) for e in exprs]
        ask = x['ask']
        r = {'x': s, 'largest': max(vals), 'smallest': min(vals), 'length': vals[0], 'width': vals[1]}[ask]
        return dec(r)
    if sub == 'B12.rearrange':
        F = {'VIR-R': ('V', 'I*R', 'R'), 'VIR-I': ('V', 'I*R', 'I'), 'PVI-I': ('P', 'V*I', 'I'), 'Fma-a': ('F', 'm*a', 'a'), 'QIt-t': ('Q', 'I*t', 't'), 'abc-b': ('a', 'b + c', 'b'),
             'vuat-t': ('v', 'u + a*t', 't'), 'vuat-u': ('v', 'u + a*t', 'u'), 'ymxc-x': ('y', 'm*x + c', 'x'), 'VEIr-r': ('V', 'E - I*r', 'r'), 'P2l2w-w': ('P', '2*l + 2*w', 'w'),
             'Abh-h': ('A', 'b*h/2', 'h'), 'FC-C': ('F', '9*C/5 + 32', 'C'), 'P2lw-l': ('P', '2*(l + w)', 'l'), 'Atrap-h': ('A', '(a + b)*h/2', 'h'), 'suvt-t': ('s', '(u + v)*t/2', 't'),
             'PI2R-I': ('P', 'I**2*R', 'I'), 'PI2R-R': ('P', 'I**2*R', 'R'), 'Apir2-r': ('A', 'pi*r**2', 'r'), 'Emv2-v': ('E', 'm*v**2/2', 'v'), 'PV2R-V': ('P', 'V**2/R', 'V'), 'sat2-t': ('s', 'a*t**2/2', 't')}[x['id']]
        lhs, rhs, subj = F
        sols = solve(Eq(P(lhs), P(rhs)), LET[subj])
        return ('expr', sols[0])
    if sub == 'B12.fp-fractions':
        X = Symbol('X'); e = (x['p'] * X + x['a']) / Q(x['b']) + x['s'] * (x['p'] * X + x['c']) / Q(x['d'])
        return frac(solve(Eq(e, x['e']), X)[0])

# ------------------------------------------------------------------ B13
def lin_ineq(a, b, op, c, d):
    A = Q(a) - c; B = Q(d) - b; k = B / A
    return interval_of(op if A > 0 else FLIP[op], k)
def box(lo, op1, a, b, op2, hi):
    l, h = Q(lo - b, a), Q(hi - b, a)
    if a < 0: l, h, op1, op2 = h, l, op2, op1
    return l, op1, h, op2
def box_iv(l, op1, h, op2): return f"{'(' if op1 == '<' else '['}{frac(l)}, {frac(h)}{')' if op2 == '<' else ']'}"
def b13(sub, L, x, val):
    if sub in ('B13.solve', 'B13.flip'): return lin_ineq(x['a'], x['b'], x['op'], x['c'], x['d'])
    if sub == 'B13.double': return box_iv(*box(x['lo'], x['op1'], x['a'], x['b'], x['op2'], x['hi']))
    if sub == 'B13.notation':
        k = x['kind']
        if k == 'ray': return interval_of(x['op'], R(x['k']))
        if k == 'rev': return interval_of(FLIP[x['op']], R(x['k']))
        if k == 'words': return interval_of({'atLeast': '>=', 'atMost': '<=', 'more': '>', 'less': '<'}[x['w']], R(x['k']))
        return box_iv(R(x['lo']), x['op1'], R(x['hi']), x['op2'])
    if sub == 'B13.integers':
        l, op1, h, op2 = box(x['lo'], x['op1'], x['a'], x['b'], x['op2'], x['hi'])
        return sorted([str(n) for n in range(int(floor(l)) - 1, int(ceiling(h)) + 2) if (n > l if op1 == '<' else n >= l) and (n < h if op2 == '<' else n <= h)], key=int)
    if sub == 'B13.number-line':
        f = x['form']
        if f == 'ray': return interval_of(x['op'], x['k'])
        if f == 'solve': return lin_ineq(x['a'], x['b'], x['op'], 0, x['c'])
        if f == 'box': return box_iv(Q(x['lo']), x['op1'], Q(x['hi']), x['op2'])
        return box_iv(*box(x['lo'], x['op1'], x['a'], x['b'], x['op2'], x['hi']))
    if sub == 'B13.fp-list':
        k = Q(x['p'] + x['t'], x['q'] + x['s'])
        return [str(n) for n in range(1, 100) if (n <= k if x['op'] == '>=' else n < k)]

# ------------------------------------------------------------------ B14
def grad(A, B): return (R(B[1]) - R(A[1])) / (R(B[0]) - R(A[0]))
def b14(sub, L, x, val):
    if sub in ('B14.gradient-2pts', 'B14.gradient-graph'): return frac(grad(x['A'], x['B']))
    if sub == 'B14.rate': return round_sf(grad(x['A'], x['B']), 3)
    if sub == 'B14.m-and-c':
        f = x['form']
        if f in ('ymxc', 'ycmx'): m, c = R(x['m']), R(x['c'])
        elif f == 'ay': m, c = Q(x['b'], x['a']), Q(x['k'], x['a'])
        elif f == 'std': m, c = Q(-x['a'], x['b']), Q(x['k'], x['b'])
        elif f == 'zero': m, c = Q(-x['a'], x['b']), Q(-x['k'], x['b'])
        else: m = R(x['m']); c = x['p'][1] - m * x['p'][0]
        return {'boxes': [frac(m), frac(c)]}
    if sub == 'B14.point-gradient': m = R(x['m']); return {'boxes': [frac(m), frac(x['P'][1] - m * x['P'][0])]}
    if sub == 'B14.two-points': m = grad(x['A'], x['B']); return {'boxes': [frac(m), frac(R(x['A'][1]) - m * R(x['A'][0]))]}
    if sub == 'B14.intercepts':
        if x['form'] == 'ymxc': m, c = R(x['m']), R(x['c']); return [[frac(-c / m), '0'], ['0', frac(c)]]
        return [[frac(Q(x['k'], x['a'])), '0'], ['0', frac(Q(x['k'], x['b']))]]
    if sub == 'B14.parallel-perp':
        f = x['form']; m = R(x['m']) if f == 'ymxc' else Q(-x['a'], x['b']) if f == 'std' else grad(x['A'], x['B'])
        return frac(m if x['rel'] == 'parallel' else -1 / m)
    if sub == 'B14.plot-line':
        if x['form'] == 'ymxc':
            m = R(x['m']); return {'a': [frac(x['xs'][0]), frac(m * x['xs'][0] + x['c'])], 'b': [frac(x['xs'][1]), frac(m * x['xs'][1] + x['c'])]}
        return {'a': ['0', frac(Q(x['k'], x['b']))], 'b': [frac(Q(x['k'], x['a'])), '0']}
    if sub == 'B14.fp-perpendicular':
        m = R(x['m']) if x['form'] == 'ymxc' else Q(-x['a'], x['b']); mp = -1 / m
        return {'boxes': [frac(mp), frac(x['P'][1] - mp * x['P'][0])]}

FN = {'B11': b11, 'B12': b12, 'B13': b13, 'B14': b14}
def agree(want, got, sub):
    if isinstance(want, tuple):
        kind = want[0]
        if kind == 'expr': return simplify(P(got) - want[1]) == 0
        if kind == 'boxes-expr': return all(simplify(P(g) - w) == 0 for g, w in zip(got['boxes'], want[1]))
    if sub == 'B13.integers' or sub == 'B13.fp-list': return sorted(got, key=int) == sorted(want, key=int)
    if sub == 'B11.show-that': return got['boxes'] == want
    return want == got

topics = sys.argv[1:] or ['B11', 'B12', 'B13', 'B14']
total_bad = 0
for t in topics:
    n = bad = 0
    for line in open(SITE / 'out' / f'{t}.jsonl'):
        rec = json.loads(line); sub = rec['sub']; n += 1
        try:
            want = FN[t](sub, rec['level'], rec['inputs'], rec['value'])
            ok = agree(want, rec['value'], sub)
        except Exception as e:
            ok = False; want = f'ERROR {e!r}'
        if not ok:
            bad += 1
            if bad <= 8: print('DISAGREE', rec['id'], json.dumps(rec['inputs'])[:200], 'gen', rec['value'], 'oracle', want)
    print(f'{t}: {n} records, {bad} disagreements')
    total_bad += bad
print('ALL AGREE' if not total_bad else f'{total_bad} DISAGREEMENTS')
