"""Parser for the topic map's answer-cell grammar (Topic Map v5, section 2).
parse(cell) -> spec dict, or raises GrammarError. Used by check_topic_map.py."""
import re

class GrammarError(ValueError):
    pass

TYPES = ['integer', 'decimal', 'fraction', 'mixed-number', 'expression', 'template', 'point', 'angle',
         'complex', 'interval', 'choice', 'list', 'graph-input', 'vector']
# allowed settings per type: flags (bare words) and keys (key=value)
FLAGS = {
    'integer': set(), 'mixed-number': set(), 'interval': set(),
    'decimal': {'exact', 'read', 'money', 'normal'},
    'fraction': {'simplest', 'any'},
    'expression': {'simplified', 'expanded', 'factored', 'any'},
    'template': set(),
    'point': set(),
    'angle': {'deg', 'rad', 'bearing'},
    'complex': {'rect', 'polar', 'deg', 'rad', 'exact'},
    'choice': {'single', 'multi'},
    'list': {'ordered', 'unordered'},
    'graph-input': set(),
    'vector': set(),
}
KEYS = {
    'integer': set(), 'mixed-number': set(), 'interval': set(),
    'decimal': {'dp', 'sf', 'unit'},
    'fraction': {'special'},
    'expression': set(),
    'template': {'kind', 'pattern', 'base', 'unordered', 'special', 'sf'},
    'point': {'sf'},
    'angle': {'dp', 'sf', 'range'},
    'complex': {'sf'},
    'choice': {'options'},
    'list': {'items', 'count', 'labels', 'special'},
    'graph-input': {'place', 'match', 'fallback'},
    'vector': {'sf', 'dims'},
}
KINDS = {'expr', 'boxes', 'ratio', 'digits', 'recurring', 'prefix', 'matrix'}
MATCHES = {'interval', 'line', 'parabola', 'abs', 'pieces', 'points', 'point', 'sine', 'vector'}
SPECIALS = {'no solution', 'all real numbers', 'undefined', "doesn't exist", 'none'}
OPEN, CLOSE = '([{', ')]}'


def split_top(s, sep):
    """Split s on sep where not inside (), [], {} or double quotes."""
    out, depth, cur, i, q = [], 0, '', 0, False
    while i < len(s):
        c = s[i]
        if c == '"':
            q = not q
        elif not q and c in OPEN:
            depth += 1
        elif not q and c in CLOSE:
            depth -= 1
            if depth < 0:
                raise GrammarError(f'unbalanced bracket in "{s}"')
        if not q and depth == 0 and s.startswith(sep, i):
            out.append(cur); cur = ''; i += len(sep); continue
        cur += c; i += 1
    if depth or q:
        raise GrammarError(f'unbalanced brackets or quotes in "{s}"')
    out.append(cur)
    return out


def _closing(s, start):
    """Index of the bracket closing s[start]."""
    depth, q = 0, False
    for i in range(start, len(s)):
        c = s[i]
        if c == '"':
            q = not q
        elif not q and c in OPEN:
            depth += 1
        elif not q and c in CLOSE:
            depth -= 1
            if depth == 0:
                return i
    raise GrammarError(f'no closing bracket in "{s}"')


BOXFORM = re.compile(r'^(digits)\((\d+|fit)\)$|^(matrix)\((\d+×\d+|fit|row)\)$')


def _value(key, v):
    if key in ('items', 'fallback'):
        return parse(v)
    if key == 'pattern' and BOXFORM.match(v):
        m = BOXFORM.match(v)
        return {'form': m.group(1) or m.group(3), 'size': m.group(2) or m.group(4)}
    if v.startswith('"'):
        if not (v.endswith('"') and len(v) >= 2 and v.count('"') == 2):
            raise GrammarError(f'bad quoted value {v}')
        return v[1:-1]
    if v.startswith('{'):
        if _closing(v, 0) != len(v) - 1:
            raise GrammarError(f'bad set value {v}')
        items = [x.strip() for x in split_top(v[1:-1], ' / ')]
        if any(not x for x in items):
            raise GrammarError(f'empty item in {v}')
        return [x[1:-1] if x.startswith('"') else x for x in items]
    if re.fullmatch(r'\d+', v):
        return int(v)
    if re.fullmatch(r'[a-z][a-z-]*', v):
        return v
    raise GrammarError(f'bad value "{v}" for {key}')


