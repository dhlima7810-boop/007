"""Copia o site, so o que vai para o ar, para uma pasta.
    python ferramentas/previa.py pasta_de_saida [--visor]
--visor e so para a previa: afrouxa a rede de seguranca do <head> (o visor e
mais lento que um servidor comum) e junta os quadros da pizza em um arquivo por
sabor, porque a previa aceita poucos arquivos por envio.
"""
import base64, glob, json, os, shutil, sys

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
    for m in ('', 'm/'):
        for d in glob.glob(os.path.join(saida, 'assets/img', m, 'seq', '*')):
            q = {}
            for a in sorted(glob.glob(os.path.join(d, '[0-9]*.webp'))):
                n = os.path.basename(a)[:2]
                q[n] = base64.b64encode(open(a, 'rb').read()).decode()
                if n != '00':
                    os.remove(a)
            json.dump(q, open(os.path.join(d, 'quadros.json'), 'w'))
    f = os.path.join(saida, 'assets/js/main.js')
    j = open(f, encoding='utf-8').read()
    a = 'if (u) { im.src = u; } else { ok(); }'
    assert j.count(a) == 1
    j = j.replace(a, """if (i === 0) { im.src = u; return; }
      S.pacote = S.pacote || fetch(SEQ + k + '/quadros.json').then(function (r) { return r.json(); });
      S.pacote.then(function (q) { im.src = 'data:image/webp;base64,' + q[String(i).padStart(2, '0')]; }, ok);""")
    open(f, 'w', encoding='utf-8').write(j)
