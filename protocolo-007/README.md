# PROTOCOLO 007 — Alcance seus sonhos

Treino em casa (peso corporal, sem equipamento) apresentado como uma operação de espionagem. Funciona no celular e no computador, **offline**, em um único arquivo.

## Abrir

Abra `protocolo-007/index.html` no navegador. Não precisa instalar nada.

## O que tem

- **Abertura cinematográfica** (≈ 6 s, com "Pular abertura"): íris de câmera com nove lâminas que abre, revela a luz da lente com reflexo anamórfico, fecha e estoura num clarão antes do título. Original, inspirada no gênero; não reproduz cena de nenhum filme.
- **Identificação do agente:** nome de código, idade, experiência e, opcionalmente, altura, peso e áreas que pedem cuidado. Tudo fica só no aparelho (`localStorage`).
- **Central de operações:** próxima missão sugerida, briefings dos agentes (Dir. Vale e Ag. Lira) e semana de operação.
- **Dossiês A, B e C** (3 exercícios cada), com **deslize horizontal** (ou setas / teclado ← →).
- **Ficha por exercício:** demonstração animada, séries e descanso ajustados ao perfil, passo a passo, cuidados, alternativa mais leve e marcação de conclusão. Deslize na ficha para trocar de exercício.
- **Relatório:** últimos 7 dias, andamento por dossiê e histórico de missões.
- **Sem movimento:** respeita `prefers-reduced-motion`.

## Segurança

Altura e peso são opcionais e não são usados para comparar corpos. Idade, experiência e limitações ajustam volume e destacam alternativas. Menores de 18 recebem aviso para treinar com um responsável. Não substitui orientação profissional.

## Demonstrações: honestidade

As demonstrações são **animações vetoriais** (figura articulada com cinemática inversa), não vídeos filmados. Para usar vídeo real, adicione `video: 'caminho/arquivo.mp4'` ao exercício em `src/data.js`: a ficha troca a animação pelo vídeo automaticamente.

## Desenvolvimento

```bash
python3 protocolo-007/build.py   # junta src/ + fontes em index.html
```

Código em `src/` (`data.js`, `figure.js`, `opening.js`, `app.js`, `styles.css`, `template.html`). Fontes embutidas (licença OFL): Cormorant Garamond, Barlow Condensed e Inter.

## Pendências e próximos passos

- Vídeos reais por exercício (gravados ou licenciados).
- Mais exercícios por dossiê e variações por nível.
- Retratos dos personagens (hoje são insígnias com monograma).
- Sincronização do histórico entre aparelhos (hoje só local).

## Gerador de treino (Etapa 1)
- As perguntas aparecem uma por tela: nome de código, idade, altura e peso, experiência, objetivo, dias, tempo, cuidados, espaço e impacto.
- Com as respostas, o app monta os treinos **A Superiores**, **B Inferiores**, **C Condicionamento** e **D Abdômen** (opcional), além da semana. Com 2 dias por semana, o A e o B viram um treino de corpo todo.
- As regras estão em `GERADOR.md`. O código está em `src/bank.js` (exercícios) e `src/planner.js` (motor).
- Teste automático: `node tests/gerador.test.js`. Ele confere as regras em mais de 500 mil perfis.
- Os dados ficam só no aparelho (`localStorage`, chave `p007.v2`).

## Páginas de treino (Etapa 2, só a estrutura; o visual vem depois)
- **Treinos**: cartões dos treinos do plano (A, B, C, D, ou A+B e C com 2 dias) e os extras **Aquecimento**, **Alongamento** e **Treino rápido de 10 min**.
- **Página do treino**: formato, tempo, aquecimento, lista de exercícios com dose e motivo da versão, progresso do dia e o botão **Começar treino**. Por enquanto ele abre o primeiro exercício ainda não feito; o treino guiado entra na Etapa 3.
- **Página do exercício**:
  - demonstração animada com pausa e câmera lenta;
  - séries, repetições e descanso, mais os músculos trabalhados;
  - como fazer, erros comuns, cuidados e as versões (com a sua destacada);
  - anterior e próximo (botões, setas do teclado ou deslizando o dedo) e "Marcar como feito".
- **Vídeos reais**: em `src/content.js`, coloque `video: 'caminho/do/video.mp4'` no exercício e o vídeo substitui a demonstração.

## Plano completo
- A estrutura de treino doméstico que você trouxe (A superiores na segunda, B inferiores na quarta, C condicionamento na sexta, às 15h) está em `src/combinado.js`, com os volumes combinados (2 séries; faixas como 8–12 e 15–20 s).
- Ativar: na primeira pergunta ("Prefere um treino pronto e mais completo?"), no botão **Usar o Plano completo** da tela do plano ou nas Configurações. **Refazer respostas** volta ao gerador.
- Exercícios novos só deste plano: remada com mochila leve, bird dog e equilíbrio em uma perna (com passo a passo e animação).
- Versão atual: o seu treino mais o melhor do plano gerado para o seu perfil. Entraram pike, mergulho e Y-T-W no A, subida no degrau no B e descida em 3 s em A e B. Cada exercício mostra o próximo nível, para quando as séries ficarem fáceis. Treino só na segunda, quarta e sexta.

## Treino guiado (Etapa 3, estrutura)
- **Começar treino** abre o treino guiado: segure o botão para começar (no teclado, Enter), contagem 3-2-1, um exercício por vez com a animação.
- Repetições: você toca **Feito**. Tempo: cronômetro com pausa e **Terminei**. Exercícios por lado com tempo são feitos lado direito e depois o esquerdo.
- Descanso com anel de contagem, **+15** e **Pular descanso**; vibra nos últimos 3 segundos (no celular que permitir) e mantém a tela acesa quando o navegador deixa.
- No fim: relatório (tempo, exercícios, etapas) e "Como foi o esforço?" (leve, na medida, pesado), com uma dica para a próxima vez. Fica salvo no histórico.
- Sair no meio pede um segundo toque.

