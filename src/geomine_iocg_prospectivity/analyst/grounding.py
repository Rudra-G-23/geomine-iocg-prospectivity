"""Facts are server-rendered from tool results; the LLM can only select fact IDs."""

import re
from decimal import Decimal, InvalidOperation

from .schemas import Grounding

# Ignore embedded digits in IDs/criterion names, but keep signs, decimals and exponents.
NUMBER = re.compile(r"(?<![\w.])[-+−]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][-+]?\d+)?(?!\w|\.\d)")


def numbers(text):
    return NUMBER.findall(text)


def numeric_values(value):
    if isinstance(value, bool) or value is None:
        return []
    if isinstance(value, (float, int)):
        return [str(value)]
    if isinstance(value, str):
        return numbers(value)
    if isinstance(value, dict):
        return [v for item in value.values() for v in numeric_values(item)]
    if isinstance(value, list):
        return [v for item in value for v in numeric_values(item)]
    return []


def supported(token, candidates):
    try:
        claim = Decimal(token.replace("−", "-"))
        # Half-unit in the last displayed decimal place permits ordinary rounding.
        tolerance = Decimal(1).scaleb(claim.as_tuple().exponent) / 2
        for candidate in candidates:
            value = Decimal(candidate.replace("−", "-"))
            if value.is_finite() and claim.is_finite() and abs(value - claim) <= tolerance:
                return True
    except (InvalidOperation, ValueError, OverflowError):
        pass
    return False


def validate_selection(ids, facts):
    if not isinstance(ids, list) or any(not isinstance(v, str) for v in ids):
        raise ValueError("Invalid fact IDs")
    lookup = {f.id: f for f in facts}
    if len(ids) != len(set(ids)) or any(v not in lookup for v in ids):
        raise ValueError("Unknown or duplicate fact ID")
    if not {f.id for f in facts if f.required}.issubset(ids):
        raise ValueError("Required evidence omitted")
    return [lookup[v] for v in ids]


def resolve_field(data, path):
    value = data
    for part in path.split("."):
        value = value[int(part)] if isinstance(value, list) else value[part]
    return value


def verify(selected, calls, answer):
    by_id = {c.id: c.result for c in calls}
    unsupported = []
    checked = 0
    # No new prose is allowed. Prevent field swaps and unsupported semantic claims by
    # making server-authored fact templates the exclusive source of answer text.
    if answer != "\n\n".join(f.text for f in selected):
        unsupported.append("Answer differs from verified fact rendering")
    for f in selected:
        try:
            allowed = [
                v
                for path in f.fields
                for v in numeric_values(resolve_field(by_id[f.tool_id], path))
            ]
        except (KeyError, IndexError, TypeError, ValueError):
            unsupported.append(f"{f.id}: missing evidence path")
            continue
        for n in numbers(f.text):
            checked += 1
            if not supported(n, allowed):
                unsupported.append(f"{f.id}: {n}")
    return Grounding(passed=not unsupported, numbers_checked=checked, unsupported=unsupported)
