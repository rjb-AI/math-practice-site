"""Oracle for A9 Units and measurement. Written from Topic Map v5.1 §A9, §5, Contract §3.1
and data/specs/A9.md."""
from sympy import floor
from common import R, num, fmt_dec, round_half_up, Unclear

TEN = R(10)
G = R(98, 10)
# base units: m, g, ml (= cm³), s, N, m² ...
LEN = {'mm': R(1, 1000), 'cm': R(1, 100), 'm': R(1), 'km': R(1000)}
MASS = {'mg': R(1, 1000), 'g': R(1), 'kg': R(1000), 't': R(1000000)}
CAP = {'ml': R(1), 'mL': R(1), 'cl': R(10), 'l': R(1000), 'L': R(1000), 'cm³': R(1), 'm³': R(1000000)}
TIME = {'s': R(1), 'min': R(60), 'h': R(3600)}
PREFIX = {'p': -12, 'n': -9, 'µ': -6, 'μ': -6, 'u': -6, 'm': -3, '': 0, 'k': 3, 'M': 6, 'G': 9, 'T': 12}
PREFIX_BY_EXP = {-12: 'p', -9: 'n', -6: 'µ', -3: 'm', 0: '', 3: 'k', 6: 'M', 9: 'G', 12: 'T'}


def _table(u):
    for t in (LEN, MASS, CAP, TIME):
        if u in t:
            return t[u]
    raise Unclear(f'unit {u}')


def _exp10(a):
    a = abs(R(a))
    e = 0
    while TEN ** (e + 1) <= a:
        e += 1
    while TEN ** e > a:
        e -= 1
    return e


def _dec_str(v):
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
    return {'boxes': [_dec_str(R(v) / TEN ** e), str(e)]}


def _sq(u):
    """Area unit like 'mm²' -> m² factor."""
    base = u.rstrip('²').rstrip('2')
    return LEN[base] ** 2


def _cu(u):
    base = u.rstrip('³').rstrip('3')
    return LEN[base] ** 3


# ---------------------------------------------------------------- sub-skills
def metric(level, inp):
    if 'q' in inp:
        return num(inp['q']) * _table(inp['from']) / _table(inp['to'])
    if 'q1' in inp:
        a = num(inp['q1']) * _table(inp['u1'])
        b = num(inp['q2']) * _table(inp['u2'])
        op = inp['op']
        v = a + b if op == '+' else a - b if op in ('-', '−') else None
        if v is None:
            raise Unclear(f'op {op}')
        return v / _table(inp['to'])
    raise Unclear('metric shape')


def _area_vol(level, inp, f):
    if 'q' in inp:
        v = num(inp['q']) * f(inp['from']) / f(inp['to'])
    elif 'dims' in inp:
        v = R(1)
        for d in inp['dims']:
            v *= num(d['v']) * LEN[d['u']]
        v = v / f(inp['to'])
    else:
        raise Unclear('shape')
    return v if level <= 2 else _sf_boxes(v)


def area_units(level, inp):
    return _area_vol(level, inp, _sq)


def volume_units(level, inp):
    return _area_vol(level, inp, _cu)


def si_prefix(level, inp):
    v = num(inp['m']) * TEN ** PREFIX[inp['p']]
    if 'to' in inp and inp['to'] is not None:
        v = v / TEN ** PREFIX[inp['to']]
    return _sf_boxes(v)


