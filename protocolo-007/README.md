# PROTOCOLO 007 — Alcance seus sonhos

Treino em casa, só com o peso do corpo e sem aparelhos, apresentado como uma operação de espionagem. Funciona no celular e no computador, **sem internet**, em um único arquivo.

## Abrir

- **No computador ou no celular:** abra `protocolo-007/index.html` no navegador. Não precisa instalar nada nem ter internet.
- **Instalar na tela inicial, como um app:** publique a pasta `protocolo-007` num endereço `https`, como o GitHub Pages. Abra o endereço no celular e:
  - Android (Chrome): menu ⋮, **Instalar app**;
  - iPhone (Safari): **Compartilhar**, **Adicionar à Tela de Início**.

  Depois da primeira visita, o app fica guardado no aparelho e abre sem internet (`sw.js`). Ícones e nome do app estão em `manifest.webmanifest`.
- Os dados ficam **só no aparelho** (`localStorage`, chave `p007.v2`). Para levar a outro aparelho, use **Configurações, Exportar dados** e depois **Importar dados**.

## Telas

- **Abertura** (≈ 6 s, com "Pular abertura"): íris de câmera que abre, revela a luz da lente, fecha e estoura num clarão antes do título. Original, inspirada no gênero, sem copiar cena de filme.
- **Recrutamento:** perguntas, uma por tela, que montam o plano. Ou **Usar o Plano completo**: a rotina A segunda, B quarta e C sexta, às 15h, somada ao melhor do plano gerado.
- **Central:** globo que gira e pode ser arrastado, com os treinos como alvos de missão e a base do vilão no Ártico. Embaixo ficam o treino de hoje, os números da semana, o anel de progresso, a faixa da semana e os atalhos.
- **Treinos:** um cartão por treino, com a silhueta do corpo acesa nos músculos trabalhados. Cada treino abre a lista e, dela, a página de cada exercício, com demonstração animada, câmera lenta, passo a passo, erros comuns e versões mais leves ou mais difíceis.
- **Treino guiado:** segure para começar, contagem 3-2-1, um exercício por vez, descanso com anel e **+15**, e um relatório com "Como foi o esforço?". O esforço ajusta o próximo treino.
- **Biblioteca:** busca, filtros, guias e o mapa do corpo. Tocar num músculo filtra os exercícios dele.
- **Progresso:** calendário de quadradinhos, sequência e recorde, horário médio, meta da fase, minutos por semana, medalhas e histórico.
- **Agente:** credencial, plano, fases (adaptação, volume e intensidade) e patentes.
- **O vilão, LETARGO:**
  - Viktor Torpor e três tenentes, ligados aos treinos A, B e C;
  - cada treino tira influência do tenente ligado a ele, e ficar parado devolve;
  - dossiês com tarjas para raspar, mensagens interceptadas, confronto final e nova temporada.

## Acessibilidade

- Funciona inteiro pelo teclado:
  - Tab percorre os botões, sempre com contorno visível;
  - Enter abre;
  - as setas trocam de exercício;
  - existe o link "Pular para o conteúdo".
- Leitor de tela:
  - cada tela tem título;
  - o corpo diz quais músculos o treino trabalha;
  - cada parte do corpo tem nome;
  - as barras têm valor.
- Contraste conferido nas telas principais.
- Respeita "reduzir movimento" do sistema e a opção **Reduzir animações** do app.

## Trocar as demonstrações por vídeos reais

As demonstrações são animações feitas em código. Para usar um vídeo filmado:
1. coloque o arquivo na pasta, por exemplo `protocolo-007/videos/flexao.mp4`;
2. em `src/content.js`, no exercício, acrescente `video: 'videos/flexao.mp4'`;
3. rode `python3 protocolo-007/build.py`.

A página do exercício passa a mostrar o vídeo no lugar da animação. Para o app instalado continuar funcionando sem internet, acrescente o vídeo também à lista `FILES` em `sw.js`.

## Editar exercícios

- `src/bank.js`: os exercícios do gerador, com grupo, ordem, dose (repetições ou segundos), versões leve, média e difícil, áreas de cuidado e dica.
- `src/content.js`: o conteúdo de cada página, com passo a passo, erros comuns, poses da animação, músculos em destaque e vídeo.
- `src/combinado.js`: o Plano completo, com os seus treinos A, B e C.
- `src/body.js`: o mapa entre os nomes de músculos e as partes da silhueta. Por exemplo, "Peito" acende o peitoral.

Depois de editar, rode o build.

## Desenvolvimento

```bash
python3 protocolo-007/build.py   # junta src/ e as fontes em index.html
```

| Arquivo | O que faz |
|---|---|
| `src/template.html`, `src/styles.css` | estrutura e visual |
| `src/app.js` | telas, navegação e estado |
| `src/planner.js`, `src/bank.js` | gerador de treino (regras em `GERADOR.md`) |
| `src/fases.js` | fases e ciclos |
| `src/vilao.js` | regras do vilão |
| `src/figure.js`, `src/content.js` | boneco animado e conteúdo dos exercícios |
| `src/body.js` | silhueta anatômica (frente e costas) |
| `src/globe.js`, `src/terra.js` | globo da Central (mapa do Natural Earth, domínio público) |
| `src/fx.js` | onda do toque, vibração, som, títulos que se decifram e números que contam |
| `src/opening.js` | abertura |
| `sw.js`, `manifest.webmanifest`, `icon-*.png` | app instalável e offline |

Fontes embutidas (licença OFL): Cormorant Garamond, Barlow Condensed e Inter.

### Testes

```bash
node protocolo-007/tests/gerador.test.js   # regras do gerador em mais de 500 mil perfis
node protocolo-007/tests/fases.test.js
node protocolo-007/tests/vilao.test.js
NODE_PATH=$(npm root -g) node protocolo-007/tests/e2e.test.js   # de ponta a ponta, no celular e no computador (Playwright)
```

O teste de ponta a ponta faz o caminho completo:
- abertura, recrutamento e plano;
- todas as páginas de exercício do treino A;
- um treino guiado até o relatório;
- as cinco abas, o filtro pelo corpo e os ajustes;
- o vilão.

Falha se alguma etapa der errado ou se a página mostrar erro.

## Segurança

Altura e peso são opcionais e nunca servem para comparar corpos. Idade, experiência e cuidados ajustam o volume e escolhem versões mais leves. Menores de 18 recebem aviso para treinar com um responsável. O app não substitui orientação profissional.

## Próximos passos possíveis

- Vídeos reais por exercício.
- Sincronizar o histórico entre aparelhos (hoje fica só no aparelho).
