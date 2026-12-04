"""Shared helpers for oracle topic files (exact arithmetic with SymPy).

Everything here is written from CONTRACT.md §3.1 and Topic Map §2/§5 only.
"""
import re
from decimal import Decimal, ROUND_HALF_UP
from sympy import Rational, Integer, igcd, ilcm, factorint, isprime, floor, sign

R = Rational


class Unclear(Exception):
    """Raise when the inputs can't be interpreted from the spec (reported separately)."""


# ---------- parsing ----------
_MIXED = re.compile(r'^\s*(-?)\s*(\d+)\s+(\d+)\s*/\s*(\d+)\s*$')
_FRAC = re.compile(r'^\s*\(?\s*(-?\d+)\s*\)?\s*/\s*(-?\d+)\s*$')
_INT = re.compile(r'^\s*-?\d+\s*$')
_DEC = re.compile(r'^\s*-?\d*\.\d+\s*$')


def num(x):
    """Parse an int / 'a/b' / 'w a/b' / decimal string / [n, d] pair into a SymPy Rational."""
    if isinstance(x, bool):
        raise ValueError('bool is not a number')
    if isinstance(x, int):
        return Integer(x)
    if isinstance(x, float):
        return R(str(x))
    if isinstance(x, (list, tuple)) and len(x) == 2:
        return R(int(x[0]), int(x[1]))
    if isinstance(x, dict):
        if 'n' in x and 'd' in x:
            return R(int(x['n']), int(x['d']))
        if 'num' in x and 'den' in x:
            return R(int(x['num']), int(x['den']))
        if 'whole' in x:
            w = int(x.get('whole') or 0)
            n = int(x.get('num', x.get('n', 0)) or 0)
            d = int(x.get('den', x.get('d', 1)) or 1)
            neg = bool(x.get('neg')) or w < 0 or n < 0
            v = abs(w) + R(abs(n), d)
            return -v if neg else v
        raise ValueError(f'cannot parse number {x!r}')
    s = str(x).replace('−', '-').replace(',', '').strip()
    m = _MIXED.match(s)
    if m:
        v = int(m.group(2)) + R(int(m.group(3)), int(m.group(4)))
        return -v if m.group(1) else v
    m = _FRAC.match(s)
    if m:
        return R(int(m.group(1)), int(m.group(2)))
    if _INT.match(s):
        return Integer(int(s))
    if _DEC.match(s):
        return R(s.strip())
    raise ValueError(f'cannot parse number {x!r}')


def is_num(x):
    try:
        num(x)
        return True
    except Exception:
        return False


# ---------- canonical formatting (Contract §3.1) ----------
def fmt_int(v):
    v = R(v)
    assert v.q == 1, f'{v} is not whole'
    return str(int(v))


def fmt_frac(v):
    v = R(v)
    return str(int(v.p)) if v.q == 1 else f'{int(v.p)}/{int(v.q)}'


def fmt_mixed(v):
    v = R(v)
    neg = v < 0
    a = abs(v)
    w = int(floor(a))
    f = a - w
    if f == 0:
        s = str(w)
    elif w == 0:
        s = f'{int(f.p)}/{int(f.q)}'
    else:
        s = f'{w} {int(f.p)}/{int(f.q)}'
    return '-' + s if neg and a != 0 else s


def round_half_up(v, dp=None, sf=None):
    """Round an exact Rational half-up (away from zero) to dp or sf; returns a Decimal."""
    v = R(v)
    neg = v < 0
    a = abs(v)
    if sf is not None:
        if a == 0:
            dp = sf - 1
        else:
            # exponent e with 10^e <= a < 10^(e+1)
            e = 0
            while R(10) ** (e + 1) <= a:
                e += 1
            while R(10) ** e > a:
                e -= 1
            dp = sf - 1 - e
    scaled = a * R(10) ** dp
    q = int(floor(scaled + R(1, 2)))
    d = Decimal(q).scaleb(-dp)
    if sf is not None and dp < 0:
        d = d.quantize(Decimal(1))
    return -d if neg and q != 0 else d


def fmt_dec(v, dp=None, sf=None):
    d = round_half_up(v, dp=dp, sf=sf)
    return format(d, 'f')


# ---------- small maths ----------
def gcd(*xs):
    g = 0
    for x in xs:
        g = igcd(g, int(x))
    return g


def lcm(*xs):
    l = 1
    for x in xs:
        l = ilcm(l, int(x))
    return l


def pick(inputs, *names, default=KeyError):
    """Return the first present key among names (input schemas vary in naming)."""
    for n in names:
        if isinstance(inputs, dict) and n in inputs:
            return inputs[n]
    if default is KeyError:
        raise Unclear(f'none of {names} in inputs {inputs!r}')
    return default


def apply_ops(terms, ops):
    """terms[0] op[0] terms[1] ... with + - * / (×, ÷ accepted), BIDMAS for * and /."""
    vals = [num(t) for t in terms]
    ops = [norm_op(o) for o in ops]
    # first pass: * and /
    out_v, out_o = [vals[0]], []
    for o, v in zip(ops, vals[1:]):
        if o == '*':
            out_v[-1] = out_v[-1] * v
        elif o == '/':
            out_v[-1] = out_v[-1] / v
        else:
            out_o.append(o)
            out_v.append(v)
    acc = out_v[0]
    for o, v in zip(out_o, out_v[1:]):
        acc = acc + v if o == '+' else acc - v
    return acc


def norm_op(o):
    o = str(o).strip()
    return {'×': '*', 'x': '*', '÷': '/', '−': '-', '−': '-', ':': '/'}.get(o, o)
