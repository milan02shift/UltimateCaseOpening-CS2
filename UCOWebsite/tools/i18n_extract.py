r"""Website languages: collect every translatable text of the site into site/app/lang/en.json
and check the translation files.

    python -I i18n_extract.py            -> writes site/app/lang/en.json ({"English": "php" | "js" | "php js" [+ " plural"]})
    python -I i18n_extract.py check      -> per language: missing / extra keys, {values} or <tags> that differ, plural forms
    python -I i18n_extract.py missing de -> site/app/lang/_todo_de.json = the English keys de.json does not have yet

PHP: t('..') te('..') th('..') tn(n, '..', '..')   site.js: L('..') LN(n, '..', '..')   - the text must be ONE literal.
Lists translated through a variable (t($name)): put them between comments i18n-keys-begin / i18n-keys-end
(i18n-keys-begin js = a PHP list that site.js shows with L()).
Author: mln&Clody
"""
import json, os, re, sys

SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site')
LANG = os.path.join(SITE, 'app', 'lang')
FORMS = {'balkan': 3, 'ru': 3, 'ua': 3, 'pl': 3, 'cze': 3, 'sk': 3, 'ro': 3}
CODES = ['fr', 'es', 'pt_p', 'it', 'de', 'pl', 'cze', 'sk', 'hu', 'balkan', 'ro', 'el', 'tr', 'ua', 'ru', 'fi', 'sv', 'no', 'da']


def lit(src, i, js):
    """string literal at src[i] -> (value, end) or None"""
    while i < len(src) and src[i] in ' \t\r\n':
        i += 1
    if i >= len(src) or src[i] not in '\'"':
        return None
    q = src[i]
    i += 1
    out = []
    while i < len(src):
        c = src[i]
        if c == '\\':
            n = src[i + 1]
            if js or q == '"':
                if n == 'n':
                    out.append('\n')
                elif n == 't':
                    out.append('\t')
                elif n == 'u' and js:
                    out.append(chr(int(src[i + 2:i + 6], 16)))
                    i += 4
                else:
                    out.append(n)
                i += 2
                continue
            # PHP single quotes: only \' and \\ are escapes
            if n in '\'\\':
                out.append(n)
                i += 2
                continue
            out.append(c)
            i += 1
            continue
        if c == q:
            return ''.join(out), i + 1
        if q == '"' and not js and c == '$':
            return None   # PHP "..$var.." is not one literal
        out.append(c)
        i += 1
    return None


def skip_arg(src, i):
    """skip one argument expression up to the top-level comma -> index after the comma"""
    depth = 0
    while i < len(src):
        c = src[i]
        if c in '\'"':
            r = lit(src, i, True)
            i = r[1] if r else i + 1
            continue
        if c in '([{':
            depth += 1
        elif c in ')]}':
            depth -= 1
        elif c == ',' and depth == 0:
            return i + 1
        i += 1
    return i


def scan(src, js, where, keys, bad):
    rx = re.compile(r'(?<![\w$.>:])(LN|L)\(' if js else r'(?<![\w$>:])(tn|te|th|t)\(')
    for m in rx.finditer(src):
        if src[max(0, m.start() - 9):m.start()].endswith('function '):
            continue
        name, i = m.group(1), m.end()
        line = src.count('\n', 0, m.start()) + 1
        eol = src.find('\n', m.start())
        if name in ('t', 'te', 'th', 'L') and not lit(src, i, js) and 'i18n-var' in src[src.rfind('\n', 0, m.start()) + 1:eol if eol >= 0 else len(src)]:
            continue   # a text from a variable (its keys are listed in an i18n-keys block)
        if name in ('tn', 'LN'):
            i = skip_arg(src, i)
            a = lit(src, i, js)
            b = None
            if a:
                j = a[1]
                while j < len(src) and src[j] in ' \t\r\n':
                    j += 1
                b = lit(src, j + 1, js) if j < len(src) and src[j] == ',' else None
            if not a or not b:
                bad.append(f'{where}:{line} {name}( needs two plain texts')
                continue
            key, kind = a[0] + '|' + b[0], 'plural'
        else:
            a = lit(src, i, js)
            if not a:
                bad.append(f'{where}:{line} {name}( needs one plain text')
                continue
            key, kind = a[0], ''
        k = keys.setdefault(key, set())
        k.add('js' if js else 'php')
        if kind:
            k.add(kind)


