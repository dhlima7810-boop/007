# PROTOCOLO 007 — Plano do gerador de treino (parte 1 do app)

**O que faz:** a pessoa informa os dados dela e o app monta **três treinos sob medida**:
- **Treino A · Superiores** (peito, costas, ombros, braços)
- **Treino B · Inferiores** (coxas, glúteos, panturrilhas)
- **Treino C · Condicionamento** (fôlego, coração, resistência)

e uma **semana** dizendo em que dia fazer cada um. A interface vem depois; esta é a lógica.

> Para você analisar: risque o que não quer, escreva o que falta e me mostre depois.

---

## 1. Perguntas (entrada)
| # | Pergunta | Obrigatória? | Opções |
|---|----------|--------------|--------|
| 1 | Nome de código | não | texto |
| 2 | Idade | **sim** | 12 a 90 |
| 3 | Altura | não | cm |
| 4 | Peso | não | kg |
| 5 | Sexo | não | feminino / masculino / prefiro não dizer *(só ajusta textos e algumas sugestões; não muda volume)* |
| 6 | Experiência | **sim** | começando / às vezes / toda semana |
| 7 | Objetivo principal | **sim** | ganhar força / condicionamento / emagrecer com saúde / mobilidade e postura |
| 8 | Dias por semana | **sim** | 2, 3, 4, 5 ou 6, e quais dias |
| 9 | Tempo por treino | **sim** | 15, 25 ou 40 min |
| 10 | Material em casa | não | nenhum / cadeira firme / mochila com peso / elástico / halteres |
| 11 | Áreas que pedem cuidado | não | joelho / ombro / lombar / punho |
| 12 | Onde vai treinar | não | espaço pequeno / tenho espaço *(espaço pequeno tira deslocamentos)* |
| — | Pode pular e barulho? | não | sim / prefiro sem impacto *(útil para apartamento)* |

## 2. O que o app calcula a partir disso
- **Nível de partida** (1 a 3): vem da experiência. Desce um nível se: idade abaixo de 16 ou a partir de 60, ou se marcou alguma área de cuidado.
- **Modo sem impacto** (sem saltos): liga se a pessoa pediu, se tem 55 anos ou mais, se marcou joelho, ou se o IMC calculado com altura e peso for 30 ou mais.
  - O IMC **nunca aparece na tela** e nunca vira julgamento. Ele só serve para proteger as articulações.
- **Tamanho do treino**: 15 min = 4 exercícios · 25 min = 5 · 40 min = 6 (mais aquecimento e volta à calma).
- **Séries**: nível 1 = 2 · nível 2 = 3 · nível 3 = 3 (4 no treino de 40 min).

### Como o objetivo muda o treino
| Objetivo | Repetições | Descanso | Formato |
|----------|-----------|----------|---------|
| Força | menos repetições, descida lenta (3 s) | 75–90 s | série por série |
| Condicionamento | tempo (30–45 s) | 20–30 s | **circuito** (um exercício atrás do outro) |
| Emagrecer com saúde | moderado (12–15 ou 30–40 s) | 30–45 s | circuito, com mais um bloco de condicionamento |
| Mobilidade e postura | posições mantidas e amplitude | 30 s | ritmo calmo, mais alongamento no fim |

## 3. Banco de exercícios (cada um com versões mais leve e mais difícil)
**Superiores (Treino A)**
| Exercício | Leve → médio → difícil | Material | Cuidado com |
|---|---|---|---|
| Flexão | na parede → joelhos no chão → completa | — | punho, ombro |
| Flexão inclinada / declinada | mãos na cadeira → pés na cadeira | cadeira | punho |
| Flexão pike (ombros) | pike com joelhos dobrados → pike completa | — | ombro |
| Mergulho de tríceps | na cadeira, pernas dobradas → pernas esticadas | cadeira | ombro, punho |
| Remada | com toalha → com mochila → com halteres | toalha / mochila / halteres | lombar |
| Desenvolvimento (ombros) | sem peso → mochila → halteres | opcional | ombro |
| Superman (costas) | braços ao lado → braços à frente | — | lombar |
| Prancha com toque no ombro | joelhos → completa | — | punho |

**Inferiores (Treino B)**
| Exercício | Leve → médio → difícil | Material | Cuidado com |
|---|---|---|---|
| Agachamento | sentar e levantar da cadeira → livre → com mochila/pausa | opcional | joelho |
| Afundo | parado com apoio → alternado → búlgaro (pé na cadeira) | cadeira | joelho |
| Ponte de glúteos | duas pernas → pausa no alto → uma perna | — | lombar |
| Cadeira isométrica (parede) | 20 s → 40 s → 60 s | parede | joelho |
| Panturrilha em pé | duas pernas → uma perna → no degrau | — | — |
| Elevação lateral de perna deitado | — | — | quadril |
| Subida na cadeira | baixa → alta | cadeira | joelho |

