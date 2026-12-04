# Oracle: independent answer-checker

The oracle recomputes every generated answer from its `inputs` with SymPy and compares it with
the generator's `answer.value`. It is written **only** from the Topic Map (v5.1), `CONTRACT.md`
§3.1, `data/skills.json` and the generator's spec `data/specs/<Topic>.md`. Never read
`src/gen/*.js` while writing an oracle: independence is the point.

## Run

```sh
node tools/stress.mjs A3 --seeds=1000      # writes out/A3.jsonl
python3 oracle/run.py A3                    # exit 0 only if every line agrees
python3 oracle/run.py A1 A2 A3 --max=60     # several topics, longer listing
python3 oracle/run.py A3 --sub=A3.divide    # one sub-skill (or full problem)
```

Columns: `agree`; `value` (different value); `form` (same value, but the generator's string is
not canonical per Contract §3.1, e.g. `6/8`, `3/1`, `7/4` for a mixed number); `unclr` (the
oracle couldn't interpret the inputs - a spec ambiguity); `error` (the oracle crashed);
`no-fn` (no oracle function for that sub-skill). Any non-zero count gives exit status 1.

## Add a topic

1. Read the topic's section of the Topic Map, its rows in `data/skills.json` (the `answerSpec`)
   and `data/specs/<Topic>.md` (input schema per sub-skill).
2. Create `oracle/<Topic>.py` with a `REGISTRY` dict mapping **every** sub-skill ID and full
   problem ID of the topic to a function `f(level, inputs)`:

   ```python
   from common import R, num, lcm, fmt_mixed, Unclear, pick

   def add_like(level, inp):
       return sum_terms(inp['terms'], inp['ops'])   # a SymPy Rational is fine

   REGISTRY = {'A3.add-like': add_like, ...}
   ```

   Return values:
   - **integer / fraction / mixed-number / decimal**: return the exact `Rational`; the runner
     formats it canonically for the spec type, and for `decimal` rounds half-up to the spec's
     `dp`/`sf` (Topic Map §5). Return a string only when you want an exact string match.
   - **choice**: the option string (`"<"`); `choice(multi)`: a list of option strings.
   - **list**: a Python list of item values (ordered/unordered comes from the spec).
   - **template**: a list of box values (or `{"boxes": [...]}`); boxes compare by value,
     positionally, except indices named in the spec's `unordered`.
   - **parts**: a dict `{"a": ..., "b": ...}`.
   - **full problem**: `{"value": final, "steps": [(subskill_id, value), ...]}` - steps in the
     order shown, omitting skipped steps. Full-problem lines have no spec, so values compare
     by number value (and exact string when you return a string).
3. Raise `Unclear("why")` when the inputs can't be read without guessing; the runner reports it
   so the spec can be fixed, rather than silently agreeing.
4. Helpers live in `oracle/common.py` (`num` parses `"a/b"`, `"w a/b"`, ints, decimals;
   `round_half_up`, `fmt_*`, `gcd`, `lcm`, `apply_ops` with BIDMAS). Add shared helpers there.
5. Run `python3 oracle/run.py <Topic>`. For every disagreement decide whether the generator,
   the spec or the oracle is wrong; fix only the oracle yourself, and report the rest with ids.
