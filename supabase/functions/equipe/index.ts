// Pizza Mia: o dono cria, troca senha e tira o acesso de quem trabalha na casa.
// Criar login exige a chave secreta do Supabase, que so existe aqui no servidor.
import { createClient } from 'npm:@supabase/supabase-js@2.121.0';

const url = Deno.env.get('SUPABASE_URL')!;
const secretas = Deno.env.get('SUPABASE_SECRET_KEYS');
const admin = createClient(url, secretas ? JSON.parse(secretas).default : Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const DOMINIO = '@equipe.pizzamia.com.br';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };

const diz = (corpo: unknown, status = 200) => Response.json(corpo, { status, headers: CORS });
const nao = (erro: string, status = 400, campo?: string) => diz({ erro, campo }, status);
// "João Moto" vira joao.moto: quem escreve não precisa saber a regra. Igual em casa/porta.js
const arruma = (t: unknown) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
  .replace(/@.*$/, '').replace(/[^a-z0-9._-]+/g, '.').replace(/\.{2,}/g, '.').replace(/^[._-]+|[._-]+$/g, '');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return nao('Método inválido.', 405);
  try {
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer /, '');
    const { data: quem } = await admin.auth.getUser(token);
    if (!quem?.user) return nao('Entre de novo para continuar.', 401);
    const { data: eu, error: e0 } = await admin.from('equipe').select('papel, ativo').eq('id', quem.user.id).maybeSingle();
    if (e0) throw e0;
    if (!eu?.ativo || eu.papel !== 'dono') return nao('Só o dono mexe na equipe.', 403);

    const p = await req.json().catch(() => null);
    const senhaServe = typeof p?.senha === 'string' && p.senha.length >= 8 && p.senha.length <= 72;

    if (p?.acao === 'criar') {
      const nome = String(p.nome ?? '').trim(), usuario = arruma(p.usuario);
      if (nome.length < 2 || nome.length > 60) return nao('Escreva o nome da pessoa.', 400, 'nome');
      if (usuario.length < 2 || usuario.length > 31) return nao('O campo Usuário precisa ter de 2 a 31 letras ou números. Exemplo: moto07.', 400, 'usuario');
      if (!senhaServe) return nao('O campo Senha precisa de 8 letras ou números, no mínimo.', 400, 'senha');
      if (!['dono', 'atendente', 'entregador'].includes(p.papel)) return nao('Escolha o que a pessoa faz.');
      const { data, error } = await admin.auth.admin.createUser({ email: usuario + DOMINIO, password: p.senha, email_confirm: true });
      if (error) {
        if (error.code === 'email_exists') return nao('Já existe alguém com o usuário ' + usuario + '. Escolha outro.', 400, 'usuario');
        if (error.code === 'weak_password') return nao('Essa senha é fácil demais. Escolha outra.', 400, 'senha');
        throw error;
      }
      const { error: e2 } = await admin.from('equipe').insert({ id: data.user.id, nome, usuario: usuario + DOMINIO, papel: p.papel });
      if (e2) { await admin.auth.admin.deleteUser(data.user.id); throw e2; }
      return diz({ usuario });
    }

    // daqui para baixo mexe em alguem que ja existe, e nunca em si mesmo
    if (typeof p?.id !== 'string' || p.id === quem.user.id) return nao('Você não pode mudar o seu próprio acesso por aqui.');
    const { data: alvo } = await admin.from('equipe').select('id').eq('id', p.id).maybeSingle();
    if (!alvo) return nao('Essa pessoa não está na equipe.', 404);
    if (p.acao === 'senha') {
      if (!senhaServe) return nao('A senha precisa de 8 letras ou números, no mínimo.');
      const { error } = await admin.auth.admin.updateUserById(p.id, { password: p.senha });
      if (error?.code === 'weak_password') return nao('Essa senha é fácil demais. Escolha outra.');
      if (error) throw error;
      return diz({ ok: true });
    }
    if (p.acao === 'ativar' && typeof p.ativo === 'boolean') {
      const { error } = await admin.from('equipe').update({ ativo: p.ativo }).eq('id', p.id);
      if (error) throw error;
      return diz({ ok: true });
    }
    return nao('Pedido inválido.');
  } catch (erro) {
    console.error(erro);
    return nao('O servidor falhou. Tente de novo daqui a pouco.', 500);
  }
});
