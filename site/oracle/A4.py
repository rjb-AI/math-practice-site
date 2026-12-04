"""Oracle for A4 Decimals. Written from Topic Map v5.1 §A4, §5, Contract §3.1 and data/specs/A4.md."""
from sympy import Rational, floor, n_order
from common import R, num, fmt_dec, round_half_up, Unclear, pick


def _dp_for_level(level):
    return 2 if level >= 3 else None


def place_value(level, inp):
    s = str(pick(inp, 'number')).replace('−', '-')
    d = str(pick(inp, 'digit'))
    if '.' not in s:
        raise Unclear('number has no decimal point')
    frac = s.split('.')[1]
    pos = [i for i, c in enumerate(frac) if c == d]
    if len(pos) != 1:
        raise Unclear(f'digit {d} appears {len(pos)} times after the point in {s}')
    return int(d) * R(1, 10 ** (pos[0] + 1))


def order(level, inp):
    nums = pick(inp, 'numbers')
    direc = pick(inp, 'direction')
    vals = sorted(nums, key=num, reverse=(direc.startswith('desc')))
    return vals


def frac_to_dec(level, inp):
    v = R(int(inp['num']), int(inp['den']))
    q = v.q
    while q % 2 == 0:
        q //= 2
    while q % 5 == 0:
        q //= 5
    if q != 1:
        raise Unclear(f'{v} does not terminate')
    return v


def recurring_parts(v):
    """Return (whole, nonrep digits, rep digits) strings for a positive Rational."""
    v = R(v)
    w = int(floor(v))
    f = v - w
    q = int(f.q)
    pre = 0
    q2 = q
    a = b = 0
    while q2 % 2 == 0:
        q2 //= 2; a += 1
    while q2 % 5 == 0:
        q2 //= 5; b += 1
    pre = max(a, b)
    if q2 == 1:
        raise Unclear(f'{v} terminates')
    per = int(n_order(10, q2))
    digits = []
    rem = f
    for _ in range(pre + per):
        rem *= 10
        dgt = int(floor(rem))
        digits.append(str(dgt))
        rem -= dgt
    return str(w), ''.join(digits[:pre]), ''.join(digits[pre:])


def frac_to_recurring(level, inp):
    v = R(int(inp['num']), int(inp['den']))
    return {'boxes': list(recurring_parts(v))}


def dec_to_frac(level, inp):
    return num(pick(inp, 'decimal'))


def recurring_to_frac(level, inp):
    w = int(inp.get('whole') or 0)
    nr = str(inp.get('nonrep') or '')
    rp = str(inp['rep'])
    k, m = len(nr), len(rp)
    nrv = int(nr) if nr else 0
    # 0.nr(rp) = (int(nr+rp) - int(nr)) / (10^k (10^m - 1))
    top = int(nr + rp) - nrv
    return w + R(top, 10 ** k * (10 ** m - 1))


def add_sub(level, inp):
    a, b = num(inp['a']), num(inp['b'])
    op = str(inp['op']).replace('−', '-')
    if op == '+':
        return a + b
    if op == '-':
        return a - b
    raise Unclear(f'op {op}')


def multiply(level, inp):
    return num(inp['a']) * num(inp['b'])


def divide(level, inp):
    v = num(inp['a']) / num(inp['b'])
    if level <= 2:
        q = int(v.q)
        while q % 2 == 0:
            q //= 2
        while q % 5 == 0:
            q //= 5
        if q != 1:
            raise Unclear(f'L{level} exact decimal answer but {v} does not terminate')
    return v


def round_dp(level, inp):
    dp = int(inp['dp'])
    return fmt_dec(num(inp['number']), dp=dp)


def fp_pens(level, inp):
    price, budget = num(inp['price']), num(inp['budget'])
    q = budget / price
    q_step = R(str(round_half_up(q, dp=2))) if level >= 3 else q
    n = int(floor(q))
    cost = n * price
    change = budget - cost
    return {'value': {'a': str(n), 'b': fmt_dec(change, dp=2)},
            'steps': [('A4.divide', q_step), ('A4.divide', n), ('A4.multiply', cost), ('A4.add-sub', change)]}


REGISTRY = {
    'A4.place-value': place_value,
    'A4.order': order,
    'A4.frac-to-dec': frac_to_dec,
    'A4.frac-to-recurring': frac_to_recurring,
    'A4.dec-to-frac': dec_to_frac,
    'A4.recurring-to-frac': recurring_to_frac,
    'A4.add-sub': add_sub,
    'A4.multiply': multiply,
    'A4.divide': divide,
    'A4.round-dp': round_dp,
    'A4.fp-pens': fp_pens,
}
