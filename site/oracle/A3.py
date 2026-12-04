"""Oracle for A3 Fractions (Topic Map A3 + data/specs/A3.md)."""
import re
from sympy import floor, Integer
from common import R, num, lcm, gcd, fmt_frac, fmt_mixed, Unclear


def parts(x):
    """'w n/d' / 'n/d' / 'w' (optional leading '-') -> (sign, whole, n, d)."""
    s = str(x).replace('−', '-').strip()
    sign = -1 if s.startswith('-') else 1
    s = s.lstrip('-').strip()
    m = re.match(r'^(\d+)\s+(\d+)/(\d+)$', s)
    if m:
        return sign, int(m.group(1)), int(m.group(2)), int(m.group(3))
    m = re.match(r'^(\d+)/(\d+)$', s)
    if m:
        return sign, 0, int(m.group(1)), int(m.group(2))
    m = re.match(r'^(\d+)$', s)
    if m:
        return sign, int(m.group(1)), 0, 1
    raise Unclear(f'cannot read number {x!r}')


def val(x):
    sg, w, n, d = parts(x)
    if d == 0:
        raise Unclear(f'zero bottom in {x!r}')
    return sg * (w + R(n, d))


def left_to_right(terms, ops):
    acc = val(terms[0])
    for o, t in zip(ops, terms[1:]):
        v = val(t)
        o = {'×': '*', '÷': '/', '−': '-'}.get(o, o)
        if o == '+':
            acc += v
        elif o == '-':
            acc -= v
        elif o == '*':
            acc *= v
        elif o == '/':
            if v == 0:
                raise Unclear('divide by zero')
            acc /= v
        else:
            raise Unclear(f'unknown op {o!r}')
    return acc


# ---------------------------------------------------------------- sub-skills
def equivalent(level, inp):
    chain = inp['chain']
    base = val(chain[0])
    blanks = []
    for item in chain[1:]:
        top, _, bot = item.partition('/')
        if top.strip() == '_':
            b = int(bot) * base
        elif bot.strip() == '_':
            b = int(top) / base
        else:
            raise Unclear(f'chain item without a blank: {item!r}')
        if R(b).q != 1:
            raise Unclear(f'blank {b} not whole in {chain}')
        blanks.append(str(int(b)))
    if level <= 2:
        if len(blanks) != 1:
            raise Unclear(f'L{level} expects one blank: {chain}')
        return Integer(int(blanks[0]))
    return {'boxes': blanks, 'pattern': ' = '.join(chain)}


def simplify(level, inp):
    return val(inp['f'])


def improper_to_mixed(level, inp):
    return val(inp['f'])


def mixed_to_improper(level, inp):
    return val(inp['x'])


def reciprocal(level, inp):
    v = val(inp['x'])
    if v == 0:
        raise Unclear('reciprocal of 0')
    return 1 / v


def common_denom(level, inp):
    return Integer(lcm(*[parts(f)[3] for f in inp['fractions']]))


def compare(level, inp):
    a, b = val(inp['f1']), val(inp['f2'])
    return '<' if a < b else '=' if a == b else '>'


def order(level, inp):
    vs = sorted(val(f) for f in inp['fractions'])
    if len(set(vs)) != len(vs):
        raise Unclear('repeated value in order question')
    return [fmt_frac(v) for v in vs]


def add_like(level, inp):
    return left_to_right(inp['terms'], inp['ops'])


def add_unlike(level, inp):
    return left_to_right(inp['terms'], inp['ops'])


def add_mixed(level, inp):
    return left_to_right(inp['terms'], inp['ops'])


def multiply(level, inp):
    acc = R(1)
    for t in inp['terms']:
        acc *= val(t)
    return acc


def divide(level, inp):
    return left_to_right(inp['terms'], inp['ops'])


def of_amount(level, inp):
    f = val(inp['frac'])
    a = R(int(inp['amount']))
    return a / f if inp.get('reverse') else a * f


_Q = re.compile(r'^\s*(\d+(?:\.\d+)?)\s*(\S.*?)\s*$')


