"""Algebra helpers for the B-topic oracles (expressions, intervals, points, expr templates).

Written from CONTRACT.md §3.1 and Topic Map §2/§5 only.

Expected values that need more than a plain number/string comparison are returned as
`Check` objects; run.py calls `exp.oracle_check(got, spec, path)` (the generic hook) and
treats a returned message as a disagreement ("FORM ..." messages count as form problems).
"""
import re
from decimal import Decimal
from sympy import (Symbol, Integer, Rational, sqrt, Abs, log, exp, pi, E, simplify, expand,
                   factor_list, together, fraction, Poly, Add, Mul, Pow, Number, gcd as sgcd,
                   nsimplify, oo, Interval, Union, FiniteSet, S, cancel, sympify, Expr)
from sympy.parsing.sympy_parser import (parse_expr, standard_transformations, convert_xor,
                                        implicit_multiplication, implicit_application, rationalize)
from common import R, num, round_half_up, Unclear

X = Symbol('x')

_FUNCS = {'sqrt': sqrt, 'abs': Abs, 'Abs': Abs, 'log': log, 'ln': log, 'exp': exp,
          'pi': pi, 'e': E}
_TRANS = standard_transformations + (implicit_multiplication, implicit_application,
                                     convert_xor, rationalize)
_ID = re.compile(r'[A-Za-z_][A-Za-z_0-9]*')


def norm(s):
    s = str(s)
    for a, b in (('−', '-'), ('–', '-'), ('×', '*'), ('·', '*'), ('÷', '/'), ('²', '^2'),
                 ('³', '^3'), ('√', 'sqrt'), ('∞', 'inf'), ('π', 'pi')):
        s = s.replace(a, b)
    return s.strip()


def P(s, evaluate=True):
    """Parse math.js-style text (also a number) into SymPy, exactly. Multi-letter names are one
    symbol (math.js), except function names; decimals become Rationals."""
    if isinstance(s, Expr):
        return s
    if isinstance(s, (int, Rational)):
        return Integer(s) if isinstance(s, int) else s
    t = norm(s)
    if t == '':
        raise ValueError('empty expression')
    loc = {}
    for name in set(_ID.findall(t)):
        loc[name] = _FUNCS[name] if name in _FUNCS else Symbol(name)
    return parse_expr(t, local_dict=loc, transformations=_TRANS, evaluate=evaluate)


def equal(a, b):
    try:
        d = P(a) - P(b)
        if d == 0 or expand(d) == 0:
            return True
        if cancel(together(d)) == 0:
            return True
        if simplify(d) == 0:
            return True
        # letters in formulas are positive (B12.rearrange domain), so √(P/R) = √P/√R
        pos = {s_: Symbol(s_.name, positive=True) for s_ in d.free_symbols}
        return simplify(d.xreplace(pos)) == 0
    except Exception:
        return False


def tex(e):
    return str(e).replace('**', '^')


# ---------------------------------------------------------------- form checks
def _flat_add(e):
    if isinstance(e, Add):
        out = []
        for a in e.args:
            out += _flat_add(a)
        return out
    return [e]


def _has_bracket_product(e):
    """A Mul with an Add factor, or a Pow of an Add with a positive integer exponent."""
    for node in _walk(e):
        if isinstance(node, Mul) and any(isinstance(a, Add) for a in node.args):
            # a numeric negation of a single term is fine; any Add inside a product is not
            return True
        if isinstance(node, Pow) and isinstance(node.base, Add) and node.exp.is_Integer and node.exp > 0:
            return True
    return False


def _walk(e):
    yield e
    for a in getattr(e, 'args', ()):
        yield from _walk(a)


def n_terms(e):
    return len([t for t in Add.make_args(expand(e)) if t != 0])


def form_expanded(got):
    raw = P(got, evaluate=False)
    if _has_bracket_product(raw):
        return 'not expanded (brackets left)'
    if len(_flat_add(raw)) != n_terms(P(got)):
        return 'like terms not collected'
    return None


def form_collected(got):
    """'simplified' for polynomial answers: like terms collected (brackets allowed only if the
    expression doesn't simplify further, which for these topics means none)."""
    raw = P(got, evaluate=False)
    terms = _flat_add(raw)
    if _has_bracket_product(raw):
        return 'brackets left (not simplified)'
    if len(terms) != n_terms(P(got)):
        return 'like terms not collected'
    return None


def _is_const(e):
    return e.free_symbols == set()


