#!/usr/bin/env python3
"""Genera data/game.json e img/ con los datos de ARC Raiders.
Fuentes: la API pública de ARC Tracker (la más fresca) y el repo RaidTheory/arcraiders-data
(respaldo, y además aporta ARCs, mapas y trueques). Si una falla, sigue con la otra.
Uso: pip install pillow && python tools/build_data.py [carpeta de un clon local del repo]"""
import io, json, re, subprocess, sys, tempfile, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime
from pathlib import Path
try:
    from PIL import Image
except ImportError:
    sys.exit('Falta Pillow. Instalalo con: pip install pillow')

BRANCH = 'main'
REPO = 'RaidTheory/arcraiders-data'
RAW = f'https://raw.githubusercontent.com/{REPO}/{BRANCH}/'
API = 'https://arctracker.io/api/'
CDN = 'https://cdn.arctracker.io/items/v2/'
ROOT = Path(__file__).resolve().parent.parent
WS = {'weapon_bench': 'gunsmith', 'equipment_bench': 'gearbench', 'explosives_bench': 'explosives',
      'med_station': 'medical', 'refiner': 'refiner', 'utility_bench': 'utility'}
EMPTY = (None, '', {}, [], 0)


def get(url, tries=3):
    for n in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'taller-duo'}), timeout=60).read()
        except Exception:
            if n == tries - 1:
                raise


def es(n):
    if isinstance(n, dict):
        return n.get('es') or n.get('en') or next(iter(n.values()), '')
    return str(n or '')


def pick(d, *keys, default=None):
    for k in keys:
        if k in d and d[k] is not None:
            return d[k]
    return default


def qmap(x):
    """Acepta {id: cantidad} o [{itemId, quantity}] y devuelve {id: cantidad}."""
    out = {}
    if isinstance(x, dict):
        for k, v in x.items():
            if isinstance(v, (int, float)):
                out[k] = int(v)
    elif isinstance(x, list):
        for e in x:
            if isinstance(e, dict):
                i = pick(e, 'itemId', 'id')
                if i:
                    out[i] = int(pick(e, 'quantity', 'qty', 'amount', default=1))
    return out


def reqs(x):
    return [[k, v] for k, v in qmap(x).items()]


def shape(x, depth=0):
    """Resumen corto de la forma de una respuesta, para diagnosticar."""
    if isinstance(x, dict):
        return '{' + ', '.join(f'{k}: ' + (shape(v, depth + 1) if depth < 1 else type(v).__name__) for k, v in list(x.items())[:6]) + '}'
    if isinstance(x, list):
        return f'lista[{len(x)}] de ' + (type(x[0]).__name__ if x else 'nada')
    return type(x).__name__


def rows(x):
    """Busca en cualquier envoltorio la lista (o el dict de dicts) de objetos de la respuesta.
    Si hay varias, elige la más superficial (así no confunde la lista de niveles con la de módulos)."""
    found = []

    def walk(v, depth=0):
        if depth > 4:
            return
        if isinstance(v, list):
            ds = [e for e in v if isinstance(e, dict)]
            if ds and len(ds) >= len(v) * .8 and sum('id' in e for e in ds) >= len(ds) * .8:
                found.append((depth, ds))
            for e in v[:3]:
                walk(e, depth + 1)
        elif isinstance(v, dict):
            vs = [e for e in v.values() if isinstance(e, dict)]
            if vs and len(vs) >= len(v) * .8 and all(('name' in e or 'id' in e or 'levels' in e or 'phases' in e) for e in vs[:5]):
                found.append((depth, [dict(e, id=e.get('id', k)) for k, e in v.items() if isinstance(e, dict)]))
            for e in v.values():
                walk(e, depth + 1)
    walk(x)
    if not found:
        raise ValueError('formato inesperado: ' + shape(x))
    top = min(f[0] for f in found)
    return max((f[1] for f in found if f[0] == top), key=len)


def ts(x):
    if isinstance(x, (int, float)):
        return x / 1000 if x > 1e11 else x
    try:
        return datetime.fromisoformat(str(x).replace('Z', '+00:00')).timestamp()
    except Exception:
        return 0


