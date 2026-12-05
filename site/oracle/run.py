#!/usr/bin/env python3
"""Independent answer-checker ("oracle") runner.  Contract §9.

Usage:  python3 oracle/run.py A3 [A1 A2 ...] [--max=30] [--sub=A3.divide] [--verbose]

Reads out/<Topic>.jsonl (written by `node tools/stress.mjs <Topic>`), recomputes every
answer from `inputs` with the per-sub-skill function in oracle/<Topic>.py (its REGISTRY dict),
and compares it with the generator's `value`:
  * value   - exact (Rational) for integers, fractions, mixed numbers, template boxes;
              decimals rounded half-up to the spec's dp/sf, else exact;
              lists ordered or unordered per spec; choice(multi) as a set.
  * form    - the generator's value string must also be canonical (Contract §3.1):
              "-7/12" not "7/-12", "3" not "3/1", "2 3/4" for mixed numbers, etc.
Full-problem lines (they carry `steps`) are compared on the final value and on every step.
Exit status 1 on any disagreement, oracle error, or sub-skill without an oracle function.
"""
import importlib.util
import json
import os
import sys
from collections import OrderedDict, defaultdict
from decimal import Decimal

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
sys.path.insert(0, HERE)

try:
    import sympy  # noqa: F401
except ImportError:  # pragma: no cover
    print('sympy missing: pip install --break-system-packages sympy')
    sys.exit(2)

from common import (R, num, is_num, fmt_int, fmt_frac, fmt_mixed, fmt_dec,  # noqa: E402
                    round_half_up, Unclear)


class Mismatch(Exception):
    pass


# ---------------------------------------------------------------- spec helpers
def resolve_spec(spec, level):
    """Resolve a typeByLevel spec (stress.mjs normally already resolves it)."""
    if isinstance(spec, dict) and 'typeByLevel' in spec:
        for k, v in spec['typeByLevel'].items():
            lo, _, hi = str(k).replace('–', '-').partition('-')
            hi = hi or lo
            if int(lo) <= level <= int(hi):
                return resolve_spec(v, level)
        raise Unclear(f'no typeByLevel entry for L{level}')
    return spec or {}


def norm_str(s):
    return ' '.join(str(s).replace('−', '-').split())


def custom(exp, got, spec, path):
    """Generic hook: an expected value with an `oracle_check(got, spec, path)` method (see
    oracle/alg.py) does its own comparison; it returns None or a message."""
    msg = exp.oracle_check(got, spec if isinstance(spec, dict) else {}, path)
    if msg:
        if msg.startswith('UNCLEAR'):
            raise Unclear(f'{path}: {msg[8:]}')
        raise Mismatch(f'{path}: {msg}')


# ---------------------------------------------------------------- comparison
def expect_scalar(exp, got, typ, spec, path):
    """exp: oracle value (Rational/int or canonical string); got: generator value."""
    if isinstance(got, (list, dict)):
        raise Mismatch(f'{path}: expected a {typ} string, got {json.dumps(got)}')
    if typ == 'decimal':
        dp, sf = spec.get('dp'), spec.get('sf')
        if isinstance(dp, str) or isinstance(sf, str):  # dp=asked etc. must be resolved by params
            dp = int(dp) if str(dp).isdigit() else None
            sf = int(sf) if str(sf).isdigit() else None
        e = num(exp) if not isinstance(exp, str) else num(exp)
        if dp is None and sf is None:
            ev = e
            gv = num(got)
            if gv != ev:
                raise Mismatch(f'{path}: value {got} != {ev} (exact decimal)')
            return
        er = round_half_up(e, dp=dp, sf=sf)
        try:
            gd = Decimal(norm_str(got))
        except Exception:
            raise Mismatch(f'{path}: not a decimal: {got!r}')
        if gd != er:
            raise Mismatch(f'{path}: value {got} != {er} (rounded dp={dp} sf={sf})')
        return
    if typ == 'choice':
        if norm_str(got) != norm_str(exp):
            raise Mismatch(f'{path}: choice {got!r} != {exp!r}')
        return
    # numeric types
    try:
        gv = num(got)
    except Exception:
        raise Mismatch(f'{path}: unparseable {typ} {got!r}')
    ev = num(exp)
    if gv != ev:
        raise Mismatch(f'{path}: value {got} != {fmt_mixed(ev) if typ == "mixed-number" else fmt_frac(ev)}')
    # form (canonical string)
    if isinstance(exp, str):
        canon = norm_str(exp)
    elif typ == 'integer':
        canon = fmt_int(ev)
    elif typ == 'mixed-number':
        canon = fmt_mixed(ev)
    else:
        canon = fmt_frac(ev)
    if norm_str(got) != canon:
        raise Mismatch(f'{path}: FORM right value but {got!r} is not canonical {canon!r}')