**Condicionamento (Treino C)**
| Exercício | Sem impacto | Com impacto |
|---|---|---|
| Joelho alto | marcha rápida no lugar | corrida com joelho alto |
| Polichinelo | passo lateral com braços | polichinelo |
| Escalador | escalador lento com mãos na cadeira | escalador rápido |
| Agachamento | agachamento rápido | agachamento com salto |
| Burpee | burpee sem salto e sem flexão | burpee completo |
| Boxe de sombra | sim (golpes no ar) | com deslocamento |
| Patinador | passo cruzado | salto lateral |

## 4. Regras de escolha
1. Para cada treino, o app pega os exercícios daquele grupo.
2. **Tira** os que pedem material que a pessoa não tem.
3. Se a área de cuidado bate com o exercício, **troca pela versão mais leve**. Se nem a mais leve serve, troca de exercício. Exemplo: punho → flexão vira flexão na parede ou com punho fechado.
4. No modo sem impacto, usa a coluna "sem impacto" do condicionamento.
5. Escolhe a versão pelo nível (1 leve · 2 médio · 3 difícil).
6. Ordena: primeiro os maiores grupos musculares, depois os menores, e termina com core.
7. Cada exercício escolhido ganha **uma frase de "por quê"**, por exemplo: "Versão na parede por causa do punho".

## 5. A semana
| Dias | Distribuição |
|------|-------------|
| 2 | Corpo todo leve (A+B) · Condicionamento (C) com um pouco de superiores |
| 3 | A · B · C |
| 4 | A · B · C · A |
| 5 | A · B · C · A · B |
| 6 | A · B · C · A · B · C |
Os dias de descanso ficam entre os treinos de força sempre que possível (nunca A ou B dois dias seguidos).

## 6. Evolução
- Depois de cada treino: **leve / na medida / pesado**.
  - **2 "leves" seguidos**: mais repetições, depois mais uma série e depois a versão mais difícil.
  - **1 "pesado"**: tira uma série do próximo treino.
- **Fases de 4 semanas**: Fase 1 é adaptação, Fase 2 aumenta o volume, Fase 3 aumenta a intensidade. Na troca de fase o app faz 3 perguntas rápidas e gera o plano de novo.
- **Refazer as respostas** a qualquer momento gera o plano de novo e mantém o histórico.

## 7. Segurança
- Aviso fixo: não substitui orientação profissional. Pare com dor aguda, tontura ou falta de ar.
- Menores de 18: volume menor e aviso para treinar com ciência de um responsável.
- 60 anos ou mais: versões mais suaves por padrão e mais tempo de aquecimento.
- Os dados ficam **só no aparelho**.

## 8. Dois exemplos de saída
**Perfil 1:** 28 anos, 1,75 m, 80 kg, treina às vezes, objetivo força, 3 dias, 25 min, tem cadeira, sem cuidados.
- **A · Superiores:** flexão completa 3×8 · mergulho na cadeira 3×10 · flexão pike 3×6 · superman 3×10 · prancha com toque 3×20 s. Descanso de 75 s.
- **B · Inferiores:** agachamento com pausa 3×10 · afundo búlgaro 3×8 por perna · ponte de glúteos 3×12 · cadeira isométrica 3×30 s · panturrilha 3×15.
- **C · Condicionamento** (circuito, 3 voltas, 40 s de exercício e 20 s de descanso): joelho alto · agachamento com salto · escalador · polichinelo · burpee.
- **Semana:** seg A · qua B · sex C.

**Perfil 2:** 62 anos, 1,60 m, 85 kg, começando, objetivo emagrecer com saúde, 3 dias, 15 min, sem material, joelho.
- Nível 1, modo sem impacto (idade, joelho e IMC).
- **A:** flexão na parede 2×10 · remada com toalha 2×10 · desenvolvimento sem peso 2×12 · superman 2×8.
- **B:** sentar e levantar da cadeira, amplitude curta, 2×8 · ponte de glúteos 2×10 · panturrilha com apoio 2×12 · elevação lateral deitado 2×10.
- **C** (circuito, 2 voltas, 30 s de exercício e 30 s de descanso): marcha rápida · passo lateral com braços · boxe de sombra · escalador com mãos na cadeira.
- **Semana:** seg A · qua B · sex C.

## 9. Dúvidas para você decidir
- O treino é **sem aparelho** (peso do corpo e objetos de casa) ou você quer incluir **elástico, halteres e outros equipamentos**?
- Mantém a pergunta de **sexo** ou tira?
- Quer um **4º treino** opcional (core/abdômen ou alongamento)?
- Algum exercício que você **quer** ou **não quer** de jeito nenhum?
