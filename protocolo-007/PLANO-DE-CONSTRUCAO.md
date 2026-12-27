# PROTOCOLO 007 — Plano de construção (tudo o que vou fazer)

Este é o roteiro completo, na ordem em que vou construir. Cada etapa termina com algo que você pode **abrir e testar**, e só passo para a próxima depois que você aprovar.

Os outros documentos detalham cada parte:
- `GERADOR.md`: como o treino é montado.
- `PAGINAS.md`: o que cada página mostra.
- `PLANO.md`: o vilão e os sistemas.
- `BENCHMARKS.md`: as referências.

**Já pronto:** a abertura (íris da câmera abrindo e fechando, com clarão).

---

## Etapa 1 · O gerador de treino (o coração) ✔ pronta
**O que você vai ver:** responde as perguntas e recebe seus 4 treinos e a sua semana.

**O que eu faço:**
1. **Banco de exercícios:** cerca de 35 exercícios, sem aparelhos, cada um com versão leve, média e difícil, passo a passo, cuidados e a área do corpo trabalhada.
2. **Motor do gerador:** as regras do `GERADOR.md`:
   - nível pela experiência e pela idade;
   - modo sem impacto;
   - trocas por área de cuidado;
   - séries, repetições e descanso pelo objetivo;
   - número de exercícios pelo tempo;
   - a semana pelos dias escolhidos.
3. **Perguntas:** 11 perguntas, uma por tela, com barra de progresso, botão de voltar e validação (por exemplo, a idade é obrigatória).
4. **Tela "Seu plano":**
   - os Treinos A, B, C e D, cada um com seus exercícios, séries e repetições;
   - o "por quê" de cada escolha;
   - a semana com os dias marcados;
   - botão para refazer as respostas.
5. **Teste automático do motor:** rodo dezenas de perfis diferentes (jovem, idoso, cada área de cuidado, cada objetivo, cada tempo) e confiro que:
   - nunca aparece salto para quem pediu sem impacto;
   - o número de exercícios bate com o tempo;
   - o mesmo treino nunca cai em dois dias seguidos;
   - os dois exemplos do `GERADOR.md` saem iguais ao documento.

**Pronto quando:** os testes passam e você aprova o plano gerado para o seu próprio perfil.

---

## Etapa 2 · Páginas de treino e exercício ✔ estrutura pronta (visual depois)
**O que você vai ver:** toca no Treino A, vê a lista e abre cada exercício.

- **Lista de treinos:** cartões A, B, C e D, mais os extras (aquecimento, alongamento e treino rápido de 10 min).
- **Página do treino:** aquecimento, lista de exercícios, tempo total e botão "Começar treino".
- **Página do exercício:**
  - demonstração animada (tocar, pausar, câmera lenta);
  - espaço reservado para vídeo real;
  - músculos, passo a passo, erros comuns e cuidados;
  - versões mais fácil e mais difícil;
  - anterior e próximo, inclusive deslizando o dedo.
- **Demonstrações:** desenho as poses animadas dos exercícios novos, no mesmo estilo de figura dourada que já existe.

---

## Etapa 3 · Treino guiado ✔ estrutura pronta (visual depois)
**O que você vai ver:** aperta "Começar" e o app conduz o treino inteiro.

- Tela cheia, com "segure para iniciar" e contagem 3-2-1.
- "Série 1 de 3", com contador de repetições por toque ou cronômetro para exercícios por tempo.
- **Descanso no relógio de mergulho:** luneta dourada contando, botões +15 s e pular, e uma prévia do próximo exercício.
- Formato circuito quando o objetivo pede.
- Barra de progresso dividida por exercício.
- Sons e vibração discretos, que dá para desligar, e tela que não apaga durante o treino.
- Sair com confirmação: continuar, encerrar e registrar, ou sair sem registrar.
- **Relatório do treino:**
  - tempo, séries e exercícios feitos;
  - pergunta "leve / na medida / pesado", que ajusta o próximo treino;
  - medalhas novas.

---

## Etapa 4 · Central e navegação ✔ estrutura pronta (transições e visual depois)
**O que você vai ver:** o app completo, com 5 abas.

- **Barra fixa** com Central, Treinos, Biblioteca, Progresso e Agente: embaixo no celular e na lateral no computador.
- **Central:**
  - saudação pela hora do dia;
  - **treino de hoje**, com botões Começar e Ver treino;
  - semana com os dias feitos;
  - sequência de dias e patente;
  - mensagem da equipe.
- **Transições:** íris abrindo a partir do ponto tocado, onda no toque dos botões e títulos que "se decifram".
- **Credencial de agente:** emitida no fim das perguntas, com animação e inclinação ao toque.

---

## Etapa 5 · Biblioteca, Progresso e Agente ✔ estrutura pronta (visual depois)
- **Biblioteca:** todos os exercícios com busca e filtros (peito, costas, ombros, pernas, glúteos, abdômen, fôlego, sem impacto) e guias curtos (aquecer, postura, respiração, quando parar).
- **Progresso:**
  - resumo de treinos feitos, tempo total, sequência e evolução por treino;
  - calendário das últimas semanas;
  - histórico com detalhes;
  - medalhas conquistadas e bloqueadas.
- **Agente:**
  - **Meu plano**, com a semana, a fase atual (1 a 3) e a data da troca de fase;
  - perfil e credencial, com patentes do Recruta ao Duplo zero;
  - equipe;
  - configurações: sons, vibração, movimento reduzido, descanso padrão e lembrete;
  - exportar dados;
  - apagar tudo, segurando o botão.
- **Evolução por fases:** a cada 4 semanas, 3 perguntas rápidas e o plano é gerado de novo.

---

## Etapa 6 · O vilão (LETARGO) ✔ estrutura pronta
- **Ameaça:** ficha da organização e os 3 tenentes (Hesitação, Cansaço e Rotina), cada um com sua barra de influência.
- **Tenente:** dossiê com tarjas pretas para arrastar e revelar, e botão "Enfrentar" que abre o treino ligado a ele.
- **Interceptações:** mensagens do vilão quando você some, decifradas letra a letra, com resposta da equipe.
- **Confronto final e Vitória:** missão especial que mistura os treinos e abre a nova temporada.

---

## Etapa 7 · Acabamento e entrega ✔
- **Testes completos no celular e no computador:** todas as páginas, todos os botões, deslizar, treino guiado do início ao fim, sem erros.
- **Acessibilidade:** contraste, uso pelo teclado, leitor de tela e movimento reduzido.
- **Funciona sem internet:** um único arquivo `index.html`, que também pode ser instalado na tela inicial do celular, como um app.
- **Documentação:** README atualizado, com como abrir, como trocar demonstrações por vídeos reais e como editar exercícios.

---

## Como vou trabalhar
- Cada etapa vira um envio na branch `codex/animacao-dbs-007`. Antes de cada envio, testo de forma automática no celular e no computador.
- No fim de cada etapa mando prints e o que mudou. Você aprova ou pede ajustes.
- O que não muda em nenhuma etapa:
  - sem aparelhos;
  - dados só no aparelho;
  - nada copiado dos filmes;
  - textos sem julgar o corpo de ninguém.

## O que depende de você
- Aprovar este plano e o resultado de cada etapa.
- **Vídeos reais**, se quiser, em qualquer momento: cada exercício terá um espaço reservado para eles.
- Nomes: mantenho LETARGO e Viktor Torpor, a não ser que você prefira outros.
