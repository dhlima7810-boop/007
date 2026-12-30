"""Monta as tres pastas que vao para o ar, uma por endereco:

    site/     pizzamia.com.br          o cliente. Nada da pizzaria vai junto
    painel/   painel.pizzamia.com.br   atendente e dono, com login
    entrega/  entrega.pizzamia.com.br  motoboy, com login

As tres falam com o mesmo banco (assets/js/servidor.js, supabase/).
    python ferramentas/publicar.py pasta_de_saida
"""
import html, json, os, re, shutil, sys

saida = sys.argv[1]
le = lambda f: open(f, encoding='utf-8').read()
def grava(f, t):
    os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'w', encoding='utf-8').write(t)
def leva(pasta, *arquivos):
    for a in arquivos:
        d = os.path.join(saida, pasta, a); os.makedirs(os.path.dirname(d), exist_ok=True); shutil.copy(a, d)

# ---- o cliente ----
S = os.path.join(saida, 'site')
shutil.copytree('assets', os.path.join(S, 'assets'), ignore=shutil.ignore_patterns('supabase.js'))
leva('site', 'privacidade.html', 'termos.html', 'robots.txt', 'sitemap.xml', '_headers')
h = le('index.html'); laco = '<script src="assets/js/loja.js"></script>'
assert h.count(laco) == 1
grava(os.path.join(S, 'index.html'), h.replace(laco, '<script src="assets/js/servidor.js"></script>\n<script src="assets/js/banco.js"></script>\n' + laco))

# ---- a casa: duas paginas, cada uma so com o que usa ----
semana = {d: html.unescape(t) for d, t in re.findall(r'class="carimbo" data-dia="(\d)".*?carimbo__titulo">([^<]+)<', h, re.S)}
assert len(semana) == 7
# a pagina so conversa com ela mesma e com o banco, nao entra em quadro de ninguem nem em busca
PORTAS = """/*
  X-Robots-Tag: noindex, nofollow
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Cache-Control: no-cache
  Content-Security-Policy: default-src 'self'; connect-src 'self' https://*.supabase.co wss://*.supabase.co; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'
"""
for pasta, tela, config in (
    ('painel', 'painel', {'tela': 'painel', 'titulo': 'Painel da casa', 'dona': 'PainelDaCasa', 'papeis': ['dono', 'atendente'], 'semana': semana}),
    ('entrega', 'entregador', {'tela': 'entrega', 'titulo': 'Entregas', 'dona': 'TelaDoEntregador', 'papeis': ['entregador']}),
):
    leva(pasta, 'assets/favicon.png', 'assets/img/logo.jpg', 'assets/css/style.css', 'assets/fontes/bagel-fat-one.woff2', 'assets/fontes/figtree.woff2',
         'assets/vendor/gsap.min.js', 'assets/vendor/supabase.js', 'assets/js/servidor.js', 'assets/js/loja.js', 'casa/porta.js', 'casa/painel.css', f'casa/{tela}.js')
    P = os.path.join(saida, pasta)
    grava(os.path.join(P, 'index.html'), le(f'casa/{pasta}.html'))
    grava(os.path.join(P, f'casa/{pasta}.config.js'), 'window.__pizzaMiaPorta = ' + json.dumps(config, ensure_ascii=False) + ';\n')
    grava(os.path.join(P, 'robots.txt'), 'User-agent: *\nDisallow: /\n')
    grava(os.path.join(P, '_headers'), PORTAS)

# nada da casa pode ter ido junto com o site do cliente
for r, _, fs in os.walk(S):
    for f in fs:
        if f.endswith(('.html', '.js', '.css')):
            t = le(os.path.join(r, f))
            assert not re.search(r'PainelDaCasa|TelaDoEntregador|andar_pedido|mexer_loja|pizzamia\.com\.br/(painel|entrega)', t), f
print('pronto:', saida)
