import glob, os, re, collections

files = sorted(glob.glob('fuentes/**/*.txt', recursive=True))
total = 0
for f in files:
    t = open(f, encoding='utf-8').read()
    blocks = re.split(r'(?m)^COD:\s*', t)[1:]
    n = len(blocks)
    total += n
    # analyze field keys
    keys = collections.Counter()
    bad = 0
    for b in blocks:
        lines = [l.strip() for l in b.split('\n') if l.strip()]
        found = []
        for l in lines:
            m = re.match(r'^(RESPUESTA|NORMA|REFERENCIA DOCTRINAL)\s*:', l)
            if m: found.append(m.group(1))
            elif re.match(r'^[A-D]\s', l): found.append('OPT')
        if not any(l.startswith('RESPUESTA') for l in lines):
            bad += 1
    print(f"{f}: {n} preguntas, sin_respuesta={bad}")
print('TOTAL', total)

# Look for odd blocks: multiline options? check option count per block
odd = []
for f in files:
    t = open(f, encoding='utf-8').read()
    for b in re.split(r'(?m)^COD:\s*', t)[1:]:
        lines = [l.strip() for l in b.split('\n') if l.strip()]
        opts = [l for l in lines if re.match(r'^[A-D]\s', l)]
        if len(opts) != 4:
            odd.append((f, lines[:6], len(opts)))
print('bloques con != 4 opciones:', len(odd))
for o in odd[:10]:
    print(o[0], o[2], o[1])