def generic(exp, got, path):
    """Compare without a spec (full-problem lines): numbers by value + canonical-ish form."""
    if hasattr(exp, 'oracle_check'):
        return custom(exp, got, {}, path)
    if isinstance(exp, dict) and 'boxes' in exp and isinstance(got, dict):
        return generic(exp['boxes'], got.get('boxes'), path + '.boxes')
    if isinstance(exp, (list, tuple)):
        if isinstance(got, dict) and 'boxes' in got:
            got = got['boxes']
        if not isinstance(got, list) or len(got) != len(exp):
            raise Mismatch(f'{path}: expected {len(exp)} items {exp!r}, got {json.dumps(got)}')
        for i, (e, g) in enumerate(zip(exp, got)):
            generic(e, g, f'{path}[{i}]')
        return
    if isinstance(exp, dict):
        if not isinstance(got, dict):
            raise Mismatch(f'{path}: expected parts {exp!r}, got {json.dumps(got)}')
        for k in exp:
            if k not in got:
                raise Mismatch(f'{path}: part {k} missing')
            generic(exp[k], got[k], f'{path}.{k}')
        return
    if isinstance(exp, str) and not is_num(exp):
        if norm_str(exp) != norm_str(got):
            raise Mismatch(f'{path}: {got!r} != {exp!r}')
        return
    try:
        gv = num(got)
    except Exception:
        raise Mismatch(f'{path}: unparseable {got!r} (expected {exp})')
    if gv != num(exp):
        raise Mismatch(f'{path}: value {got} != {exp}')
    if isinstance(exp, str) and norm_str(exp) != norm_str(got):
        raise Mismatch(f'{path}: FORM right value but {got!r} is not {exp!r}')