def form_lowest_terms(got, one_fraction=False):
    """Algebraic fraction in simplest form: no common factor top and bottom."""
    raw = P(got, evaluate=False)
    if one_fraction:
        terms = _flat_add(raw)
        if len(terms) > 1 and any(fraction(together(P(str(t))))[1].free_symbols for t in terms):
            return 'not written as one fraction'
    e = P(got)
    n, d = fraction(together(e))
    g = sgcd(expand(n), expand(d))
    if not _is_const(g):
        return f'common factor {g} left top and bottom'
    # numeric common factor across all coefficients of top and bottom
    try:
        syms = sorted(e.free_symbols, key=str)
        if syms and d.free_symbols:
            cn = Poly(expand(n), *syms).content() if n.free_symbols else abs(n)
            cd = Poly(expand(d), *syms).content()
            from sympy import igcd
            if Rational(cn).q == 1 and Rational(cd).q == 1 and igcd(int(cn), int(cd)) > 1:
                return 'numeric common factor left top and bottom'
    except Exception:
        pass
    return None


def _factors(raw):
    """Flatten a raw product into (factor, exponent) pairs."""
    out = []
    if isinstance(raw, Mul):
        for a in raw.args:
            out += _factors(a)
    elif isinstance(raw, Pow) and raw.exp.is_Integer and raw.exp > 0:
        out += [(f, k * int(raw.exp)) for f, k in _factors(raw.base)]
    else:
        out.append((raw, 1))
    return out


def form_factored(got):
    """Product of factors with integer coefficients, each irreducible over the integers and
    primitive (common number taken out)."""
    raw = P(got, evaluate=False)
    syms = sorted(P(got).free_symbols, key=str)
    if not syms:
        return None
    for f, _k in _factors(raw):
        fe = P(str(f))  # evaluate the factor alone
        if _is_const(fe):
            if not fe.is_Integer:
                return f'non-integer constant factor {fe}'
            continue
        try:
            p = Poly(expand(fe), *syms)
        except Exception:
            return f'factor {fe} is not a polynomial'
        if any(not c.is_Integer for c in p.coeffs()):
            return f'factor {fe} has non-integer coefficients'
        if p.content() != 1:
            return f'common number {p.content()} left inside {fe}'
        c, fl = factor_list(expand(fe))
        if len(fl) > 1 or (fl and fl[0][1] > 1):
            return f'factor {fe} can be factored further'
    return None


FORMS = {'expanded': form_expanded, 'simplified': form_collected, 'collected': form_collected,
         'factored': form_factored, 'lowest': form_lowest_terms,
         'one-fraction': lambda g: form_lowest_terms(g, one_fraction=True), 'any': lambda g: None,
         None: lambda g: None}


# ---------------------------------------------------------------- Check objects
class Check:
    def oracle_check(self, got, spec, path):  # pragma: no cover
        raise NotImplementedError

    def __repr__(self):
        return f'{type(self).__name__}({self.show()})'

    def show(self):
        return ''


class ExprV(Check):
    """An expression answer: symbolic equality plus an optional form check."""

    def __init__(self, e, form=None):
        self.e = P(e) if isinstance(e, str) else sympify(e)
        self.form = form

    def show(self):
        return tex(self.e)

    def oracle_check(self, got, spec, path):
        if not isinstance(got, str):
            return f'expected an expression string, got {got!r}'
        try:
            g = P(got)
        except Exception as ex:
            return f'unparseable expression {got!r} ({ex})'
        if not equal(g, self.e):
            return f'value {got!r} != {tex(self.e)}'
        form = self.form
        if form is None and isinstance(spec, dict):
            for k in ('factored', 'expanded', 'simplified'):
                if spec.get(k) or spec.get('form') == k:
                    form = k
        msg = FORMS[form](got) if callable(FORMS.get(form)) else None
        if msg:
            return f'FORM right value but {got!r}: {msg} (form={form})'
        return None


