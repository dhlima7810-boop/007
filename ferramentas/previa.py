"""Copia o site, so o que vai para o ar, para uma pasta.
    python ferramentas/previa.py pasta_de_saida [--visor]
--visor afrouxa a rede de seguranca do <head>: o visor da previa e mais lento
que um servidor comum.
"""
import os, shutil, sys

saida = sys.argv[1]
for d in ('assets', 'casa'):
    shutil.copytree(d, os.path.join(saida, d), dirs_exist_ok=True)
for p in ('index.html', 'privacidade.html', 'termos.html', 'robots.txt', '_headers'):
    shutil.copy(p, saida)
if '--visor' in sys.argv:
    f = os.path.join(saida, 'index.html')
    h = open(f, encoding='utf-8').read()
    assert h.count('}, 2500);') == 1
    h = h.replace('}, 2500);', '}, 12000);')
    h = h.replace('</title>', '</title>\n<meta name="claude:search" content="Site conceito da Pizza Pipa, uma pizzaria fictícia, em português. A página abre com a pizza sendo feita, quatro sabores trocam a cor, 75 pizzas se montam sozinhas, o cardápio é um livro que folheia, e o pedido vai do carrinho ao painel da pizzaria e à tela do entregador. É demonstração: nada é vendido.">', 1)
    open(f, 'w', encoding='utf-8').write(h)
