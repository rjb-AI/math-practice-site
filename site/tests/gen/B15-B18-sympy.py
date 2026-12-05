"""Independent recomputation of B15–B18 answers from the stress output (out/<T>.jsonl), with SymPy.
Usage: python3 -I tests/gen/B15-B18-sympy.py   (run node tools/stress.mjs B15 B16 B17 B18 first)
Works only from each problem's inputs and the data/specs/<T>.md definitions, never the generator code."""
import json, sys, re
from fractions import Fraction as Q
from decimal import Decimal, ROUND_HALF_UP, getcontext
import sympy as sp
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application, convert_xor
TR = standard_transformations + (implicit_multiplication_application, convert_xor)

getcontext().prec = 60
x, y, s_ = sp.symbols('x y s')
OUT = __file__.rsplit('/tests/', 1)[0] + '/out/'

def F(v): return sp.Rational(str(v))
def key(r):
    r = sp.Rational(r); return str(r.p) if r.q == 1 else f'{r.p}/{r.q}'
def mj(s):  # math.js text → sympy
    return sp.sympify(str(s).replace('^', '**'), locals={'x': x, 'y': y})
def sf3(v):
    d = Decimal(str(sp.N(v, 50)))
    if d == 0: return '0'
    e = d.adjusted(); qv = Decimal(1).scaleb(e - 2)
    r = d.quantize(qv, rounding=ROUND_HALF_UP)
    if r.adjusted() > e: r = d.quantize(Decimal(1).scaleb(e - 1), rounding=ROUND_HALF_UP)
    out = format(r, 'f')
    return out
def std(e):
    f = e['f']
    if f == 'std': return F(e['a']), F(e['b']), F(e['c'])
    if f == 'y': return -F(e['m']), 1, F(e['k'])
    if f == 'x': return 1, -F(e['m']), F(e['k'])
    if f == 'ry': return -F(e['m']), F(e['a']), F(e['k'])
    return F(e['a']), -F(e['m']), F(e['k'])
def solve2(E1, E2):
    a1, b1, c1 = E1; a2, b2, c2 = E2; d = a1 * b2 - a2 * b1
    return [(c1 * b2 - c2 * b1) / d, (a1 * c2 - a2 * c1) / d]
def poly(terms):
    return sum(F(c) * x**ex * y**ey for c, ex, ey in terms)
def lin(a, b, two=False): return a * x + b * (y if two else 1)
def surd(n0, c, d, den=1): return (F(n0) + F(c) * sp.sqrt(d)) / F(den)
def tmpl(boxes, pattern):  # fill an expr template → sympy
    t = pattern.replace('−', '-').replace('²', '**2').replace('√', 'sqrt')
    for b in boxes: t = t.replace('_', '(' + (b if b != '' else '0') + ')', 1)
    return parse_expr(t, local_dict={'x': x, 'y': y}, transformations=TR)

def roots_quad(a, b, c):
    return sorted(set(sp.solve(a * x**2 + b * x + c, x)), key=lambda r: float(r))

