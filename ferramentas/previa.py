"""Prepara a demonstracao privada, a que se mostra ao dono: o site com as telas
da pizzaria por cima (pasta casa/). cliente.html e o site do cliente, sem elas:
e o que vai para a internet.

Copia o site como ele e, em arquivos separados.
Nao embuta as imagens no HTML: com 15 MB num arquivo so, o celular demorava a
receber o main.js e a rede de seguranca desligava a abertura.
    python ferramentas/previa.py pasta_de_saida
"""
import os, shutil, sys

saida = sys.argv[1]
shutil.copytree('assets', os.path.join(saida, 'assets'), dirs_exist_ok=True)
for p in ('privacidade.html', 'termos.html'):
    shutil.copy(p, saida)
h = open('index.html', encoding='utf-8').read()
def troca(a, b):
    global h
    assert h.count(a) == 1, a
    h = h.replace(a, b)
# cliente e painel conversam pelo banco da propria previa, entre aparelhos
shutil.copy('ferramentas/previa_banco.js', os.path.join(saida, 'assets/js/previa_banco.js'))
troca('<script src="assets/js/loja.js"></script>', '<script src="assets/js/previa_banco.js"></script>\n<script src="assets/js/loja.js"></script>')
# o visor da previa e mais lento que um servidor comum
troca('}, 2500);', '}, 12000);')
open(os.path.join(saida, 'cliente.html'), 'w', encoding='utf-8').write(h)
troca('<meta name="description"', '<meta name="claude:search" content="Prévia do site da pizzaria Pizza Mia, em português. A página abre com a pizza sendo feita, quatro sabores trocam a cor, dá para passar o dedo por 75 pizzas, folhear o cardápio em livro, montar o carrinho, simular entrega e pagamento e acompanhar o pedido. Em #painel fica o painel da pizzaria, com pedidos, cozinha, preços, esgotados e taxas de entrega; em #entregador, a tela de quem leva; em cliente.html, o site como o cliente vai ver. É demonstração: nada é cobrado.">\n<meta name="description"')
# so a demonstracao leva as telas da pizzaria
shutil.copytree('casa', os.path.join(saida, 'casa'), dirs_exist_ok=True)
troca('<script src="assets/js/main.js"></script>', '<script src="assets/js/main.js"></script>\n<script src="casa/casa.js"></script>')
open(os.path.join(saida, 'index.html'), 'w', encoding='utf-8').write(h)