class NumV(Check):
    """An exact number (possibly a surd). A decimal string from the generator is accepted at the
    stated sf/dp (default 3 sf, Topic Map §2 'Default accuracy') only when the value isn't exact-rational."""

    def __init__(self, v, sf=None, dp=None):
        self.v = sympify(v) if not isinstance(v, str) else P(v)
        self.sf, self.dp = sf, dp

    def show(self):
        return tex(self.v)

    def oracle_check(self, got, spec, path):
        try:
            g = P(got)
        except Exception:
            return f'unparseable number {got!r}'
        if equal(g, self.v):
            if self.v.is_Rational and isinstance(got, str):
                canon = canon_num(self.v)
                if norm(got).replace(' ', '') != canon:
                    return f'FORM right value but {got!r} is not canonical {canon!r}'
            return None
        if not self.v.is_Rational or self.sf or self.dp:
            sf = self.sf if (self.sf or self.dp) else 3
            want = round_irr(self.v, sf=sf if not self.dp else None, dp=self.dp)
            try:
                if Decimal(norm(got)) == Decimal(want):
                    return None
            except Exception:
                pass
            return f'value {got!r} != {tex(self.v)} (~{want})'
        return f'value {got!r} != {canon_num(self.v)}'


def canon_num(v):
    v = Rational(v)
    return str(v.p) if v.q == 1 else f'{v.p}/{v.q}'


def round_irr(v, sf=None, dp=None):
    """Round half up an exact (possibly irrational) value via a 60-digit evaluation."""
    v = sympify(v)
    if v.is_Rational:
        return format(round_half_up(v, dp=dp, sf=sf), 'f')
    approx = Rational(str(v.evalf(60)))
    return format(round_half_up(approx, dp=dp, sf=sf), 'f')


class DecV(Check):
    """A rounded decimal of an exact (possibly irrational) value, string compared after rounding."""

    def __init__(self, v, sf=None, dp=None, strict=True):
        self.v, self.sf, self.dp, self.strict = sympify(v), sf, dp, strict

    def show(self):
        return round_irr(self.v, self.sf, self.dp)

    def oracle_check(self, got, spec, path):
        sf, dp = self.sf, self.dp
        if isinstance(spec, dict):
            sf = spec.get('sf', sf) if isinstance(spec.get('sf', sf), int) else sf
            dp = spec.get('dp', dp) if isinstance(spec.get('dp', dp), int) else dp
        want = round_irr(self.v, sf=sf if dp is None else None, dp=dp)
        try:
            if Decimal(norm(got)) != Decimal(want):
                return f'value {got!r} != {want} (exact {tex(self.v)})'
        except Exception:
            return f'not a decimal {got!r}'
        if self.strict and norm(got) != want:
            return f'FORM right value but {got!r} should be written {want!r} (sig. figs kept)'
        return None


class PointV(Check):
    def __init__(self, *coords, sf=None):
        self.c = [sympify(c) for c in coords]
        self.sf = sf

    def show(self):
        return '(' + ', '.join(tex(c) for c in self.c) + ')'

    def oracle_check(self, got, spec, path):
        if not isinstance(got, (list, tuple)) or len(got) != len(self.c):
            return f'expected point {self.show()}, got {got!r}'
        for i, (e, g) in enumerate(zip(self.c, got)):
            m = NumV(e, sf=self.sf).oracle_check(g, {}, path)
            if m:
                return f'coord {i}: {m}'
        return None


# ---------------------------------------------------------------- intervals
_IV = re.compile(r'^\s*([\(\[])\s*([^,]+?)\s*,\s*([^,]+?)\s*([\)\]])\s*$')


def parse_interval(s):
    s = norm(s)
    parts = re.split(r'\s+U\s+|∪', s)
    out = S.EmptySet
    pieces = []
    for p in parts:
        m = _IV.match(p)
        if not m:
            raise ValueError(f'bad interval {p!r}')
        lb, a, b, rb = m.groups()
        av = -oo if a.replace(' ', '') in ('-inf', '-infinity') else P(a)
        bv = oo if b.replace(' ', '') in ('inf', '+inf', 'infinity') else P(b)
        if av == -oo and lb == '[' or bv == oo and rb == ']':
            raise ValueError(f'closed bracket at infinity in {p!r}')
        pieces.append((lb, a, b, rb))
        out = Union(out, Interval(av, bv, left_open=(lb == '('), right_open=(rb == ')')))
    return out, pieces


def fmt_end(v):
    if v == oo:
        return 'inf'
    if v == -oo:
        return '-inf'
    return tex(v).replace(' ', '')


def fmt_set(st):
    st = sympify(st)
    ivs = list(st.args) if isinstance(st, Union) else [st]
    out = []
    for iv in ivs:
        if isinstance(iv, Interval):
            out.append(('(' if iv.left_open else '[') + fmt_end(iv.start) + ', ' + fmt_end(iv.end)
                       + (')' if iv.right_open else ']'))
        else:
            out.append(str(iv))
    return ' U '.join(out)


