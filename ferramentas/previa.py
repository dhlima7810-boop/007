"""Junta o site num index.html so, com imagens, fontes e libs embutidas, para
a previa privada. O site de verdade nao usa isto.
    python ferramentas/previa.py pasta_de_saida
"""
import base64, glob, json, mimetypes, os, re, sys, urllib.request

saida = sys.argv[1]
mimetypes.add_type('image/webp', '.webp')
def ler(p): return open(p, encoding='utf-8').read()
def dado(b, tipo): return 'data:%s;base64,%s' % (tipo, base64.b64encode(b).decode())
def embutir(p): return dado(open(p, 'rb').read(), mimetypes.guess_type(p)[0])
def buscar(u):
    # sem um navegador no User-Agent o Google Fonts devolve ttf inteira
    r = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36'})
    return urllib.request.urlopen(r, timeout=30).read()

h = ler('index.html')
m = re.search(r'<link href="(https://fonts\.googleapis\.com/css2[^"]+)"[^>]*>', h)
fontes = buscar(m[1].replace('&amp;', '&')).decode()
blocos = [b for b in re.findall(r'/\* ([\w-]+) \*/\s*(@font-face \{.*?\})', fontes, re.S) if b[0] in ('latin', 'latin-ext')]
css = '\n'.join(re.sub(r'https://fonts\.gstatic\.com[^)]+', lambda u: dado(buscar(u[0]), 'font/woff2'), b) for _, b in blocos)
h = h.replace(m[0], '<style>' + css + '</style>')
h = re.sub(r'<link rel="preload"[^>]*>\n?', '', h)
h = re.sub(r'<link rel="preconnect"[^>]*>\n?', '', h)
h = re.sub(r'<link rel="stylesheet" href="(assets/[^"]+)">', lambda x: '<style>' + re.sub(r'url\(\.\./(img/[^)]+)\)', lambda u: 'url(' + embutir('assets/' + u[1]) + ')', ler(x[1])) + '</style>', h)
h = re.sub(r'(<link rel="icon"[^>]*href=")(assets/[^"]+)', lambda x: x[1] + embutir(x[2]), h)
h = h.replace('<meta name="description"', '<meta name="claude:search" content="Prévia do site da pizzaria Pizza Mia, em português. A página abre com a pizza sendo feita, quatro sabores trocam a cor, dá para passar o dedo por 75 pizzas e folhear o cardápio em livro com foto em cada item.">\n<meta name="description"', 1)
h = re.sub(r'(<img\b[^>]*?\ssrc="|data-img=")(assets/img/[^"]+)', lambda x: x[1] + embutir(x[2]), h)

mapa = {p: embutir(p) for p in sorted(glob.glob('assets/img/pizza/*.webp') + glob.glob('assets/img/seq/*/[0-9]*.webp'))}
primeiro = [True]
def script(x):
    corpo = ''
    if primeiro[0]:
        corpo = '<script>window.__embutidos=' + json.dumps(mapa) + ';</script>\n'
        primeiro[0] = False
    return corpo + '<script>' + ler(x[1]).replace('</script', '<\\/script') + '</script>'
h = re.sub(r'<script src="(assets/[^"]+)"[^>]*></script>', script, h)
os.makedirs(saida, exist_ok=True)
open(os.path.join(saida, 'index.html'), 'w', encoding='utf-8').write(h)
print(len(h.encode()) / 1e6, 'MB; ainda de fora:', set(re.findall(r'(?:src|href)="(assets/[^"]+)', h)))