def expect(sub, L, inp, val, steps):
    t = inp
    if sub in ('B15.substitution', 'B15.elimination'):
        X, Y = solve2(std(t['eqs'][0]), std(t['eqs'][1])); return [key(X), key(Y)]
    if sub == 'B15.graphical': return [str(t['X']), str(t['Y'])]
    if sub == 'B15.special':
        A, B = std(t['eqs'][0]), std(t['eqs'][1]); det = A[0] * B[1] - B[0] * A[1]
        if det != 0: return 'one solution'
        k = B[0] / A[0] if A[0] != 0 else B[1] / A[1]
        return 'infinitely many solutions' if B[2] == k * A[2] else 'no solution'
    if sub == 'B15.form':
        X, Y = solve2((F(t['a']), F(t['b']), F(t['P'])), (F(t['c']), F(t['d']), F(t['Q']))); return [key(X), key(Y)]
    if sub == 'B15.three-unknowns':
        M = sp.Matrix([r[:3] for r in t['eqs']]); v = sp.Matrix([r[3] for r in t['eqs']])
        return [key(z) for z in M.LUsolve(v)]
    if sub == 'B15.fp-loops':
        X, Y = solve2(tuple(map(F, t['e'][0])), tuple(map(F, t['e'][1]))); return [key(X), key(Y)]
    if sub == 'B16.add-sub':
        P, R = poly(t['p']), poly(t['q']); return sp.expand(P + R if t['op'] == '+' else P - R)
    if sub == 'B16.double-brackets':
        a, b, c, d = t['f']; return sp.expand(lin(a, b, t['two']) * lin(c, d, t['two']))
    if sub == 'B16.special-products':
        u = y if t['two'] else 1; p, q = t['a'] * x, t['b'] * u
        return sp.expand({'sq+': (p + q)**2, 'sq-': (p - q)**2, 'diff': (p + q) * (p - q)}[t['kind']])
    if sub == 'B16.triple-brackets':
        return sp.expand(sp.prod([a * x + b for a, b in t['f']]))
    if sub == 'B16.long-division':
        N = sum(c * x**(len(t['num']) - 1 - i) for i, c in enumerate(t['num'])); D = sum(c * x**(len(t['den']) - 1 - i) for i, c in enumerate(t['den']))
        q, r = sp.div(N, D, x); qd = len(t['num']) - len(t['den']); rd = len(t['den']) - 2
        qc = [sp.Poly(q, x).coeff_monomial(x**k) for k in range(qd, -1, -1)]
        rc = [sp.Poly(r, x).coeff_monomial(x**k) if r != 0 else 0 for k in range(rd, -1, -1)]
        return {'boxes': [key(c) for c in qc + rc]}
    if sub == 'B16.fp-expand':
        a, b, c, d = t['f']; p, e = t['g']
        S = (p * x + e)**2 if t['kind'] == 'sq' else (p * x + abs(e)) * (p * x - abs(e))
        return sp.expand((a * x + b) * (c * x + d) - S)
    # B17: return the expanded expression the answer must equal
    if sub == 'B17.quad-a1':
        u = y if t['two'] else 1; return sp.expand((x + t['p'] * u) * (x + t['q'] * u))
    if sub == 'B17.quad-a':
        u = y if t['two'] else 1; return sp.expand((t['a'] * x + t['b'] * u) * (t['c'] * x + t['d'] * u))
    if sub == 'B17.dots':
        u = y if t['two'] else 1; return sp.expand(t['a']**2 * x**2 - t['b']**2 * u**2)
    if sub == 'B17.perfect-square':
        u = y if t['two'] else 1; return sp.expand((t['a'] * x + t['b'] * u)**2)
    if sub == 'B17.cubes':
        u = y if t['two'] else 1; return sp.expand(t['a']**3 * x**3 + t['b']**3 * u**3)
    if sub == 'B17.grouping':
        U, V = (x, y) if t['kind'] == 'xy' else (x**2, x); return sp.expand((t['a'] * U + t['b']) * (t['c'] * V + t['d']))
    if sub == 'B17.fully':
        return sp.expand(t['k'] * x**t['xp'] * y**t['yp'] * sp.prod([poly(f) for f in t['fs']]))
    if sub == 'B17.fp-fully':
        h = t['k'] * (y if t['v'] == 'y' else x); return sp.expand(h * (t['a']**2 * x**2 - t['b']**2))
    # B18
    if sub == 'B18.factor-solve':
        if t['form'] == 'std': a, b, c = t['q']
        elif t['form'] == 'rearr': a, b, c = [l - r for l, r in zip(t['l'], t['r'])]
        else:
            E = sp.expand((t['u'][0] * x + t['u'][1]) * (t['v'][0] * x + t['v'][1]) - t['r'][0] * x - t['r'][1]); P = sp.Poly(E, x)
            a, b, c = [P.coeff_monomial(x**k) for k in (2, 1, 0)]
        return sorted({key(r) for r in roots_quad(a, b, c)})
    if sub == 'B18.sqrt-method':
        S = sp.Rational(t['r'] - t['q'], t['k']); m, p = t['m'], t['p']
        if L <= 2: return sorted({key((-p + sp.sqrt(S)) / m), key((-p - sp.sqrt(S)) / m)})
        return sorted([str(sp.nsimplify(-p + sp.sqrt(S))), str(sp.nsimplify(-p - sp.sqrt(S)))])
    if sub == 'B18.complete-square':
        a, b, c = map(F, (t['a'], t['b'], t['c'])); return {'boxes': [key(a), key(b / (2 * a)), key(c - b**2 / (4 * a))]}
    if sub == 'B18.formula':
        a, b, c = t['a'], t['b'], t['c']; rs = [(-b + sp.sqrt(b * b - 4 * a * c)) / (2 * a), (-b - sp.sqrt(b * b - 4 * a * c)) / (2 * a)]
        if L <= 3: return sorted(sf3(r) for r in rs)
        return sorted(str(sp.nsimplify(r)) for r in rs)
    if sub == 'B18.discriminant':
        D = t['b']**2 - 4 * t['a'] * t['c']; return {'a': str(D), 'b': '2 real roots' if D > 0 else '1 repeated root' if D == 0 else 'no real roots'}
    if sub == 'B18.turning-point':
        if t['kind'] == 'ball': a, b, c = -5, t['u'], t['h0']
        elif t['kind'] == 'fact': a, b, c = t['a'], -t['a'] * (t['r1'] + t['r2']), t['a'] * t['r1'] * t['r2']
        else: a, b, c = t['a'], t['b'], t['c']
        xv = sp.Rational(-b, 2 * a); return [key(xv), key(a * xv**2 + b * xv + c)]
    if sub == 'B18.sketch':
        if t['form'] == 'vertex': f = t['a'] * (x - t['p'])**2 + t['q']
        elif t['form'] == 'std': f = t['a'] * x**2 + t['b'] * x + t['c']
        else: f = t['a'] * (x - t['r1']) * (x - t['r2'])
        xv = sp.solve(sp.diff(f, x), x)[0]
        return {'a': [key(xv), key(f.subs(x, xv))], 'b': [str(t['x0']), key(f.subs(x, t['x0']))]}
    if sub == 'B18.form-solve':
        k = t['kind']
        E = {'rect': x * (x + t.get('k', 0)) - t.get('A', 0), 'rect2': (t.get('m', 0) * x + t.get('p', 0)) * (x + t.get('q', 0)) - t.get('A', 0),
             'ball': t.get('h0', 0) + t.get('u', 0) * x - 5 * x**2, 'path': (t.get('L', 0) + 2 * x) * (t.get('W', 0) + 2 * x) - t.get('T', 0)}[k]
        pos = [r for r in sp.solve(E, x) if r.is_real and r > 0]; return sf3(pos[0]) if len(pos) == 1 else 'AMBIGUOUS'
    if sub == 'B18.fp-complete-square':
        a, p, S = t['a'], t['p'], t['S']
        rs = sp.solve(a * x**2 - 2 * a * p * x + a * (p * p - S), x)
        if sp.sqrt(S).is_rational: return sorted({key(r) for r in rs})
        return sorted(str(sp.nsimplify(r)) for r in rs)
    raise KeyError(sub)

