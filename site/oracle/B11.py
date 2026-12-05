"""Oracle for B11 Expressions (Topic Map B11 + data/specs/B11.md)."""
from sympy import Symbol, expand, Integer, sympify
from common import R, num, Unclear
from alg import ExprV, TemplExprV, bracket_form, P, tex, fill_pattern, equal, Check, norm


def term(t):
    m = t['m']
    return num(t['c']) * (P(m) if m else Integer(1))


def terms(ts):
    return sum((term(t) for t in ts), Integer(0))


def L(x):
    return '\\(' + str(x) + '\\)'


# ---------------------------------------------------------------- notation
def notation(level, inp):
    k = inp['kind']
    v, w = inp.get('v'), inp.get('w')
    c, a, b = inp.get('c'), inp.get('a'), inp.get('b')
    if k == 'coef':
        return L(c * a)
    if k == 'sq':
        return L(a * a)
    if k == 'means':
        return L(f'{v}^{{{a}}}')
    if k == 'means2':
        return L(f'{c}{v}{w}')
    if k == 'power':
        return L(c * a * a)
    if k == 'negsq':
        return L(-a * a)
    if k == 'mix':
        return L(a * b * b)
    if k == 'sqsum':
        return L((a + b) ** 2)
    raise Unclear(f'kind {k}')


# ---------------------------------------------------------------- write-expr
WRITE = {
    'plus': 'v + k', 'less': 'v - k', 'times': 'k*v', 'div': 'v/k', 'subfrom': 'k - v',
    'kSum': 'k*(v + m)', 'timesLess': 'm*v - k', 'prodMinus': 'v*w - k', 'diffTimes': 'k*(v - w)',
    'lots': 'k*v + m*w', 'sqPlus': 'v^2 + k', 'sumOver': '(v + k)/m', 'sqSum': '(v + w)^2',
    'cubeLess': 'v^3 - k', 'fracLess': 'v/m - k', 'taxi': 'k + m*v', 'tickets': 'k*v + m*w',
    'rect': '4*v + 2*k', 'reel': 'k - v*w',
}


def write_expr(level, inp):
    t, p = inp['t'], inp['p']
    if t not in WRITE:
        raise Unclear(f'template {t}')
    V = Symbol('V_'), Symbol('W_'), Symbol('K_'), Symbol('M_')
    e = P(WRITE[t].replace('v', 'V_').replace('w', 'W_').replace('k', 'K_').replace('m', 'M_'))
    sub = {Symbol('V_'): Symbol(p['v'])}
    if 'w' in p:
        sub[Symbol('W_')] = Symbol(p['w'])
    if 'k' in p:
        sub[Symbol('K_')] = num(p['k'])
    if 'm' in p:
        sub[Symbol('M_')] = num(p['m'])
    e = e.xreplace(sub)
    if e.free_symbols & {Symbol('V_'), Symbol('W_'), Symbol('K_'), Symbol('M_')}:
        raise Unclear(f'missing field for {t}: {p}')
    return ExprV(e, 'any')


# ---------------------------------------------------------------- collect
def collect(level, inp):
    if 'terms' in inp:
        v = terms(inp['terms'])
    elif inp.get('ctx') == 'tri':
        v = sum(terms(s) for s in inp['sides'])
    elif inp.get('ctx') == 'rect':
        l, w = inp['sides']
        v = 2 * terms(l) + 2 * terms(w)
    else:
        raise Unclear('collect shape')
    return ExprV(expand(v), 'collected')


# ---------------------------------------------------------------- substitute
SUBS = {
    'lin': lambda g: g['a'] * g['v'] + g['b'],
    'lin2': lambda g: g['a'] * g['v'] + g['b'] * g['w'],
    'kminus': lambda g: g['k'] - g['a'] * g['v'],
    'sq': lambda g: g['a'] * g['v'] ** 2 + g['b'] * g['v'] + g['c'],
    'negsq': lambda g: -g['v'] ** 2 + g['k'],
    'frac': lambda g: (g['v'] + g['w']) / g['k'],
    'v': lambda g: g['u'] + g['a'] * g['t'],
    's': lambda g: g['u'] * g['t'] + R(1, 2) * g['a'] * g['t'] ** 2,
    'P': lambda g: g['I'] ** 2 * g['R'],
    'F': lambda g: R(18, 10) * g['C'] + 32,
    'E': lambda g: R(1, 2) * g['m'] * g['v'] ** 2,
}


def substitute(level, inp):
    f = inp['form']
    g = {}
    for k in ('a', 'b', 'c', 'k'):
        if inp.get(k) is not None:
            g[k] = num(inp[k])
    for k, val in inp['vals'].items():
        g[k] = num(val)  # vals override (formula forms use a, v, m as quantities)
    if f not in SUBS:
        raise Unclear(f'form {f}')
    try:
        return SUBS[f](g)
    except KeyError as e:
        raise Unclear(f'missing value {e} for form {f}: {inp}')


