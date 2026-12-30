"""Faz as versoes de celular em assets/img/m/ (mesmos nomes, menos pixels).
O pizza.js e o main.js pedem esta pasta quando a tela tem menos de 700px, e o
HTML usa <picture>. Refez uma imagem grande? Rode de novo.
    python ferramentas/leves.py          (precisa de Pillow)
"""
import glob, os
from concurrent.futures import ProcessPoolExecutor
from PIL import Image

def leve(job):
    de, para, larg, q = job
    im = Image.open(de)
    im = im.convert('RGBA' if im.mode in ('RGBA', 'P', 'LA') else 'RGB')
    if im.width > larg:
        im = im.resize((larg, round(im.height * larg / im.width)), Image.LANCZOS)
    os.makedirs(os.path.dirname(para), exist_ok=True)
    im.save(para, 'WEBP', quality=q, method=6)

P, M = 'assets/img/', 'assets/img/m/'
jobs = [(P + 'pizza/ingredientes.webp', M + 'pizza/ingredientes.webp', 1152, 72),
        (P + 'pizza/capa.webp', M + 'pizza/capa.webp', 760, 70),
        (P + 'pizza/queijo.webp', M + 'pizza/queijo.webp', 1200, 68),
        (P + 'pizza/queijo-capa.webp', M + 'pizza/queijo-capa.webp', 760, 70),
        (P + 'pizza/letreiro.webp', M + 'pizza/letreiro.webp', 1000, 74)]
jobs += [(b, b.replace(P, M), 720, 74) for b in glob.glob(P + 'pizza/base-*.webp')]
jobs += [(P + n + '.jpg', M + n + '.webp', 960, 72) for n in ('fachada-noite', 'fachada', 'salao', 'pizza-viagem')]
jobs += [(P + 'fachada-noite.jpg', P + 'fachada-noite.webp', 9999, 76)]
# so os quadros que o telefone usa: os pares e o ultimo
for d in glob.glob(P + 'seq/*/'):
    q = sorted(glob.glob(d + '[0-9]*.webp'))
    jobs += [(f, f.replace(P, M), 600, 68) for i, f in enumerate(q) if i % 2 == 0 or i == len(q) - 1]

if __name__ == '__main__':
    with ProcessPoolExecutor() as ex:
        list(ex.map(leve, jobs))
    print(len(jobs), 'imagens')