def _eng(v):
    e = _exp10(v)
    e3 = (e // 3) * 3
    if e3 not in PREFIX_BY_EXP:
        raise Unclear(f'no prefix for 10^{e3}')
    return {'boxes': [_dec_str(R(v) / TEN ** e3), PREFIX_BY_EXP[e3]]}


def eng_notation(level, inp):
    if 'x' in inp:
        return _eng(num(inp['x']))
    if 'm' in inp:
        return _eng(num(inp['m']) * TEN ** int(inp['e']))
    if 'q' in inp:
        return _eng(num(inp['q']) * TEN ** PREFIX[inp['p']])
    if 'V' in inp:
        return _eng(num(inp['V']) / (num(inp['I_mA']) / 1000))
    raise Unclear('eng-notation shape')


def _hours(inp):
    k = inp['kind']
    if k == 'mins':
        return R(int(inp['m']), 60)
    if k == 'secs':
        return R(int(inp['s']), 3600)
    if k == 'dech':
        return num(inp['h'])
    if k == 'ms':
        return R(int(inp['m']), 60) + R(int(inp['s']), 3600)
    if k == 'hm':
        return int(inp['h']) + R(int(inp['m']), 60)
    if k == 'sum':
        return sum(int(h) + R(int(m), 60) for h, m in inp['parts'])
    if k == 'trip':
        return num(inp['d']) / num(inp['v'])
    raise Unclear(f'time kind {k}')


def time(level, inp):
    h = _hours(inp)
    if level <= 2:
        mins = h * 60
        if mins.q != 1:
            raise Unclear(f'{h} h is not a whole number of minutes')
        mins = int(mins)
        return {'boxes': [str(mins // 60), str(mins % 60)]}
    return h


# compound measures: quantity index 0 = numerator, 1 = denominator, 2 = rate = q0 / q1
MEAS_UNITS = {
    # unit -> (dimension, factor to SI-ish base)
    'm': ('L', R(1)), 'km': ('L', R(1000)), 'cm': ('L', R(1, 100)), 'mm': ('L', R(1, 1000)),
    's': ('T', R(1)), 'min': ('T', R(60)), 'h': ('T', R(3600)),
    'g': ('M', R(1, 1000)), 'kg': ('M', R(1)), 't': ('M', R(1000)),
    'N': ('F', R(1)), 'kN': ('F', R(1000)),
    'cm³': ('V', R(1, 10 ** 6)), 'm³': ('V', R(1)), 'mm³': ('V', R(1, 10 ** 9)), 'ml': ('V', R(1, 10 ** 6)),
    'mL': ('V', R(1, 10 ** 6)), 'l': ('V', R(1, 1000)), 'L': ('V', R(1, 1000)),
    'cm²': ('A', R(1, 10 ** 4)), 'm²': ('A', R(1)), 'mm²': ('A', R(1, 10 ** 6)),
}


def _uf(u):
    if u in MEAS_UNITS:
        return MEAS_UNITS[u][1]
    if u == 'Pa':
        return R(1)
    if '/' in u:
        a, b = u.split('/', 1)
        return _uf(a) / _uf(b)
    raise Unclear(f'unit {u}')


def compound_measures(level, inp):
    if inp.get('kind') == 'cuboid':
        vol = R(1)
        for d in inp['dims_cm']:
            vol *= num(d)
        return num(inp['mass_g']) / vol  # g/cm³ (assumed answer unit)
    if inp.get('kind') == 'weight':
        # pressure in Pa from a mass standing on an area; g = 9.8 N/kg (assumed, check spec)
        return num(inp['mass_kg']) * G / (num(inp['area_cm2']) / 10 ** 4)
    if inp.get('kind') == 'avg':
        # legs [distance km, time min] -> average speed km/h (assumed, check spec)
        d = sum(num(a) for a, _ in inp['legs'])
        t = sum(num(b) for _, b in inp['legs'])
        return d / (t / 60)
    if 'find' not in inp:
        raise Unclear(f"compound kind {inp.get('kind')}")
    find = int(inp['find'])
    q = {}
    for g in inp['given']:
        q[int(g['i'])] = num(g['v']) * _uf(g['u'])
    if find == 2:
        v = q[0] / q[1]
    elif find == 1:
        v = q[0] / q[2]
    elif find == 0:
        v = q[1] * q[2]
    else:
        raise Unclear(f'find {find}')
    return v / _uf(inp['ask'])


UA = {
    1: ['Ω', 'W', 'm/s', 'kg/m³', 'Pa', 'W', 'C', 'J'],
    2: ['A', 'V', 'V', 'A', 'F', 'A', 'V', 's', 's', 'm'],
    3: ['W', 'W', 'm/s²', 'N', 'J', 's', 'Hz', 's', 'H'],
    4: ['W', 'C', 's', 'J', 'Hz', 'N', 'Pa', 'A', 'Ω', 'J'],
}


def unit_analysis(level, inp):
    """Answer from the spec's level table (V ÷ A → Ω etc.; physics, not the generator's data)."""
    i = int(inp['i'])
    rows = UA[level]
    if not 0 <= i < len(rows):
        raise Unclear(f'row {i} not in L{level} table')
    return rows[i]


def fp_current_density(level, inp):
    a_m2 = num(inp['a']) / 10 ** 6
    J = num(inp['I']) / a_m2
    step1 = a_m2 if level <= 2 else _sf_boxes(a_m2)
    final = _sf_boxes(J)
    return {'value': final, 'steps': [('A9.area-units', step1), ('A8.standard-form-calc', final)]}


REGISTRY = {
    'A9.metric': metric,
    'A9.area-units': area_units,
    'A9.volume-units': volume_units,
    'A9.si-prefix': si_prefix,
    'A9.eng-notation': eng_notation,
    'A9.time': time,
    'A9.compound-measures': compound_measures,
    'A9.unit-analysis': unit_analysis,
    'A9.fp-current-density': fp_current_density,
}
