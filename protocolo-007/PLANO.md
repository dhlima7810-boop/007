# PROTOCOLO 007 — Plano do aplicativo (versão 2)

Objetivo: sair de um site de poucas telas para um **aplicativo multitelas**, mais interativo e mais ligado ao universo 007, sem perder a utilidade de treinar.

## Referências que orientam o plano
- **Telas de 007 no cinema** (as telas do MI6 em *Spectre*, Vincent Studios e Rushes): um "sistema operacional" próprio e modular, com rótulos de classificação, texto que se decifra e varredura ao carregar.
- **007 First Light** (IO Interactive): título em fonte de display com corpo em grotesca condensada, e o relógio-gadget como peça de interface.
- **Equinox / Apple Fitness+**: interface escura e contida, filtros por categoria e tempo sempre visível durante as séries.
- **Apps de treino com RPG**: patentes, sequência de dias, missões diárias, e a camada de jogo separada do registro real do treino.

## Ideias novas (da segunda pesquisa, detalhes em BENCHMARKS.md)
- **Relógio de mergulho** como peça de assinatura: cronômetro e descanso numa luneta giratória dourada.
- **Treinos de cena**: rotinas que preparam para cenas de ação originais (perseguição nos telhados, escalada da fachada, infiltração silenciosa, fuga de carro).
- **Operações em capítulos**: briefing antes, rádio da equipe no descanso, alerta de "perseguição" opcional, trecho da história liberado no fim.
- **Dossiês com tarjas**: arrastar para desclassificar o briefing.

## O centro do app: o plano montado para você
A primeira coisa que o app faz é conhecer a pessoa. Com essas respostas ele **monta uma estrutura de treino própria**, que aparece na Central e vai se ajustando.

**Perguntas do recrutamento (curtas, uma por tela):**
1. Nome de código.
2. Idade (obrigatória), altura e peso (opcionais).
3. Experiência: começando, às vezes, toda semana.
4. Objetivo: condicionamento, força, mobilidade, emagrecer com saúde.
5. Dias por semana: 2 a 5, e quais dias.
6. Tempo por sessão: 15, 25 ou 40 minutos.
7. Material em casa: nenhum, cadeira, mochila com peso, elástico, halteres. Quem marcar "nenhum" treina só com o peso do corpo.
8. Áreas que pedem cuidado: joelho, ombro, lombar, punho.

**O que o app gera:**
- **Semana de operação**: em quais dias treinar, qual dossiê em cada dia e quanto tempo dura.
- **Volume por exercício**: séries, repetições ou segundos e descanso, calculados pela idade, experiência e cuidados. Menores de 18 e maiores de 60 começam mais leves.
- **Troca automática** por alternativas quando há área de cuidado ou falta material.
- **Progressão**: depois de cada missão você diz se foi leve, na medida ou pesada, e a próxima se ajusta. A cada quatro semanas o plano sobe de fase.
- **Tela "Meu plano"**: mostra a estrutura inteira, com botão para refazer as respostas.

## O vilão (novo)
O inimigo do agente é **o que faz a pessoa desistir de treinar**, transformado numa organização original de espionagem. Nome provisório: **LETARGO**, chefiada por **Viktor Torpor**.

- **Três tenentes**, um por dossiê. Cada um é vencido com o seu dossiê:
  - **A Hesitação** (Dossiê A, força): faz você adiar o começo.
  - **O Cansaço** (Dossiê B, core e mobilidade): faz você parar no meio.
  - **A Rotina** (Dossiê C, resistência): faz você trocar o treino pelo sofá.
- **Barra de influência**: cada missão cumprida enfraquece o tenente daquele dossiê. Dias parados fazem a influência voltar a subir aos poucos, sem punir nem culpar.
- **Mensagens do vilão**: interceptações curtas e provocativas quando você some ("Sentimos sua falta, agente. Fique mais um dia no sofá."). A equipe responde e te chama de volta.
- **Confronto final**: com os três tenentes vencidos, libera uma missão especial contra Viktor Torpor, que mistura os três dossiês. Ao vencer, você ganha a condecoração máxima e começa a temporada seguinte, mais difícil.

### Telas do vilão (navegação por botões)
| Tela | Como se chega | O que mostra |
|---|---|---|
| Inimigo | botão "Ameaça" na Central | ficha da LETARGO, foto em silhueta abstrata, influência geral |
| Tenente | toque num tenente | dossiê com tarjas para desclassificar, barra de influência, botão "Enfrentar" que abre a missão do dossiê dele |
| Interceptação | aviso na Central quando chega mensagem | mensagem do vilão decifrada letra a letra e resposta da equipe |
| Confronto | libera após os três tenentes | missão especial guiada |
| Vitória | fim do confronto | relatório da queda da LETARGO e nova temporada |

## Mapa de telas
| # | Tela | O que faz |
|---|------|-----------|
| 1 | Abertura | Íris de câmera + clarão + título (**pronta**) |
| 2 | Recrutamento | Cadastro em 4 etapas curtas e emissão animada da credencial |
| 3 | Central | Saudação, patente, sequência, próxima missão, ordem do dia, briefing |
| 4 | Dossiês | A/B/C com deslize; abrir um dossiê mostra "acesso autorizado" |
| 5 | Missão guiada | Tela cheia: segure para iniciar, 3-2-1, contador de repetições por toque, cronômetro em mostrador de relógio, descanso |
| 6 | Relatório da missão | Tempo, séries, avaliação de esforço (ajusta a próxima), condecorações novas |
| 7 | Arquivo | Biblioteca de técnicas com busca e filtros (peito, pernas, core, fôlego…) |
| 8 | Relatório | Calendário de 4 semanas, estatísticas, condecorações, histórico |
| 9 | Agente | Credencial que inclina ao toque, equipe (Dir. Vale, Ag. Lira), configurações |
| — | Ficha do exercício | Demonstração com velocidade 0,5×, abas Execução / Cuidados / Alternativa |

## Sistemas
- **Patentes**: Recruta → Agente de campo → Operacional → Especialista → Veterano → Duplo zero (por missões cumpridas).
- **Condecorações**: primeira missão, semana cumprida, dossiê completo (A, B, C), três dias seguidos, operação aurora, dez missões.
- **Ordem do dia**: um microdesafio diário opcional.
- **Ajuste por esforço**: "leve demais / na medida / pesado" muda o volume da próxima missão.

## Interações
Transição em íris a partir do ponto tocado · onda no toque · botões de segurar para confirmar · texto que se decifra nos títulos · sons discretos e vibração (desligáveis) · tela acesa durante a missão.

## Fases de construção
1. **Base do app**: navegação de 5 abas, transição em íris, sons e vibração, configurações.
2. **Missão guiada + relatório da missão** (o coração do treino).
3. **Recrutamento em etapas + credencial**.
4. **Arquivo, Relatório com calendário, patentes e condecorações**.
5. **Polimento e teste** em celular e computador.

Cada fase é entregue e testada antes da próxima.

## Decisões em aberto
- Nomes e personalidade dos personagens (Dir. Vale, Ag. Lira) ou outros.
- Se haverá vídeos reais de demonstração (gravados, licenciados ou gerados).
- Se a "ordem do dia" e as patentes devem ser mais leves ou mais "jogo".
- Material visual próprio (logo, texturas, fotos) que você queira incluir.
