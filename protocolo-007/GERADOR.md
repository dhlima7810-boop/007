# PROTOCOLO 007 — Plano do gerador de treino (parte 1 do app)

**O que faz:** a pessoa informa os dados dela e o app monta **quatro treinos sob medida**:
- **Treino A · Superiores** (peito, costas, ombros, braços)
- **Treino B · Inferiores** (coxas, glúteos, panturrilhas)
- **Treino C · Condicionamento** (fôlego, coração, resistência)
- **Treino D · Abdômen** (opcional, curto, de 8 a 12 min)

Os três primeiros são a base. O D pode ser feito sozinho ou logo depois de outro treino. Junto vem uma **semana** dizendo em que dia fazer cada um. A interface vem depois; esta é a lógica.

> Para você analisar: risque o que não quer, escreva o que falta e me mostre depois.

---

## 1. Perguntas (entrada)
| # | Pergunta | Obrigatória? | Opções |
|---|----------|--------------|--------|
| 1 | Nome de código | não | texto |
| 2 | Idade | **sim** | 12 a 90 |
| 3 | Altura | não | cm |
| 4 | Peso | não | kg |
| 5 | Experiência | **sim** | começando / às vezes / toda semana |
| 6 | Objetivo principal | **sim** | ganhar força / condicionamento / emagrecer com saúde / mobilidade e postura |
| 7 | Dias por semana | **sim** | 2, 3, 4, 5 ou 6, e quais dias |
| 8 | Tempo por treino | **sim** | 15, 25 ou 40 min |
| 9 | Áreas que pedem cuidado | não | joelho / ombro / lombar / punho |
| 10 | Espaço para treinar | não | pequeno / tenho espaço *(pequeno tira afundo alternado, patinador e boxe com deslocamento)* |
| 11 | Pode pular? | não | sim / prefiro sem impacto *(útil para apartamento)* |

Sem altura ou peso, o app simplesmente não usa a regra do IMC; nada mais muda.

## 2. O que o app calcula a partir disso
- **Nível de partida** (1 a 3): vem da experiência. Desce um nível (nunca abaixo de 1) se a idade é abaixo de 18 ou a partir de 60, ou se marcou alguma área de cuidado.
- **Modo sem impacto** (sem saltos): liga se a pessoa pediu, se tem 55 anos ou mais, se marcou joelho, ou se o IMC calculado com altura e peso for 30 ou mais.
  - O IMC **nunca aparece na tela** e nunca vira julgamento. Ele só serve para proteger as articulações.
- **Tamanho do treino**: 15 min = 4 exercícios · 25 min = 5 · 40 min = 6 (mais aquecimento e volta à calma).
- **Caber no tempo**: o app estima a duração. Se passar de 20% do tempo escolhido, tira um exercício (mínimo 3), depois uma série (mínimo 2) e por fim encurta o descanso.
- **Mais de 60 anos**: exercícios mais exigentes (pike, mergulho, burpee, canoa) vão para o fim da fila.
- **Séries**: nível 1 = 2 · nível 2 = 3 · nível 3 = 3 (4 no treino de 40 min).

### Como o objetivo muda o treino
| Objetivo | Repetições | Descanso | Formato |
|----------|-----------|----------|---------|
| Força | menos repetições, descida lenta (3 s) | 75–90 s | série por série |
| Condicionamento | tempo (30–45 s) | 20–30 s | **circuito** (um exercício atrás do outro) |
| Emagrecer com saúde | moderado (12–15 ou 30–40 s; no nível 1, 8–10) | 30–45 s | circuito; nos treinos de 25 e 40 min, termina com um bloco curto de condicionamento |
| Mobilidade e postura | posições mantidas e amplitude | 30 s | ritmo calmo, mais alongamento no fim |