def parse(cell):
    s = cell.strip()
    if s != cell:
        raise GrammarError(f'spaces at the ends of "{cell}"')
    for head, kind in (('parts[', 'parts'), ('typeByLevel[', 'typeByLevel')):
        if s.startswith(head):
            if _closing(s, len(head) - 1) != len(s) - 1:
                raise GrammarError(f'text after the closing bracket in "{s}"')
            inner = s[len(head):-1]
            segs = split_top(inner, ' ; ')
            if kind == 'parts':
                if not 2 <= len(segs) <= 4:
                    raise GrammarError(f'{len(segs)} parts in "{s}" (2 to 4 allowed)')
                parts = []
                for n, seg in enumerate(segs):
                    m = re.match(r'^\(([a-d])\) (.+)$', seg, re.S)
                    if not m or m.group(1) != 'abcd'[n]:
                        raise GrammarError(f'part {n + 1} must start "({"abcd"[n]}) ": "{seg}"')
                    body = m.group(2); label = None
                    pieces = split_top(body, ': ')
                    if len(pieces) == 2:
                        label, body = pieces[0], pieces[1]
                    elif len(pieces) > 2:
                        raise GrammarError(f'two labels in part "{seg}"')
                    parts.append({'label': label, 'spec': parse(body)})
                return {'parts': parts}
            levels, cover = {}, []
            for seg in segs:
                m = re.match(r'^L([1-4])(?:–([1-4]))? (.+)$', seg, re.S)
                if not m:
                    raise GrammarError(f'bad level segment "{seg}"')
                a, b = int(m.group(1)), int(m.group(2) or m.group(1))
                if b < a:
                    raise GrammarError(f'level range backwards in "{seg}"')
                cover += list(range(a, b + 1))
                levels[f'{a}-{b}' if b != a else str(a)] = parse(m.group(3))
            if sorted(cover) != [1, 2, 3, 4]:
                raise GrammarError(f'typeByLevel does not cover Levels 1-4 exactly once: "{s}"')
            if len(levels) < 2:
                raise GrammarError(f'typeByLevel with one segment: "{s}"')
            return {'typeByLevel': levels}
    m = re.match(r'^([a-z-]+)(\(.*\))?$', s, re.S)
    if not m or m.group(1) not in TYPES:
        raise GrammarError(f'unknown type in "{s}"')
    t = m.group(1); spec = {'type': t}
    if m.group(2):
        if _closing(s, len(t)) != len(s) - 1:
            raise GrammarError(f'text after the settings in "{s}"')
        inner = s[len(t) + 1:-1]
        if not inner:
            raise GrammarError(f'empty settings in "{s}"')
        for st in split_top(inner, ', '):
            kv = split_top(st, '=')
            if len(kv) == 1:
                w = st
                if w not in FLAGS[t]:
                    raise GrammarError(f'{t} does not allow "{w}" in "{s}"')
                if w in spec:
                    raise GrammarError(f'"{w}" twice in "{s}"')
                spec[w] = True
            else:
                k, v = kv[0], '='.join(kv[1:])
                if k != 'label' and k not in KEYS[t]:
                    raise GrammarError(f'{t} does not allow "{k}=" in "{s}"')
                if k in spec:
                    raise GrammarError(f'"{k}" twice in "{s}"')
                spec[k] = _value(k, v)
    _validate(spec, s)
    return spec


def _one_of(spec, keys, s, need=True):
    got = [k for k in keys if k in spec]
    if len(got) > 1 or (need and not got):
        raise GrammarError(f'{spec["type"]} needs exactly one of {keys}: "{s}"')


