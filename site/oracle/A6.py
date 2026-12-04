"""Oracle for A6 Ratio, proportion and rates. Written from Topic Map v5.1 §A6, §5, Contract §3.1
and data/specs/A6.md."""
from common import R, num, Unclear

# factor to the smallest unit of each kind
UNITS = {
    'mm': R(1), 'cm': R(10), 'm': R(1000), 'km': R(1000000),
    'g': R(1), 'kg': R(1000), 't': R(1000000),
    'min': R(1), 'h': R(60), 's': R(1, 60),
    'mL': R(1), 'ml': R(1), 'L': R(1000), 'l': R(1000),
    'p': R(1), '£': R(100),
}
LEN_CM = {'mm': R(1, 10), 'cm': R(1), 'm': R(100), 'km': R(100000)}


def _u(u):
    if u is None:
        return R(1)
    if u not in UNITS:
        raise Unclear(f'unit {u}')
    return UNITS[u]


def simplify_ratio(level, inp):
    a = num(inp['a']) * _u(inp.get('unitA'))
    b = num(inp['b']) * _u(inp.get('unitB'))
    r = a / b
    return {'boxes': [str(r.p), str(r.q)]}


def ratio_fraction(level, inp):
    rs = [num(x) for x in inp['ratio']]
    return rs[int(inp['ask'])] / sum(rs)


def share(level, inp):
    rs = [num(x) for x in inp['ratio']]
    amt = num(inp['amount'])
    g = inp['given']
    if g == 'total':
        u = amt / sum(rs)
    elif g == 'part':
        u = amt / rs[int(inp['index'])]
    elif g == 'difference':
        u = amt / (rs[int(inp['index'])] - rs[int(inp['index2'])])
    else:
        raise Unclear(f'given {g}')
    return [r * u for r in rs]


def unit_rate(level, inp):
    per = num(inp.get('per', '1'))
    if inp['mode'] == 'rate':
        return num(inp['top']) / num(inp['bottom']) * per
    if inp['mode'] == 'best':
        return min(num(p['price']) / num(p['qty']) * per for p in inp['packs'])
    raise Unclear(f"mode {inp['mode']}")


def proportion(level, inp):
    v = {k: inp[k] for k in 'abcd'}
    xs = [k for k in 'abcd' if str(v[k]).strip() == 'x']
    if len(xs) != 1:
        raise Unclear('need exactly one x')
    n = {k: num(v[k]) for k in 'abcd' if k != xs[0]}
    x = xs[0]
    if x == 'a':
        return n['c'] * n['b'] / n['d']
    if x == 'b':
        return n['a'] * n['d'] / n['c']
    if x == 'c':
        return n['a'] * n['d'] / n['b']
    return n['b'] * n['c'] / n['a']


def scale(level, inp):
    n = num(inp['n'])
    gu, au = inp['givenUnit'], inp['answerUnit']
    if gu not in LEN_CM or au not in LEN_CM:
        raise Unclear(f'units {gu} {au}')
    g = num(inp['given']) * LEN_CM[gu]
    if inp['dir'] == 'toReal':
        res = g * n
    elif inp['dir'] == 'toMap':
        res = g / n
    else:
        raise Unclear(f"dir {inp['dir']}")
    return res / LEN_CM[au]


def direct_inverse(level, inp):
    x1, y1, x2 = num(inp['x1']), num(inp['y1']), num(inp['x2'])
    k = inp['kind']
    if k == 'direct':
        return y1 * x2 / x1
    if k == 'inverse':
        return y1 * x1 / x2
    if k == 'square':
        return y1 * (x2 / x1) ** 2
    if k == 'inv-square':
        return y1 * (x1 / x2) ** 2
    raise Unclear(f'kind {k}')


def fp_concrete(level, inp):
    rs = [num(x) for x in inp['ratio']]
    f = rs[int(inp['ask'])] / sum(rs)
    amt = f * num(inp['total'])
    from common import fmt_frac
    return {'value': amt, 'steps': [('A6.ratio-fraction', fmt_frac(f)), ('A3.of-amount', amt)]}


REGISTRY = {
    'A6.simplify-ratio': simplify_ratio,
    'A6.ratio-fraction': ratio_fraction,
    'A6.share': share,
    'A6.unit-rate': unit_rate,
    'A6.proportion': proportion,
    'A6.scale': scale,
    'A6.direct-inverse': direct_inverse,
    'A6.fp-concrete': fp_concrete,
}