def norm_item(d):
    f = pick(d, 'foundIn', default='')
    return [es(d.get('name')), pick(d, 'rarity', default=''), pick(d, 'value', 'sellValue', default=0) or 0,
            pick(d, 'type', 'category', default=''), ', '.join(f) if isinstance(f, list) else f,
            qmap(d.get('recyclesInto')), qmap(d.get('recipe')) or None, d.get('craftBench') or None,
            pick(d, 'stationLevelRequired', default=0) or 0, 1 if d.get('blueprintLocked') else 0,
            qmap(d.get('salvagesInto')) or None, 1 if d.get('questItem') else 0, qmap(d.get('upgradeCost')) or None,
            pick(d, 'weightKg', 'weight', default=0) or 0, pick(d, 'stackSize', 'stack', default=1) or 1]


def merge(base, new):
    """La API manda, pero si trae un campo vacío se queda el del repo."""
    return [b if b not in EMPTY else a for a, b in zip(base, new)]


def norm_hideout(d):
    return {'id': d['id'], 'name': es(d.get('name')), 'levels': [
        {'l': pick(l, 'level', 'l', default=0), 'req': reqs(pick(l, 'requirementItemIds', 'requirements'))}
        for l in d.get('levels', [])]}


def norm_project(d):
    return {'id': d['id'], 'name': es(d.get('name')), 'phases': [
        {'n': pick(f, 'phase', 'n', default=0), 'req': reqs(pick(f, 'requirementItemIds', 'requirements'))}
        for f in d.get('phases', [])]}


def active(ps):
    """Solo proyectos vigentes: con fechas si las hay; si no, la última expedición."""
    ps = [p for p in ps if not p.get('disabled')]
    if any(p.get('endDate') for p in ps):
        return [p for p in ps if not p.get('endDate') or ts(p['endDate']) > time.time()]
    season = lambda p: int((re.search(r'_s(\d+)$', p['id']) or [0, -1])[1])
    top = max([season(p) for p in ps] or [-1])
    return [p for p in ps if season(p) in (-1, top)]


def source():
    """Devuelve (paths, leer) del repo de datos: API/raw de GitHub, o git clone parcial si falla."""
    local = sys.argv[1] if len(sys.argv) > 1 else None
    if not local:
        try:
            tree = json.loads(get(f'https://api.github.com/repos/{REPO}/git/trees/{BRANCH}?recursive=1'))['tree']
            return {t['path'] for t in tree}, lambda p: get(RAW + p)
        except Exception:
            print('La API de GitHub no respondió: uso git clone parcial...')
            local = tempfile.mkdtemp()
            subprocess.run(['git', 'clone', '--depth', '1', '--filter=blob:none', '--sparse', f'https://github.com/{REPO}.git', local], check=True)
            subprocess.run(['git', '-C', local, 'sparse-checkout', 'set', 'items', 'hideout', 'quests', 'images/items', 'images/bots', 'images/workshop'], check=True)
    base = Path(local)
    paths = {p.relative_to(base).as_posix() for p in base.rglob('*') if p.is_file() and '.git' not in p.relative_to(base).parts}
    return paths, lambda p: (base / p).read_bytes()


def load_repo():
    paths, read = source()
    jf = sorted(p for p in paths if p.endswith('.json') and p.split('/')[0] in ('items', 'hideout', 'quests'))
    jf += ['bots.json', 'maps.json', 'trades.json', 'projects.json']
    with ThreadPoolExecutor(16) as ex:
        docs = dict(zip(jf, ex.map(lambda p: json.loads(read(p)), jf)))
    grp = lambda d: [docs[p] for p in jf if p.startswith(d + '/')]
    return {'items': grp('items'), 'hideout': grp('hideout'), 'quests': grp('quests'), 'projects': docs['projects.json'],
            'bots': docs['bots.json'], 'maps': docs['maps.json'], 'trades': docs['trades.json'], 'paths': paths, 'read': read}


def load_api():
    out = {}
    for k in ('items', 'quests', 'hideout', 'projects'):
        try:
            out[k] = rows(json.loads(get(API + k)))
        except Exception as e:
            print(f'  API {k}: {e}')
    if len(out.get('items', [])) < 100:
        raise ValueError('la API no trajo los ítems')
    print('  API trajo: ' + ', '.join(f'{k} {len(v)}' for k, v in out.items()))
    return out


