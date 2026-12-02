"""After the pages are generated:
 1. applies per-page overrides from content/pages.json (title, description, banner heading and intro),
 2. swaps the brand name everywhere when the brand in settings is not the default,
 3. writes public/admin/catalog.json, which the dashboard reads to build its forms."""
import json, re, html
from pathlib import Path
import content as K
import sitetext as ST

OUT = K.OUT
DEFAULT_BRAND = 'HALUMI'
BRAND = K.BRAND
Q = lambda s: html.escape(s, quote=True)
T_RE = re.compile(r'<title>(.*?)</title>', re.S)
D_RE = re.compile(r'(<meta name="description" content=")(.*?)(">)', re.S)
OGT_RE = re.compile(r'(<meta property="og:title" content=")(.*?)(">)', re.S)
OGD_RE = re.compile(r'(<meta property="og:description" content=")(.*?)(">)', re.S)
HERO_RE = re.compile(r'(<section class="page-hero">.*?<h1>)(.*?)(</h1>\s*<p class="lead">)(.*?)(</p>)', re.S)
# pages whose text comes from a content collection (edited under Articles, Portfolio, Categories)
SKIP = re.compile(r'^/(id/)?(insights|wawasan|portfolio|portofolio|products|produk)/[^/]+/$')

def _pages_overrides():
    p = K.CONTENT / 'pages.json'
    try:
        return json.loads(p.read_text(encoding='utf-8')) if p.exists() else {}
    except Exception:
        return {}

def run():
    ov = _pages_overrides()
    pages = []
    for f in sorted(OUT.rglob('index.html')):
        rel = f.parent.relative_to(OUT).as_posix()
        if rel.split('/')[0] in ('admin', 'assets'):
            continue
        path = '/' if rel == '.' else '/' + rel + '/'
        s = f.read_text(encoding='utf-8')
        t = T_RE.search(s); d = D_RE.search(s); h = HERO_RE.search(s)
        full_title = html.unescape(t.group(1)) if t else ''
        base_title = full_title[:-len(' | ' + BRAND)] if full_title.endswith(' | ' + BRAND) else full_title
        entry = dict(path=path, lang='id' if path.startswith('/id/') else 'en', title=base_title,
                     description=html.unescape(d.group(2)) if d else '',
                     h1=html.unescape(h.group(2)) if h else None, lead=html.unescape(h.group(4)) if h else None)
        if not SKIP.match(path):
            pages.append(entry)
        o = ov.get(path) or {}
        if o.get('title', '').strip() and t:
            nt = o['title'].strip()
            nt = nt if nt.startswith(BRAND) else nt + ' | ' + BRAND
            s = T_RE.sub(lambda m: '<title>' + Q(nt) + '</title>', s, 1)
            s = OGT_RE.sub(lambda m: m.group(1) + Q(nt) + m.group(3), s, 1)
        if o.get('description', '').strip() and d:
            nd = Q(o['description'].strip())
            s = D_RE.sub(lambda m: m.group(1) + nd + m.group(3), s, 1)
            s = OGD_RE.sub(lambda m: m.group(1) + nd + m.group(3), s, 1)
        if h and (o.get('h1', '').strip() or o.get('lead', '').strip()):
            nh = Q(o['h1'].strip()) if o.get('h1', '').strip() else h.group(2)
            nl = Q(o['lead'].strip()) if o.get('lead', '').strip() else h.group(4)
            s = HERO_RE.sub(lambda m: m.group(1) + nh + m.group(3) + nl + m.group(5), s, 1)
        if BRAND != DEFAULT_BRAND:
            s = re.sub(r'\b' + DEFAULT_BRAND + r'\b', BRAND.replace('\\', '\\\\'), s)
        f.write_text(s, encoding='utf-8')
    # brand-aware sitemap/robots need no change. Catalog for the dashboard:
    admin = OUT / 'admin'
    admin.mkdir(parents=True, exist_ok=True)
    cat = ST.catalog()
    cat['pages'] = pages
    cat['default_brand'] = DEFAULT_BRAND
    (admin / 'catalog.json').write_text(json.dumps(cat, ensure_ascii=False, indent=1), encoding='utf-8')
    return len(pages)
