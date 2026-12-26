"""python3 -I tools/images.py <folder muat turun>  -> img (gambar penuh + gambar kecil)"""
import json, os, sys, io
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageOps
SRC, OUT = sys.argv[1], '.'

def src(p):
    if p.startswith('img/b/'):
        return os.path.join(SRC, p[6:-4] + '.zip')   # alat muat turun menamakan JPEG sebagai .zip
    return os.path.join(SRC, p)

def job(a):
    frm, to, size, q = a
    try:
        raw = open(src(frm), 'rb').read()
        im = Image.open(io.BytesIO(raw)); fmt = im.format; exif = im.getexif().get(274, 1)
        im = ImageOps.exif_transpose(im).convert('RGB')
        big = max(im.size) > size
        im.thumbnail((size, size), Image.LANCZOS)
        b = io.BytesIO(); im.save(b, 'JPEG', quality=q, optimize=True, progressive=True)
        os.makedirs(os.path.dirname(os.path.join(OUT, to)), exist_ok=True)
        open(os.path.join(OUT, to), 'wb').write(b.getvalue())
    except Exception as e:
        return f'{frm}: {e!r}'

if __name__ == '__main__':
    P = json.load(open(OUT + '/catalog.json')); P = P if isinstance(P, list) else P.get('products') or P.get('P')
    full, th = set(), {}
    def walk(v):
        if isinstance(v, str):
            if v.startswith('img/') and not v.startswith('img/t/'): full.add(v)
        elif isinstance(v, dict): [walk(x) for x in v.values()]
        elif isinstance(v, list): [walk(x) for x in v]
    for p in P:
        t = p.get('th')
        walk({k: v for k, v in p.items() if k != 'th'})
        if t and t != p['img']: th.setdefault(t, p['img'])
    clash = set(th) & full
    jobs = [(f, f, 900, 80) for f in sorted(full)] + [(i, t, 320, 74) for t, i in th.items() if t not in clash]
    with ProcessPoolExecutor() as ex: errs = [e for e in ex.map(job, jobs, chunksize=8) if e]
    print(len(full), 'penuh', len(th), 'kecil', len(clash), 'bertindih', len(errs), 'ralat'); print('\n'.join(errs[:10]))
    sys.exit(bool(errs))
