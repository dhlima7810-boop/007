/* Le o cardapio do proprio index.html e escreve o SQL que o leva ao banco, para
   o servidor cobrar o mesmo preco que esta na tela. Mudou o cardapio, rode de
   novo e aplique o resultado no Supabase:
       node ferramentas/cardapio_sql.js > supabase/migrations/<data>_cardapio.sql
   Precisa do Playwright. */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
(async () => {
  const raiz = path.join(__dirname, '..');
  const s = http.createServer((q, r) => {
    const f = path.join(raiz, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream' }); r.end(b); });
  }).listen(0);
  const b = await chromium.launch(), p = await b.newPage();
  await p.goto('http://localhost:' + s.address().port + '/index.html');
  await p.waitForFunction(() => window.__pizzaMiaSite);
  // [codigo, ingredientes, centavos, pecas, escolha, tamanho]; o resto sai do codigo
  const itens = await p.evaluate(() => window.__pizzaMiaSite.itens.map((i) => {
    const e = i.secao === 'bordas' ? { entre: i.nome.replace(/^Borda de /, '').split(/, | ou /).map((x) => x.trim()) }
      : i.escolha ? { quantos: i.escolha.quantos, entre: i.escolha.entre } : null;
    const l = [i.k, i.ing, i.base, i.ings.join()];
    if (e) { l.push(e); } if (i.tamanho) { l.push(i.tamanho); }
    return l;
  }));
  await b.close(); s.close();
  if (itens.length !== 111) { throw new Error('esperava 111 itens, vieram ' + itens.length); }
  console.log('-- gerado por ferramentas/cardapio_sql.js a partir do index.html. Nao edite a mao.');
  console.log('with novo as (\n  select x ->> 0 as k, o::int as ordem, split_part(x ->> 0, \':\', 1) as secao, substr(x ->> 0, strpos(x ->> 0, \':\') + 1) as nome,\n' +
    '    x ->> 1 as ing, (x ->> 2)::int as base, split_part(x ->> 0, \':\', 1) in (\'salgadas\', \'doces\') as pizza,\n' +
    '    string_to_array(x ->> 3, \',\') as ings, x -> 4 as escolha, x ->> 5 as tamanho\n  from jsonb_array_elements($cardapio$[\n' +
    itens.map((i) => JSON.stringify(i)).join(',\n') + '\n]$cardapio$::jsonb) with ordinality t (x, o)\n),\n' +
    'saiu as (delete from public.cardapio where k not in (select k from novo))\n' +
    'insert into public.cardapio (k, ordem, secao, nome, ing, base, pizza, ings, escolha, tamanho)\n' +
    'select k, ordem, secao, nome, ing, base, pizza, ings, escolha, tamanho from novo\n' +
    'on conflict (k) do update set ordem = excluded.ordem, secao = excluded.secao, nome = excluded.nome, ing = excluded.ing, base = excluded.base,\n' +
    '  pizza = excluded.pizza, ings = excluded.ings, escolha = excluded.escolha, tamanho = excluded.tamanho;');
})().catch((e) => { console.error(e); process.exit(1); });
