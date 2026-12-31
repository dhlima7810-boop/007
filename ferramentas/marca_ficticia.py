"""A marca da Pizza Pipa, feita aqui: a logo (uma fatia que e pipa), a versao
da capa do cardapio, o favicon, o letreiro de massa e os recortes das fotos.
    python ferramentas/marca_ficticia.py pasta_das_fotos
Precisa de Pillow, numpy, scipy e do Chromium do Playwright (node).
Fotos: Pexels 38498843, 18859064, 9353420 e 18126715 (hID.jpg na pasta).
"""
import base64, math, os, random, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import map_coordinates

fotos = sys.argv[1]
IMG = 'assets/img/'

# ---- a logo ----------------------------------------------------------
PIPA = '''
<g transform="translate(%s) rotate(24) scale(%s)">
  <path d="M0 150 C-14 196 40 206 26 246 C12 286 -52 262 -46 304 C-42 334 -8 338 8 326" fill="none" stroke="#fff6e3" stroke-width="9" stroke-linecap="round"/>
  <g fill="#2f8f3a" stroke="#1d5f27" stroke-width="3">
    <path d="M22 206 q-34 -26 -44 4 q22 20 44 -4 q34 -22 42 8 q-24 16 -42 -8z"/>
    <path d="M-20 274 q-30 -28 -44 0 q20 22 44 0 q34 -20 40 10 q-24 14 -40 -10z"/>
  </g>
  <path d="M0 -176 L128 -58 L0 158 L-128 -58 Z" fill="#ffc420" stroke="#ffc420" stroke-width="22" stroke-linejoin="round"/>
  <path d="M-116 -52 L0 144 L116 -52 Q92 -40 88 -8 Q84 18 66 8 Q50 -4 44 36 Q38 66 20 52 Q6 40 -2 74 Q-10 92 -22 70 Q-30 44 -46 46 Q-62 46 -64 14 Q-70 -14 -86 -10 Q-104 -10 -116 -52Z" fill="#f29a12" opacity=".55"/>
  <path d="M0 -170 L0 146 M-120 -58 L120 -58" stroke="#b8480f" stroke-width="7" stroke-linecap="round" opacity=".75"/>
  <g fill="#c8101f" stroke="#8d0713" stroke-width="5">
    <circle cx="-48" cy="-92" r="23"/><circle cx="50" cy="-84" r="21"/><circle cx="-44" cy="-8" r="25"/><circle cx="40" cy="2" r="23"/><circle cx="2" cy="74" r="17"/>
  </g>
  <path d="M-136 -58 L0 -184 L136 -58" fill="none" stroke="#a9561a" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M-136 -60 L0 -187 L136 -60" fill="none" stroke="#e39a45" stroke-width="35" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M-118 -84 L-62 -136 M24 -172 L70 -130 M100 -102 L118 -84" fill="none" stroke="#f7c988" stroke-width="10" stroke-linecap="round"/>
</g>'''
fonte = base64.b64encode(open('assets/fontes/bagel-fat-one.woff2', 'rb').read()).decode()
SO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#0f7f8c"/>' + PIPA % ('266 216', '.88') + '</svg>'
CAPA = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#0f7f8c"/>'
        + PIPA % ('266 156', '.62') +
        '<text x="256" y="430" text-anchor="middle" font-family="B" font-size="66" fill="#fff6e3">PIZZA <tspan fill="#ffc420">PIPA</tspan></text></svg>')

tmp = tempfile.mkdtemp()
js = '''const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1024,height:1024}});
for(const n of ['so','capa']){await p.goto('file://%s/'+n+'.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(200);await p.screenshot({path:'%s/'+n+'.png'})}await b.close()})()''' % (tmp, tmp)
for n, s in (('so', SO), ('capa', CAPA)):
    open(f'{tmp}/{n}.html', 'w').write('<style>@font-face{font-family:B;src:url(data:font/woff2;base64,%s)}body{margin:0}svg{width:1024px;height:1024px;display:block}</style>%s' % (fonte, s))
