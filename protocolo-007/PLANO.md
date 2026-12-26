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