## 3. Banco de exercícios (cada um com versões mais leve e mais difícil)
**Sem nenhum aparelho.** Só o peso do corpo, o chão, uma parede, uma cadeira firme e uma toalha, coisas que qualquer casa tem.
**Superiores (Treino A)**
| Exercício | Leve → médio → difícil | Material | Cuidado com |
|---|---|---|---|
| Flexão | na parede → joelhos no chão → completa | — | punho, ombro |
| Flexão inclinada / declinada | mãos na cadeira → pés na cadeira | cadeira | punho |
| Flexão pike (ombros) | pike com joelhos dobrados → pike completa | — | ombro |
| Mergulho de tríceps | na cadeira, pernas dobradas → pernas esticadas | cadeira | ombro, punho |
| Remada com toalha | toalha presa na porta, corpo pouco inclinado → mais inclinado → uma mão *(porta bem fechada, puxando no sentido em que ela fecha)* | toalha | lombar, ombro |
| Elevação de braços em Y-T-W (ombros) | em pé → deitado de bruços → com pausa de 3 s | — | ombro |
| Superman (costas) | braços ao lado → braços à frente | — | lombar |
| Prancha com toque no ombro | joelhos → completa | — | punho |

**Inferiores (Treino B)**
| Exercício | Leve → médio → difícil | Material | Cuidado com |
|---|---|---|---|
| Agachamento | sentar e levantar da cadeira → livre → com pausa embaixo | cadeira (nível leve) | joelho |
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

- Com **punho** marcado: escalador e burpee viram versões com as mãos na cadeira, ou são trocados por boxe de sombra.
- Com **joelho** marcado: sempre a coluna sem impacto, e agachamento só até onde não incomodar.

**Abdômen (Treino D)**
| Exercício | Leve → médio → difícil | Cuidado com |
|---|---|---|
| Prancha | joelhos → completa → com elevação de perna | punho, lombar |
| Prancha lateral | joelhos → completa → com elevação de quadril | ombro, punho |
| Abdominal curto (crunch) | mãos nas coxas → mãos no peito → pausa no alto | pescoço |
| Bicicleta no chão | lenta → ritmo médio → pernas mais estendidas | lombar |
| Inseto morto (dead bug) | só pernas → braço e perna opostos → pernas estendidas | lombar (é o mais seguro) |
| Elevação de pernas deitado | joelhos dobrados → uma perna esticada → duas pernas | lombar |
| Hollow (canoa) | joelhos no peito → braços no alto → corpo estendido | lombar |
| Escalador lento | mãos na cadeira → no chão → cruzado | punho |

- Com **cuidado na lombar**, o app prioriza inseto morto, prancha nos joelhos e abdominal curto, e evita elevação de pernas e canoa.
- **Formato:** circuito de 3 ou 4 exercícios, de 2 a 3 voltas, com 30 a 40 s de exercício e 20 s de descanso.

**Aquecimento e volta à calma (em todos os treinos)**
- **Aquecimento**, 3 min (5 min a partir de 60 anos): marcha no lugar, círculos de ombros, círculos de quadril, gato-e-vaca e o primeiro exercício do treino feito bem leve.
- **Volta à calma**, 2 min: respiração lenta e alongamento das partes trabalhadas (peito na parede, posterior de coxa, quadríceps em pé, gato-e-vaca).
- No objetivo **mobilidade e postura**, a volta à calma sobe para 5 min e entram rotação torácica, alongamento de quadril (afundo baixo) e postura da criança.

## 4. Regras de escolha
1. Para cada treino, o app pega os exercícios daquele grupo.
2. Se a área de cuidado bate com o exercício, **troca pela versão mais leve**. Se nem a mais leve serve, troca de exercício. Exemplo: punho → flexão vira flexão na parede ou com punho fechado.
3. No modo sem impacto, usa a coluna "sem impacto" do condicionamento.
4. Escolhe a versão pelo nível (1 leve · 2 médio · 3 difícil).
5. Ordena: primeiro os maiores grupos musculares, depois os menores, e termina com core.
6. Cada exercício escolhido ganha **uma frase de "por quê"**, por exemplo: "Versão na parede por causa do punho".