def main():
    repo = api = None
    try:
        repo = load_repo()
        print('Repo RaidTheory: ok')
    except Exception as e:
        print('No pude leer el repo RaidTheory:', e)
    try:
        api = load_api()
        if len(api['items']) < 100:
            raise ValueError('trajo muy pocos ítems')
        print('API de ARC Tracker: ok')
    except Exception as e:
        print(f'No pude usar la API de ARC Tracker ({e}): sigo solo con el repo.')
        api = None
    if not repo and not api:
        sys.exit('No hay ninguna fuente disponible. Revisá tu conexión y volvé a probar.')

    raw_items = {d['id']: d for s in (repo, api) if s for d in s['items'] if d.get('id')}
    ri = {d['id']: norm_item(d) for d in repo['items'] if d.get('id')} if repo else {}
    items = dict(ri)
    for d in (api['items'] if api else []):
        if d.get('id'):
            n = norm_item(d)
            items[d['id']] = merge(ri[d['id']], n) if d['id'] in ri else n
    new = [k for k in items if k not in ri] if repo else []

    maps = repo['maps'] if repo else []
    mname = {m['id']: m['name']['en'] for m in maps}

    def union(key, norm, flt=lambda x: x):
        out = {}
        for s in (repo, api):
            for d in (flt(s.get(key, [])) if s else []):
                if d.get('id'):
                    out[d['id']] = norm(d)
        return list(out.values())

    def norm_quest(d):
        mp = d.get('map')
        return {'id': d['id'], 'name': es(d.get('name')), 'trader': d.get('trader', ''),
                'map': ', '.join(mname.get(x, x) for x in mp) if isinstance(mp, list) else (mname.get(mp, mp) if mp else ''),
                'req': reqs(pick(d, 'requiredItemIds', 'requirements'))}

    hide, quests, projects = union('hideout', norm_hideout), union('quests', norm_quest), union('projects', norm_project, active)
    bots = [{**{k: b.get(k) for k in ('id', 'name', 'type', 'threat', 'maps', 'drops')}, 'weak': b.get('weakness', '')} for b in (repo['bots'] if repo else [])]
    trades = [[x['itemId'], x['trader'], x['cost']['itemId'], x['cost']['quantity']]
              for x in (repo['trades'] if repo else []) if isinstance(x.get('cost'), dict)]
    fuente = ' + '.join(n for n, s in (('ARC Tracker', api), ('RaidTheory', repo)) if s)
    data = {'meta': {'fecha': date.today().isoformat(), 'fuente': fuente, 'items': len(items), 'nuevos': len(new)},
            'projects': projects, 'items': items, 'hideout': hide, 'quests': quests, 'bots': bots,
            'maps': [{'id': m['id'], 'name': m['name']['en']} for m in maps], 'trades': trades}
    (ROOT / 'data').mkdir(exist_ok=True)
    (ROOT / 'data' / 'game.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'Datos: {len(items)} ítems ({len(new)} que no estaban en el repo), {len(quests)} misiones, {len(projects)} proyectos vigentes. Fuente: {fuente}.')
    if new:
        print('Ítems nuevos:', ', '.join(items[k][0] for k in new[:12]) + ('…' if len(new) > 12 else ''))

    # imágenes: del repo si están; si no, del CDN de ARC Tracker
    jobs = []
    paths = repo['paths'] if repo else set()
    for k in items:
        jobs.append(('i', k, f'images/items/{k}.png' if f'images/items/{k}.png' in paths else (pick(raw_items.get(k, {}), 'imageFilename') or CDN + k + '.png')))
    wfiles = [p for p in paths if p.startswith('images/workshop/')]
    for h in hide:
        m = [p for p in wfiles if WS.get(h['id'], h['id']) in p.lower()]
        if m:
            jobs.append(('s', h['id'], m[0]))
    for b in bots:
        if f'images/bots/{b["id"]}.png' in paths:
            jobs.append(('b', b['id'], f'images/bots/{b["id"]}.png'))

    def thumb(job):
        t, k, p = job
        out = ROOT / 'img' / t / f'{k}.webp'
        if out.exists():
            return True
        try:
            raw = repo['read'](p) if p in paths else get(p)
            out.parent.mkdir(parents=True, exist_ok=True)
            im = Image.open(io.BytesIO(raw)).convert('RGBA')
            im.thumbnail((96, 96))
            im.save(out, 'WEBP', quality=78, method=4)
            return True
        except Exception:
            return False
    print(f'Revisando {len(jobs)} imágenes (las que ya están se saltean)...')
    with ThreadPoolExecutor(16) as ex:
        ok = list(ex.map(thumb, jobs))
    print(f'Imágenes listas: {sum(ok)} de {len(jobs)}. Las que faltan se ven sin ícono.')


if __name__ == '__main__':
    main()
