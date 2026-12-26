/* ===== Dados do programa ===== */
const G = 76; // linha do chão nas poses

const STAND = { hip: [80, 37], sh: [80, 15], hA: [83, 38], hB: [78, 38], aA: [84, 72], aB: [76, 72], fa: 'flat', fb: 'flat', hd: 0 };
const P = (o) => Object.assign({}, STAND, o);

const EXERCISES = {
  pushup: {
    name: 'Flexão de braços',
    goal: 'Força de peito, ombros e tríceps, com o tronco firme como uma prancha.',
    focus: ['chest'], muscles: 'Peito · Tríceps · Ombros',
    rx: { sets: [2, 3, 3], reps: [5, 8, 12], rest: 60 },
    steps: [
      'Apoie as mãos no chão, um pouco mais abertas que os ombros, e estenda as pernas.',
      'Contraia abdômen e glúteos para formar uma linha reta da cabeça aos calcanhares.',
      'Desça controlando por 2 segundos, até o peito ficar a um palmo do chão.',
      'Empurre o chão e suba em 1 segundo, sem travar os cotovelos lá em cima.'
    ],
    cautions: [
      'Não deixe o quadril cair nem subir demais.',
      'Cotovelos a cerca de 45° do tronco, não abertos em T.',
      'Se o punho incomodar, apoie nos punhos fechados ou use a alternativa.'
    ],
    alt: 'Flexão com os joelhos apoiados, ou com as mãos na parede ou na borda de uma mesa firme.',
    limits: ['ombro', 'punho'],
    tempo: 1200,
    a: P({ hip: [87, 60], sh: [108, 53], hA: [112, 76], hB: [110, 76], aA: [54, 70], aB: [52, 70], fa: 'point', fb: 'point', hd: 10 }),
    b: P({ hip: [89, 68], sh: [111, 66], hA: [112, 76], hB: [110, 76], aA: [54, 70], aB: [52, 70], fa: 'point', fb: 'point', hd: 10 })
  },
  squat: {
    name: 'Agachamento livre',
    goal: 'Pernas e glúteos fortes: a base de quase todo movimento do dia a dia.',
    focus: ['quads', 'glutes'], muscles: 'Coxas · Glúteos',
    rx: { sets: [2, 3, 4], reps: [8, 12, 15], rest: 60 },
    steps: [
      'Pés na largura dos ombros, pontas levemente abertas. Peito aberto, olhar à frente.',
      'Empurre o quadril para trás, como quem vai sentar numa cadeira.',
      'Desça até as coxas ficarem paralelas ao chão, ou até onde a coluna se mantiver neutra.',
      'Suba empurrando o chão com o pé inteiro, apertando os glúteos no final.'
    ],
    cautions: [
      'Calcanhares sempre no chão.',
      'Joelhos acompanham a direção dos pés e não caem para dentro.',
      'Tronco firme: não arredonde as costas na descida.'
    ],
    alt: 'Sentar e levantar de uma cadeira firme, com amplitude menor. Aumente a descida aos poucos.',
    limits: ['joelho'],
    tempo: 1300,
    a: P({ hA: [102, 16], hB: [100, 18] }),
    b: P({ hip: [66, 56], sh: [84, 40], hA: [104, 38], hB: [102, 40], aA: [82, 72], aB: [80, 72], hd: -8 })
  },
  lunge: {
    name: 'Afundo alternado',
    goal: 'Equilíbrio, coxas e glúteos, uma perna de cada vez.',
    focus: ['quads', 'glutes'], muscles: 'Coxas · Glúteos · Equilíbrio',
    rx: { sets: [2, 3, 3], reps: [6, 8, 10], rest: 60, note: 'por perna' },
    steps: [
      'Em pé, dê um passo largo à frente e apoie o pé inteiro.',
      'Desça com o tronco ereto até o joelho de trás quase tocar o chão.',
      'Empurre o pé da frente e volte à posição inicial.',
      'Alterne as pernas, mantendo o ritmo calmo.'
    ],
    cautions: [
      'Passo largo o bastante para o joelho da frente não avançar muito além dos dedos.',
      'Quadril alinhado: não gire o tronco.',
      'Se perder o equilíbrio, apoie uma mão numa parede.'
    ],
    alt: 'Afundo curto com apoio na parede, ou agachamento dividido sem sair do lugar.',
    limits: ['joelho'],
    tempo: 1300,
    a: P({ hA: [86, 36], hB: [74, 36] }),
    b: P({ hip: [80, 56], sh: [80, 34], aA: [100, 72], aB: [54, 68], fb: 'point', hA: [86, 54], hB: [74, 54] })
  },
  plank: {
    name: 'Prancha',
    goal: 'Um tronco firme, que protege a coluna e sustenta todos os outros movimentos.',
    focus: ['core'], muscles: 'Abdômen · Glúteos · Ombros', hold: true,
    rx: { sets: [2, 3, 3], secs: [20, 30, 45], rest: 45 },
    steps: [
      'Apoie os antebraços no chão, com os cotovelos logo abaixo dos ombros.',
      'Apoie as pontas dos pés e estenda as pernas.',
      'Contraia abdômen, glúteos e coxas para formar uma linha reta.',
      'Olhe um ponto no chão e respire contando, sem prender o ar.'
    ],
    cautions: [
      'O quadril não cai (lombar) nem sobe como um telhado.',
      'Pare se sentir dor na lombar ou nos ombros.',
      'Qualidade vale mais que tempo: termine a série quando a postura quebrar.'
    ],
    alt: 'Prancha com os joelhos no chão, ou inclinada, com as mãos apoiadas num sofá ou banco firme.',
    limits: ['ombro', 'lombar', 'punho'],
    tempo: 1800,
    a: P({ hip: [75, 65], sh: [97, 61], hA: [109, 74], hB: [107, 74], aA: [41, 70], aB: [39, 70], fa: 'point', fb: 'point', hd: 12 }),
    b: P({ hip: [75, 64.2], sh: [97, 60.4], hA: [109, 74], hB: [107, 74], aA: [41, 70], aB: [39, 70], fa: 'point', fb: 'point', hd: 12 })
  },
  bridge: {
    name: 'Ponte de glúteos',
    goal: 'Glúteos e parte de trás das coxas, com alívio para quem passa o dia sentado.',
    focus: ['glutes'], muscles: 'Glúteos · Posterior da coxa',
    rx: { sets: [2, 3, 3], reps: [10, 12, 15], rest: 45, note: 'pausa de 2 s no alto' },
    steps: [
      'Deite de costas, joelhos dobrados e pés no chão, na largura do quadril. Braços ao lado do corpo.',
      'Empurre os calcanhares no chão e suba o quadril até formar uma linha do ombro ao joelho.',
      'Segure 2 segundos apertando os glúteos.',
      'Desça devagar, vértebra por vértebra.'
    ],
    cautions: [
      'Não arqueie a lombar ao subir: a força vem dos glúteos.',
      'Pescoço relaxado, olhar para o teto.',
      'Mantenha os pés plantados e os joelhos alinhados com o quadril.'
    ],
    alt: 'Ponte curta: suba só até sentir os glúteos trabalharem. Uma almofada firme entre os joelhos ajuda a manter o alinhamento.',
    limits: ['lombar'],
    tempo: 1400,
    a: P({ hip: [80, 70], sh: [58, 70], hA: [80, 73], hB: [78, 73], aA: [102, 72], aB: [100, 72], hd: 0 }),
    b: P({ hip: [80, 53], sh: [59, 67], hA: [82, 73], hB: [80, 73], aA: [102, 72], aB: [100, 72], hd: 0 })
  },
  superman: {
    name: 'Superman',
    goal: 'Costas e glúteos fortes para sustentar a postura.',
    focus: ['back', 'glutes'], muscles: 'Lombar · Glúteos · Costas',
    rx: { sets: [2, 3, 3], reps: [8, 10, 12], rest: 45, note: 'pausa de 2 s no alto' },
    steps: [
      'Deite de bruços, braços estendidos à frente e pernas esticadas.',
      'Contraia glúteos e costas e levante braços, peito e pernas poucos centímetros.',
      'Segure 2 segundos, sem forçar o pescoço.',
      'Desça devagar e relaxe antes da próxima repetição.'
    ],
    cautions: [
      'Olhe para o chão: o pescoço fica em linha com a coluna.',
      'Suba pouco. A altura não é o objetivo.',
      'Interrompa se sentir dor na lombar.'
    ],
    alt: 'Levante só braços e peito, depois só as pernas, alternando as séries.',
    limits: ['lombar'],
    tempo: 1400,
    a: P({ hip: [58, 70], sh: [80, 70], hA: [103, 72], hB: [101, 72], aA: [23, 71], aB: [22, 71], fa: 'tail', fb: 'tail', hd: 20 }),
    b: P({ hip: [58, 69], sh: [80, 66], hA: [102, 58], hB: [100, 59], aA: [24, 58], aB: [23, 59], fa: 'tail', fb: 'tail', hd: -14 })
  },
  highknees: {
    name: 'Joelho alto',
    goal: 'Fôlego e coordenação, em ritmo de corrida leve no mesmo lugar.',
    focus: ['quads', 'core'], muscles: 'Coxas · Abdômen · Condicionamento', fast: true,
    rx: { sets: [2, 3, 3], secs: [20, 30, 40], rest: 45 },
    steps: [
      'Em pé, postura alta e abdômen firme.',
      'Eleve um joelho até a altura do quadril e alterne em ritmo de corrida leve.',
      'Braços opostos acompanham, dobrados a 90°.',
      'Aterrisse nas pontas dos pés, em silêncio, e respire de forma constante.'
    ],
    cautions: [
      'Use piso antiderrapante e calçado firme.',
      'Sem impacto brusco: se perder a técnica, diminua o ritmo.',
      'Na dúvida, faça marcha em lugar.'
    ],
    alt: 'Marcha em lugar com joelho alto, sem saltitar.',
    limits: ['joelho'],
    tempo: 420,
    a: P({ hip: [80, 36], sh: [82, 14], aA: [96, 55], aB: [78, 72], hA: [70, 33], hB: [92, 24], hd: 0 }),
    b: P({ hip: [80, 34.5], sh: [82, 12.5], aA: [78, 72], aB: [96, 55], hA: [92, 24], hB: [70, 33], hd: 0 })
  },
  jumpsquat: {
    name: 'Agachamento com salto',
    goal: 'Potência de perna e condicionamento, com aterrissagem macia.',
    focus: ['quads', 'glutes'], muscles: 'Coxas · Glúteos · Potência', fast: true,
    rx: { sets: [2, 3, 3], reps: [6, 8, 10], rest: 75 },
    steps: [
      'Desça num agachamento controlado, com os braços levemente atrás.',
      'Exploda para cima, estendendo quadril, joelhos e tornozelos, e balance os braços.',
      'Aterrisse macio, primeiro na ponta dos pés e depois no pé inteiro.',
      'Absorva o impacto dobrando os joelhos e repita.'
    ],
    cautions: [
      'Aterrisse em silêncio: barulho é sinal de impacto demais.',
      'Pare a série se a técnica piorar.',
      'Só com piso firme e liberado.'
    ],
    alt: 'Agachamento rápido com subida na ponta dos pés, sem saltar.',
    limits: ['joelho'],
    ageCare: true,
    tempo: 650,
    a: P({ hip: [66, 56], sh: [84, 40], hA: [62, 50], hB: [61, 51], aA: [82, 72], aB: [80, 72], hd: -8 }),
    b: P({ hip: [80, 27], sh: [80, 5], hA: [88, -7], hB: [86, -6], aA: [84, 58], aB: [78, 58], fa: 'air', fb: 'air', hd: -8 })
  },
  climber: {
    name: 'Escalador',
    goal: 'Abdômen, ombros e fôlego, tudo ao mesmo tempo.',
    focus: ['core'], muscles: 'Abdômen · Ombros · Condicionamento', fast: true,
    rx: { sets: [2, 3, 3], secs: [20, 30, 40], rest: 45 },
    steps: [
      'Posição de flexão com os braços estendidos e as mãos sob os ombros.',
      'Leve um joelho em direção ao peito.',
      'Troque de perna em ritmo controlado, como quem corre no chão.',
      'Quadril baixo, ombros firmes sobre as mãos.'
    ],
    cautions: [
      'Não levante o quadril: o corpo continua em linha.',
      'Respire sem prender o ar.',
      'Reduza o ritmo se perder a postura.'
    ],
    alt: 'Escalador lento, com as mãos apoiadas num sofá ou banco firme.',
    limits: ['ombro', 'punho', 'lombar'],
    tempo: 480,
    a: P({ hip: [87, 60], sh: [108, 53], hA: [112, 76], hB: [110, 76], aA: [97, 63], aB: [54, 70], fa: 'air', fb: 'point', hd: 10 }),
    b: P({ hip: [87, 60], sh: [108, 53], hA: [112, 76], hB: [110, 76], aA: [54, 70], aB: [97, 63], fa: 'point', fb: 'air', hd: 10 })
  }
};