def express_as_fraction(level, inp):
    pm, wm = _Q.match(inp['part']), _Q.match(inp['whole'])
    if not pm or not wm:
        raise Unclear(f'cannot read quantities {inp}')
    p, pu = R(pm.group(1)), pm.group(2)
    w, wu = R(wm.group(1)), wm.group(2)
    fact = (inp.get('fact') or '').strip()
    if not fact:
        if pu != wu:
            raise Unclear(f'different units {pu!r}/{wu!r} with no fact')
        k = 1
    else:
        m = re.match(r'^1\s*(\S+)\s*=\s*(\d+)\s*(\S+)$', fact)
        if not m:
            raise Unclear(f'cannot read fact {fact!r}')
        big, k, small = m.group(1), int(m.group(2)), m.group(3)
        if (wu, pu) == (big, small):
            pass
        elif pu == wu:
            k = 1  # fact given but units already match
        else:
            raise Unclear(f'fact {fact!r} does not link {pu!r} to {wu!r}')
    return p / (w * k)


# ---------------------------------------------------------------- full problems
def _equiv_boxes(terms, L):
    """Topic Map: only fractions whose bottom changes; spec: each *distinct* fraction part with d != L."""
    seen, boxes = [], []
    for t in terms:
        sg, w, n, d = parts(t)
        if d == L or (n, d) in seen:
            continue
        seen.append((n, d))
        boxes.append(str(n * (L // d)))
    return boxes


def fp_add_mixed(level, inp):
    terms = inp['terms']
    P = [parts(t) for t in terms]
    L = lcm(*[p[3] for p in P])
    Fs = sum((R(p[2], p[3]) for p in P), R(0))
    W = sum(p[1] for p in P)
    steps = [('A3.common-denom', str(L))]
    boxes = _equiv_boxes(terms, L)
    if boxes:
        steps.append(('A3.equivalent', boxes))
    steps.append(('A3.add-like', fmt_frac(Fs)))
    if Fs >= 1:
        steps.append(('A3.improper-to-mixed', fmt_mixed(Fs)))
    total = W + Fs
    if total != sum(val(t) for t in terms):
        raise Unclear('negative mixed terms in fp-add-mixed')
    steps.append(('A3.add-mixed', fmt_mixed(total)))
    return {'value': fmt_mixed(total), 'steps': steps}


def fp_sub_mixed(level, inp):
    a, b = inp['terms']
    sa, wa, na, da = parts(a)
    sb, wb, nb, db = parts(b)
    L = lcm(da, db)
    t1, t2 = na * (L // da), nb * (L // db)
    steps = [('A3.common-denom', str(L))]
    boxes = _equiv_boxes([a, b], L)
    if boxes:
        steps.append(('A3.equivalent', boxes))
    top1 = t1
    if t1 < t2:
        top1 = t1 + L
        steps.append(('A3.add-mixed', [str(top1)]))
    steps.append(('A3.add-like', fmt_frac(R(top1 - t2, L))))
    res = val(a) - val(b)
    steps.append(('A3.add-mixed', fmt_mixed(res)))
    return {'value': fmt_mixed(res), 'steps': steps}


def fp_mult_div_mixed(level, inp):
    terms, ops = inp['terms'], inp['ops']
    boxes = [fmt_frac(val(t)) for t in terms if parts(t)[2] != 0 or parts(t)[1] == 0]
    res = left_to_right(terms, ops)
    steps = [('A3.mixed-to-improper', boxes), ('A3.divide', fmt_frac(res))]
    if abs(res) > 1:
        steps.append(('A3.improper-to-mixed', fmt_mixed(res)))
    return {'value': fmt_mixed(res), 'steps': steps}


def fp_of_amount_word(level, inp):
    left = R(int(inp['amount']))
    steps = []
    for f in inp['fracs']:
        used = left * val(f)
        if used.q != 1:
            raise Unclear(f'{f} of {left} is not whole')
        left -= used
        steps.append(('A3.of-amount', str(used)))
        steps.append(('A1.subtract', str(left)))
    return {'value': str(left), 'steps': steps}


REGISTRY = {
    'A3.equivalent': equivalent,
    'A3.simplify': simplify,
    'A3.improper-to-mixed': improper_to_mixed,
    'A3.mixed-to-improper': mixed_to_improper,
    'A3.reciprocal': reciprocal,
    'A3.common-denom': common_denom,
    'A3.compare': compare,
    'A3.order': order,
    'A3.add-like': add_like,
    'A3.add-unlike': add_unlike,
    'A3.add-mixed': add_mixed,
    'A3.multiply': multiply,
    'A3.divide': divide,
    'A3.of-amount': of_amount,
    'A3.express-as-fraction': express_as_fraction,
    'A3.fp-add-mixed': fp_add_mixed,
    'A3.fp-sub-mixed': fp_sub_mixed,
    'A3.fp-mult-div-mixed': fp_mult_div_mixed,
    'A3.fp-of-amount-word': fp_of_amount_word,
}
