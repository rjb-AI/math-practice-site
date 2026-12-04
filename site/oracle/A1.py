"""Oracle for A1 Whole-number operations (Topic Map A1 + data/specs/A1.md)."""
import re
from common import R, Integer, floor, Unclear, num


def place_value(level, inp):
    n, pos = int(inp['n']), int(inp['pos'])
    digit = (abs(n) // 10 ** pos) % 10
    if digit == 0:
        raise Unclear(f'digit at pos {pos} of {n} is 0')
    if str(abs(n)).count(str(digit)) != 1:
        raise Unclear(f'digit {digit} appears more than once in {n}')
    return Integer(digit * 10 ** pos)


def round_whole(level, inp):
    n, to = int(inp['n']), int(inp['to'])
    # half up (away from zero for negatives, Topic Map §5); A1 numbers are positive
    q = floor(R(abs(n), to) + R(1, 2)) * to
    return Integer(q if n >= 0 else -q)


def add(level, inp):
    return Integer(sum(int(t) for t in inp['terms']))


def subtract(level, inp):
    terms, ops = inp['terms'], inp.get('ops') or ['-'] * (len(inp['terms']) - 1)
    acc = Integer(int(terms[0]))
    for o, t in zip(ops, terms[1:]):
        acc = acc + int(t) if o == '+' else acc - int(t)
    return acc


def times_tables(level, inp):
    k = inp['kind']
    if k == 'product':
        return Integer(int(inp['a']) * int(inp['b']))
    if k == 'missing':
        p, b = int(inp['p']), int(inp['b'])
        if p % b:
            raise Unclear(f'{p} not divisible by {b}')
        return Integer(p // b)
    if k == 'sum':
        return Integer(int(inp['a']) * int(inp['b']) + int(inp['c']) * int(inp['d']))
    raise Unclear(f'unknown kind {k}')


def long_mult(level, inp):
    v = int(inp['a']) * int(inp['b'])
    if inp.get('c') is not None:
        v = v + int(inp['c']) if inp.get('op', '+') == '+' else v - int(inp['c'])
    return Integer(v)


def long_div(level, inp):
    n, d = int(inp['n']), int(inp['d'])
    q, r = divmod(n, d)
    return {'boxes': [str(q), str(r)]}


# ---- BIDMAS evaluator written from the spec (independent of any JS code) ----
_TOK = re.compile(r'\s*(\d+|[-+*/^()])')


def _tokens(s):
    s = s.replace('−', '-').replace('×', '*').replace('÷', '/')
    pos, out = 0, []
    s = s.strip()
    while pos < len(s):
        m = _TOK.match(s, pos)
        if not m:
            raise Unclear(f'bad token in {s!r} at {pos}')
        out.append(m.group(1))
        pos = m.end()
        while pos < len(s) and s[pos] == ' ':
            pos += 1
    return out


def eval_bidmas(s):
    toks = _tokens(s)
    i = 0

    def peek():
        return toks[i] if i < len(toks) else None

    def take():
        nonlocal i
        t = toks[i]
        i += 1
        return t

    def expr():
        v = term()
        while peek() in ('+', '-'):
            o = take()
            w = term()
            v = v + w if o == '+' else v - w
        return v

    def term():
        v = unary()
        while peek() in ('*', '/'):
            o = take()
            w = unary()
            if o == '*':
                v = v * w
            else:
                if w == 0:
                    raise Unclear('division by zero')
                v = v / w
                if v.q != 1:
                    raise Unclear(f'inexact division in {s!r}')
        return v

    def unary():
        if peek() == '-':
            take()
            return -unary()
        if peek() == '+':
            take()
            return unary()
        return power()

    def power():
        b = atom()
        if peek() == '^':
            take()
            e = unary()  # right-associative; exponent may carry its own sign
            return b ** e
        return b

    def atom():
        t = take()
        if t == '(':
            v = expr()
            if take() != ')':
                raise Unclear('unbalanced brackets')
            return v
        if t.isdigit():
            return Integer(int(t))
        raise Unclear(f'unexpected token {t!r} in {s!r}')

    v = expr()
    if i != len(toks):
        raise Unclear(f'trailing tokens in {s!r}')
    return R(v)


def order_ops(level, inp):
    v = eval_bidmas(inp['expr'])
    if v.q != 1:
        raise Unclear(f'non-integer result {v}')
    return v


def fp_crate(level, inp):
    total = int(inp['boxes']) * int(inp['per'])
    steps = [('A1.long-mult', str(total))]
    left = total
    for u in inp['used']:
        left -= int(u)
        steps.append(('A1.subtract', str(left)))
    return {'value': str(left), 'steps': steps}


REGISTRY = {
    'A1.place-value': place_value,
    'A1.round-whole': round_whole,
    'A1.add': add,
    'A1.subtract': subtract,
    'A1.times-tables': times_tables,
    'A1.long-mult': long_mult,
    'A1.long-div': long_div,
    'A1.order-ops': order_ops,
    'A1.fp-crate': fp_crate,
}
