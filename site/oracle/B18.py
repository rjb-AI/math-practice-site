"""Oracle for B18 Quadratic equations (Topic Map B18 + data/specs/B18.md)."""
from sympy import Symbol, Poly, roots, sqrt, expand, factorint, igcd, Integer, solve, Rational
from common import R, num, Unclear
from alg import TemplExprV, DecV, UList, X, surd_ok, P, canon_num, tex


def poly_roots(e):
    """Distinct real roots of a polynomial in x (exact)."""
    p = Poly(expand(e), X)
    rs = roots(p)
    if sum(rs.values()) != p.degree():
        raise Unclear(f'roots of {e} not all found')
    return [r for r in rs if r.is_real]


def rational_roots(e):
    rs = poly_roots(e)
    if any(not r.is_Rational for r in rs):
        raise Unclear(f'irrational root of {e}')
    return sorted(rs)


def factor_solve(level, inp):
    f = inp['form']
    if f == 'std':
        a, b, c = inp['q']
        e = a * X ** 2 + b * X + c
    elif f == 'rearr':
        (a, b, c), (d, ee, ff) = inp['l'], inp['r']
        e = (a - d) * X ** 2 + (b - ee) * X + (c - ff)
    elif f == 'brk':
        p, q = inp['u']
        s, t = inp['v']
        e1, f1 = inp['r']
        e = (p * X + q) * (s * X + t) - (e1 * X + f1)
    else:
        raise Unclear(f'form {f}')
    return rational_roots(e)