class IntervalV(Check):
    def __init__(self, st, dec_ok=False):
        self.s = st
        self.dec_ok = dec_ok

    def show(self):
        return fmt_set(self.s)

    def oracle_check(self, got, spec, path):
        if not isinstance(got, str):
            return f'expected interval string, got {got!r}'
        try:
            g, pieces = parse_interval(got)
        except Exception as ex:
            return f'unreadable interval {got!r}: {ex}'
        if g != self.s:
            return f'value {got!r} != {self.show()}'
        for lb, a, b, rb in pieces:
            for t in (a, b):
                tt = t.replace(' ', '')
                if tt in ('inf', '-inf'):
                    continue
                v = P(t)
                if self.dec_ok and re.fullmatch(r'-?\d+(\.\d*[1-9])?', tt):
                    continue
                if v.is_Rational and tt != canon_num(v):
                    return f'FORM right value but endpoint {t!r} not canonical {canon_num(v)!r}'
        return None


def interval_from_ineq(rel, c):
    """x rel c as a SymPy set; rel in < <= > >=."""
    c = sympify(c)
    return {'<': Interval.open(-oo, c), '<=': Interval(-oo, c, True, False),
            '>': Interval.open(c, oo), '>=': Interval(c, oo, False, True)}[norm_rel(rel)]


def norm_rel(r):
    return {'≤': '<=', '≥': '>=', '=<': '<=', '=>': '>=', 'le': '<=', 'ge': '>=', 'lt': '<',
            'gt': '>'}.get(str(r).strip(), str(r).strip())


def flip(rel):
    return {'<': '>', '>': '<', '<=': '>=', '>=': '<='}[norm_rel(rel)]


# ---------------------------------------------------------------- expr templates
def fill_pattern(pattern, boxes):
    """Substitute boxes into a template pattern ('(x + _)(x + _)', '_√_ / _', 'y = _x + _')
    and return the SymPy value of the right-hand side. An empty √ box means 'no surd' (1)."""
    p = norm(pattern)
    if '=' in p:
        p = p.split('=', 1)[1]
    p = p.replace('…', '')
    out, i = [], 0
    k = 0
    while i < len(p):
        ch = p[i]
        if ch == '_':
            b = boxes[k] if k < len(boxes) else ''
            k += 1
            after_sqrt = p[max(0, i - 4):i] == 'sqrt'
            if str(b).strip() == '':
                b = '1' if after_sqrt else '0'
            out.append('(' + norm(b) + ')')
        else:
            out.append(ch)
        i += 1
    if k != len(boxes):
        raise ValueError(f'pattern {pattern!r} has {k} boxes, value has {len(boxes)}')
    return P(''.join(out))


class TemplExprV(Check):
    """template(kind=expr): the filled pattern must equal the expected expression (any equal
    arrangement passes). `form(boxes)` returns a message for form problems, or None."""

    def __init__(self, value, boxes=None, pattern=None, form=None):
        self.v = sympify(value) if not isinstance(value, str) else P(value)
        self.boxes = boxes
        self.pattern = pattern
        self.form = form

    def show(self):
        return f'{tex(self.v)} boxes={self.boxes}'

    def oracle_check(self, got, spec, path):
        gb = got.get('boxes') if isinstance(got, dict) else got
        if not isinstance(gb, list):
            return f'template value without boxes: {got!r}'
        pat = None
        if isinstance(got, dict) and got.get('pattern'):
            pat = got['pattern']
        elif isinstance(spec, dict) and spec.get('pattern') not in (None, 'shown'):
            pat = spec['pattern']
        if self.pattern and pat is None:
            pat = self.pattern
        if pat is None or (isinstance(pat, list)):
            return f'UNCLEAR no concrete pattern (expected {self.show()})'
        if self.pattern and norm(pat).replace(' ', '') != norm(self.pattern).replace(' ', ''):
            return f'pattern {pat!r} != {self.pattern!r}'
        try:
            gv = fill_pattern(pat, gb)
        except Exception as ex:
            return f'cannot fill pattern {pat!r} with {gb}: {ex}'
        if not equal(gv, self.v):
            return f'value boxes {gb} in {pat!r} = {tex(gv)} != {tex(self.v)} (oracle boxes {self.boxes})'
        for b in gb:
            if str(b).strip() == '':
                continue
            try:
                bv = P(b)
            except Exception:
                return f'FORM unreadable box {b!r}'
            if bv.is_Rational and norm(b).replace(' ', '') != canon_num(bv):
                return f'FORM right value but box {b!r} not canonical {canon_num(bv)!r}'
        if self.form:
            m = self.form(gb)
            if m:
                return f'FORM right value but boxes {gb}: {m} (oracle boxes {self.boxes})'
        return None


