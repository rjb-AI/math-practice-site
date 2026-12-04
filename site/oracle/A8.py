"""Oracle for A8 Powers, roots, standard form and accuracy.
Written from Topic Map v5.1 §A8, §5, Contract §3.1 and data/specs/A8.md."""
from sympy import factorint, floor
from common import R, num, fmt_dec, round_half_up, apply_ops, Unclear

TEN = R(10)


def _exp10(a):
    """e with 10^e <= |a| < 10^(e+1)."""
    a = abs(R(a))
    if a == 0:
        raise Unclear('zero has no standard form')
    e = 0
    while TEN ** (e + 1) <= a:
        e += 1
    while TEN ** e > a:
        e -= 1
    return e


def _dec_str(v):
    """Exact terminating decimal string, no trailing zeros."""
    v = R(v)
    q = int(v.q)
    k = 0
    while q % 2 == 0 or q % 5 == 0:
        q //= 2 if q % 2 == 0 else 5
        k += 1
    if q != 1:
        raise Unclear(f'{v} is not a terminating decimal')
    s = fmt_dec(v, dp=k)
    if '.' in s:
        s = s.rstrip('0').rstrip('.')
    return s


def _sf_boxes(v):
    e = _exp10(v)
    m = R(v) / TEN ** e
    return {'boxes': [_dec_str(m), str(e)]}


# ---------------------------------------------------------------- sub-skills
def powers(level, inp):
    k = inp.get('kind')
    if k in ('single', 'cube', 'bits', 'cells'):
        return R(inp['a']) ** int(inp['m'])
    if k == 'product':
        return R(inp['a']) ** int(inp['m']) * R(inp['b']) ** int(inp['n'])
    raise Unclear(f'powers kind {k}')


def neg_base(level, inp):
    if 'x' in inp:
        x = num(inp['x'])
        vals = [num(t.get('c', 1)) * x ** int(t['n']) for t in inp['terms']]
    else:
        vals = []
        for t in inp['terms']:
            a, n = num(t['a']), int(t['n'])
            vals.append((-a) ** n if t['par'] else -(a ** n))
    return apply_ops([str(v) for v in vals], inp['ops'])


def index_laws(level, inp):
    f, e = inp['form'], [int(x) for x in inp['e']]
    k = inp.get('k')
    if f == 'pow':
        r = e[0] * e[1]
    elif f == 'mul':
        r = sum(e)
    elif f == 'div':
        r = e[0] - e[1]
    elif f == 'powdiv':
        r = e[0] * e[1] - e[2]
    elif f == 'muldiv':
        r = e[0] + e[1] - e[2]
    elif f == 'powmul':
        r = e[0] * e[1] + e[2]
    elif f == 'divpow':
        r = (e[0] - e[1]) * e[2]
    elif f == 'nmul':
        r = int(k) + e[0]
    elif f == 'ndiv':
        r = e[0] - int(k)
    elif f == 'npow':
        r = int(k) * e[0]
    elif f == 'nrecip':
        r = e[0] - int(k)
    else:
        raise Unclear(f'index-laws form {f}')
    return {'boxes': [str(r)]}


def zero_neg_index(level, inp):
    vals = [num(t['b']) ** int(t['e']) for t in inp['terms']]
    return apply_ops([str(v) for v in vals], inp['ops'])


def roots(level, inp):
    return R(int(inp['k']))


