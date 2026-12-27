# PROTOCOLO 007 · Plano da interface

A estrutura (etapas 1 a 5) está pronta. Este plano diz como o app vai ficar com base nas 5 referências que você mandou, em `referencias/`, sempre com a paleta e o clima do 007.

As referências servem de inspiração de **estilo** (organização, peso dos números, cartões). Nada é copiado: as telas, ícones e textos são nossos.

---

## 1. O que cada referência traz

| Referência | O que vamos usar | Onde |
|---|---|---|
| **03 · Globo no centro** (painel com o mundo em pontos e painéis ao redor) | Um **globo de pontos girando** no centro, com linhas finas, coordenadas e painéis de dados em volta, como numa sala de operações | **Central**: é o "mapa" que você pediu |
| **04 · App de academia** (saudação, cartão grande do treino, números da semana, anel de progresso) | Saudação no topo, **cartão grande do treino de hoje** com botão "Começar", linha de números da semana e **anel de progresso** | **Central**, acima e abaixo do globo |
| **01 · Calendário e números grandes** (quadradinhos por dia, cartões com números enormes) | **Calendário de quadradinhos** (cada dia um quadrado, mais forte quando treinou) e **cartões 2×2 com números enormes**: sequência, treinos, horário médio, meta | **Progresso** |
| **02 · Treinos com corpo humano** (silhueta com os músculos acesos, faixa da semana com datas, tabela de séries) | **Silhueta do corpo** com os músculos trabalhados acesos em dourado em cada cartão de treino, **faixa da semana com as datas** no topo e, no treino guiado, uma **tabela de séries** com ✓ em cada série | **Treinos** e **Treino guiado** |
| **05 · Painel escuro com gráficos** (mapa-múndi, gráficos de linha e área, medidores) | **Gráfico de minutos por semana**, medidores circulares e painéis escuros com bordas finas | **Progresso** e **Agente** |

---

## 2. Identidade (vale para todas as telas)

- **Cores:** preto #090909 no fundo, cartões em grafite #202020, **dourado #B89A55** no lugar do rosa, verde-limão ou azul das referências, e marfim #E8E6DF nos textos.
  - O dourado aparece só no que importa: o treino de hoje, os números grandes, os músculos acesos e o botão principal.
- **Cartões:** cantos arredondados (cerca de 18 px, como nas referências 01, 02 e 04), fundo grafite com um brilho sutil no canto e borda fina.
- **Números:** enormes, em Barlow Condensed largo, dourados, como os "8" e "558" da referência 01.
- **Títulos:** Cormorant Garamond (o toque cinematográfico). **Rótulos:** Barlow Condensed em caixa alta. **Textos:** Inter.
- **Clima 007:** linhas de mira finas, coordenadas pequenas nos cantos dos painéis ("51°30′N 0°07′W"), códigos de operação e a íris da abertura reaparecendo nas transições.
- **Barra de abas:** ícones e nome; a aba atual ganha um traço dourado e o ícone aceso.

---

## 3. Tela por tela

### Central (referências 03 + 04)
1. **Topo:** "Boa tarde, Agente Lince" + engrenagem.
2. **Cartão do treino de hoje** em destaque: dourado cheio, "Treino A · Superiores", 25 min, 6 exercícios e o botão "Começar". Em dia de descanso, o cartão fica escuro com o próximo treino.
3. **Globo de operações**:
   - um globo de pontos girando devagar, com meridianos finos;
   - os **treinos A, B e C são pontos de missão** no globo, com linhas finas até etiquetas ("OPERAÇÃO A · SUPERIORES");
   - o treino de hoje pisca em dourado e um arco liga a base ao alvo;
   - tocar num ponto abre o treino;
   - Progresso, Biblioteca e Missão especial ficam como painéis HUD ao redor (no computador) ou logo abaixo (no celular);
   - com "reduzir animações" ligado, o globo fica parado.
4. **Linha de números da semana:** treinos, minutos e sequência, em três cartões pequenos.
5. **Anel de progresso da semana** (2 de 3 treinos), mais a patente.
6. **Mensagem da equipe**, como uma transmissão interceptada.

### Treinos (referência 02)
- **Faixa da semana** no topo: Seg 28 · Ter 29 · Qua 30…, com ponto nos dias de treino e o dia de hoje destacado.
- **Cartões de treino** com a **silhueta frente e costas** e os músculos do treino acesos em dourado, mais tempo, número de exercícios e séries. O treino já feito na semana ganha ✓ e borda dourada.

### Página do treino e treino guiado (referência 02)
- Faixa de miniaturas dos exercícios no topo, com o atual destacado.
- **Tabela de séries**: # · repetições · ✓. Cada série marcada vira dourada.
- Cronômetro do treino no topo e "Encerrar" à direita.
- Descanso com o anel estilo mostrador de relógio de mergulho.
- No fim, "Como foi o esforço?" com botões grandes.

### Progresso (referências 01 + 05)
- **Calendário de quadradinhos** num cartão com brilho escuro: 7 linhas (Seg a Dom) por várias semanas, com setas para voltar no tempo.
- **Cartões 2×2 com números enormes:** Sequência (e recorde), Total de treinos (e desde quando), Horário médio, Meta da fase (% com barra).
- **Gráfico de minutos por semana** (linha dourada com área) e evolução por treino.
- Medalhas como insígnias e o histórico como "Registros", agrupado por mês, com o contador ao lado.

### Biblioteca
- Busca grande, filtros em pílulas e cartões de exercício com a silhueta mostrando os músculos.

### Agente (referência 05)
- Credencial com foto-silhueta, número, patente e um medidor circular até a próxima patente.
- "Meu plano" com a fase em medidor (1, 2, 3) e a data da troca.

---

## 4. Como vou construir

1. **Base visual:** cores, cartões arredondados, números grandes e barra de abas, aplicados a tudo de uma vez.
2. **Globo da Central:** desenhado em canvas, com o mapa dos continentes em pontos. Os contornos vêm de dados públicos e livres de mapas (Natural Earth), embutidos no arquivo para funcionar offline.
3. **Silhueta do corpo:** desenho próprio em SVG, frente e costas, com cada músculo separado para acender (peito, costas, ombros, braços, abdômen, glúteos, coxas, panturrilhas).
4. **Progresso:** calendário de quadradinhos, cartões de números e gráfico em SVG.
5. **Treino guiado:** tabela de séries e mostrador do descanso.
6. **Transições:** íris a partir do toque e títulos que se decifram.
7. **Conferência:** fotos de cada tela no celular e no computador, contraste, toque e "reduzir animações".

Cada passo vem com fotos das telas para você aprovar antes do próximo.
