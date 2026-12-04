"""Oracle for A2 Factors and multiples (Topic Map A2 + data/specs/A2.md)."""
from sympy import divisors, factorint, isprime, Integer
from common import gcd, lcm, Unclear

OPTIONS = [2, 3, 4, 5, 6, 9, 10]


def divisibility(level, inp):
    n = int(inp['n'])
    ans = [str(d) for d in OPTIONS if n % d == 0]
    if not ans:
        raise Unclear(f'{n}: no option divides it (spec says never empty)')
    return ans


def list_factors(level, inp):
    return [str(d) for d in divisors(int(inp['n']))]


def prime_test(level, inp):
    return 'prime' if isprime(int(inp['n'])) else 'not prime'


def factor_boxes(n):
    f = factorint(int(n))
    primes = [2, 3, 5] + sorted(p for p in f if p > 5)
    return {'boxes': [str(f.get(p, 0)) for p in primes],
            'pattern': ' × '.join(f'{p}^_' for p in primes)}


def prime_factorise(level, inp):
    return factor_boxes(inp['n'])  # boxes + the concrete pattern (checked against params)


def hcf(level, inp):
    return Integer(gcd(*inp['nums']))


def lcm_(level, inp):
    return Integer(lcm(*inp['nums']))


def fp_hcf_lcm(level, inp):
    a, b = int(inp['a']), int(inp['b'])
    h, l = gcd(a, b), lcm(a, b)
    steps = [('A2.prime-factorise', factor_boxes(a)['boxes']),
             ('A2.prime-factorise', factor_boxes(b)['boxes']),
             ('A2.hcf', str(h)), ('A2.lcm', str(l))]
    return {'value': {'a': str(h), 'b': str(l)}, 'steps': steps}


REGISTRY = {
    'A2.divisibility': divisibility,
    'A2.list-factors': list_factors,
    'A2.prime-test': prime_test,
    'A2.prime-factorise': prime_factorise,
    'A2.hcf': hcf,
    'A2.lcm': lcm_,
    'A2.fp-hcf-lcm': fp_hcf_lcm,
}
