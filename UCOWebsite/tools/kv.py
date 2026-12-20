"""Minimal Valve KeyValues text parser (items_game.txt, csgo_english.txt).

parse(text) -> list of (key, value) pairs; value is a str or a nested list of pairs.
Duplicate keys are kept (items_game has them). Conditionals like [$WIN32] are skipped.
Helpers: kv_get(pairs, key), kv_all(pairs, key), kv_dict(pairs) (last key wins, nested too).
"""


def _tokens(text):
    i, n = 0, len(text)
    while i < n:
        c = text[i]
        if c in " \t\r\n\ufeff":
            i += 1
        elif c == "/" and text.startswith("//", i):
            j = text.find("\n", i)
            i = n if j < 0 else j + 1
        elif c in "{}":
            yield c
            i += 1
        elif c == '"':
            j = i + 1
            buf = []
            while j < n and text[j] != '"':
                if text[j] == "\\" and j + 1 < n:
                    nx = text[j + 1]
                    buf.append({"n": "\n", "t": "\t", '"': '"', "\\": "\\"}.get(nx, "\\" + nx))
                    j += 2
                    continue
                buf.append(text[j])
                j += 1
            yield ("s", "".join(buf))
            i = j + 1
        elif c == "[":
            j = text.find("]", i)
            yield ("cond", text[i:j + 1])
            i = j + 1
        else:
            j = i
            while j < n and text[j] not in " \t\r\n{}\"":
                j += 1
            yield ("s", text[i:j])
            i = j


def parse(text):
    root = []
    stack = [root]
    key = None
    for t in _tokens(text):
        if t == "{":
            child = []
            stack[-1].append((key if key is not None else "", child))
            stack.append(child)
            key = None
        elif t == "}":
            if len(stack) > 1:
                stack.pop()
            key = None
        elif t[0] == "cond":
            continue
        else:
            if key is None:
                key = t[1]
            else:
                stack[-1].append((key, t[1]))
                key = None
    return root


def kv_get(pairs, key, default=None):
    key = key.lower()
    for k, v in pairs:
        if k.lower() == key:
            return v
    return default


def kv_all(pairs, key):
    key = key.lower()
    return [v for k, v in pairs if k.lower() == key]


def kv_dict(pairs):
    out = {}
    for k, v in pairs:
        out[k] = kv_dict(v) if isinstance(v, list) else v
    return out