def regions(src, js, keys):
    """every text literal between the comments i18n-keys-begin / i18n-keys-end (lists used with t($var) / L(v))"""
    for m in re.finditer(r'i18n-keys-begin( js)?(.*?)i18n-keys-end', src, re.S):
        body, i = m.group(2), 0
        kinds = ('js' if js else 'php',) + (('js',) if m.group(1) else ())
        while i < len(body):
            if body[i] in '\'"':
                r = lit(body, i, js)
                if r:
                    if re.search(r'[A-Za-z]{2,}', r[0]) and not re.fullmatch(r'[a-z_]+', r[0]):
                        keys.setdefault(r[0], set()).update(kinds)
                    i = r[1]
                    continue
            i += 1


def extract():
    keys, bad = {}, []
    for root, _, files in os.walk(os.path.join(SITE, 'app')):
        if os.sep + 'data' in root or os.sep + 'lang' in root:
            continue
        for f in sorted(files):
            if f.endswith('.php') and f not in ('I18n.php', 'bootstrap.php'):
                p = os.path.join(root, f)
                src = open(p, encoding='utf-8').read()
                scan(src, False, os.path.relpath(p, SITE), keys, bad)
                regions(src, False, keys)
    p = os.path.join(SITE, 'public', 'assets', 'js', 'site.js')
    src = open(p, encoding='utf-8').read()
    scan(src, True, 'site.js', keys, bad)
    regions(src, True, keys)
    out = {k: ' '.join(x for x in ('php', 'js', 'plural') if x in v) for k, v in keys.items()}
    os.makedirs(LANG, exist_ok=True)
    with open(os.path.join(LANG, 'en.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(len(out), 'texts', sum(len(k) for k in out), 'chars,', sum('plural' in v for v in out.values()), 'plural')
    for b in bad:
        print('NOT A PLAIN TEXT:', b)
    return out


def marks(s):
    return sorted(re.findall(r'\{\w+\}', s)), sorted(re.findall(r'</?[a-z][^>]*>', s))


def check():
    en = json.load(open(os.path.join(LANG, 'en.json'), encoding='utf-8'))
    for code in CODES:
        p = os.path.join(LANG, code + '.json')
        if not os.path.isfile(p):
            print(f'{code}: no file')
            continue
        d = json.load(open(p, encoding='utf-8'))
        miss = [k for k in en if k not in d]
        extra = [k for k in d if k not in en]
        probs = []
        for k, v in d.items():
            if k not in en:
                continue
            if 'plural' in en[k]:
                n = len(v.split('|'))
                if n != FORMS.get(code, 2):
                    probs.append(f'plural forms {n} != {FORMS.get(code, 2)}: {k[:60]}')
                for form in v.split('|'):
                    if marks(form)[1] != marks(k.split('|')[1])[1]:
                        probs.append(f'tags: {k[:60]}')
                        break
                continue
            a, b = marks(k), marks(v)
            if a[0] != b[0]:
                probs.append(f'values {a[0]} -> {b[0]}: {k[:60]}')
            if a[1] != b[1]:
                probs.append(f'tags: {k[:70]}')
        print(f'{code}: {len(d)} texts, missing {len(miss)}, extra {len(extra)}, problems {len(probs)}')
        for x in probs[:12]:
            print('   ', x)


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'check':
        check()
    elif len(sys.argv) > 2 and sys.argv[1] == 'missing':
        en = json.load(open(os.path.join(LANG, 'en.json'), encoding='utf-8'))
        p = os.path.join(LANG, sys.argv[2] + '.json')
        d = json.load(open(p, encoding='utf-8')) if os.path.isfile(p) else {}
        todo = {k: v for k, v in en.items() if k not in d}
        json.dump(todo, open(os.path.join(LANG, '_todo_' + sys.argv[2] + '.json'), 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
        print(len(todo), 'to translate')
    else:
        extract()