def compare(exp, got, spec, level, path='value'):
    spec = resolve_spec(spec, level)
    if hasattr(exp, 'oracle_check'):
        return custom(exp, got, spec, path)
    typ = spec.get('type')
    if typ is None:
        return generic(exp, got, path)
    if typ in ('integer', 'fraction', 'mixed-number', 'decimal'):
        return expect_scalar(exp, got, typ, spec, path)
    if typ == 'choice':
        if spec.get('multi'):
            gs = got if isinstance(got, list) else [x for x in str(got).split(',') if x.strip()]
            es = exp if isinstance(exp, (list, tuple, set)) else [x for x in str(exp).split(',') if x.strip()]
            gset = sorted(norm_str(x) for x in gs)
            eset = sorted(norm_str(x) for x in es)
            if gset != eset:
                raise Mismatch(f'{path}: choice set {gset} != {eset}')
            return
        return expect_scalar(exp, got, 'choice', spec, path)
    if typ == 'list':
        special = [norm_str(x) for x in (spec.get('special') or [])]
        if isinstance(exp, str) and norm_str(exp) in special or isinstance(got, str) and norm_str(got) in special:
            if not (isinstance(exp, str) and isinstance(got, str) and norm_str(exp) == norm_str(got)):
                raise Mismatch(f'{path}: special answer {got!r} != {exp!r}')
            return
        if not isinstance(got, list):
            raise Mismatch(f'{path}: expected a list, got {json.dumps(got)}')
        exp = list(exp)
        items = spec.get('items') or {}
        if len(got) != len(exp):
            raise Mismatch(f'{path}: list length {len(got)} != {len(exp)}; got {got}, expected {exp}')
        if spec.get('ordered') or not spec.get('unordered'):
            for i, (e, g) in enumerate(zip(exp, got)):
                compare(e, g, items, level, f'{path}[{i}]')
            return
        # unordered: greedy matching by value
        left = list(got)
        for e in exp:
            for j, g in enumerate(left):
                try:
                    compare(e, g, items, level, path)
                    left.pop(j)
                    break
                except Mismatch:
                    continue
            else:
                raise Mismatch(f'{path}: unordered list {got} != {exp} (no match for {e})')
        return
    if typ == 'template':
        gb = got.get('boxes') if isinstance(got, dict) else got
        eb = exp.get('boxes') if isinstance(exp, dict) else exp
        if not isinstance(gb, list):
            raise Mismatch(f'{path}: template value without boxes: {json.dumps(got)}')
        eb = list(eb)
        if len(gb) != len(eb):
            raise Mismatch(f'{path}: {len(gb)} boxes {gb} != {len(eb)} boxes {eb}')
        unordered = spec.get('unordered')
        groups = []
        if unordered:
            idx = [int(x) for x in str(unordered).replace(' ', '').split(',') if x]
            # accept 0- or 1-based numbering
            if max(idx) >= len(eb):
                idx = [i - 1 for i in idx]
            groups = idx
        pairs = list(range(len(eb)))
        for i in pairs:
            if i in groups:
                continue
            generic(eb[i], gb[i], f'{path}.boxes[{i}]')
        if groups:
            ge = sorted(str(num(gb[i])) for i in groups)
            ee = sorted(str(num(eb[i])) for i in groups)
            if ge != ee:
                raise Mismatch(f'{path}: unordered boxes {ge} != {ee}')
        # pattern: the oracle may return the concrete pattern; check it against the value
        # (if it carries one) or the resolved spec/params pattern.
        if isinstance(exp, dict) and 'pattern' in exp:
            gp = got.get('pattern') if isinstance(got, dict) and 'pattern' in got else spec.get('pattern')
            if gp is None or gp == 'shown':
                raise Mismatch(f'{path}: no concrete pattern in value or params (expected {exp["pattern"]!r})')
            if norm_str(exp['pattern']) != norm_str(gp):
                raise Mismatch(f'{path}: pattern {gp!r} != {exp["pattern"]!r}')
        return
    if typ == 'parts':
        parts = spec.get('parts') or {}
        if isinstance(parts, list):
            parts = {p.get('letter', p.get('key', chr(97 + i))): p.get('shape', p) for i, p in enumerate(parts)}
        for k, e in exp.items():
            if not isinstance(got, dict) or k not in got:
                raise Mismatch(f'{path}: part {k} missing in {json.dumps(got)}')
            compare(e, got[k], parts.get(k, {}), level, f'{path}.{k}')
        return
    # other types (expression, angle, complex, ...) - not needed for A1–A3 yet
    return generic(exp, got, path)


