"""Validate data/SE*.json + FB*.json and bundle into data.js (+ bump service-worker cache)."""
import json, glob, re, hashlib, sys, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
mods, errs, warns = [], [], []
for f in sorted(glob.glob('data/SE*.json') + glob.glob('data/FB*.json')):
    try:
        d = json.load(open(f, encoding='utf-8'))
    except Exception as e:
        errs.append(f'{f}: JSON {e}'); continue
    for k in ('id', 'subject', 'n', 'title_ru', 'title_en', 'summary_ru', 'topics', 'questions'):
        if k not in d: errs.append(f'{f}: missing {k}')
    terms = {t.get('term', '').lower() for t in d.get('topics', [])}
    for t in d.get('topics', []):
        for k in ('term', 'kid_ru', 'tech_ru', 'en', 'asked_as'):
            if not t.get(k): errs.append(f"{d.get('id')} topic {t.get('term')}: missing {k}")
    seen = set()
    for i, q in enumerate(d.get('questions', [])):
        t = q.get('type'); tag = f"{d.get('id')} q{i+1}"
        if q.get('q') in seen: warns.append(f'{tag}: duplicate question text')
        seen.add(q.get('q'))
        if t == 'mc':
            o = q.get('options', [])
            if not isinstance(q.get('answer'), int) or isinstance(q.get('answer'), bool) or not 0 <= q['answer'] < len(o): errs.append(f'{tag}: bad mc answer')
            if len(set(o)) != len(o): errs.append(f'{tag}: duplicate options')
        elif t == 'multi':
            a = q.get('answer')
            if not isinstance(a, list) or len(a) < 2 or any(not isinstance(x, int) or not 0 <= x < len(q.get('options', [])) for x in a) or len(set(a)) != len(a): errs.append(f'{tag}: bad multi answer')
        elif t == 'tf':
            if not isinstance(q.get('answer'), bool): errs.append(f'{tag}: bad tf answer')
        elif t == 'match':
            p = q.get('pairs', [])
            if len(p) < 2 or any(len(x) != 2 for x in p) or len({x[1] for x in p}) != len(p): errs.append(f'{tag}: bad match pairs')
        else:
            errs.append(f'{tag}: unknown type {t}')
        if not q.get('explain_ru'): errs.append(f'{tag}: no explain_ru')
        if not q.get('q'): errs.append(f'{tag}: no q')
        if q.get('topic', '').lower() not in terms: warns.append(f'{tag}: topic "{q.get("topic")}" not in topics')
    mods.append(d)
for e in errs: print('ERR', e)
print(f'{len(warns)} warnings (topic links/dupes)')
for w in warns[:15]: print('WARN', w)
js = 'window.MODS=' + json.dumps(mods, ensure_ascii=False, separators=(',', ':')) + ';\n'
open('data.js', 'w', encoding='utf-8').write(js)
ver = hashlib.md5((js + open('app.js').read() + open('index.html').read() + open('style.css').read()).encode()).hexdigest()[:8]
sw = open('sw.js').read()
sw = re.sub(r"var V = 'examtr-[^']*';", f"var V = 'examtr-{ver}';", sw)
open('sw.js', 'w').write(sw)
for s in ('SE', 'FB'):
    ms = [m for m in mods if m['subject'] == s]
    print(f"{s}: {len(ms)} modules, {sum(len(m['topics']) for m in ms)} topics, {sum(len(m['questions']) for m in ms)} questions")
print(f'data.js {len(js)//1024} KB, cache {ver}')
sys.exit(1 if errs else 0)
