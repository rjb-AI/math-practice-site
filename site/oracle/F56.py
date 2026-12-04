"""Oracle for F56 Counting. Written from Topic Map v5.1 §F56, Contract §3.1 and data/specs/F56.md."""
from collections import Counter
from sympy import factorial, binomial, ff
from common import R, Unclear


def P(n, r):
    return ff(int(n), int(r)) if 0 <= int(r) <= int(n) else 0


def C(n, r):
    return binomial(int(n), int(r)) if 0 <= int(r) <= int(n) else 0


def product_rule(level, inp):
    k = inp['kind']
    if k == 'menu':
        v = 1
        for c in inp['counts']:
            v *= int(c)
        return R(v)
    if k == 'code':
        return R(26 ** int(inp['letters']) * 10 ** int(inp['digits']))
    if k == 'norep':
        return R(P(inp.get('pool') or 10, inp['k']))
    if k == 'firstnz':
        return R(9 * 10 ** (int(inp['k']) - 1))
    if k in ('even', 'odd'):
        return R(9 * 10 ** (int(inp['k']) - 2) * 5)
    raise Unclear(f'product-rule kind {k}')


def factorial_(level, inp):
    k = inp['kind']
    if k == 'fact':
        return R(factorial(int(inp['n'])))
    if k == 'ratio':
        return R(factorial(int(inp['n']))) / factorial(int(inp['m']))
    if k == 'ratio2':
        a, b, n = int(inp['a']), int(inp['b']), int(inp['n'])
        if a + b != n:
            raise Unclear('a + b != n')
        return R(factorial(n)) / (factorial(a) * factorial(b))
    raise Unclear(f'factorial kind {k}')


def permutations(level, inp):
    k = inp['kind']
    n = int(inp['n'])
    if k == 'arrange':
        return R(factorial(n))
    if k == 'npr':
        return R(P(n, inp['r']))
    if k == 'together':
        return R(2 * factorial(n - 1))
    if k == 'apart':
        return R(factorial(n) - 2 * factorial(n - 1))
    if k == 'first':
        return R(P(n - 1, int(inp['r']) - 1))
    raise Unclear(f'permutations kind {k}')


def combinations(level, inp):
    k = inp['kind']
    n, r = int(inp['n']), int(inp['r'])
    if k == 'ncr':
        return R(C(n, r))
    if k == 'include':
        return R(C(n - 1, r - 1))
    if k == 'exclude':
        return R(C(n - 1, r))
    if k == 'notboth':
        return R(C(n, r) - C(n - 2, r - 2))
    if k == 'atleast':
        return R(C(n, r) - C(n - int(inp['w']), r))
    raise Unclear(f'combinations kind {k}')


def _multiset(chars):
    v = factorial(len(chars))
    for c in Counter(chars).values():
        v /= factorial(c)
    return R(v)


def repeats(level, inp):
    k = inp['kind']
    w = list(str(inp['w']))
    if k == 'all':
        return _multiset(w)
    if k == 'start':
        w.remove(inp['ch'])
        return _multiset(w)
    if k == 'together':
        ch = inp['ch']
        if w.count(ch) != 2:
            raise Unclear(f'{ch} appears {w.count(ch)} times')
        rest = [c for c in w if c != ch] + ['\0BLOCK']
        return _multiset(rest)
    raise Unclear(f'repeats kind {k}')


def fp_team(level, inp):
    n1, n2, k, j = (int(inp[x]) for x in ('n1', 'n2', 'k', 'j'))
    a, b = R(C(n1, j)), R(C(n2, k - j))
    return {'value': a * b, 'steps': [('F56.combinations', a), ('F56.combinations', b),
                                      ('F56.product-rule', a * b)]}


REGISTRY = {
    'F56.product-rule': product_rule,
    'F56.factorial': factorial_,
    'F56.permutations': permutations,
    'F56.combinations': combinations,
    'F56.repeats': repeats,
    'F56.fp-team': fp_team,
}
