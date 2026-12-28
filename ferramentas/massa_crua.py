"""A massa aberta, ainda sem nada, que comeca a abertura do site.

Tambem corta pecas-abertura.webp: a calabresa e a bola de massa, nas celulas
0 e 1, para a abertura nao esperar a folha inteira de ingredientes (760 KB).

Sai de base-creme.webp, sem IA: o miolo perde o creme (desfoque forte e cor
de massa) e a borda clareia, para assar depois na frente de quem chega.
    python ferramentas/massa_crua.py
"""
import numpy as np
from PIL import Image, ImageFilter

P = 'assets/img/pizza/'
im = Image.open(P + 'base-creme.webp').convert('RGBA')
alfa = im.getchannel('A')
L = im.width
y, x = np.mgrid[0:L, 0:L]
r = np.hypot(x - L / 2, y - L / 2) / (L / 2)

rgb = np.asarray(im.convert('RGB')).astype('float32')
cinza = rgb.mean(2)
suave = np.asarray(Image.fromarray(cinza.astype('uint8')).filter(ImageFilter.GaussianBlur(2.4))).astype('float32')

# borda: guarda o volume, tira o tostado
volume = np.clip((suave - 50) / 170, 0, 1) ** .6
borda = np.array([176, 132, 80]) + volume[..., None] * np.array([78, 98, 118])

# miolo: massa esticada, com ondas largas e farinha
sorte = np.random.default_rng(7)
def nuvem(n, blur):
    a = Image.fromarray((sorte.random((n, n)) * 255).astype('uint8')).resize((L, L), Image.BICUBIC)
    a = np.asarray(a.filter(ImageFilter.GaussianBlur(blur))).astype('float32')
    return (a - a.mean()) / a.std()
miolo = np.array([246, 226, 188]) + (nuvem(9, 24) * 5 + nuvem(90, 7) * 2)[..., None] * np.array([1, 1.05, 1.2])
miolo -= (np.clip((r - .5) / .3, 0, 1) ** 2 * 44)[..., None] * np.array([.8, 1, 1.3])
farinha = np.clip(nuvem(260, .8) - 1.5, 0, 1) * np.clip(nuvem(12, 14) + .6, 0, 1)
miolo += farinha[..., None] * 40

k = np.clip((r - .74) / .1, 0, 1)
k = (k * k * (3 - 2 * k))[..., None]
fim = np.clip(miolo * (1 - k) + borda * k, 0, 255).astype('uint8')
fora = Image.fromarray(fim).convert('RGBA')
fora.putalpha(alfa)
fora.save(P + 'base-crua.webp', quality=80, method=6)

C = 224
folha = Image.open(P + 'ingredientes.webp').convert('RGBA')
duas = Image.new('RGBA', (C * 2, C))
duas.paste(folha.crop((0, 0, C, C)), (0, 0))
duas.paste(folha.crop((7 * C, 5 * C, 8 * C, 6 * C)), (C, 0))
duas.save(P + 'pecas-abertura.webp', quality=84, method=6)
