-- Pizza Mia: cliente, pizzaria e entregador, cada um vendo so o que e seu.
--
-- Ninguem escreve direto em tabela nenhuma. Quem escreve sao as funcoes la
-- embaixo, e cada uma confere quem chamou:
--   cliente (sem login)  fazer_pedido, acompanhar_pedido
--   atendente e dono     andar_pedido, mexer_loja
--   entregador           andar_pedido, e so para dizer que entregou
-- O preco e o total saem daqui, nunca do navegador do cliente.

create schema if not exists privado;
revoke all on schema privado from public;
grant usage on schema privado to authenticated;

-- ---- tabelas ----
create table public.equipe (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null check (length(nome) between 2 and 60),
  usuario text not null unique,
  papel text not null check (papel in ('dono', 'atendente', 'entregador')),
  ativo boolean not null default true,
  em timestamptz not null default now()
);

-- gerada do index.html por ferramentas/cardapio_sql.js. Nao edite a mao.
create table public.cardapio (
  k text primary key,
  ordem int not null,
  secao text not null,
  nome text not null,
  ing text not null default '',
  base int not null check (base > 0),
  pizza boolean not null default false,
  ings text[] not null default '{}',
  escolha jsonb,
  tamanho text
);

-- o que a casa mudou por cima do cardapio. Uma linha so.
create table public.loja (
  id int primary key default 1 check (id = 1),
  dados jsonb not null,
  teste boolean not null default true   -- em teste o Pix e o cartao sao simulados
);

create table public.pedidos (
  id uuid primary key,
  num int generated always as identity (start with 101) unique,
  em timestamptz not null default now(),
  tipo text not null check (tipo in ('entrega', 'retirada')),
  estado text not null default 'novo' check (estado in ('novo', 'preparo', 'pronto', 'saiu', 'fim', 'cancelado')),
  nome text not null, fone text not null, obs text not null default '',
  endereco jsonb,
  linhas jsonb not null,
  sub int not null, frete int not null, total int not null,
  pag jsonb not null,
  horas jsonb not null,
  entregue_por uuid references public.equipe (id) on delete set null
);
create index pedidos_em on public.pedidos (em desc);
create index pedidos_andando on public.pedidos (estado) where estado in ('novo', 'preparo', 'pronto', 'saiu');
create index pedidos_entregue_por on public.pedidos (entregue_por);

-- quem pode virar dono no primeiro acesso, e o freio contra enxurrada
create table privado.convites (email text primary key, nome text not null, papel text not null);
create table privado.freio (chave text not null, em timestamptz not null default now());
create index freio_chave on privado.freio (chave, em);
alter table privado.convites enable row level security;
alter table privado.freio enable row level security;

insert into public.loja (dados) values ('{
  "aceitando": true, "pausados": {}, "acabou": {}, "precos": {}, "promos": {}, "estoque": {}, "semana": {},
  "entrega": {"exemplo": true, "minimo": 4000, "tempoEntrega": 50, "tempoRetirada": 30, "bairros": [
    {"nome": "Vila Galvão", "taxa": 500}, {"nome": "Vila Rosália", "taxa": 700}, {"nome": "Gopoúva", "taxa": 800},
    {"nome": "Picanço", "taxa": 800}, {"nome": "Vila Augusta", "taxa": 900}, {"nome": "Torres Tibagy", "taxa": 900}]}
}');

-- ---- quem e quem ----
create function privado.papel() returns text
language sql stable security definer set search_path = '' as $$
  select papel from public.equipe where id = auth.uid() and ativo
$$;

alter table public.equipe enable row level security;
alter table public.cardapio enable row level security;
alter table public.loja enable row level security;
alter table public.pedidos enable row level security;

create policy "cada um se ve, o dono ve todos" on public.equipe for select to authenticated
  using (id = (select auth.uid()) or (select privado.papel()) = 'dono');
create policy "cardapio e publico" on public.cardapio for select to anon, authenticated using (true);
create policy "loja e publica" on public.loja for select to anon, authenticated using (true);
create policy "a casa ve os pedidos, o entregador so a rua" on public.pedidos for select to authenticated using (
  (select privado.papel()) in ('dono', 'atendente')
  or ((select privado.papel()) = 'entregador' and tipo = 'entrega' and (
    estado = 'saiu'
    or (estado = 'fim' and entregue_por = (select auth.uid())
        and (to_timestamp((horas ->> 'fim')::bigint / 1000.0) at time zone 'America/Sao_Paulo')::date = (now() at time zone 'America/Sao_Paulo')::date)
  ))
);