open(f'{tmp}/t.js', 'w').write(js)
subprocess.run(['node', f'{tmp}/t.js'], check=True)
so = Image.open(f'{tmp}/so.png').convert('RGB')
so.resize((420, 420), Image.LANCZOS).save(IMG + 'logo.jpg', quality=90)
so.resize((128, 128), Image.LANCZOS).save('assets/favicon.png')
Image.open(f'{tmp}/capa.png').convert('RGB').resize((640, 640), Image.LANCZOS).save(IMG + 'logo-capa.jpg', quality=88)

# ---- as fotos: (arquivo, saida, recorte em fracao, largura) ----------
for i, nome, (x0, y0, x1, y1), w in (
        ('38498843', 'forno', (0, .33, 1, 1), 1200),
        ('18859064', 'salao', (0, 0, 1, 1), 1200),
        ('9353420', 'pizza-viagem', (0, .2, .8, .75), 900),
        ('18126715', 'brasa', (0, 0, 1, 1), 1600)):
    im = Image.open(f'{fotos}/h{i}.jpg').convert('RGB')
    W, H = im.size
    im = im.crop((int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H)))
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(IMG + nome + '.jpg', quality=80)

# ---- o letreiro: PIZZA fica, PIPA e montada com as letras que ja existem
origem = sys.argv[2] if len(sys.argv) > 2 else None
if origem:
    L = np.array(Image.open(origem).convert('RGBA')).astype(float)
    def letra(a, b, solta_dir=0):
        p = L[:, a:b].copy()
        if solta_dir:                      # apaga em rampa o fio que ia a vizinha
            p[:, -solta_dir:, 3] *= np.linspace(1, 0, solta_dir)[None, :]
        return p
    def torce(p, f, tom):                  # mesma letra, outra fornada
        h, w = p.shape[:2]
        y, x = np.mgrid[0:h, 0:w].astype(float)
        sx = x + f * 7 * np.sin(y / 70 + 1) ; sy = y + f * 5 * np.sin(x / 45)
        q = p.copy(); q[..., :3] *= p[..., 3:] / 255
        q = np.stack([map_coordinates(q[..., c], [sy, sx], order=1) for c in range(4)], -1)
        a = np.maximum(q[..., 3:], 1) / 255
        q[..., :3] = np.clip(q[..., :3] / a * np.array(tom), 0, 255)
        return q
    pizza = L[:, 0:1042]
    pi = torce(np.pad(letra(0, 352, 8), ((0, 0), (8, 8), (0, 0))), 1, (1.03, 1.0, .95))
    p2 = letra(0, 250)
    # a perna do P: tira o que e do I depois da coluna 238
    p2[:, 236:, 3] = 0
    # abertura morfologica: somem os fios de queijo que iam para o I
    ab = np.array(Image.fromarray(p2[..., 3].astype('uint8')).filter(ImageFilter.MinFilter(17)).filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.GaussianBlur(1)))
    p2[:, 205:, 3] = np.minimum(p2[:, 205:, 3], ab[:, 205:])
    p2 = torce(np.pad(p2, ((0, 0), (8, 8), (0, 0))), -1.3, (.97, .97, .97))
    a = letra(1541, 1800); a[:230, :10, 3] *= np.linspace(0, 1, 10)[None, :]
    partes = [(pizza, 0), (pi, 78), (p2, -6), (a, -46)]
    larg = sum(p.shape[1] + g for p, g in partes)
    tela = Image.new('RGBA', (larg, 456)); x = 0
    for p, g in partes:
        x += g
        c = Image.new('RGBA', tela.size); c.paste(Image.fromarray(p.astype('uint8')), (x, 0)); tela.alpha_composite(c)
        x += p.shape[1]
    tela = tela.crop(tela.getbbox())
    tela = tela.resize((1900, round(tela.height * 1900 / tela.width)), Image.LANCZOS)
    tela.save(IMG + 'pizza/letreiro.webp', quality=84, method=6)
    print('letreiro', tela.size)