def lin_primitive(*pairs):
    """Form rule for factor templates: each bracket (p x + q) has whole numbers, no common
    factor and a positive leading coefficient. pairs: (p, q) as box strings/numbers."""
    from sympy import igcd
    for p, q in pairs:
        pv, qv = P(str(p) if str(p).strip() else '1'), P(str(q) if str(q).strip() else '0')
        if not (pv.is_Integer and qv.is_Integer):
            return f'non-whole numbers in a bracket ({p}, {q})'
        if pv <= 0:
            return f'leading coefficient {p} not positive'
        if igcd(int(pv), int(qv)) > 1:
            return f'common factor left in bracket ({p}x + {q})'
    return None


def surd_ok(n):
    """Square-free whole number >= 2 (simplest surd)."""
    from sympy import factorint
    v = P(str(n))
    if not v.is_Integer or v < 2:
        return False
    return all(m < 2 for m in factorint(int(v)).values())


def bracket_form(pattern, boxes, need_whole=True):
    """Form rules for kind=expr factor templates (Topic Map §2): whole numbers; no common factor
    (number or letter) left inside a bracket; first number of each bracket positive.
    Returns a message or None."""
    from sympy import igcd, gcd_list, Poly
    p = norm(pattern)
    if '=' in p:
        p = p.split('=', 1)[1]
    p = p.replace('sqrt', '√')
    depth, k, cur, groups = 0, 0, None, []
    text = ''
    i = 0
    while i < len(p):
        ch = p[i]
        if ch == '(':
            depth += 1
            if depth == 1:
                cur = {'text': '', 'first': None}
            i += 1
            continue
        if ch == ')':
            depth -= 1
            if depth == 0 and cur is not None:
                groups.append(cur)
                cur = None
            i += 1
            continue
        if ch == '_':
            b = str(boxes[k]).strip() if k < len(boxes) else ''
            k += 1
            if need_whole and b:
                try:
                    bv = P(b)
                    coeff = bv.as_coeff_Mul()[0]
                    if not coeff.is_Integer:
                        return f'box {b!r} is not a whole number'
                except Exception:
                    return f'unreadable box {b!r}'
            if cur is not None:
                if cur['first'] is None and cur['text'].strip() == '':
                    cur['first'] = b or '1'
                prev = p[i - 1] if i else ''
                cur['text'] += '(' + (norm(b) if b else ('1' if prev != '√' else '1')) + ')'
            i += 1
            continue
        if cur is not None:
            cur['text'] += ch
        i += 1
    for g in groups:
        try:
            e = P(g['text'].replace('√', 'sqrt'))
            first = P(g['first'] or '1')
        except Exception as ex:
            return f'unreadable bracket {g["text"]!r}'
        if first.as_coeff_Mul()[0] < 0:
            return f'first number of bracket ({g["text"]}) is negative'
        terms = [t for t in Add.make_args(expand(e)) if t != 0]
        if len(terms) > 1:
            from sympy import gcd_terms
            from functools import reduce
            gg = reduce(lambda a, b: sgcd(a, b), terms)
            if gg not in (1, -1):
                return f'common factor {gg} left in bracket ({g["text"]})'
    return None


class UList(Check):
    """Unordered list of expected items (each a Check or a number/string), for step values."""

    def __init__(self, items):
        self.items = list(items)

    def show(self):
        return repr(self.items)

    def oracle_check(self, got, spec, path):
        if not isinstance(got, list) or len(got) != len(self.items):
            return f'expected {len(self.items)} items {self.items!r}, got {got!r}'
        left = list(got)
        for e in self.items:
            for j, g in enumerate(left):
                if item_ok(e, g):
                    left.pop(j)
                    break
            else:
                return f'unordered list {got!r} has no match for {e!r}'
        return None


def item_ok(e, g):
    if hasattr(e, 'oracle_check'):
        return e.oracle_check(g, {}, '') is None
    if isinstance(e, (list, tuple)):
        return isinstance(g, list) and len(g) == len(e) and all(item_ok(a, b) for a, b in zip(e, g))
    try:
        return num(g) == num(e) if not isinstance(e, str) else norm(g) == norm(e)
    except Exception:
        return False