# ---------------------------------------------------------------- expand-single
def expand_single(level, inp):
    v = sum((term(p['k']) * terms(p['in']) for p in inp['parts']), Integer(0))
    return ExprV(expand(v), 'expanded')


# ---------------------------------------------------------------- common-factor
def common_factor(level, inp):
    g = term(inp['g'])
    i0, i1 = term(inp['in'][0]), term(inp['in'][1])
    v = expand(g * (i0 + i1))
    return TemplExprV(v, [tex(g), tex(i0), tex(i1)], '_(_ + _)',
                      form=lambda gb: bracket_form('_(_ + _)', gb))


# ---------------------------------------------------------------- show-that
n = Symbol('n')
SHOW = {
    'mult': lambda d: (d['k'] * n + d['k'] * d['m'], [d['m']]),
    'multMinus': lambda d: (d['k'] * n - d['k'] * d['m'], [d['m']]),
    'consec': lambda d: (sum(n + i for i in range(d['j'])), [R(d['j'] - 1, 2)]),
    'oddPair': lambda d: ((2 * n + 1) + (2 * n + 2 * d['m'] + 1), [R(d['m'] + 1, 2)]),
    'nsq': lambda d: (n ** 2 + d['p'] * n, [d['p']]),
    'nsqMinus': lambda d: (n ** 2 - n, [1]),
    'twoN': lambda d: (2 * d['p'] * n ** 2 + 2 * n, [d['p'], 1]),
    'sqdiff': lambda d: ((n + d['a']) ** 2 - (n + d['b']) ** 2, [2 * (d['a'] - d['b']), d['a'] ** 2 - d['b'] ** 2]),
    'oddsq': lambda d: ((2 * n + 1) ** 2 - (2 * n - 1) ** 2, [8]),
    'oddsq1': lambda d: ((2 * n + 1) ** 2 - 1, [1]),
}


class ShowThat(Check):
    def __init__(self, lhs, boxes):
        self.lhs, self.boxes = expand(lhs), [str(b) for b in boxes]

    def show(self):
        return f'{tex(self.lhs)} boxes={self.boxes}'

    def oracle_check(self, got, spec, path):
        pat = (got.get('pattern') if isinstance(got, dict) else None) or spec.get('pattern')
        gb = got.get('boxes') if isinstance(got, dict) else got
        if not pat or pat == 'shown':
            return 'UNCLEAR no concrete pattern'
        left, _, right = norm(pat).partition('=')
        if '…' not in left and '...' not in left:
            try:
                if not equal(P(left), self.lhs):
                    return f'pattern left side {left!r} != {tex(self.lhs)}'
            except Exception:
                return f'unreadable pattern left side {left!r}'
        try:
            rv = fill_pattern(right, gb)
        except Exception as ex:
            return f'cannot fill {right!r} with {gb}: {ex}'
        if not equal(rv, self.lhs):
            return f'boxes {gb} give {tex(rv)} != {tex(self.lhs)} (oracle boxes {self.boxes})'
        for b in gb:
            bv = P(b)
            if not bv.is_Rational or (bv.q == 1 and norm(b) != str(bv.p)):
                return f'FORM box {b!r} not a canonical number'
        return None


def show_that(level, inp):
    k = inp['kind']
    if k not in SHOW:
        raise Unclear(f'kind {k}')
    lhs, boxes = SHOW[k](inp)
    return ShowThat(lhs, boxes)


# ---------------------------------------------------------------- full problem
def fp_simplify_sub(level, inp):
    V = Symbol(inp['v'])
    a, b, c, d, e, f = (inp[k] for k in 'abcdef')
    s1 = expand(a * (b * V + c))
    s2 = expand(-d * (e * V + f))
    s3 = expand(s1 + s2)
    x = num(inp['x'])
    s4 = s3.subs(V, x)
    return {'value': s4, 'steps': [('B11.expand-single', ExprV(s1, 'expanded')),
                                   ('B11.expand-single', ExprV(s2, 'expanded')),
                                   ('B11.collect', ExprV(s3, 'collected')),
                                   ('B11.substitute', s4)]}


REGISTRY = {
    'B11.notation': notation,
    'B11.write-expr': write_expr,
    'B11.collect': collect,
    'B11.substitute': substitute,
    'B11.expand-single': expand_single,
    'B11.common-factor': common_factor,
    'B11.show-that': show_that,
    'B11.fp-simplify-sub': fp_simplify_sub,
}
