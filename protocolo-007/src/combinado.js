/* ===== Plano combinado =====
   A estrutura de treino doméstico que o Dhé trouxe pronta, com os volumes já combinados.
   Fica ao lado do gerador: o app pode usar este plano fixo ou gerar um novo pelas perguntas. */

// exercícios que só este plano usa (fora do banco do gerador, para não mudar o que ele escolhe)
const EXTRA_BANK = [
  { id: 'remadamochila', muscles: 'Costas · Bíceps',
    v: ['Remada com mochila leve, uma mão apoiada', 'Remada com mochila leve, duas mãos', 'Remada com mochila mais pesada'],
    tip: 'Mochila com pouco peso (livros ou garrafas); coluna longa, sem arredondar as costas.' },
  { id: 'birddog', muscles: 'Abdômen · Lombar · Glúteos',
    v: ['Bird dog só com as pernas', 'Bird dog', 'Bird dog com pausa de 5 s'],
    tip: 'Quadril parado e nivelado; estenda devagar e segure 2 a 3 s.' },
  { id: 'equilibrio', muscles: 'Tornozelo · Quadril · Equilíbrio',
    v: ['Equilíbrio com a mão no apoio', 'Equilíbrio perto do apoio, sem tocar', 'Equilíbrio de olhos fechados, perto do apoio'],
    tip: 'Fique perto de um apoio firme (parede ou bancada) o tempo todo.' }
];

const EXTRA_CONTENT = {
  remadamochila: { a: P({ hip: [74, 38], sh: [92, 27], hA: [94, 50], hB: [92, 50], aA: [84, 72], aB: [76, 72], hd: 20 }),
    b: P({ hip: [74, 38], sh: [92, 27], hA: [84, 37], hB: [92, 50], aA: [84, 72], aB: [76, 72], hd: 20 }), tempo: 1300, focus: ['back'],
    steps: ['Mochila leve numa mão; a outra apoiada na coxa ou numa cadeira.', 'Incline o tronco à frente com a coluna reta, braço esticado para baixo.', 'Puxe a mochila até a lateral da barriga, apertando a escápula, e desça devagar.'],
    errors: ['Arredondar as costas.', 'Puxar dando tranco com o corpo.', 'Mochila pesada demais logo no começo.'] },
  birddog: { a: P({ hip: [74, 52], sh: [96, 52], hA: [98, 74], hB: [96, 74], aA: [56, 72], aB: [54, 72], fa: 'tail', fb: 'tail', hd: 12 }),
    b: P({ hip: [74, 52], sh: [96, 52], hA: [118, 49], hB: [96, 74], aA: [56, 72], aB: [40, 50], fa: 'tail', fb: 'point', hd: 12 }), tempo: 1500, focus: ['core', 'glutes'],
    steps: ['Apoie mãos e joelhos no chão: mãos abaixo dos ombros, joelhos abaixo do quadril.', 'Estenda um braço à frente e a perna oposta para trás, devagar, até ficarem na linha do corpo.', 'Segure 2 a 3 s, volte e troque de lado.'],
    errors: ['Girar o quadril para o lado.', 'Arquear a lombar ao estender a perna.', 'Fazer rápido, sem a pausa.'] },
  equilibrio: { hold: true, a: P({ hA: [92, 30], aB: [76, 60], fb: 'air' }), b: P({ hA: [92, 30], aB: [76, 59], fb: 'air' }), tempo: 1800, focus: ['quads'],
    steps: ['Fique de lado para uma parede ou bancada, ao alcance da mão.', 'Tire um pé do chão e mantenha o equilíbrio na outra perna.', 'Se perder o equilíbrio, toque o apoio e continue. Depois troque de perna.'],
    errors: ['Ficar longe do apoio.', 'Travar o joelho da perna de apoio.', 'Prender a respiração.'] }
};
Object.assign(CONTENT, EXTRA_CONTENT);

