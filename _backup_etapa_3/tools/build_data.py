#!/usr/bin/env python3
"""Baja los datos de ARC Raiders (RaidTheory/arcraiders-data) y genera data/game.json y img/*.webp.
Uso: pip install pillow && python tools/build_data.py"""
import io, json, subprocess, sys, tempfile, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
try:
    from PIL import Image
except ImportError:
    sys.exit('Falta Pillow. Instalalo con: pip install pillow')

BRANCH = 'main'
REPO = 'RaidTheory/arcraiders-data'
RAW = f'https://raw.githubusercontent.com/{REPO}/{BRANCH}/'
ROOT = Path(__file__).resolve().parent.parent
WS = {'weapon_bench': 'gunsmith', 'equipment_bench': 'gearbench', 'explosives_bench': 'explosives',
      'med_station': 'medical', 'refiner': 'refiner', 'utility_bench': 'utility'}


def get(url, tries=3):
    for n in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'taller-duo'}), timeout=60).read()
        except Exception:
            if n == tries - 1:
                raise


def es(n):
    return n.get('es') or n.get('en')


def source():
    """Devuelve (paths, leer). Usa la API de GitHub y, si falla, un git clone parcial.
    Con un argumento (carpeta de un clon local del repo de datos) lee de ahí."""
    local = sys.argv[1] if len(sys.argv) > 1 else None
    if not local:
        try:
            tree = json.loads(get(f'https://api.github.com/repos/{REPO}/git/trees/{BRANCH}?recursive=1'))['tree']
            return {t['path'] for t in tree}, lambda p: get(RAW + p)
        except Exception:
            print('La API de GitHub no respondió: uso git clone parcial...')
            local = tempfile.mkdtemp()
            git = ['git', '-C', local]
            subprocess.run(['git', 'clone', '--depth', '1', '--filter=blob:none', '--sparse', f'https://github.com/{REPO}.git', local], check=True)
            subprocess.run(git + ['sparse-checkout', 'set', 'items', 'hideout', 'quests', 'images/items', 'images/bots', 'images/workshop'], check=True)
    base = Path(local)
    paths = {p.relative_to(base).as_posix() for p in base.rglob('*') if p.is_file() and '.git' not in p.relative_to(base).parts}
    return paths, lambda p: (base / p).read_bytes()


def main():
    print('Listando archivos del repo de datos...')
    paths, read = source()
    jf = sorted(p for p in paths if p.endswith('.json') and p.split('/')[0] in ('items', 'hideout', 'quests'))
    jf += ['bots.json', 'maps.json', 'trades.json', 'projects.json']
    with ThreadPoolExecutor(16) as ex:
        docs = dict(zip(jf, ex.map(lambda p: json.loads(read(p)), jf)))
    grp = lambda d: [docs[p] for p in jf if p.startswith(d + '/')]
    items, want = {}, {'i': {}, 's': {}, 'b': {}}
    for d in grp('items'):
        k = d['id']
        items[k] = [es(d['name']), d.get('rarity', ''), d.get('value', 0) or 0, d.get('type', ''), d.get('foundIn') or '',
                    d.get('recyclesInto') or {}, d.get('recipe') or None, d.get('craftBench') or None,
                    d.get('stationLevelRequired') or 0, 1 if d.get('blueprintLocked') else 0,
                    d.get('salvagesInto') or None, 1 if d.get('questItem') else 0, d.get('upgradeCost') or None,
                    d.get('weightKg') or 0, d.get('stackSize') or 1]
        if f'images/items/{k}.png' in paths:
            want['i'][k] = f'images/items/{k}.png'
    hide = [{'id': d['id'], 'name': es(d['name']), 'levels': [
        {'l': l['level'], 'req': [[r['itemId'], r['quantity']] for r in l.get('requirementItemIds', [])]} for l in d['levels']]}
        for d in grp('hideout')]
    wfiles = [p for p in paths if p.startswith('images/workshop/')]
    for h in hide:
        key = WS.get(h['id'], h['id'])
        m = [p for p in wfiles if key in p.lower()]
        if m:
            want['s'][h['id']] = m[0]
    maps = docs['maps.json']
    mname = {m['id']: m['name']['en'] for m in maps}
    quests = []
    for d in grp('quests'):
        mp = d.get('map')
        quests.append({'id': d['id'], 'name': es(d['name']), 'trader': d['trader'],
                       'map': ', '.join(mname.get(x, x) for x in mp) if isinstance(mp, list) else (mname.get(mp, mp) if mp else ''),
                       'req': [[r['itemId'], r['quantity']] for r in d.get('requiredItemIds', [])]})
    bots = []
    for b in docs['bots.json']:
        bots.append({**{k: b.get(k) for k in ('id', 'name', 'type', 'threat', 'maps', 'drops')}, 'weak': b.get('weakness', '')})
        if f'images/bots/{b["id"]}.png' in paths:
            want['b'][b['id']] = f'images/bots/{b["id"]}.png'
    trades = [[x['itemId'], x['trader'], x['cost']['itemId'], x['cost']['quantity']]
              for x in docs['trades.json'] if isinstance(x.get('cost'), dict)]
    projects = [{'id': d['id'], 'name': es(d['name']), 'phases': [
        {'n': f['phase'], 'req': [[r['itemId'], r['quantity']] for r in f.get('requirementItemIds', [])]} for f in d['phases']]}
        for d in docs['projects.json'] if not d.get('disabled') and (not d.get('endDate') or d['endDate'] > time.time())]
    data = {'projects': projects, 'items': items, 'hideout': hide, 'quests': quests, 'bots': bots,
            'maps': [{'id': m['id'], 'name': m['name']['en']} for m in maps], 'trades': trades}
    (ROOT / 'data').mkdir(exist_ok=True)
    (ROOT / 'data' / 'game.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

    jobs = [(t, k, p) for t, d in want.items() for k, p in d.items()]
    def thumb(job):
        t, k, p = job
        out = ROOT / 'img' / t
        out.mkdir(parents=True, exist_ok=True)
        im = Image.open(io.BytesIO(read(p))).convert('RGBA')
        im.thumbnail((96, 96))
        im.save(out / f'{k}.webp', 'WEBP', quality=78, method=4)
    print(f'Bajando {len(jobs)} imágenes...')
    with ThreadPoolExecutor(16) as ex:
        list(ex.map(thumb, jobs))
    print(f'Listo: {len(items)} ítems, {len(quests)} misiones, {len(jobs)} imágenes.')


if __name__ == '__main__':
    main()