# ---------------------------------------------------------------- main
def load_topic(topic):
    path = os.path.join(HERE, f'{topic}.py')
    if not os.path.exists(path):
        return {}
    spec = importlib.util.spec_from_file_location(f'oracle_{topic}', path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return getattr(mod, 'REGISTRY', {})


def short(x, n=140):
    s = json.dumps(x, ensure_ascii=False)
    return s if len(s) <= n else s[:n] + '…'


def run_topic(topic, maxlist, only_sub, verbose):
    path = os.path.join(SITE, 'out', f'{topic}.jsonl')
    if not os.path.exists(path):
        print(f'{topic}: {path} not found (run: node tools/stress.mjs {topic} --seeds=1000)')
        return 1
    reg = load_topic(topic)
    stats = OrderedDict()
    bad = []
    missing = set()
    for line in open(path, encoding='utf-8'):
        line = line.strip()
        if not line:
            continue
        rec = json.loads(line)
        sub = rec['sub']
        if only_sub and sub != only_sub:
            continue
        st = stats.setdefault(sub, defaultdict(int))
        st['n'] += 1
        fn = reg.get(sub)
        if fn is None:
            missing.add(sub)
            st['missing'] += 1
            continue
        try:
            exp = fn(rec['level'], rec['inputs'])
            if 'steps' in rec:
                if not isinstance(exp, dict) or 'value' not in exp:
                    raise Unclear('full-problem oracle must return {"value", "steps"}')
                generic(exp['value'], rec['value'], 'value')
                gsteps = rec['steps']
                esteps = exp.get('steps')
                if esteps is not None:
                    if len(gsteps) != len(esteps):
                        raise Mismatch(f'steps: {len(gsteps)} steps {[s["sub"] for s in gsteps]} '
                                       f'!= {len(esteps)} {[s[0] if isinstance(s, tuple) else "?" for s in esteps]}')
                    for i, (es, gs) in enumerate(zip(esteps, gsteps)):
                        if isinstance(es, tuple):
                            if es[0] != gs['sub']:
                                raise Mismatch(f'steps[{i}]: sub-skill {gs["sub"]} != {es[0]}')
                            es = es[1]
                        generic(es, gs['value'], f'steps[{i}]')
            else:
                compare(exp, rec['value'], rec.get('spec'), rec['level'])
            st['ok'] += 1
        except Mismatch as m:
            kind = 'form' if 'FORM' in str(m) else 'value'
            st[kind] += 1
            bad.append((rec, str(m)))
        except Unclear as u:
            st['unclear'] += 1
            bad.append((rec, f'UNCLEAR {u}'))
        except Exception as e:  # oracle bug or unexpected input shape
            st['error'] += 1
            bad.append((rec, f'ORACLE ERROR {type(e).__name__}: {e}'))

    print(f'== {topic}  ({path})')
    print(f'{"sub-skill":32} {"lines":>6} {"agree":>6} {"value":>6} {"form":>5} {"unclr":>5} {"error":>5} {"no-fn":>5}')
    tot = defaultdict(int)
    for sub, st in stats.items():
        print(f'{sub:32} {st["n"]:6} {st["ok"]:6} {st["value"]:6} {st["form"]:5} {st["unclear"]:5} {st["error"]:5} {st["missing"]:5}')
        for k, v in st.items():
            tot[k] += v
    print(f'{"TOTAL":32} {tot["n"]:6} {tot["ok"]:6} {tot["value"]:6} {tot["form"]:5} {tot["unclear"]:5} {tot["error"]:5} {tot["missing"]:5}')
    if missing:
        print('Sub-skills with NO oracle function:', ', '.join(sorted(missing)))
    if bad:
        print(f'\nDisagreements (showing {min(maxlist, len(bad))} of {len(bad)}):')
        # spread the listing across sub-skills (round robin)
        order = []
        by_sub = defaultdict(list)
        for b in bad:
            by_sub[b[0]['sub']].append(b)
        while len(order) < min(maxlist, len(bad)):
            for s in list(by_sub):
                if by_sub[s]:
                    order.append(by_sub[s].pop(0))
                if len(order) >= maxlist:
                    break
        for rec, msg in order:
            print(f'- {rec["id"]}  L{rec["level"]}  inputs={short(rec["inputs"])}')
            print(f'    got={short(rec["value"], 80)}  -> {msg}')
            if verbose and 'steps' in rec:
                print(f'    steps={short(rec["steps"], 300)}')
    fails = tot['value'] + tot['form'] + tot['unclear'] + tot['error'] + tot['missing']
    print(f'\n{topic}: {"ORACLE AGREES" if not fails else f"{fails} PROBLEMS"}\n')
    return 1 if fails else 0


def main():
    args = sys.argv[1:]
    topics = [a for a in args if not a.startswith('--')]
    maxlist = 30
    only_sub = None
    verbose = '--verbose' in args
    for a in args:
        if a.startswith('--max='):
            maxlist = int(a.split('=', 1)[1])
        if a.startswith('--sub='):
            only_sub = a.split('=', 1)[1]
    if not topics:
        print(__doc__)
        return 2
    rc = 0
    for t in topics:
        rc |= run_topic(t, maxlist, only_sub, verbose)
    return rc


if __name__ == '__main__':
    sys.exit(main())