## Central e navegação (Etapa 4, estrutura)
- **5 abas** fixas (embaixo no celular, na lateral no computador): Central, Treinos, Biblioteca, Progresso e Agente. Ao abrir o app com um plano, você cai direto na Central.
- **Central**:
  - saudação pela hora do dia e engrenagem de Configurações no alto;
  - **treino de hoje** com Começar e Ver treino (ou "Dia de descanso", com o próximo treino);
  - **mapa de operações**: Treinos A, B e C, Progresso, Biblioteca e uma Missão especial trancada. O treino de hoje fica aceso e o que já foi feito na semana ganha ✓;
  - semana com os dias feitos, sequência de semanas, patente (Recruta → Operador → Agente de campo → Agente especial → Comandante) e mensagem da equipe.
- **Biblioteca**: todos os exercícios por grupo, abrindo a página de cada um.
- **Progresso**: treinos, semana, semanas seguidas, minutos, contagem por treino e histórico com o esforço marcado.
- **Agente**: credencial com patente, treinos, plano e data de início.
- **Configurações**: trocar de plano, refazer as perguntas, horário do treino, vibração, tela acesa, pular a abertura e apagar os dados.
- Ficou para a fase da interface: as transições (íris a partir do toque, onda nos botões, títulos que se decifram) e a animação da credencial.

## Biblioteca, Progresso, Agente e fases (Etapa 5, estrutura)
- **Biblioteca**:
  - busca por nome ou músculo e filtros (peito, costas, ombros, pernas, glúteos, abdômen, fôlego, sem impacto);
  - guias rápidos: como aquecer, postura, respiração e quando parar.
- **Progresso**:
  - resumo de treinos, semana, semanas seguidas e minutos;
  - calendário das últimas 8 semanas, marcando os treinos planejados que ficaram sem fazer;
  - evolução por treino (últimos esforços e ajustes);
  - 10 medalhas, conquistadas e bloqueadas;
  - histórico com detalhes.
- **Ajuste pelo esforço**: dois "leve" seguidos no mesmo treino dão +2 repetições (até +4); um "pesado" tira uma série do próximo treino.
- **Agente**: credencial, **Meu plano** (semana, fase atual e data da troca de fase), patentes de Recruta a Duplo zero e a equipe.
- **Fases** (`src/fases.js`):
  - Fase 1 adaptação, Fase 2 volume (+1 série e +5 s nos exercícios por tempo), Fase 3 intensidade (versões mais difíceis);
  - a cada 4 semanas, 3 perguntas decidem se você avança, repete a fase (treinos difíceis, poucos treinos ou dor nova) ou começa um novo ciclo um nível acima.
- **Configurações** novas:
  - sons de contagem e descanso padrão (±15/30 s);
  - reduzir animações;
  - **lembrete**: arquivo de calendário com os treinos da semana e aviso 10 min antes;
  - exportar e importar dados;
  - apagar tudo segurando o botão.
- Testes: `node tests/fases.test.js`.

## O vilão: LETARGO (Etapa 6, estrutura)
- **Ameaça** (ponto LETARGO no mapa da Central): ficha da organização de Viktor Torpor, influência geral e os 3 tenentes.
- **Tenentes**: A Hesitação (Treino A), O Cansaço (Treino B) e A Rotina (Treino C), cada um com barra de influência.
  - Cada treino feito tira 20% do tenente ligado a ele: cerca de 5 semanas cumprindo o plano para vencer os três.
  - Depois de 3 dias sem treinar, a influência volta a subir devagar (sem passar de 100%). Tenente vencido não volta.
- **Dossiê do tenente**: tarjas pretas que você toca para revelar e o botão **Enfrentar**, que abre o treino dele.
- **Interceptações**: na primeira vez e quando você some (3 dias ou mais), chega uma mensagem do vilão, decifrada letra a letra, com a resposta da equipe e o botão **Responder com um treino**.
- **Confronto final**: com os três tenentes vencidos, abre uma missão especial com o melhor de cada treino (circuito de 3 voltas).
- **Vitória**: relatório da queda da LETARGO, medalha "Queda da LETARGO" e nova temporada, mais difícil (cada treino tira 15%, depois 12%).
- Regras em `src/vilao.js`; testes em `node tests/vilao.test.js`.


## Interface 007 (em andamento)
- **Central**: globo de pontos que gira sozinho, pode ser arrastado e mostra os treinos como alvos de missão (Londres, Cidade do Cabo, Tóquio) e a base da LETARGO no Ártico. Os botões abaixo do globo giram até cada alvo; o cartão do alvo mostra a silhueta com os músculos trabalhados.
- Cartão dourado do treino de hoje, números grandes da semana, anel de progresso, faixa da semana com as datas e atalhos.
- **Treinos**: faixa da semana e cartões com a silhueta do corpo (frente e costas) acesa nos músculos do treino.
- **Progresso**: calendário de quadradinhos com setas para voltar no tempo, cartões 2×2 (sequência, total, horário médio, meta da fase), gráfico de minutos por semana e registros agrupados por mês.
- **Treino guiado**: pílulas das séries (feitas em dourado, a atual pulsando).
- **Interações**: onda dourada a partir do toque, vibração curta e clique sonoro, conteúdo dos botões que segue o mouse, cartões que inclinam com o cursor, títulos que se decifram, números que contam até o valor e transição de íris saindo do ponto tocado.
- Tudo respeita "reduzir animações".
- Arquivos novos: `src/globe.js`, `src/terra.js` (mapa de terra do Natural Earth, domínio público), `src/body.js`, `src/fx.js`.
