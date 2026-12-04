"""Oracle for A10 Number bases. Written from Topic Map v5.1 §A10, §2 (template kind=digits),
Contract §3.1 and data/specs/A10.md. Digits are upper-case hex; widths: digits(N) fixed per level,
digits(fit) = the width the question's input size needs (leading zeros allowed)."""
from common import R, Unclear

HEX = '0123456789ABCDEF'


def _digits(n, base, width):
    out = []
    n = int(n)
    while n:
        out.append(HEX[n % base])
        n //= base
    s = ''.join(reversed(out)) or '0'
    if len(s) > width:
        raise Unclear(f'{n} needs more than {width} digits')
    return list(s.rjust(width, '0'))


def _val(s, base):
    return int(str(s), base)


def bin_to_dec(level, inp):
    bits = inp['bits']
    k = inp.get('kind', 'value')
    if k == 'value':
        return R(_val(bits, 2))
    if k == 'digit':
        pos = int(inp['pos'])  # 1-based from the right (2^(pos-1)) - inferred, see spec
        return R(int(bits[-pos]) * 2 ** (pos - 1))
    raise Unclear(f'bin-to-dec kind {k}')


def dec_to_bin(level, inp):
    width = {1: 4, 2: 8}.get(level, 16)
    return {'boxes': _digits(inp['n'], 2, width)}


def hex_dec(level, inp):
    if 'h' in inp:
        return R(_val(inp['h'], 16))
    n = int(inp['n'])
    return {'boxes': list(format(n, 'X'))}


def bin_hex(level, inp):
    s = str(inp['s'])
    if inp['dir'] == 'b2h':
        w = (len(s) + 3) // 4
        return {'boxes': _digits(_val(s, 2), 16, w)}
    if inp['dir'] == 'h2b':
        return {'boxes': _digits(_val(s, 16), 2, 4 * len(s))}
    raise Unclear(f"dir {inp['dir']}")


def bin_add(level, inp):
    a, b = str(inp['a']), str(inp['b'])
    w = max(len(a), len(b)) + 1
    return {'boxes': _digits(_val(a, 2) + _val(b, 2), 2, w)}


def fp_hex_add(level, inp):
    h, add = str(inp['h']), str(inp['add'])
    bits = ''.join(_digits(_val(h, 16), 2, 4 * len(h)))
    s = _val(bits, 2) + _val(add, 2)
    w = max(len(bits), len(add)) + 1
    return {'value': R(s), 'steps': [('A10.bin-hex', {'boxes': list(bits)}),
                                      ('A10.bin-add', {'boxes': _digits(s, 2, w)}),
                                      ('A10.bin-to-dec', R(s))]}


REGISTRY = {
    'A10.bin-to-dec': bin_to_dec,
    'A10.dec-to-bin': dec_to_bin,
    'A10.hex-dec': hex_dec,
    'A10.bin-hex': bin_hex,
    'A10.bin-add': bin_add,
    'A10.fp-hex-add': fp_hex_add,
}
