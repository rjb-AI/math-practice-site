"""Cross-check the expression checker against SymPy.

Reads pairs.json (written by pairs.mjs: expected value, learner input, form, and this checker's verdict),
recomputes value-equality and form with SymPy, and prints the agreement.
Run from the site folder:  node tests/check/sympy/pairs.mjs && python3 -I tests/check/sympy/crosscheck.py
"""
import json, re, sys, pathlib
from sympy import (Symbol, Abs, E, pi, log, sqrt, sin, cos, tan, asin, acos, atan, exp, Poly, Add, Mul, Pow,
                   simplify, expand, fraction, gcd, Integer, Rational, nsimplify)
from sympy.parsing.sympy_parser import parse_expr

HERE = pathlib.Path(__file__).resolve().parent
FUNCS = {'Abs': Abs, 'log': log, 'sqrt': sqrt, 'sin': sin, 'cos': cos, 'tan': tan, 'asin': asin, 'acos': acos,
         'atan': atan, 'exp': exp, 'log10': lambda x: log(x, 10), 'log2': lambda x: log(x, 2), 'pi': pi, 'e': E}


def to_sympy(text, evaluate=True):
    t = text.replace('^', '**').replace('abs(', 'Abs(')
    names = set(re.findall(r'[A-Za-z_]\w*', t)) - set(FUNCS)
    local = dict(FUNCS)
    for n in names:
        local[n] = Symbol(n, real=True)
    return parse_expr(t, local_dict=local, evaluate=evaluate)


def gens_of(e):
    return sorted(e.free_symbols, key=lambda s: s.name)


def equal(a, b):
    d = simplify(a - b)
    if d == 0:
        return True
    try:
        return bool(d.equals(0))
    except Exception:
        return False


def is_monomial(term):
    if term.has(Add):
        return False
    g = gens_of(term)
    if not g:
        return True
    try:
        return len(Poly(term.doit(), *g).terms()) == 1
    except Exception:
        return False


def expanded_ok(u):
    terms = Add.make_args(u)
    if not all(is_monomial(t) for t in terms):
        return False
    ev = expand(u.doit())
    return len(Add.make_args(ev)) == len(terms)


def factored_ok(u):
    e = u
    factors = Mul.make_args(e)
    for f in factors:
        if f.is_Pow and f.exp.is_Integer and f.exp > 0:
            f = f.base
        if f.is_Pow and f.exp.is_negative:
            return False  # a division at top level
        g = gens_of(f)
        if not g:
            v = f.doit()
            if not (v.is_Integer or v == -1):
                return False
            continue
        if not f.has(Add):
            continue
        try:
            p = Poly(f.doit(), *g)
        except Exception:
            return False
        if p.domain.is_QQ and not all(c.is_Integer for c in p.coeffs()):
            return False
        if abs(p.content()) != 1:
            return False
        if len(p.terms()) == 1:
            continue
        # a common letter in every term
        if any(all(m[i] > 0 for m in p.monoms()) for i in range(len(g))):
            return False
        if not p.is_irreducible:
            return False
    return True


def simplified_ok(u, expected):
    if not gens_of(fraction(expected)[1]):  # polynomial answer: expanded and collected
        return expanded_ok(u)
    if u.is_Add and any(gens_of(fraction(t, exact=True)[1]) for t in Add.make_args(u)):
        return False  # not a single fraction
    n, d = fraction(u, exact=True)
    g = gcd(expand(n.doit()), expand(d.doit()))
    return g in (1, -1)


def main():
    pairs = json.loads((HERE / 'pairs.json').read_text())
    agree_eq = agree_all = 0
    rows = []
    for p in pairs:
        mine = 'correct' if p['verdict'] in ('correct', 'correct-note') else p['verdict']
        if p['inputText'] is None:
            sym = 'wrong'  # unreadable for the normaliser; SymPy gets nothing to parse
            eq = False
        else:
            e = to_sympy(p['expectedText'])
            i = to_sympy(p['inputText'])
            eq = equal(e, i)
            if not eq:
                sym = 'wrong'
            else:
                u = to_sympy(p['inputText'], evaluate=False)
                ok = {'any': lambda: True, 'expanded': lambda: expanded_ok(u), 'factored': lambda: factored_ok(u),
                      'simplified': lambda: simplified_ok(u, e)}[p['form']]()
                sym = 'correct' if ok else 'right-value'
        same_eq = (mine != 'wrong') == eq
        agree_eq += same_eq
        agree_all += mine == sym
        if mine != sym:
            rows.append(f"  {p['form']:10} {p['tag']:22} expected {p['expected']!r:32} input {p['input']!r:34} checker={mine:12} sympy={sym}")
    n = len(pairs)
    print(f'pairs: {n}')
    print(f'value agreement (equal / not equal): {agree_eq}/{n}')
    print(f'verdict agreement (value and form): {agree_all}/{n}')
    if rows:
        print('disagreements:')
        print('\n'.join(rows))
    return 0 if agree_all == n else 1


if __name__ == '__main__':
    sys.exit(main())