## 5. A semana
| Dias | Distribuição |
|------|-------------|
| 2 | Corpo todo leve (A+B) · Condicionamento (C) com um pouco de superiores |
| 3 | A · B · C |
| 4 | A · B · C · A, e na semana seguinte A · B · C · B (alterna) |
| 5 | A · B · C · A · B |
| 6 | A · B · C · A · B · C |
**Treino D:** o app sugere colocá-lo depois do A e do C, 2 a 3 vezes por semana (1 a 2 vezes para quem está começando). Também dá para fazê-lo sozinho num dia livre, e ele nunca conta como falta se for pulado.

Os dias de descanso ficam entre os treinos sempre que possível, e o **mesmo treino nunca cai em dois dias seguidos**.

## 6. Evolução
- Depois de cada treino: **leve / na medida / pesado**.
  - **2 "leves" seguidos no mesmo treino**: mais repetições, depois mais uma série e depois a versão mais difícil.
  - **1 "pesado"**: tira uma série do próximo treino.
- **Fases de 4 semanas**: Fase 1 é adaptação, Fase 2 aumenta o volume, Fase 3 aumenta a intensidade. Na troca de fase o app faz 3 perguntas rápidas e gera o plano de novo.
- **Refazer as respostas** a qualquer momento gera o plano de novo e mantém o histórico.

## 7. Segurança
- Aviso fixo: não substitui orientação profissional. Pare com dor aguda, tontura ou falta de ar.
- Menores de 18: volume menor e aviso para treinar com ciência de um responsável.
- 60 anos ou mais: versões mais suaves por padrão e mais tempo de aquecimento.
- Os dados ficam **só no aparelho**.

## 8. Dois exemplos de saída
*(O perfil 2 sai exatamente assim do gerador, e isso é conferido no teste automático `tests/gerador.test.js`. O perfil 1 é ilustrativo: com as regras de tempo, o gerador coloca 4 exercícios em vez de 5 nos treinos de força.)*
**Perfil 1:** 28 anos, 1,75 m, 80 kg, treina às vezes, objetivo força, 3 dias, 25 min, sem cuidados.
- **A · Superiores:** flexão completa 3×8 · mergulho na cadeira 3×10 · flexão pike 3×6 · superman 3×10 · prancha com toque 3×20 s. Descanso de 75 s.
- **B · Inferiores:** agachamento com pausa 3×10 · afundo búlgaro 3×8 por perna · ponte de glúteos 3×12 · cadeira isométrica 3×30 s · panturrilha 3×15.
- **C · Condicionamento** (circuito, 3 voltas, 40 s de exercício e 20 s de descanso): joelho alto · agachamento com salto · escalador · polichinelo · burpee.
- **D · Abdômen:** prancha 3×40 s · bicicleta 3×30 s · inseto morto 3×10 · prancha lateral 3×25 s por lado.
- **Semana:** seg A + D · qua B · sex C + D.

**Perfil 2:** 62 anos, 1,60 m, 85 kg, começando, objetivo emagrecer com saúde, 3 dias, 15 min, joelho.
- Nível 1, modo sem impacto (idade, joelho e IMC).
- **A** (em circuito, 40 s de descanso): flexão na parede 2×10 · remada com toalha 2×10 · elevação de braços em Y em pé 2×10 · superman 2×8.
- **B** (em circuito): sentar e levantar da cadeira, amplitude curta, 2×8 · ponte de glúteos 2×10 · panturrilha com apoio 2×12 · elevação lateral deitado 2×10.
- **C** (circuito, 2 voltas, 30 s de exercício e 30 s de descanso): marcha rápida · passo lateral com braços · boxe de sombra · escalador com mãos na cadeira.
- **D · Abdômen:** inseto morto só com pernas 2×8 · prancha nos joelhos 2×20 s · abdominal curto 2×10.
- **Semana:** seg A + D · qua B · sex C. O D entra 1 vez porque é iniciante.

## 9. Decisões
- ✔ Sem pergunta de sexo.
- ✔ Sem aparelhos: só corpo, chão, parede, cadeira e toalha.
- ✔ Nenhum exercício vetado.
- ✔ 4º treino: **Treino D · Abdômen**, opcional.
