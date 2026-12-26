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

  function build() {
    return {
      v: 1, custom: true, created: Date.now(), level: 1, noImpact: true, goal: 'cond', minutes: 20, phase: 1,
      title: 'Plano combinado',
      light: [5],
      week: [{ day: 0, keys: ['A'], time: '15h' }, { day: 2, keys: ['B'], time: '15h' }, { day: 4, keys: ['C'], time: '15h' }],
      notes: [
        'Segunda, quarta e sexta às 15h. Terça e quinta são de recuperação; sábado, atividade leve ou descanso; domingo, descanso.',
        'Priorize a técnica, descanse entre as séries e adapte os movimentos à sua capacidade.',
        'Pare se sentir dor ou mal-estar.',
        'Dá para dividir uma sessão em períodos do mesmo dia, mas não repita o treino completo várias vezes.',
        'Atenção: o inglês às 15h30 pode coincidir com o treino nesses dias.'
      ],
      workouts: {
        A: base('Superiores', 'Peito, costas, ombros e tronco', 'Aquecimento leve e mobilidade dos ombros.', [
          flexao(),
          it('remadamochila', 'Remada com mochila leve', 'Costas · Bíceps', 'Mochila com pouco peso; coluna longa.', { reps: 12, range: '8–12' }),
          prancha(), birddog()
        ]),
        B: base('Inferiores', 'Coxas, glúteos, panturrilhas e equilíbrio', 'Aquecimento leve e mobilidade das pernas e do quadril.', [
          agach(),
          it('ponte', 'Ponte de glúteos', 'Glúteos · Posterior de coxa', 'Aperte os glúteos no alto, sem arquear a lombar.', { reps: 12, range: '8–12' }),
          it('afundo', 'Afundo parado com apoio na parede', 'Coxas · Glúteos', 'Passo largo; tronco ereto.', { reps: 12, range: '8–12', side: true }),
          it('panturrilha', 'Panturrilha em pé com apoio', 'Panturrilhas', 'Suba alto e desça devagar.', { reps: 15, range: '10–15' }),
          it('equilibrio', 'Equilíbrio em uma perna', 'Tornozelo · Quadril · Equilíbrio', 'Perto de um apoio firme.', { secs: 20, range: '15–20 s', side: true, why: 'perto de um apoio firme' })
        ]),
        C: base('Condicionamento geral', 'Corpo todo, fôlego e tronco firme', 'Aquecimento leve.', [
          it('polichinelo', 'Polichinelo adaptado (passo lateral com braços)', 'Corpo todo · Coração', 'Ritmo constante, respiração solta.', { secs: 60, sets: 1, range: '1 min' }),
          agach(), flexao(), birddog(), prancha()
        ])
      }
    };
  }
  return { build };
})();

if (typeof module !== 'undefined') module.exports = { Combinado, EXTRA_BANK };
