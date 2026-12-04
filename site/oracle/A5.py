"""Oracle for A5 Percentages. Written from Topic Map v5.1 §A5, §5, Contract §3.1 and data/specs/A5.md."""
from common import R, num, fmt_dec, round_half_up, Unclear, pick

H = R(100)


def _mult(p, d):
    d = str(d)
    if d in ('up', 'increase', 'inc', '+'):
        return 1 + num(p) / H
    if d in ('down', 'decrease', 'dec', '-'):
        return 1 - num(p) / H
    raise Unclear(f'dir {d}')


def convert(level, inp):
    f, t, v = inp['from'], inp['to'], num(inp['value'])
    if f == 'percent' and t in ('decimal', 'fraction'):
        return v / H
    if f in ('decimal', 'fraction') and t == 'percent':
        return v * H
    if f == 'decimal' and t == 'fraction' or f == 'fraction' and t == 'decimal':
        return v
    raise Unclear(f'convert {f}->{t}')


def percent_of(level, inp):
    return num(inp['percent']) / H * num(inp['amount'])


def as_percent(level, inp):
    return num(inp['part']) / num(inp['whole']) * H


def multiplier(level, inp):
    return num(inp['amount']) * _mult(inp['percent'], inp['dir'])


def percent_change(level, inp):
    o, n = num(inp['original']), num(inp['new'])
    return abs(n - o) / o * H


def reverse(level, inp):
    return num(inp['final']) / _mult(inp['percent'], inp['dir'])


def simple_interest(level, inp):
    p, r, t = num(inp['principal']), num(inp['rate']), num(inp['time'])
    u = inp.get('unit', 'years')
    if u.startswith('month'):
        t = t / 12
    elif not u.startswith('year'):
        raise Unclear(f'time unit {u}')
    i = p * r / H * t
    ask = inp.get('ask', 'interest')
    if ask == 'interest':
        return i
    if ask in ('total', 'amount'):
        return p + i
    raise Unclear(f'ask {ask}')


def repeated_change(level, inp):
    v = num(inp['amount'])
    for c in inp['changes']:
        v *= _mult(c['percent'], c['dir'])
    return v


def percent_error(level, inp):
    m, r = num(inp['measured']), num(inp['reference'])
    return abs(m - r) / r * H


def fp_vat(level, inp):
    total, rate = num(inp['total']), num(inp['rate'])
    before = R(str(round_half_up(total / (1 + rate / H), dp=2)))
    vat = total - before
    return {'value': {'a': fmt_dec(before, dp=2), 'b': fmt_dec(vat, dp=2)},
            'steps': [('A5.reverse', before), ('A4.add-sub', vat)]}


REGISTRY = {
    'A5.convert': convert,
    'A5.percent-of': percent_of,
    'A5.as-percent': as_percent,
    'A5.multiplier': multiplier,
    'A5.percent-change': percent_change,
    'A5.reverse': reverse,
    'A5.simple-interest': simple_interest,
    'A5.repeated-change': repeated_change,
    'A5.percent-error': percent_error,
    'A5.fp-vat': fp_vat,
}