revoke all on public.equipe, public.cardapio, public.loja, public.pedidos from anon, authenticated;
grant select on public.cardapio, public.loja to anon, authenticated;
grant select on public.equipe, public.pedidos to authenticated;
grant select, insert, update, delete on public.equipe to service_role;

-- ---- contas ----
create function privado.agora_ms() returns bigint language sql volatile set search_path = '' as $$
  select floor(extract(epoch from clock_timestamp()) * 1000)::bigint
$$;
create function privado.preco(d jsonb, k text, base int) returns int language sql immutable set search_path = '' as $$
  select least(coalesce((d -> 'precos' ->> k)::int, base), coalesce((d -> 'promos' ->> k)::int, 2147483647))
$$;
create function privado.fora(d jsonb, c public.cardapio) returns boolean language sql immutable set search_path = '' as $$
  select coalesce((d -> 'pausados' ->> c.k)::boolean, false)
    or coalesce((d -> 'estoque' ->> c.k)::int = 0, false)
    or exists (select 1 from unnest(c.ings) i where coalesce((d -> 'acabou' ->> i)::boolean, false))
$$;
create function privado.reais(c int) returns text language sql immutable set search_path = '' as $$
  select (c / 100)::text || ',' || lpad((c % 100)::text, 2, '0')
$$;

-- o que o cliente pode saber do proprio pedido: sem telefone nem rua de volta
create function privado.para_cliente(p public.pedidos) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'num', p.num, 'em', p.em, 'tipo', p.tipo, 'estado', p.estado,
    'endereco', case when p.endereco is null then null else jsonb_build_object('bairro', p.endereco ->> 'bairro') end,
    'linhas', p.linhas, 'sub', p.sub, 'frete', p.frete, 'total', p.total, 'pag', p.pag, 'horas', p.horas)
$$;

-- soma (sinal 1) ou tira (sinal -1) do estoque so dos itens que a casa conta
create function privado.estoque(d jsonb, linhas jsonb, sinal int) returns jsonb language plpgsql immutable set search_path = '' as $$
declare l record;
begin
  for l in select x ->> 'k' as k, sum((x ->> 'n')::int)::int as n from jsonb_array_elements(linhas) x group by 1 loop
    if jsonb_typeof(d -> 'estoque' -> l.k) = 'number' then
      d := jsonb_set(d, array['estoque', l.k], to_jsonb(greatest(0, (d -> 'estoque' ->> l.k)::int + sinal * l.n)));
    end if;
  end loop;
  return d;
end $$;