const DOSSIERS = [
  {
    id: 'A', name: 'Força de Base', sub: 'Empurrar e pernas. A estrutura de tudo o que vem depois.',
    min: 24, ex: ['pushup', 'squat', 'lunge'],
    warm: 'Círculos de ombros ×10, círculos de quadril ×10, marcha no lugar por 60 s.'
  },
  {
    id: 'B', name: 'Core e Mobilidade', sub: 'Tronco firme, quadril livre, postura de quem não se abala.',
    min: 22, ex: ['plank', 'bridge', 'superman'],
    warm: 'Gato-e-vaca ×8, rotação de tronco deitado ×8 por lado, ponte curta ×8.'
  },
  {
    id: 'C', name: 'Resistência de Campo', sub: 'Fôlego, potência e a calma de quem mantém o ritmo.',
    min: 20, ex: ['highknees', 'jumpsquat', 'climber'],
    warm: 'Marcha em lugar por 90 s, agachamento sem salto ×8, círculos de braços ×10.'
  }
];

const DIRECTOR = [
  'Credencial emitida. Sua única tarefa agora é aparecer.',
  'Uma missão por vez. A constância é a sua melhor arma.',
  'Menos pressa, mais precisão. O corpo responde ao método.',
  'Hoje a rota é curta. Execute com cuidado e encerre bem.'
];
const INTEL = [
  'Rota sugerida com base no seu histórico. O dossiê menos recente costuma render mais.',
  'Dor aguda não é parte da missão. Use as alternativas sem cerimônia.',
  'Água por perto, piso firme e espaço livre. Sem isso, nada de missão.',
  'Três missões por semana bastam. Descanse nos intervalos.'
];