def _surd(n, c=1):
    out, inn = int(c), 1
    for p, m in factorint(int(n)).items():
        out *= p ** (m // 2)
        inn *= p ** (m % 2)
    return {'boxes': [str(out), str(inn)]}


def surd_simplify(level, inp):
    k = inp.get('kind')
    if k == 'root':
        return _surd(inp['n'])
    if k == 'prod':
        return _surd(int(inp['a']) * int(inp['b']))
    if k == 'coef':
        return _surd(inp['n'], inp['c'])
    raise Unclear(f'surd kind {k}')


def standard_form(level, inp):
    if 'x' in inp:
        return _sf_boxes(num(inp['x']))
    if 'm' in inp:
        return _sf_boxes(num(inp['m']) * TEN ** int(inp['e']))
    raise Unclear('standard-form shape')


def _sfv(d):
    return num(d['m']) * TEN ** int(d['e'])


def standard_form_calc(level, inp):
    a, b = _sfv(inp['a']), _sfv(inp['b'])
    v = apply_ops([str(a), str(b)], [inp['op']])
    return _sf_boxes(v)


def fmt_sf(v, sf):
    """Round half up to sf significant figures and write them all (handles the carry 9.996 -> 10.0,
    which common.fmt_dec(sf=) writes as 10.00)."""
    r = R(str(round_half_up(v, sf=sf)))
    if r == 0:
        return '0'
    dp = sf - 1 - _exp10(r)
    if dp <= 0:
        return str(int(r))
    return fmt_dec(r, dp=dp)


def sig_figs(level, inp):
    return fmt_sf(num(inp['x']), int(inp['sf']))


def _r1(x):
    return R(str(round_half_up(num(x), sf=1)))


def estimate(level, inp):
    f = inp['form']
    n = [_r1(x) for x in inp['nums']]
    if f == 'mul':
        return n[0] * n[1]
    if f == 'div':
        return n[0] / n[1]
    if f == 'muldiv':
        return n[0] * n[1] / n[2]
    if f == 'addiv':
        return (n[0] + n[1]) / n[2]
    raise Unclear(f'estimate form {f}')


def _half_unit(x, acc):
    k = acc['k']
    if k == 'nearest':
        return num(acc['u']) / 2
    if k == 'dp':
        return R(1, 2) / TEN ** int(acc['n'])
    if k == 'sf':
        return R(1, 2) * TEN ** (_exp10(num(x)) - int(acc['n']) + 1)
    raise Unclear(f'accuracy kind {k}')


def _bnd(d):
    x = num(d['x'])
    h = _half_unit(d['x'], d['acc'])
    return x - h, x + h


def bounds(level, inp):
    if 'x' in inp:
        lo, hi = _bnd(inp)
    else:
        (la, ua), (lb, ub) = _bnd(inp['a']), _bnd(inp['b'])
        op = inp.get('op')
        ctx = inp.get('ctx')
        if op is None and ctx == 'total':
            op = '+'
        if op is None and ctx == 'area':
            op = '*'
        if op is None and ctx == 'perim':
            lo, hi = 2 * (la + lb), 2 * (ua + ub)
        elif op in ('*', '×'):
            lo, hi = la * lb, ua * ub
        elif op == '+':
            lo, hi = la + lb, ua + ub
        elif op in ('-', '−'):
            lo, hi = la - ub, ua - lb
        elif op in ('/', '÷'):
            lo, hi = la / ub, ua / lb
        else:
            raise Unclear(f'bounds op {op} ctx {ctx}')
    return {'boxes': [_dec_str(lo), _dec_str(hi)]}


def tolerance(level, inp):
    if inp.get('kind') == 'series':
        lo = sum(num(p['v']) * (1 - num(p['t']) / 100) for p in inp['parts'])
        hi = sum(num(p['v']) * (1 + num(p['t']) / 100) for p in inp['parts'])
    elif 'v' in inp:
        v, t = num(inp['v']), num(inp['t'])
        lo, hi = v * (1 - t / 100), v * (1 + t / 100)
    else:
        raise Unclear('tolerance shape')
    return [lo, hi]


def fp_cable_bound(level, inp):
    L = num(inp['len'])
    r = num(inp['r'])
    lb = (L - R(1, 2), L + R(1, 2))
    h = _half_unit(inp['r'], {'k': 'sf', 'n': 3})
    rb = (r - h, r + h)
    w = inp['which']
    if w == 'upper':
        p = lb[1] * rb[1]
    elif w == 'lower':
        p = lb[0] * rb[0]
    else:
        raise Unclear(f'which {w}')
    ans = fmt_sf(p, 3)
    return {'value': ans,
            'steps': [('A8.bounds', {'boxes': [_dec_str(lb[0]), _dec_str(lb[1])]}),
                      ('A8.bounds', {'boxes': [_dec_str(rb[0]), _dec_str(rb[1])]}),
                      ('A4.multiply', p), ('A8.sig-figs', ans)]}


REGISTRY = {
    'A8.powers': powers,
    'A8.neg-base': neg_base,
    'A8.index-laws': index_laws,
    'A8.zero-neg-index': zero_neg_index,
    'A8.roots': roots,
    'A8.surd-simplify': surd_simplify,
    'A8.standard-form': standard_form,
    'A8.standard-form-calc': standard_form_calc,
    'A8.sig-figs': sig_figs,
    'A8.estimate': estimate,
    'A8.bounds': bounds,
    'A8.tolerance': tolerance,
    'A8.fp-cable-bound': fp_cable_bound,
}