-- ---- o cliente ----
-- O id nasce no navegador (uuid sorteado) e e a unica chave para acompanhar.
-- Mandar o mesmo id de novo devolve o pedido que ja existe: internet que cai
-- no meio nao vira pedido em dobro.
-- Erro sai como uma palavra; quem poe em portugues e o assets/js/banco.js.
create function public.fazer_pedido(p_id uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  feito public.pedidos; l_loja public.loja; d jsonb; x jsonb; c public.cardapio; m public.cardapio; b public.cardapio;
  n int; preco int; v_nome text; det text[]; sab text[]; v_sub int := 0; v_frete int := 0; saida jsonb := '[]';
  ent boolean; modo text; pago boolean := false; troco text := ''; troco_c int; bairro jsonb; fone text; ip text; minuto int; ms bigint;
begin
  if p_id is null or jsonb_typeof(p) is distinct from 'object' or length(p::text) > 20000 then raise exception 'PEDIDO_INVALIDO'; end if;

  -- a trava faz fila: dois clientes nao levam a ultima esfiha
  select * into l_loja from public.loja where id = 1 for update;
  d := l_loja.dados;
  select * into feito from public.pedidos where id = p_id;
  if found then return privado.para_cliente(feito); end if;

  if not coalesce((d ->> 'aceitando')::boolean, false) then raise exception 'PAUSADO'; end if;
  if not l_loja.teste then
    minuto := extract(hour from now() at time zone 'America/Sao_Paulo') * 60 + extract(minute from now() at time zone 'America/Sao_Paulo');
    if minuto < 18 * 60 then raise exception 'FECHADO'; end if;
  end if;

  -- quem pede
  fone := regexp_replace(coalesce(p ->> 'fone', ''), '\D', '', 'g');
  if length(trim(coalesce(p ->> 'nome', ''))) not between 2 and 80 or length(fone) not between 10 and 13
     or length(coalesce(p ->> 'obs', '')) > 300 or coalesce(p ->> 'tipo', '') not in ('entrega', 'retirada') then raise exception 'DADOS_INVALIDOS'; end if;
  ent := p ->> 'tipo' = 'entrega';
  if ent then
    if length(trim(coalesce(p -> 'end' ->> 'rua', ''))) not between 3 and 120 or length(trim(coalesce(p -> 'end' ->> 'num', ''))) not between 1 and 20
       or length(coalesce(p -> 'end' ->> 'compl', '')) > 80 then raise exception 'DADOS_INVALIDOS'; end if;
    select y into bairro from jsonb_array_elements(d -> 'entrega' -> 'bairros') y where y ->> 'nome' = p -> 'end' ->> 'bairro' limit 1;
    if bairro is null then raise exception 'BAIRRO'; end if;
    v_frete := (bairro ->> 'taxa')::int;
  end if;

  -- freio, a cada 10 minutos: 3 pedidos por telefone e 15 por conexao (no celular
  -- muita gente sai para a internet pela mesma)
  ip := md5(nullif(split_part(coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'cf-connecting-ip',
    nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ''), ',', 1), ''));
  delete from privado.freio where em < now() - interval '10 minutes';
  if (select count(*) from privado.freio where chave = 'f' || md5(fone)) >= 3
     or (ip is not null and (select count(*) from privado.freio where chave = 'i' || ip) >= 15) then raise exception 'MUITOS_PEDIDOS'; end if;
  insert into privado.freio (chave) select 'f' || md5(fone) union all select 'i' || ip where ip is not null;

  -- o que pede: so vem o codigo e as escolhas, o resto sai do cardapio
  if jsonb_typeof(p -> 'linhas') is distinct from 'array' or jsonb_array_length(p -> 'linhas') not between 1 and 40 then raise exception 'PEDIDO_INVALIDO'; end if;
  for x in select * from jsonb_array_elements(p -> 'linhas') loop
    if coalesce(x ->> 'n', '') !~ '^[1-9][0-9]?$' then raise exception 'PEDIDO_INVALIDO'; end if;
    n := (x ->> 'n')::int;
    select * into c from public.cardapio where k = x ->> 'k' and secao <> 'bordas';
    if not found then raise exception 'ITEM_INVALIDO'; end if;
    if privado.fora(d, c) then raise exception 'ACABOU'; end if;
    preco := privado.preco(d, c.k, c.base); v_nome := c.nome; det := '{}'; sab := null;

    if x ->> 'meia' is not null then
      select * into m from public.cardapio where k = x ->> 'meia' and pizza and secao = c.secao and k <> c.k;
      if not found or not c.pizza then raise exception 'ITEM_INVALIDO'; end if;
      if privado.fora(d, m) then raise exception 'ACABOU'; end if;
      preco := (preco + privado.preco(d, m.k, m.base) + 1) / 2;
      v_nome := 'Meia ' || c.nome || ', meia ' || m.nome;
    end if;
    if x ->> 'borda' is not null then
      select * into b from public.cardapio where secao = 'bordas' and escolha -> 'entre' ? (x ->> 'borda');
      if not found or not c.pizza then raise exception 'ITEM_INVALIDO'; end if;
      if privado.fora(d, b) then raise exception 'ACABOU'; end if;
      preco := preco + privado.preco(d, b.k, b.base);
      det := det || ('borda de ' || (x ->> 'borda'));
    end if;
    if c.escolha is not null then
      if jsonb_typeof(x -> 'sabores') is distinct from 'array' then raise exception 'ITEM_INVALIDO'; end if;
      select array_agg(s order by o) into sab from jsonb_array_elements_text(x -> 'sabores') with ordinality t (s, o);
      if coalesce(cardinality(sab), 0) <> (c.escolha ->> 'quantos')::int
         or (select count(distinct s) from unnest(sab) s where c.escolha -> 'entre' ? s) <> cardinality(sab) then raise exception 'ITEM_INVALIDO'; end if;
      if c.nome ~ '^\d sabores' and exists (select 1 from public.cardapio e where e.secao = 'esfihas' and e.nome = any (sab) and privado.fora(d, e)) then raise exception 'ACABOU'; end if;
      if c.tamanho is not null then v_nome := sab[1] || c.tamanho; else det := det || array_to_string(sab, ', '); end if;
    end if;
    if c.secao = 'esfihas' then det := 'esfiha'::text || det; end if;
    if c.secao = 'pacotes' then det := det || c.ing; end if;
    v_sub := v_sub + preco * n;
    saida := saida || jsonb_build_object('k', c.k, 'n', n, 'nome', v_nome, 'secao', c.secao, 'preco', preco, 'meia', x ->> 'meia',
      'det', upper(left(array_to_string(det, ' · '), 1)) || substr(array_to_string(det, ' · '), 2));
  end loop;
  if exists (select 1 from jsonb_array_elements(saida) y where jsonb_typeof(d -> 'estoque' -> (y ->> 'k')) = 'number'
      group by y ->> 'k' having sum((y ->> 'n')::int) > (d -> 'estoque' ->> (y ->> 'k'))::int) then raise exception 'ACABOU'; end if;

  if ent and v_sub < (d -> 'entrega' ->> 'minimo')::int then raise exception 'MINIMO'; end if;
  -- a pessoa so compra pelo valor que viu na tela
  if (p ->> 'total') is distinct from (v_sub + v_frete)::text then raise exception 'PRECO_MUDOU'; end if;

  modo := coalesce(p -> 'pag' ->> 'modo', '');
  if modo in ('pix', 'cartao') then
    -- ate existir cobranca de verdade, pago pelo site so no modo de teste
    if not l_loja.teste then raise exception 'SEM_PAGAMENTO_ONLINE'; end if;
    pago := true;
  elsif modo = 'dinheiro' then
    troco_c := nullif(left(regexp_replace(split_part(coalesce(p -> 'pag' ->> 'troco', ''), ',', 1), '\D', '', 'g'), 5), '')::int * 100;
    if troco_c < v_sub + v_frete then raise exception 'TROCO'; end if;
    troco := coalesce('R$ ' || privado.reais(troco_c), '');
  elsif modo <> 'maquininha' then raise exception 'DADOS_INVALIDOS'; end if;

  update public.loja set dados = privado.estoque(d, saida, -1) where id = 1;
  ms := privado.agora_ms();
  insert into public.pedidos (id, tipo, nome, fone, obs, endereco, linhas, sub, frete, total, pag, horas)
  values (p_id, p ->> 'tipo', trim(p ->> 'nome'), trim(left(p ->> 'fone', 24)), trim(coalesce(p ->> 'obs', '')),
    case when ent then jsonb_build_object('rua', trim(p -> 'end' ->> 'rua'), 'num', trim(p -> 'end' ->> 'num'), 'compl', trim(coalesce(p -> 'end' ->> 'compl', '')), 'bairro', bairro ->> 'nome') end,
    saida, v_sub, v_frete, v_sub + v_frete,
    jsonb_build_object('modo', modo, 'pago', pago, 'troco', troco), jsonb_build_object('novo', ms))
  returning * into feito;
  return privado.para_cliente(feito);