const Combinado = (() => {
  const it = (id, name, muscles, tip, dose) => Object.assign({ id, name, variant: 1, muscles, tip, side: false, why: '' }, dose);
  const flexao = () => it('flexao', 'Flexão com joelhos no chão', 'Peito · Tríceps · Ombros', 'Corpo em linha reta; cotovelos a cerca de 45° do tronco.',
    { reps: 10, why: 'ou flexão na parede, também 2 × 10: escolha uma, não some as duas' });
  const prancha = () => it('prancha', 'Prancha nos joelhos', 'Abdômen · Ombros', 'Glúteos contraídos; quadril nem alto nem caído.', { secs: 20, range: '15–20 s' });
  const birddog = () => it('birddog', 'Bird dog', 'Abdômen · Lombar · Glúteos', 'Segure cada extensão por 2 a 3 s.', { reps: 8, side: true, why: 'segure cada extensão por 2 a 3 s' });
  const agach = () => it('agachamento', 'Agachamento livre', 'Coxas · Glúteos', 'Calcanhares no chão e joelhos na direção dos pés.', { reps: 12, range: '8–12' });
  const base = (name, focus, warmText, items) => ({ name, focus, minutes: 20, warm: 4, cool: 3, sets: 2, rest: 60, format: 'sets', warmText,
    coolText: 'Reduza o ritmo aos poucos: caminhe devagar e respire fundo.', items });

  // regra de progressão: ao fazer as 2 séries no topo da faixa com boa técnica, sobe para a próxima versão
  const up = (o, next) => Object.assign(o, { next });
  const TOP = 'Quando fizer as 2 séries no topo da faixa com facilidade e boa técnica';

  function build() {
    return {
      v: 3, custom: true, created: Date.now(), level: 1, noImpact: true, goal: 'forca', minutes: 25, phase: 1,
      title: 'Plano combinado',
      week: [{ day: 0, keys: ['A'], time: '15h' }, { day: 2, keys: ['B'], time: '15h' }, { day: 4, keys: ['C'], time: '15h' }],
      notes: [
        'Seu treino atual com o melhor do plano gerado para o seu perfil (16 anos, objetivo: físico bom). Para ganhar músculo: série por série, descida lenta e progressão.',
        'Treino só na segunda (A), quarta (B) e sexta (C), às 15h. Os outros dias são de descanso e recuperação.',
        `Progressão: ${TOP.toLowerCase()}, passe para a versão mais difícil (cada exercício mostra qual). Se ainda não der, faça uma 3ª série.`,
        'Comer bem (refeições completas, com proteína) e dormir bem contam tanto quanto o treino para ganhar músculo. Se puder, converse com um médico ou nutricionista.',
        'Priorize a técnica, descanse entre as séries e pare se sentir dor ou mal-estar.',
        'Dá para dividir uma sessão em períodos do mesmo dia, mas não repita o treino completo várias vezes.',
        'Menor de 18: treine com a ciência de um responsável e sem exagerar.',
        'Atenção: o inglês às 15h30 pode coincidir com o treino nesses dias.'
      ],
      workouts: {
        A: Object.assign(base('Superiores', 'Peito, costas, ombros, tríceps e tronco', 'Aquecimento leve e mobilidade dos ombros.', [
          up(flexao(), 'Flexão completa'),
          up(it('remadamochila', 'Remada com mochila leve', 'Costas · Bíceps', 'Mochila com pouco peso; coluna longa.', { reps: 12, range: '8–12' }), 'Remada com mochila mais pesada'),
          up(it('pike', 'Pike com mãos na cadeira', 'Ombros · Tríceps', 'Quadril alto, formando um V invertido; a cabeça desce entre as mãos.', { reps: 8, range: '6–8', why: 'novo: vem do plano gerado, para ombros e tríceps' }), 'Pike com joelhos dobrados'),
          up(it('mergulho', 'Mergulho na cadeira, pernas dobradas', 'Tríceps · Ombros', 'Cadeira firme, encostada na parede; desça só até os cotovelos formarem 90°.', { reps: 10, range: '8–10', why: 'novo: tríceps; cadeira firme e encostada na parede' }), 'Mergulho na cadeira, pés mais à frente'),
          up(it('ytw', 'Y-T-W em pé', 'Ombros · Parte alta das costas', 'Aperte as escápulas em cada letra.', { reps: 10, why: 'novo: parte alta das costas e postura' }), 'Y-T-W deitado de bruços'),
          up(birddog(), 'Bird dog com pausa de 5 s')
        ]), { minutes: 25, tempo: 'descida em 3 s' }),
        B: Object.assign(base('Inferiores', 'Coxas, glúteos, panturrilhas e equilíbrio', 'Aquecimento leve e mobilidade das pernas e do quadril.', [
          up(agach(), 'Agachamento com pausa de 2 s embaixo'),
          up(it('afundo', 'Afundo parado com apoio na parede', 'Coxas · Glúteos', 'Passo largo; tronco ereto.', { reps: 12, range: '8–12', side: true }), 'Afundo parado sem apoio'),
          up(it('subida', 'Subida num degrau baixo', 'Coxas · Glúteos', 'Pé inteiro no degrau; suba sem dar impulso com a perna de baixo.', { reps: 10, range: '8–10', side: true, why: 'novo: vem do plano gerado, uma perna de cada vez' }), 'Subida na cadeira firme'),
          up(it('ponte', 'Ponte de glúteos', 'Glúteos · Posterior de coxa', 'Aperte os glúteos no alto, sem arquear a lombar.', { reps: 12, range: '8–12' }), 'Ponte com pausa de 2 s no alto'),
          up(it('panturrilha', 'Panturrilha em pé com apoio', 'Panturrilhas', 'Suba alto e desça devagar.', { reps: 15, range: '10–15' }), 'Panturrilha com uma perna'),
          up(it('equilibrio', 'Equilíbrio em uma perna', 'Tornozelo · Quadril · Equilíbrio', 'Perto de um apoio firme.', { secs: 20, range: '15–20 s', side: true, why: 'perto de um apoio firme' }), 'Equilíbrio perto do apoio, sem tocar')
        ]), { minutes: 25, tempo: 'descida em 3 s' }),
        C: base('Condicionamento geral', 'Corpo todo, fôlego e tronco firme', 'Aquecimento leve.', [
          it('polichinelo', 'Polichinelo adaptado (passo lateral com braços)', 'Corpo todo · Coração', 'Ritmo constante, respiração solta.', { secs: 60, sets: 1, range: '1 min' }),
          up(agach(), 'Agachamento com pausa de 2 s embaixo'), up(flexao(), 'Flexão completa'), up(birddog(), 'Bird dog com pausa de 5 s'),
          up(prancha(), 'Prancha')
        ])
      }
    };
  }
  return { build };
})();

if (typeof module !== 'undefined') module.exports = { Combinado, EXTRA_BANK };