def sqrt_split(S):
    """S = c²·d with d square-free."""
    c, d = 1, 1
    for p, m in factorint(int(S)).items():
        c *= p ** (m // 2)
        d *= p ** (m % 2)
    return c, d


def surd_form(pattern):
    def f(gb):
        # the √ box is the last-but-one or last box depending on pattern; check every √ box
        idx = [i for i, _ in enumerate(gb)]
        boxes = [b for b in gb]
        # pattern positions of boxes that follow √
        pos, k = [], 0
        for i, ch in enumerate(pattern):
            if ch == '_':
                if pattern[i - 1:i] == '√':
                    pos.append(k)
                k += 1
        for i in pos:
            b = str(boxes[i]).strip()
            if b and not surd_ok(b):
                return f'surd box {b!r} not square-free ≥ 2'
        for b in boxes:
            v = P(b) if str(b).strip() else Integer(1)
            if not v.is_Integer:
                return f'box {b!r} not whole'
        return None
    return f


def surd_item(n, c, d):
    pat = '_ + _√_'
    return TemplExprV(n + c * sqrt(d), [str(n), str(c), str(d)], pat, form=surd_form(pat))


def sqrt_method(level, inp):
    k, m, p, q, r = (inp[x] for x in 'kmpqr')
    S = R(r - q, k)
    if S <= 0 or S.q != 1:
        raise Unclear(f'S = {S} not a positive whole number')
    rts = poly_roots(k * (m * X + p) ** 2 + q - r)
    if level <= 2:
        if any(not z.is_Rational for z in rts):
            raise Unclear('L1–2 expects rational roots')
        return sorted(rts)
    if m != 1:
        raise Unclear('L3–4 expects m = 1')
    c, d = sqrt_split(S)
    if d == 1:
        raise Unclear('S is a square at L3–4')
    items = [surd_item(-p, c, d), surd_item(-p, -c, d)]
    for it in items:  # cross-check against the actual roots
        assert any(expand(it.v - z) == 0 for z in rts)
    return items


def complete_square(level, inp):
    a, b, c = inp['a'], inp['b'], inp['c']
    p = R(b, 2 * a)
    q = c - R(b * b, 4 * a)
    v = a * X ** 2 + b * X + c
    assert expand(a * (X + p) ** 2 + q - v) == 0
    pat = '_(x + _)² + _'
    return TemplExprV(v, [canon_num(a), canon_num(p), canon_num(q)], pat,
                      form=lambda gb: None if P(gb[0] or '1') == a else f'a box {gb[0]} should be {a} (take a out)')


def formula(level, inp):
    a, b, c = inp['a'], inp['b'], inp['c']
    D = b * b - 4 * a * c
    if D <= 0:
        raise Unclear(f'D = {D}')
    rts = [(-b + sqrt(D)) / (2 * a), (-b - sqrt(D)) / (2 * a)]
    if level <= 3:
        return [DecV(z, sf=3) for z in rts]
    k, m = sqrt_split(D)
    if m == 1:
        raise Unclear('D square')
    n, cc, e = -b, k, 2 * a
    g = igcd(igcd(abs(n), cc), abs(e))
    n, cc, e = n // g, cc // g, e // g
    if e < 0:
        n, cc, e = -n, -cc, -e
    pat = '(_ + _√_)/_'

    def form(gb):
        msg = surd_form(pat)(gb)
        if msg:
            return msg
        nn, c1, _d, ee = (int(P(x)) for x in gb)
        if ee < 2:
            return f'bottom {ee} should be ≥ 2'
        if igcd(igcd(abs(nn), abs(c1)), ee) != 1:
            return 'common factor top and bottom'
        return None
    return [TemplExprV(z, [str(n), str(s * cc), str(m), str(e)], pat, form=form)
            for z, s in ((rts[0], 1), (rts[1], -1))]


def discriminant(level, inp):
    a, b, c = inp['a'], inp['b'], inp['c']
    D = b * b - 4 * a * c
    return {'a': Integer(D), 'b': '2 real roots' if D > 0 else '1 repeated root' if D == 0 else 'no real roots'}


def vertex(a, b, c):
    xv = R(-b, 2 * a)
    return [xv, a * xv ** 2 + b * xv + c]


def turning_point(level, inp):
    k = inp['kind']
    if k == 'std':
        return vertex(inp['a'], inp['b'], inp['c'])
    if k == 'fact':
        a, r1, r2 = inp['a'], inp['r1'], inp['r2']
        return vertex(a, -a * (r1 + r2), a * r1 * r2)
    if k == 'ball':
        return vertex(-5, inp['u'], inp['h0'])
    raise Unclear(f'kind {k}')


def sketch(level, inp):
    f = inp['form']
    if f == 'vertex':
        a, p, q = inp['a'], inp['p'], inp['q']
        coeffs = (a, -2 * a * p, a * p * p + q)
    elif f == 'std':
        coeffs = (inp['a'], inp['b'], inp['c'])
    elif f == 'fact':
        a, r1, r2 = inp['a'], inp['r1'], inp['r2']
        coeffs = (a, -a * (r1 + r2), a * r1 * r2)
    else:
        raise Unclear(f'form {f}')
    a, b, c = coeffs
    x0 = inp['x0']
    v = vertex(a, b, c)
    if x0 == 2 and v[0] != 0:
        raise Unclear('x0 = 2 but the vertex is not on the y-axis')
    return {'a': v, 'b': [Integer(x0), Integer(a * x0 * x0 + b * x0 + c)]}


def form_solve(level, inp):
    k = inp['kind']
    t = X
    if k == 'rect':
        e = X * (X + inp['k']) - inp['A']
    elif k == 'rect2':
        e = (inp['m'] * X + inp['p']) * (X + inp['q']) - inp['A']
    elif k == 'ball':
        e = inp['h0'] + inp['u'] * X - 5 * X ** 2
    elif k == 'path':
        e = (inp['L'] + 2 * X) * (inp['W'] + 2 * X) - inp['T']
    else:
        raise Unclear(f'kind {k}')
    pos = [z for z in poly_roots(e) if z > 0]
    if len(pos) != 1:
        raise Unclear(f'{len(pos)} positive roots')
    if k == 'rect2':
        z = pos[0]
        if not (inp['m'] * z + inp['p'] > 0 and z + inp['q'] > 0):
            raise Unclear('a side is not positive at the root')
    return DecV(pos[0], sf=3)


def fp_complete_square(level, inp):
    a, p, S = inp['a'], inp['p'], inp['S']
    e = a * X ** 2 - 2 * a * p * X + a * (p * p - S)
    s1 = TemplExprV(e, [str(a), tex(X ** 2 - 2 * p * X), str(p * p - S)], '_(_ + _)')
    s2 = TemplExprV(X ** 2 - 2 * p * X + p * p - S, ['1', str(-p), str(-S)], '_(x + _)² + _')
    c, d = sqrt_split(S)
    if d == 1:
        rts = [Integer(p + c), Integer(p - c)]
        return {'value': UList(rts), 'steps': [('B11.common-factor', s1), ('B18.complete-square', s2),
                                               ('B18.sqrt-method', UList(rts))]}
    pat = '_ + _√_'
    s3 = UList([TemplExprV(p + sqrt(S), [str(p), '1', str(S)], pat),
                TemplExprV(p - sqrt(S), [str(p), '-1', str(S)], pat)])
    s4 = TemplExprV(sqrt(S), [str(c), str(d)], '_√_', form=lambda gb: None if surd_ok(gb[1]) else 'surd not simplest')
    ans = UList([surd_item(p, c, d), surd_item(p, -c, d)])
    return {'value': ans, 'steps': [('B11.common-factor', s1), ('B18.complete-square', s2),
                                    ('B18.sqrt-method', s3), ('A8.surd-simplify', s4)]}


REGISTRY = {
    'B18.factor-solve': factor_solve,
    'B18.sqrt-method': sqrt_method,
    'B18.complete-square': complete_square,
    'B18.formula': formula,
    'B18.discriminant': discriminant,
    'B18.turning-point': turning_point,
    'B18.sketch': sketch,
    'B18.form-solve': form_solve,
    'B18.fp-complete-square': fp_complete_square,
}