end $$;

create function public.acompanhar_pedido(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select privado.para_cliente(p) from public.pedidos p where p.id = p_id and p.em > now() - interval '2 days'
$$;

-- ---- a casa e o entregador ----
create function public.andar_pedido(p_id uuid, p_para text) returns void
language plpgsql security definer set search_path = '' as $$
declare quem text := privado.papel(); p public.pedidos; pode boolean;
begin
  if quem is null then raise exception 'SEM_ACESSO' using errcode = '42501'; end if;
  perform 1 from public.loja where id = 1 for update;      -- mesma ordem de travas do fazer_pedido
  select * into p from public.pedidos where id = p_id for update;
  if not found or (quem = 'entregador' and not (p.tipo = 'entrega' and p.estado = 'saiu' and p_para = 'fim')) then
    raise exception 'SEM_ACESSO' using errcode = '42501';
  end if;
  pode := case p_para
    when 'preparo' then p.estado = 'novo'
    when 'pronto' then p.estado = 'preparo'
    when 'saiu' then p.estado = 'pronto' and p.tipo = 'entrega'
    when 'fim' then (p.estado = 'saiu') or (p.estado = 'pronto' and p.tipo = 'retirada')
    when 'cancelado' then p.estado in ('novo', 'preparo', 'pronto')
    else false end;
  if pode is not true then raise exception 'FORA_DE_ORDEM'; end if;
  update public.pedidos set estado = p_para, horas = horas || jsonb_build_object(p_para, privado.agora_ms()),
    entregue_por = case when p_para = 'fim' then auth.uid() else entregue_por end where id = p_id;
  if p_para = 'cancelado' then update public.loja set dados = privado.estoque(dados, p.linhas, 1) where id = 1; end if;
end $$;

-- Recebe so o que mudou: [{"c":["precos","salgadas:Alho"],"v":4500}], v nulo
-- apaga. Assim dois aparelhos abertos nao desfazem a mudanca um do outro, nem
-- a baixa de estoque de um pedido que entrou no meio.
create function public.mexer_loja(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare quem text := privado.papel(); d jsonb; x jsonb; a text; b text; v jsonb; t text;
begin
  if quem is null or quem not in ('dono', 'atendente') then raise exception 'SEM_ACESSO' using errcode = '42501'; end if;
  if jsonb_typeof(p) is distinct from 'array' or jsonb_array_length(p) > 500 then raise exception 'DADOS_INVALIDOS'; end if;
  select dados into d from public.loja where id = 1 for update;
  for x in select * from jsonb_array_elements(p) loop
    a := x -> 'c' ->> 0; b := x -> 'c' ->> 1; v := x -> 'v'; t := coalesce(jsonb_typeof(v), 'null');
    if a = 'aceitando' and b is null and t = 'boolean' then d := jsonb_set(d, '{aceitando}', v);
    elsif a in ('precos', 'promos', 'estoque', 'semana', 'pausados', 'acabou') and length(b) between 1 and 120 and t = 'null' then d := d #- array[a, b];
    elsif a in ('pausados', 'acabou') and length(b) between 1 and 120 and v = 'true' then d := jsonb_set(d, array[a, b], v);
    elsif a in ('precos', 'promos', 'estoque', 'semana') and length(b) between 1 and 120 and t = 'number' and (v #>> '{}') ~ '^\d{1,7}$'
      and (a = 'estoque' or (v #>> '{}')::int > 0) then d := jsonb_set(d, array[a, b], v);
    elsif a = 'entrega' and b in ('minimo', 'tempoEntrega', 'tempoRetirada') and t = 'number' and (v #>> '{}') ~ '^\d{1,7}$' then d := jsonb_set(d, array[a, b], v);
    elsif a = 'entrega' and b = 'exemplo' and t = 'boolean' then d := jsonb_set(d, array[a, b], v);
    elsif a = 'entrega' and b = 'bairros' and t = 'array' and jsonb_array_length(v) <= 100 and not exists (
        select 1 from jsonb_array_elements(v) y where length(coalesce(y ->> 'nome', '')) not between 1 and 60 or coalesce(y ->> 'taxa', '') !~ '^\d{1,6}$') then d := jsonb_set(d, array[a, b], v);
    else raise exception 'DADOS_INVALIDOS'; end if;
  end loop;
  update public.loja set dados = d where id = 1;
  return d;
end $$;

-- Primeiro acesso do dono: o e-mail precisa estar convidado e confirmado.
create function public.entrar_na_equipe() returns table (nome text, papel text)
language plpgsql security definer set search_path = '' as $$
declare u record; c privado.convites;
begin
  select au.id, lower(au.email) as email into u from auth.users au where au.id = auth.uid() and au.email_confirmed_at is not null;
  if found and not exists (select 1 from public.equipe e where e.id = u.id) then
    delete from privado.convites cv where lower(cv.email) = u.email returning * into c;
    if found then insert into public.equipe (id, nome, usuario, papel) values (u.id, c.nome, u.email, c.papel); end if;
  end if;
  return query select e.nome, e.papel from public.equipe e where e.id = auth.uid() and e.ativo;
end $$;

-- ---- quem pode chamar o que ----
revoke execute on all functions in schema privado from public, anon, authenticated;
grant execute on function privado.papel() to authenticated;
revoke execute on function public.fazer_pedido(uuid, jsonb), public.acompanhar_pedido(uuid), public.andar_pedido(uuid, text),
  public.mexer_loja(jsonb), public.entrar_na_equipe() from public, anon, authenticated;
grant execute on function public.fazer_pedido(uuid, jsonb), public.acompanhar_pedido(uuid) to anon, authenticated;
grant execute on function public.andar_pedido(uuid, text), public.mexer_loja(jsonb), public.entrar_na_equipe() to authenticated;

-- o painel e avisado na hora; o RLS vale tambem aqui
alter publication supabase_realtime add table public.pedidos, public.loja;
