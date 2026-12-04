"""Oracle for A7 Negative numbers. Written from Topic Map v5.1 §A7, §5, Contract §3.1 and data/specs/A7.md."""
from common import R, num, apply_ops, Unclear


def number_line(level, inp):
    nums = [int(x) for x in inp['nums']]
    desc = str(inp['order']).startswith('desc')
    return [str(x) for x in sorted(nums, reverse=desc)]


def add_sub(level, inp):
    if 'nums' in inp:
        return apply_ops(inp['nums'], inp['ops'])
    if 'start' in inp and 'changes' in inp:
        return num(inp['start']) + sum(num(c) for c in inp['changes'])
    raise Unclear('unknown add-sub shape')


MD_CTX_NEG = {'cool', 'bill', 'dive'}


def mult_div(level, inp):
    if 'nums' in inp:
        v = apply_ops(inp['nums'], inp['ops'])
        if v.q != 1:
            raise Unclear(f'non-integer result {v}')
        return v
    ctx = inp.get('ctx')
    if ctx in MD_CTX_NEG:
        return -num(inp['a']) * num(inp['b'])
    if ctx == 'debt':
        return (-num(inp['a']) * num(inp['b'])) / num(inp['b'])
    raise Unclear(f'mult-div ctx {ctx}')


def abs_(level, inp):
    f = inp['form']
    n = [num(x) for x in inp['n']]
    if f == 'one':
        return abs(n[0])
    if f == 'sum':
        return abs(n[0]) + abs(n[1])
    if f in ('diffIn', 'gap'):
        return abs(n[0] - n[1])
    if f == 'diffOut':
        return abs(n[0]) - abs(n[1])
    if f == 'prod':
        return abs(n[0] * n[1])
    if f == 'chain':
        return abs(n[0] - n[1]) - abs(n[2])
    if f == 'sum3':
        return abs(n[0] + n[1] - n[2])
    raise Unclear(f'abs form {f}')


def signed_fractions(level, inp):
    return apply_ops(inp['terms'], inp['ops'])


def fp_temperature(level, inp):
    start, rate, hours = num(inp['start']), num(inp['rate']), num(inp['hours'])
    drop = -rate * hours
    v = start + drop
    steps = [('A7.mult-div', drop), ('A7.add-sub', v)]
    if 'rise' in inp and inp['rise'] is not None:
        v = v + num(inp['rise'])
        steps.append(('A7.add-sub', v))
    return {'value': v, 'steps': steps}


REGISTRY = {
    'A7.number-line': number_line,
    'A7.add-sub': add_sub,
    'A7.mult-div': mult_div,
    'A7.abs': abs_,
    'A7.signed-fractions': signed_fractions,
    'A7.fp-temperature': fp_temperature,
}