def _validate(sp, s):
    t = sp['type']
    for k in ('sf', 'dp'):
        if k in sp and not (isinstance(sp[k], int) or (t == 'decimal' and sp[k] == 'asked')):
            raise GrammarError(f'{k} must be a number{" or asked" if t == "decimal" else ""}: "{s}"')
    if 'special' in sp:
        if not isinstance(sp['special'], list) or not set(sp['special']) <= SPECIALS:
            raise GrammarError(f'special answers must be a set from {sorted(SPECIALS)}: "{s}"')
    if 'label' in sp and not isinstance(sp['label'], str):
        raise GrammarError(f'label must be quoted: "{s}"')
    if t == 'decimal':
        _one_of(sp, ['dp', 'sf', 'exact', 'read'], s)
        if 'unit' in sp and not (isinstance(sp['unit'], str) and (sp['unit'] == 'shown' or 'unit="' in s)):
            raise GrammarError(f'unit must be quoted or shown: "{s}"')
    elif t == 'fraction':
        _one_of(sp, ['simplest', 'any'], s)
    elif t == 'expression':
        _one_of(sp, ['simplified', 'expanded', 'factored', 'any'], s)
    elif t == 'angle':
        _one_of(sp, ['deg', 'rad'], s)
        _one_of(sp, ['dp', 'sf'], s, need=False)
        if 'range' in sp and sp['range'] != 'principal' and 'range="' not in s:
            raise GrammarError(f'range must be quoted or principal: "{s}"')
    elif t == 'complex':
        _one_of(sp, ['rect', 'polar'], s)
        if 'rect' in sp and ('deg' in sp or 'rad' in sp):
            raise GrammarError(f'rect form takes no angle unit: "{s}"')
        if 'polar' in sp:
            _one_of(sp, ['deg', 'rad'], s)
    elif t == 'choice':
        _one_of(sp, ['single', 'multi'], s)
        if 'options' in sp and (not isinstance(sp['options'], list) or len(sp['options']) < 2):
            raise GrammarError(f'options must be a set of 2 or more: "{s}"')
    elif t == 'list':
        _one_of(sp, ['ordered', 'unordered'], s)
        if not isinstance(sp.get('items'), dict):
            raise GrammarError(f'list needs items=<shape>: "{s}"')
        if 'count' in sp and sp['count'] != 'shown':
            raise GrammarError(f'count may only be shown: "{s}"')
        if 'labels' in sp and not (sp.get('count') == 'shown' and 'ordered' in sp and isinstance(sp['labels'], list)):
            raise GrammarError(f'labels need ordered and count=shown: "{s}"')
    elif t == 'template':
        if sp.get('kind') not in KINDS:
            raise GrammarError(f'template needs kind= one of {sorted(KINDS)}: "{s}"')
        p = sp.get('pattern')
        if isinstance(p, dict):
            if (p['form'] == 'digits') != (sp['kind'] == 'digits') or (p['form'] == 'matrix') != (sp['kind'] == 'matrix'):
                raise GrammarError(f'pattern={p["form"]}(…) goes with kind={p["form"]} only: "{s}"')
        elif not (p == 'shown' or (isinstance(p, str) and 'pattern="' in s) or (isinstance(p, list) and len(p) >= 2)):
            raise GrammarError(f'template needs pattern="...", pattern=shown, a set of patterns, digits(…) or matrix(…): "{s}"')
        for one in ([p] if isinstance(p, str) and p != 'shown' else p if isinstance(p, list) else []):
            if '_' not in one:
                raise GrammarError(f'template pattern "{one}" has no box (_): "{s}"')
        if (sp['kind'] == 'digits') != ('base' in sp):
            raise GrammarError(f'base= goes with kind=digits only: "{s}"')
        if 'base' in sp and sp['base'] not in (2, 16, 'shown'):
            raise GrammarError(f'base must be 2, 16 or shown: "{s}"')
        if 'unordered' in sp and not re.fullmatch(r'\d+(,\d+)+', str(sp['unordered'])):
            raise GrammarError(f'unordered must list box numbers: "{s}"')
    elif t == 'graph-input':
        if not isinstance(sp.get('place'), str):
            raise GrammarError(f'graph-input needs place="...": "{s}"')
        if sp.get('match') not in MATCHES:
            raise GrammarError(f'graph-input needs match= one of {sorted(MATCHES)}: "{s}"')
        if not isinstance(sp.get('fallback'), dict):
            raise GrammarError(f'graph-input needs fallback=<shape>: "{s}"')
    elif t == 'vector':
        if 'dims' in sp and sp['dims'] not in (2, 3):
            raise GrammarError(f'dims must be 2 or 3: "{s}"')


def types_in(spec):
    """Every leaf type used by a parsed spec."""
    if 'parts' in spec:
        return [t for p in spec['parts'] for t in types_in(p['spec'])]
    if 'typeByLevel' in spec:
        return [t for v in spec['typeByLevel'].values() for t in types_in(v)]
    out = [spec['type']]
    for k in ('items', 'fallback'):
        if k in spec:
            out += types_in(spec[k])
    return out