PAT = {'B17.quad-a1': '(x + _)(x + _)', 'B17.quad-a': '(_x + _)(_x + _)', 'B17.dots': '(_x + _)(_x − _)', 'B17.perfect-square': '(_x + _)²',
       'B17.cubes': '(_x + _)(_x² + _x + _)', 'B17.grouping': '(_ + _)(_ + _)'}
def norm_val(sub, L, v, inp):
    """Turn the generator's value into something comparable with expect()."""
    if sub in ('B16.add-sub', 'B16.double-brackets', 'B16.special-products', 'B16.triple-brackets', 'B16.fp-expand'):
        return sp.expand(mj(v))
    if sub in PAT: return sp.expand(tmpl(v['boxes'], PAT[sub]))
    if sub in ('B17.fully',): return sp.expand(mj(v))
    if sub == 'B17.fp-fully': return sp.expand(mj(v))
    if sub == 'B18.factor-solve': return sorted(v)
    if sub in ('B18.sqrt-method', 'B18.fp-complete-square') and isinstance(v[0], dict):
        return sorted(str(sp.nsimplify(surd(b['boxes'][0], b['boxes'][1], int(b['boxes'][2])))) for b in v)
    if sub in ('B18.sqrt-method', 'B18.fp-complete-square'): return sorted(v)
    if sub == 'B18.formula':
        if L <= 3: return sorted(v)
        return sorted(str(sp.nsimplify(surd(b['boxes'][0], b['boxes'][1], int(b['boxes'][2]), b['boxes'][3]))) for b in v)
    return v

def form_ok(sub, L, v, inp):
    """Shape checks the answer's form must meet (factorised forms, simplest surds)."""
    if sub in ('B17.fully', 'B17.fp-fully'):
        e = mj(v); _, fl = sp.factor_list(sp.expand(e))
        want = sum(m for f, m in fl if sp.Poly(f, *f.free_symbols).total_degree() > 0)
        have = sum(m for f, m in sp.factor_list(e)[1] if sp.Poly(f, *f.free_symbols).total_degree() > 0)
        return want == have
    if sub == 'B18.formula' and L == 4:
        for b in v:
            n0, c, d, den = map(int, b['boxes'])
            if den < 2 or sp.gcd(sp.gcd(n0, c), den) != 1: return False
    if sub in ('B18.sqrt-method',) and L >= 3:
        for b in v:
            d = int(b['boxes'][2])
            if d < 2 or any(d % (k * k) == 0 for k in range(2, d + 1) if k * k <= d): return False
    return True

bad = total = 0
for T in ['B15', 'B16', 'B17', 'B18']:
    for line in open(OUT + T + '.jsonl'):
        r = json.loads(line); sub = r['sub']; L = r['level']; total += 1
        try:
            want = expect(sub, L, r['inputs'], r['value'], r.get('steps'))
            got = norm_val(sub, L, r['value'], r['inputs'])
            ok = (sp.simplify(want - got) == 0) if isinstance(want, sp.Basic) else (want == got)
            ok = ok and form_ok(sub, L, r['value'], r['inputs'])
        except Exception as e:
            ok = False; want = f'ERROR {e!r}'; got = r['value']
        if not ok:
            bad += 1
            if bad <= 25: print('DISAGREE', r['id'], json.dumps(r['inputs']), 'want', want, 'got', got)
print(f'{total} problems checked; {bad} disagreements')
sys.exit(1 if bad else 0)
