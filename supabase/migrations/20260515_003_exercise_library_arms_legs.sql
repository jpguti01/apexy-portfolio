-- Bulk expansion: biceps + triceps + quadriceps + panturrilha (+60 rows)
-- biceps: +15 (total ~21) | triceps: +15 (total ~21)
-- quadriceps: +20 (total ~31) | panturrilha: +10 (total ~13)
-- Tier: ~60% free / ~30% pro / ~10% master

INSERT INTO public.exercise_library (
  name, slug, muscle_group, equipment, primary_muscles, secondary_muscles,
  mechanic, force_type, movement_pattern,
  difficulty, unilateral, plane_of_motion,
  default_sets, default_reps, default_rest_seconds,
  tags, search_aliases, execution_steps, common_mistakes,
  required_tier, is_public
) VALUES

-- =====================================================================
-- BICEPS (+15)
-- =====================================================================

  -- 1
  (
    'Rosca alternada com halteres', 'rosca-alternada-halteres',
    'biceps', 'halteres',
    ARRAY['bíceps braquial']::text[],
    ARRAY['braquial', 'braquiorradial']::text[],
    'isolado', 'pull', 'pull',
    'iniciante', true, 'sagital',
    3, '10-12', 60,
    ARRAY['hipertrofia', 'fundamental']::text[],
    ARRAY['alternating curl', 'rosca alternada', 'bicep alternado']::text[],
    ARRAY[
      'Em pé, halteres ao lado do corpo com palmas voltadas para frente',
      'Suba um halter por vez flexionando o cotovelo completamente',
      'Contraia o bíceps no topo por 1 segundo',
      'Desça controlado em 2-3 segundos até extensão completa',
      'Alterne o lado a cada repetição mantendo o tronco fixo'
    ]::text[],
    ARRAY[
      'Balançar o tronco pra usar inércia na subida',
      'Não estender completamente o braço na descida',
      'Cotovelo saindo lateralmente da linha do corpo',
      'Velocidade excessiva eliminando tensão muscular'
    ]::text[],
    'free', true
  ),

  -- 2
  (
    'Rosca 21 com barra', 'rosca-21-barra',
    'biceps', 'barra',
    ARRAY['bíceps braquial']::text[],
    ARRAY['braquial', 'braquiorradial', 'antebraço']::text[],
    'isolado', 'pull', 'pull',
    'intermediario', false, 'sagital',
    3, '21', 75,
    ARRAY['hipertrofia', 'resistencia']::text[],
    ARRAY['21 curl', 'barbell 21', 'rosca vinte e um']::text[],
    ARRAY[
      'Segure a barra com pegada supinada, halteres na altura do quadril',
      'Fase 1 (7 reps): suba a barra apenas até 90° (metade inferior do movimento)',
      'Fase 2 (7 reps): a partir de 90° suba até o topo (metade superior)',
      'Fase 3 (7 reps): movimento completo de baixo ao topo',
      'Sem descanso entre as três fases — 21 repetições contínuas'
    ]::text[],
    ARRAY[
      'Quebrar a sequência de fases com descanso entre elas',
      'Usar carga muito pesada que impeça completar as 21 reps',
      'Cotovelos se movendo pra frente na fase superior',
      'Curvar a lombar pra compensar o esforço'
    ]::text[],
    'free', true
  ),

  -- 3
  (
    'Rosca inversa com barra', 'rosca-inversa-barra',
    'biceps', 'barra',
    ARRAY['braquiorradial', 'bíceps braquial']::text[],
    ARRAY['braquial', 'antebraço']::text[],
    'isolado', 'pull', 'pull',
    'intermediario', false, 'sagital',
    3, '10-12', 60,
    ARRAY['forca', 'hipertrofia']::text[],
    ARRAY['reverse curl', 'rosca pronada', 'rosca antebraco']::text[],
    ARRAY[
      'Em pé, segure a barra com pegada pronada (palmas pra baixo), mãos na largura dos ombros',
      'Mantenha os cotovelos fixos junto ao tronco',
      'Flex o cotovelo subindo a barra em arco até os ombros',
      'Contraia no topo e desça controlado',
      'Foco na tensão de antebraço e braquiorradial durante todo o movimento'
    ]::text[],
    ARRAY[
      'Deixar os pulsos caírem — manter pulsos neutros ou levemente estendidos',
      'Usar inércia do tronco pra completar reps',
      'Carga excessiva que compense com o corpo inteiro',
      'Cotovelos saindo da linha do corpo'
    ]::text[],
    'free', true
  ),

  -- 4
  (
    'Rosca spider com halteres', 'rosca-spider-halteres',
    'biceps', 'halteres',
    ARRAY['bíceps braquial']::text[],
    ARRAY['braquial', 'braquiorradial']::text[],
    'isolado', 'pull', 'pull',
    'intermediario', false, 'sagital',
    3, '10-12', 60,
    ARRAY['hipertrofia']::text[],
    ARRAY['spider curl', 'rosca inclinada prono', 'preacher curl variacao']::text[],
    ARRAY[
      'Apoie o peito num banco inclinado a 45-60° com os braços pendentes pra frente',
      'Segure os halteres com pegada supinada',
      'Flex os cotovelos subindo os halteres sem mover os cotovelos do banco',
      'Contraia no topo por 1 segundo',
      'Desça lentamente mantendo tensão constante'
    ]::text[],
    ARRAY[
      'Afastar o peito do banco ao subir a carga',
      'Usar impulso dos ombros no início do movimento',
      'Descer rápido demais perdendo tensão excêntrica',
      'Largura de pegada incorreta — mãos na largura dos ombros'
    ]::text[],
    'pro', true
  ),

  -- 5
  (
    'Rosca na polia alta (face curl)', 'rosca-polia-alta',
    'biceps', 'polia',
    ARRAY['bíceps braquial']::text[],
    ARRAY['braquial', 'braquiorradial']::text[],
    'isolado', 'pull', 'pull',
    'intermediario', false, 'sagital',
    3, '12-15', 60,
    ARRAY['hipertrofia']::text[],
    ARRAY['face curl', 'high cable curl', 'polia alta biceps', 'rosca no cabo alto']::text[],
    ARRAY[
      'Posicione as polias na altura dos ombros ou acima, um handle em cada lado',
      'Fique no centro com os braços abertos em T',
      'Flex os cotovelos trazendo as mãos em direção à nuca (posição Arnold)',
      'Contraia fortemente com os antebraços paralelos ao chão',
      'Estenda os cotovelos controlado voltando à posição inicial'
    ]::text[],
    ARRAY[
      'Mover os cotovelos da posição de "T" — mantê-los alinhados aos ombros',
      'Usar muito pouco peso impedindo o pico de contração',
      'Inclinar o tronco pra compensar a carga',
      'Descida descontrolada perdendo benefício excêntrico'
    ]::text[],
    'pro', true
  ),

  -- 6
  (
    'Rosca Scott com halteres', 'rosca-scott-halteres',
    'biceps', 'halteres',
    ARRAY['bíceps braquial']::text[],
    ARRAY['braquial']::text[],
    'isolado', 'pull', 'pull',
    'iniciante', true, 'sagital',
    3, '10-12', 60,
    ARRAY['hipertrofia', 'fundamental']::text[],
    ARRAY['preacher curl halteres', 'scott dumbell', 'rosca scott unilateral']::text[],
    ARRAY[
      'Sente no banco scott com o braço apoiado na almofada inclinada',
      'Segure o halter com pegada supinada',
      'Flex o cotovelo subindo o halter até quase os ombros sem levantar o braço da almofada',
      'Contraia no topo por 1 segundo',
      'Desça de forma controlada até quase extensão completa — sem hiperestender'
    ]::text[],
    ARRAY[
      'Levantar o cotovelo da almofada pra ganhar amplitude',
      'Hiperestender o cotovelo no final da descida (risco de lesão)',
      'Usar impulso do ombro no início do movimento',
      'Largura de pegada que cause desconforto articular'
    ]::text[],
    'free', true
  ),

  -- 7
  (
    'Rosca com barra W (EZ)', 'rosca-barra-w-ez',
    'biceps', 'barra',
    ARRAY['bíceps braquial', 'braquial']::text[],
    ARRAY['braquiorradial', 'antebraço']::text[],
    'isolado', 'pull', 'pull',
    'iniciante', false, 'sagital',
    4, '8-12', 60,
    ARRAY['hipertrofia', 'fundamental']::text[],
    ARRAY['EZ bar curl', 'barra W biceps', 'rosca curvada', 'ez curl']::text[],
    ARRAY[
      'Segure a barra W na pegada semi-supinada (mãos nas curvas internas)',
      'Fique em pé com cotovelos junto ao tronco e barra na altura do quadril',
      'Flex os cotovelos subindo a barra até a altura dos ombros',
      'Contraia o bíceps no topo sem afastar os cotovelos do corpo',
      'Desça controlado em 2 segundos'
    ]::text[],
    ARRAY[
      'Cotovelos saindo pra frente no pico da contração',
      'Balançar o tronco para completar reps',
      'Usar pegada muito aberta causando tensão no pulso',
      'Não estender o braço completamente na descida'
    ]::text[],
    'free', true
  ),

  -- 8
  (
    'Rosca bayesiana (polia atrás)', 'rosca-bayesiana-polia',
    'biceps', 'polia',
    ARRAY['bíceps braquial']::text[],
    ARRAY['braquial', 'braquiorradial']::text[],
    'isolado', 'pull', 'pull',
    'intermediario', true, 'sagital',
    3, '12-15', 60,
    ARRAY['hipertrofia']::text[],
    ARRAY['bayesian curl', 'polia baixa atras', 'cable bayesian', 'rosca polia posterior']::text[],
    ARRAY[
      'Posicione a polia baixa atrás do corpo e segure o handle com uma mão',
      'Fique levemente a frente da polia com o braço levemente atrás do plano do tronco',
      'Flex o cotovelo trazendo a mão em direção ao ombro ipsilateral',
      'Mantenha o cotovelo levemente atrás do corpo durante todo o movimento',
      'Desça controlado estendendo completamente — a posição atrás maximize tensão no alongamento'
    ]::text[],
    ARRAY[
      'Mover a polia pra frente do corpo anulando o diferencial do exercício',
      'Inclinar o tronco pra compensar',
      'Não estender o braço completamente na fase de alongamento',
      'Cotovelo saindo pra frente no pico da contração'
    ]::text[],
    'pro', true
  ),

  -- 9
  (
    'Rosca com kettlebell', 'rosca-kettlebell',
    'biceps', 'kettlebell',
    ARRAY['bíceps braquial', 'braquial']::text[],
    ARRAY['braquiorradial', 'antebraço']::text[],
    'isolado', 'pull', 'pull',
    'iniciante', true, 'sagital',
    3, '10-12', 60,
    ARRAY['hipertrofia', 'resistencia']::text[],
    ARRAY['kettlebell curl', 'rosca kettlebell', 'curl kb']::text[],
    ARRAY[
      'Segure um kettlebell com pegada supinada pela alça, cotovelo junto ao tronco',
      'Flex o cotovelo subindo o KB mantendo o pulso neutro',
      'No topo, gire ligeiramente o pulso pra máxima supinação',
      'Desça controlado em 2 segundos',
      'Execute bilateral ou alternado'
    ]::text[],
    ARRAY[
      'Deixar o pulso virar durante o movimento comprometendo o alinhamento',
      'Usar o balanço do KB pra criar inércia',
      'Prender a respiração durante o movimento',
      'Peso muito pesado causando compensação com tronco'
    ]::text[],
    'free', true
  ),

  -- 10
  (
    'Rosca inclinada com halteres', 'rosca-inclinada-halteres',
    'biceps', 'halteres',
    ARRAY['bíceps braquial']::text[],
    ARRAY['braquial', 'braquiorradial']::text[],
    'isolado', 'pull', 'pull',
    'intermediario', true, 'sagital',
    3, '10-12', 75,
    ARRAY['hipertrofia']::text[],
    ARRAY['incline curl', 'rosca inclinada', 'incline dumbbell curl', 'curl a 45']::text[],
    ARRAY[
      'Sente num banco inclinado a 45-60° com os halteres pendentes ao lado do corpo',
      'Mantenha os braços completamente estendidos no início — pré-estiramento do bíceps',
      'Flex o cotovelo mantendo o braço alinhado ao tronco (não mover o ombro)',
      'Suba até a flexão completa com supinação do pulso',
      'Desça lentamente em 3 segundos aproveitando o alongamento máximo'
    ]::text[],
    ARRAY[
      'Inclinar o banco demais (> 60°) reduz o pré-estiramento do bíceps',
      'Mover o ombro pra frente no início do movimento',
      'Descer rápido perdendo a fase excêntrica mais valiosa',
      'Não chegar a extensão total no final de cada rep'
    ]::text[],
    'pro', true
  ),

  -- 11
  (
    'Rosca com banda elástica', 'rosca-banda-elastica',
    'biceps', 'banda',
    ARRAY['bíceps braquial', 'braquial']::text[],
    ARRAY['braquiorradial']::text[],
    'isolado', 'pull', 'pull',
    'iniciante', false, 'sagital',
    3, '15-20', 45,
    ARRAY['resistencia', 'fundamental']::text[],
    ARRAY['band curl', 'rosca banda', 'bicep band', 'elastico biceps']::text[],
    ARRAY[
      'Pise no centro da banda elástica, segure as extremidades com pegada supinada',
      'Ajuste o comprimento pisando mais ou menos pra calibrar resistência',
      'Flex os cotovelos subindo as mãos até os ombros',
      'Contraia no topo por 1 segundo',
      'Desça controlado — a resistência aumenta no topo diferente de halteres'
    ]::text[],
    ARRAY[
      'Pisada assimétrica na banda causando resistência diferente em cada braço',
      'Deixar a banda escapar durante o movimento',
      'Cotovelos saindo do corpo',
      'Velocidade muito alta reduzindo tempo sob tensão'
    ]::text[],
    'free', true
  ),

  -- 12
  (
    'Rosca Zottman', 'rosca-zottman',
    'biceps', 'halteres',
    ARRAY['bíceps braquial', 'braquiorradial']::text[],
    ARRAY['braquial', 'antebraço']::text[],
    'isolado', 'pull', 'pull',
    'intermediario', true, 'sagital',
    3, '10-12', 60,
    ARRAY['forca', 'hipertrofia']::text[],
    ARRAY['zottman curl', 'rosca pronada supinada', 'biceps antebraco combinado']::text[],
    ARRAY[
      'Segure halteres com pegada supinada (palmas pra cima), cotovelos junto ao tronco',
      'Suba os halteres em rosca normal até o topo com supinação plena',
      'No topo, gire os pulsos para pegada pronada (palmas pra baixo)',
      'Desça controlado em 3 segundos com pegada pronada (trabalha braquiorradial excêntrico)',
      'No final, gire de volta pra supinada e repita'
    ]::text[],
    ARRAY[
      'Girar o pulso no meio do movimento em vez de apenas no topo e no fundo',
      'Descer rápido na fase pronada — ela é o diferencial do exercício',
      'Usar carga muito pesada que impeça a rotação controlada',
      'Cotovelos saindo do corpo na fase concêntrica'
    ]::text[],
    'pro', true
  ),

  -- 13
  (
    'Rosca cruzada na polia baixa', 'rosca-cruzada-polia-baixa',
    'biceps', 'polia',
    ARRAY['bíceps braquial']::text[],
    ARRAY['braquial', 'deltoide anterior']::text[],
    'isolado', 'pull', 'pull',
    'intermediario', true, 'sagital',
    3, '12-15', 60,
    ARRAY['hipertrofia']::text[],
    ARRAY['cross body cable curl', 'rosca cruzada cabo', 'cable cross curl']::text[],
    ARRAY[
      'Posicione a polia baixa ao lado do corpo, segure com a mão contrária cruzando o corpo',
      'Mantenha o cotovelo fixo na lateral do tronco',
      'Flex o cotovelo cruzando o antebraço na frente do abdômen',
      'Contraia no topo e desça controlado',
      'O ângulo cruzado aumenta tensão na cabeça curta do bíceps'
    ]::text[],
    ARRAY[
      'Mover o cotovelo pra frente ao invés de manter fixo na lateral',
      'Inclinar o tronco pra compensar',
      'Não completar a extensão na fase excêntrica',
      'Polia muito alta mudando o ângulo do exercício'
    ]::text[],
    'pro', true
  ),

  -- 14
  (
    'Isométrico de bíceps na polia', 'isometrico-biceps-polia',
    'biceps', 'polia',
    ARRAY['bíceps braquial', 'braquial']::text[],
    ARRAY['braquiorradial', 'antebraço']::text[],
    'isolado', 'static', 'pull',
    'intermediario', false, 'sagital',
    4, '30s', 45,
    ARRAY['isometrico', 'resistencia']::text[],
    ARRAY['isometric curl', 'biceps isometric hold', 'rosca isometrica']::text[],
    ARRAY[
      'Posicione a polia baixa e segure o handle com a polia a 90° (cotovelo flexionado a 90°)',
      'Contraia o bíceps impedindo qualquer movimento do braço',
      'Mantenha a contração pelo tempo determinado respirando normalmente',
      'Execute 3-4 pontos do arco de movimento: 60°, 90° e 120° de flexão',
      'Descanse minimamente entre os ângulos para máxima ativação pan-arco'
    ]::text[],
    ARRAY[
      'Prender a respiração durante a contração — provoca aumento perigoso de pressão',
      'Usar carga impossível de manter por 20-30s',
      'Mover a articulação do cotovelo durante o hold',
      'Ignorar ângulos diferentes — cada ponto trabalha padrão de ativação distinto'
    ]::text[],
    'master', true
  ),

  -- 15
  (
    'Curl de bíceps no hack squat (machine)', 'curl-biceps-hack-machine',
    'biceps', 'hack-machine',
    ARRAY['bíceps braquial']::text[],
    ARRAY['braquial', 'braquiorradial']::text[],
    'isolado', 'pull', 'pull',
    'avancado', false, 'sagital',
    3, '10-12', 60,
    ARRAY['hipertrofia']::text[],
    ARRAY['hack curl biceps', 'machine preacher', 'curl maquina hack']::text[],
    ARRAY[
      'Deite de frente na máquina hack squat com os braços apoiados na plataforma inclinada',
      'Segure os handles com pegada supinada na largura dos ombros',
      'Flex os cotovelos subindo o peso sem tirar o apoio do peito/braço da máquina',
      'Contraia no topo por 1 segundo',
      'Desça controlado até quase extensão total — a máquina garante amplitude e estabilidade'
    ]::text[],
    ARRAY[
      'Levantar o tronco da máquina para ganhar amplitude extra',
      'Hiperestender o cotovelo na descida',
      'Velocidade excessiva — a máquina permite carga pesada que exige controle',
      'Pegar o handle muito aberto ou fechado causando rotação indesejada do úmero'
    ]::text[],
    'master', true
  ),

-- =====================================================================
-- TRICEPS (+15)
-- =====================================================================

  -- 16
  (
    'Tríceps testa com halteres', 'triceps-testa-halteres',
    'triceps', 'halteres',
    ARRAY['tríceps cabeça longa', 'tríceps cabeça medial']::text[],
    ARRAY['tríceps cabeça lateral']::text[],
    'isolado', 'push', 'push',
    'iniciante', false, 'sagital',
    3, '10-12', 60,
    ARRAY['hipertrofia', 'fundamental']::text[],
    ARRAY['skull crusher halteres', 'lying tricep extension', 'triceps acima cabeca']::text[],
    ARRAY[
      'Deite no banco com halteres, braços estendidos verticalmente acima do peito',
      'Mantenha os cotovelos apontados pro teto durante todo o movimento',
      'Flex os cotovelos abaixando os halteres em direção às orelhas',
      'Quando os halteres chegarem próximo à testa, estenda os cotovelos de volta ao topo',
      'Mantenha o core ativado e os cotovelos paralelos sem abrir'
    ]::text[],
    ARRAY[
      'Abrir os cotovelos pra fora perdendo a tensão no tríceps',
      'Mover os ombros junto com os cotovelos — ombros ficam fixos',
      'Descer os halteres atrás da cabeça em vez de sobre a testa',
      'Usar peso excessivo causando instabilidade que lesione o cotovelo'
    ]::text[],
    'free', true
  ),

  -- 17
  (
    'Tríceps corda na polia alta (unilateral)', 'triceps-corda-polia-unilateral',
    'triceps', 'polia',
    ARRAY['tríceps cabeça lateral', 'tríceps cabeça medial']::text[],
    ARRAY['tríceps cabeça longa']::text[],
    'isolado', 'push', 'push',
    'iniciante', true, 'sagital',
    3, '12-15', 45,
    ARRAY['hipertrofia', 'fundamental']::text[],
    ARRAY['one arm tricep pushdown', 'tríceps unilateral polia', 'pushdown unilateral']::text[],
    ARRAY[
      'Posicione a polia alta com handle único, fique de lado levemente inclinado',
      'Segure o handle com uma mão, cotovelo fixo junto ao tronco',
      'Estenda o cotovelo empurrando o handle para baixo e levemente pra fora',
      'No final, pronação leve do pulso aumenta a contração da cabeça lateral',
      'Volte controlado sem deixar o cotovelo subir além de 90°'
    ]::text[],
    ARRAY[
      'Mover o cotovelo junto com a extensão do antebraço',
      'Inclinar o tronco usando o peso corporal pra "puxar" a carga',
      'Extensão incompleta — sempre chegar a extensão plena no final',
      'Cotovelo muito afastado do corpo mudando o ângulo de ativação'
    ]::text[],
    'free', true
  ),

  -- 18
  (
    'Tríceps francês com barra W', 'triceps-frances-barra-w',
    'triceps', 'barra',
    ARRAY['tríceps cabeça longa']::text[],
    ARRAY['tríceps cabeça lateral', 'tríceps cabeça medial']::text[],
    'isolado', 'push', 'push',
    'intermediario', false, 'sagital',
    3, '10-12', 75,
    ARRAY['hipertrofia']::text[],
    ARRAY['EZ bar triceps extension', 'skull crusher barra W', 'french press EZ']::text[],
    ARRAY[
      'Deite no banco segurando a barra W com pegada fechada nas curvas internas (pronada)',
      'Braços estendidos verticalmente acima do peito, cotovelos para dentro',
      'Flex os cotovelos abaixando a barra em direção à testa ou levemente atrás da cabeça',
      'Pause por 1 segundo no alongamento máximo (cabeça longa maximamente esticada)',
      'Estenda os cotovelos voltando ao topo — não bloqueie os cotovelos'
    ]::text[],
    ARRAY[
      'Abrir os cotovelos — mantê-los paralelos e apontando pro teto',
      'Descer muito atrás da cabeça com peso pesado (risco cervical)',
      'Bloquear os cotovelos no topo perdendo tensão no pico',
      'Usar barra reta que cause desconforto excessivo no pulso'
    ]::text[],
    'free', true
  ),

  -- 19
  (
    'Tríceps no banco (bench dips)', 'triceps-banco-dips',
    'triceps', 'banco',
    ARRAY['tríceps cabeça lateral', 'tríceps cabeça medial']::text[],
    ARRAY['tríceps cabeça longa', 'deltoide anterior']::text[],
    'composto', 'push', 'push',
    'iniciante', false, 'sagital',
    3, '12-15', 45,
    ARRAY['resistencia', 'fundamental']::text[],
    ARRAY['bench dips', 'dip no banco', 'tricep dip banco', 'fundos no banco']::text[],
    ARRAY[
      'Sente na borda de um banco, mãos apoiadas ao lado dos quadris com dedos à frente',
      'Deslize os glúteos pra fora do banco e fique suspense pelos braços',
      'Flex os cotovelos abaixando o quadril em direção ao chão (90° de flexão)',
      'Empurre pelos cotovelos estendendo os braços de volta ao topo',
      'Para progredir: eleve os pés num banco oposto ou adicione anilha no colo'
    ]::text[],
    ARRAY[
      'Deixar os cotovelos abrirem pra fora — mantê-los paralelos',
      'Descer além de 90° de flexão — aumenta estresse no ombro',
      'Afastar o quadril muito do banco criando ângulo prejudicial para o ombro',
      'Usar apenas amplitude parcial sem explorar o movimento completo'
    ]::text[],
    'free', true
  ),

  -- 20
  (
    'Tríceps coice com halter (bilateral)', 'triceps-coice-bilateral',
    'triceps', 'halteres',
    ARRAY['tríceps cabeça lateral', 'tríceps cabeça longa']::text[],
    ARRAY['tríceps cabeça medial']::text[],
    'isolado', 'push', 'push',
    'iniciante', false, 'sagital',
    3, '12-15', 45,
    ARRAY['hipertrofia']::text[],
    ARRAY['kickback bilateral', 'tríceps extensao posterior', 'two arm kickback']::text[],
    ARRAY[
      'Em pé com tronco inclinado a 45°, segure um halter em cada mão',
      'Eleve os cotovelos até a linha do tronco, formando 90° no cotovelo',
      'Estenda simultaneamente os dois cotovelos pra trás e pra cima',
      'Contraia o tríceps no topo com o braço completamente estendido',
      'Retorne controlado apenas ao ângulo de 90° — não desça abaixo do tronco'
    ]::text[],
    ARRAY[
      'Não manter o cotovelo na linha do tronco durante o movimento',
      'Balançar o tronco pra ajudar a extensão',
      'Carga muito pesada impedindo extensão completa',
      'Descer os cotovelos muito abaixo criando arco desnecessário'
    ]::text[],
    'free', true
  ),

  -- 21
  (
    'Tríceps overhead com corda na polia baixa', 'triceps-overhead-corda-polia-baixa',
    'triceps', 'polia',
    ARRAY['tríceps cabeça longa']::text[],
    ARRAY['tríceps cabeça lateral', 'tríceps cabeça medial']::text[],
    'isolado', 'push', 'push',
    'intermediario', false, 'sagital',
    3, '12-15', 60,
    ARRAY['hipertrofia']::text[],
    ARRAY['overhead cable extension', 'tríceps polia baixa overhead', 'cable overhead triceps']::text[],
    ARRAY[
      'Posicione a polia baixa e segure a corda com as duas mãos pelas extremidades',
      'Vire de costas pra polia e incline levemente o tronco pra frente',
      'Com os cotovelos apontando pra frente ao lado da cabeça, estenda os braços pra frente',
      'Na extensão completa, afaste as pontas da corda pra extra contração',
      'Retorne controlado ao alongamento máximo — corda atrás da nuca'
    ]::text[],
    ARRAY[
      'Deixar os cotovelos abrirem lateralmente — mantê-los voltados pra frente',
      'Inclinar demais o tronco transformando em outro exercício',
      'Não chegar ao alongamento completo atrás da nuca',
      'Estender os cotovelos bloqueando a articulação no final'
    ]::text[],
    'free', true
  ),

  -- 22
  (
    'Tríceps barra no smith', 'triceps-barra-smith',
    'triceps', 'smith',
    ARRAY['tríceps cabeça lateral', 'tríceps cabeça medial', 'tríceps cabeça longa']::text[],
    ARRAY['deltoide anterior', 'peitoral inferior']::text[],
    'composto', 'push', 'push',
    'intermediario', false, 'sagital',
    3, '8-12', 75,
    ARRAY['forca', 'hipertrofia']::text[],
    ARRAY['smith machine close grip', 'tríceps smith', 'supino fechado smith']::text[],
    ARRAY[
      'Ajuste a barra do smith na altura do peito em decúbito',
      'Pegada fechada (15-20cm entre as mãos), pulsos retos',
      'Desça a barra controlado até o peito mantendo os cotovelos apontados pra cima e pra frente',
      'Empurre a barra de volta extensão total dos cotovelos',
      'O smith tira o componente de equilíbrio — útil pra focar na sobrecarga progressiva do tríceps'
    ]::text[],
    ARRAY[
      'Abrir demais a pegada — perde o foco no tríceps para peitoral',
      'Deixar os cotovelos caírem lateralmente',
      'Descida muito rápida impactando as articulações',
      'Bloquear violentamente os cotovelos no topo'
    ]::text[],
    'pro', true
  ),

  -- 23
  (
    'Tríceps mergulho assistido (máquina)', 'triceps-dip-maquina',
    'triceps', 'máquina',
    ARRAY['tríceps cabeça longa', 'tríceps cabeça lateral']::text[],
    ARRAY['tríceps cabeça medial', 'deltoide anterior', 'peitoral']::text[],
    'composto', 'push', 'push',
    'iniciante', false, 'sagital',
    3, '10-12', 75,
    ARRAY['hipertrofia', 'fundamental']::text[],
    ARRAY['assisted dip machine', 'máquina de mergulho', 'dip assistido triceps']::text[],
    ARRAY[
      'Ajuste a assistência da máquina conforme necessário (mais assistência = mais fácil)',
      'Posicione os joelhos ou pés na plataforma de assistência',
      'Segure as alças com os cotovelos juntos ao corpo',
      'Desça controlado até 90° de flexão no cotovelo',
      'Empurre de volta à extensão completa focando na contração do tríceps'
    ]::text[],
    ARRAY[
      'Usar assistência excessiva — progredir reduzindo a assistência ao longo das semanas',
      'Inclinar o tronco muito pra frente desviando esforço pro peitoral',
      'Abrir os cotovelos durante a extensão',
      'Amplitude incompleta — descer até pelo menos 90° de flexão'
    ]::text[],
    'free', true
  ),

  -- 24
  (
    'Tríceps na polia com barra reta (close grip)', 'triceps-polia-barra-reta',
    'triceps', 'polia',
    ARRAY['tríceps cabeça lateral', 'tríceps cabeça medial']::text[],
    ARRAY['tríceps cabeça longa']::text[],
    'isolado', 'push', 'push',
    'iniciante', false, 'sagital',
    4, '12-15', 60,
    ARRAY['hipertrofia', 'fundamental']::text[],
    ARRAY['straight bar pushdown', 'pushdown barra reta', 'tríceps cabo barra']::text[],
    ARRAY[
      'Posicione a polia alta e acople a barra reta',
      'Pegada pronada (palmas pra baixo) na largura dos ombros ou um pouco mais fechada',
      'Mantenha os cotovelos fixos junto ao tronco',
      'Empurre a barra pra baixo até a extensão completa dos cotovelos',
      'Contraia fortemente e retorne controlado — não deixe a barra subir acima de 90°'
    ]::text[],
    ARRAY[
      'Deixar os cotovelos subirem junto com o retorno da barra',
      'Inclinar o tronco pra frente para facilitar o movimento',
      'Usar pegada supinada — muda o ângulo e ativação',
      'Extensão incompleta na fase concêntrica'
    ]::text[],
    'free', true
  ),

  -- 25
  (
    'Tríceps JM press', 'triceps-jm-press',
    'triceps', 'barra',
    ARRAY['tríceps cabeça longa', 'tríceps cabeça medial']::text[],
    ARRAY['tríceps cabeça lateral', 'peitoral', 'deltoide anterior']::text[],
    'composto', 'push', 'push',
    'avancado', false, 'sagital',
    4, '6-10', 90,
    ARRAY['forca', 'potencia']::text[],
    ARRAY['JM press', 'jm curl press', 'triceps power press']::text[],
    ARRAY[
      'Deite no banco com pegada fechada (20-25cm), barra acima do peito',
      'Desça a barra em diagonal — cotovelos dobram pra frente enquanto a barra vai em direção ao pescoço',
      'Na chegada ao pescoço, cotovelos apontam pra frente (quase paralelos ao chão)',
      'Empurre de volta em diagonal retornando ao topo — hibrido de supino fechado + skull crusher',
      'Exercício powerlifting: priorizá-lo no início do treino com carga alta'
    ]::text[],
    ARRAY[
      'Confundir com skull crusher — o caminho diagonal é o diferencial do JM press',
      'Deixar os cotovelos abrirem demais — eles ficam estreitos na descida',
      'Usar carga muito pesada sem dominar o padrão de movimento',
      'Pescoço tenso ou cabeça levantada do banco'
    ]::text[],
    'master', true
  ),

  -- 26
  (
    'Tríceps unilateral na polia (D-handle)', 'triceps-unilateral-polia-d-handle',
    'triceps', 'polia',
    ARRAY['tríceps cabeça lateral', 'tríceps cabeça longa']::text[],
    ARRAY['tríceps cabeça medial']::text[],
    'isolado', 'push', 'push',
    'iniciante', true, 'sagital',
    3, '12-15', 45,
    ARRAY['hipertrofia']::text[],
    ARRAY['single arm pushdown', 'D-handle triceps', 'pushdown unilateral D']::text[],
    ARRAY[
      'Posicione a polia alta e encaixe o D-handle',
      'Fique de frente à polia, cotovelo junto ao tronco, mão com pegada neutra',
      'Empurre o handle pra baixo estendendo o cotovelo completamente',
      'Gire levemente o pulso pra dentro (pronação) no final para extra contração lateral',
      'Retorne controlado — cotovelo pode subir até 90° máximo'
    ]::text[],
    ARRAY[
      'Mover o cotovelo junto com o antebraço',
      'Inclinar o tronco pra compensar a carga',
      'Não completar a extensão em cada repetição',
      'Pegar o handle por cima ou por baixo em vez de lateral (neutra)'
    ]::text[],
    'free', true
  ),

  -- 27
  (
    'Tríceps overhead com halter bilateral (skullcrusher sentado)', 'triceps-overhead-halter-sentado',
    'triceps', 'halteres',
    ARRAY['tríceps cabeça longa']::text[],
    ARRAY['tríceps cabeça lateral', 'tríceps cabeça medial']::text[],
    'isolado', 'push', 'push',
    'iniciante', false, 'sagital',
    3, '10-12', 60,
    ARRAY['hipertrofia', 'fundamental']::text[],
    ARRAY['overhead tricep extension seated', 'triceps acima cabeca sentado', 'halter overhead triceps']::text[],
    ARRAY[
      'Sente num banco com encosto, segure um halter com as duas mãos sob a anilha superior',
      'Estenda os braços acima da cabeça, halter na vertical',
      'Flex os cotovelos abaixando o halter atrás da nuca',
      'Mantenha os cotovelos apontados pro teto sem abrir lateralmente',
      'Estenda de volta ao topo contraindo o tríceps'
    ]::text[],
    ARRAY[
      'Abrir os cotovelos — eles devem permanecer paralelos e voltados ao teto',
      'Inclinar o tronco pra trás ao descer o halter',
      'Não ter mobilidade de ombro suficiente — fazer aquecimento de rotador',
      'Usar carga pesada demais que comprometa a posição dos cotovelos'
    ]::text[],
    'free', true
  ),

  -- 28
  (
    'Tríceps na polia invertida (reverse grip)', 'triceps-polia-reverse-grip',
    'triceps', 'polia',
    ARRAY['tríceps cabeça medial']::text[],
    ARRAY['tríceps cabeça lateral', 'tríceps cabeça longa']::text[],
    'isolado', 'push', 'push',
    'intermediario', false, 'sagital',
    3, '12-15', 60,
    ARRAY['hipertrofia']::text[],
    ARRAY['reverse grip pushdown', 'tríceps supinado polia', 'pushdown pegada invertida']::text[],
    ARRAY[
      'Posicione a polia alta com barra reta ou EZ',
      'Segure com pegada supinada (palmas pra cima) na largura dos ombros',
      'Cotovelos junto ao tronco, cotovelo a 90°',
      'Estenda os cotovelos empurrando a barra pra baixo até extensão completa',
      'A pegada supinada maximiza a ativação da cabeça medial — foco nela'
    ]::text[],
    ARRAY[
      'Deixar os pulsos dobrarem — mantê-los neutros',
      'Cotovelos subindo acima de 90° no retorno',
      'Abrir os cotovelos lateralmente',
      'Usar carga muito pesada que force o pulso a compensar'
    ]::text[],
    'pro', true
  ),

  -- 29
  (
    'Tríceps landmine press', 'triceps-landmine-press',
    'triceps', 'landmine',
    ARRAY['tríceps cabeça longa', 'tríceps cabeça lateral']::text[],
    ARRAY['deltoide anterior', 'peitoral superior']::text[],
    'composto', 'push', 'push',
    'avancado', true, 'sagital',
    4, '8-10', 90,
    ARRAY['forca', 'potencia', 'funcional']::text[],
    ARRAY['landmine tricep press', 'press landmine tríceps', 'tríceps barra pivotada']::text[],
    ARRAY[
      'Fixe a barra no suporte landmine ou num canto da parede protegido',
      'Ajoelhe ou fique em pé segurando a extremidade livre da barra com uma mão, cotovelo dobrado',
      'Empurre a barra em arco pra cima e pra frente estendendo o cotovelo completamente',
      'Retorne controlado ao ângulo inicial',
      'O arco da barra cria vetor de resistência único que muda ao longo do movimento'
    ]::text[],
    ARRAY[
      'Prender a barra muito longe do centro do corpo — manter cotovelo próximo ao torso',
      'Mover o ombro em vez de estender apenas o cotovelo',
      'Não estabilizar o core — ativar abdômen durante todo o movimento',
      'Usar peso excessivo sem dominar o padrão de arco do landmine'
    ]::text[],
    'master', true
  ),

  -- 30
  (
    'Tríceps press no banco declinado (pegada fechada)', 'triceps-press-declinado-fechado',
    'triceps', 'barra',
    ARRAY['tríceps cabeça longa', 'tríceps cabeça lateral', 'tríceps cabeça medial']::text[],
    ARRAY['peitoral inferior', 'deltoide anterior']::text[],
    'composto', 'push', 'push',
    'intermediario', false, 'sagital',
    4, '8-12', 90,
    ARRAY['forca', 'hipertrofia']::text[],
    ARRAY['decline close grip bench', 'supino declinado fechado triceps', 'close grip decline press']::text[],
    ARRAY[
      'Ajuste o banco a -15/-20° e deite com os pés presos',
      'Pegada fechada na barra (20-25cm entre indicadores), pulsos alinhados',
      'Desça a barra controlado ao nível do peitoral inferior',
      'Mantenha os cotovelos com abertura de ~45° — nem muito abertos nem juntos ao corpo',
      'Empurre de volta à extensão total — não bloqueie violentamente os cotovelos'
    ]::text[],
    ARRAY[
      'Abrir muito a pegada perdendo o estímulo no tríceps',
      'Cotovelos muito fechados ao corpo causando estresse no ombro',
      'Descida rápida e sem controle',
      'Não estabilizar os pés no banco declinado corretamente'
    ]::text[],
    'pro', true
  ),

-- =====================================================================
-- QUADRICEPS (+20)
-- =====================================================================

  -- 31
  (
    'Agachamento no smith', 'agachamento-smith',
    'quadriceps', 'smith',
    ARRAY['quadríceps (reto femoral)', 'quadríceps (vasto lateral)', 'quadríceps (vasto medial)']::text[],
    ARRAY['glúteo', 'isquiotibiais', 'adutores']::text[],
    'composto', 'push', 'squat',
    'iniciante', false, 'sagital',
    4, '8-12', 90,
    ARRAY['forca', 'hipertrofia', 'fundamental']::text[],
    ARRAY['smith squat', 'agachamento smith machine', 'squat smith']::text[],
    ARRAY[
      'Posicione a barra do smith na parte superior das costas (trapézio)',
      'Pés levemente a frente do plano da barra (smith força trajetória vertical)',
      'Desça controlado até paralela ou abaixo mantendo o tronco ereto',
      'Empurre pelos calcanhares retornando à posição inicial',
      'A trajetória fixa permite focar em carga — excelente pra iniciantes e reabilitação'
    ]::text[],
    ARRAY[
      'Posicionar os pés diretamente abaixo da barra — inclina o tronco pra compensar',
      'Deixar os joelhos se fecharem (valgismo)',
      'Usar o smith como única variação — suplementar com agachamento livre',
      'Profundidade insuficiente — trabalhar a amplitude completa'
    ]::text[],
    'free', true
  ),

  -- 32
  (
    'Agachamento sumô com halteres', 'agachamento-sumo-halteres',
    'quadriceps', 'halteres',
    ARRAY['quadríceps (vasto medial)', 'quadríceps (reto femoral)']::text[],
    ARRAY['adutores', 'glúteo', 'isquiotibiais']::text[],
    'composto', 'push', 'squat',
    'iniciante', false, 'frontal',
    3, '10-15', 75,
    ARRAY['hipertrofia', 'fundamental']::text[],
    ARRAY['sumo squat', 'agachamento plie', 'plie squat halteres']::text[],
    ARRAY[
      'Em pé com pés afastados (~1,5x ombros) e pés virados pra fora 45°',
      'Segure um halter pesado pelas anilhas na frente do corpo',
      'Desça mantendo tronco ereto e joelhos alinhados com os pés',
      'Empurre pelos calcanhares retornando ao topo',
      'Foco em vasto medial e adutores pela abertura da base'
    ]::text[],
    ARRAY[
      'Joelhos colapsando pra dentro — empurrar os joelhos pra fora ativamente',
      'Inclinar o tronco pra frente como num agachamento convencional',
      'Base muito estreita anulando o estímulo de adutores',
      'Não descer o suficiente — pelo menos até paralela'
    ]::text[],
    'free', true
  ),

  -- 33
  (
    'Agachamento com pausa', 'agachamento-com-pausa',
    'quadriceps', 'barra',
    ARRAY['quadríceps (reto femoral)', 'quadríceps (vasto lateral)', 'quadríceps (vasto medial)', 'quadríceps (vasto intermédio)']::text[],
    ARRAY['glúteo', 'isquiotibiais', 'adutores', 'core']::text[],
    'composto', 'push', 'squat',
    'intermediario', false, 'sagital',
    4, '5-8', 120,
    ARRAY['forca', 'hipertrofia']::text[],
    ARRAY['pause squat', 'agachamento isometrico', 'squat with pause']::text[],
    ARRAY[
      'Execute o agachamento livre padrão descendo até a posição mais baixa',
      'Pause de 2-3 segundos na posição mais baixa sem relaxar a musculatura',
      'Mantenha tensão ativa no quadríceps e glúteos durante a pausa',
      'Empurre de volta ao topo explodindo dos calcanhares',
      'Use 70-80% da carga normal do agachamento livre para compensar a dificuldade'
    ]::text[],
    ARRAY[
      'Relaxar completamente na pausa — deve ser uma pausa em tensão ativa',
      'Coluna a flexionar durante a pausa — manter posição neutra',
      'Usar carga do agachamento normal sem reduzir',
      'Respirar fora do padrão — inspirar na descida, pausar, expirar na subida'
    ]::text[],
    'pro', true
  ),

  -- 34
  (
    'Leg press unilateral', 'leg-press-unilateral',
    'quadriceps', 'leg-press',
    ARRAY['quadríceps (reto femoral)', 'quadríceps (vasto lateral)', 'quadríceps (vasto medial)']::text[],
    ARRAY['glúteo', 'isquiotibiais', 'adutores']::text[],
    'composto', 'push', 'squat',
    'intermediario', true, 'sagital',
    3, '10-12', 75,
    ARRAY['hipertrofia', 'forca']::text[],
    ARRAY['single leg press', 'leg press um pé', 'unilateral leg press']::text[],
    ARRAY[
      'Posicione apenas um pé na plataforma no centro ou levemente acima do centro',
      'Ajuste a carga para ~60% do que usa bilateral',
      'Desça controlado dobrandoo joelho até ~90°',
      'Empurre de volta estendendo o joelho sem travar',
      'Mantém o quadril colado ao encosto durante todo o movimento'
    ]::text[],
    ARRAY[
      'Quadril se levantar do banco na descida — risco para lombar',
      'Joelho colapsando pra dentro — manter o alinhamento joelho-segundo dedo',
      'Usar carga bilateral sem reduzir (muito pesado pra unilateral)',
      'Não descer até 90° de flexão no joelho'
    ]::text[],
    'free', true
  ),

  -- 35
  (
    'Agachamento jump (pliometria)', 'agachamento-jump',
    'quadriceps', 'peso corporal',
    ARRAY['quadríceps (reto femoral)', 'quadríceps (vasto lateral)']::text[],
    ARRAY['glúteo', 'isquiotibiais', 'panturrilha']::text[],
    'composto', 'push', 'squat',
    'intermediario', false, 'sagital',
    4, '8-10', 90,
    ARRAY['explosivo', 'potencia', 'resistencia']::text[],
    ARRAY['squat jump', 'jump squat', 'agachamento explosivo', 'agachamento pulo']::text[],
    ARRAY[
      'Em pé com pés na largura dos ombros',
      'Desça rapidamente até paralela (posição de agachamento)',
      'Exploda ao máximo empurrando pelos calcanhares e saltando verticalmente',
      'Amortize o aterrissagem controlada de volta à posição de agachamento',
      'Minimize o tempo de contato com o solo entre repetições pra potência máxima'
    ]::text[],
    ARRAY[
      'Aterrissar nos calcanhares — aterrissar no antepé para absorção de impacto',
      'Joelhos colapsando na aterrissagem — foco em joelhos alinhados',
      'Profundidade insuficiente antes do salto reduz potência gerada',
      'Executar em superfície dura sem amortecimento — usar piso de academia ou grama'
    ]::text[],
    'free', true
  ),

  -- 36
  (
    'Leg press 45° pés altos', 'leg-press-pes-altos',
    'quadriceps', 'leg-press',
    ARRAY['glúteo', 'isquiotibiais']::text[],
    ARRAY['quadríceps (reto femoral)', 'quadríceps (vasto lateral)']::text[],
    'composto', 'push', 'squat',
    'iniciante', false, 'sagital',
    3, '10-15', 75,
    ARRAY['hipertrofia']::text[],
    ARRAY['high foot leg press', 'leg press pés no topo', 'leg press gluteo']::text[],
    ARRAY[
      'Posicione os pés no topo da plataforma do leg press (parte superior)',
      'Pés na largura dos ombros ou um pouco mais abertos',
      'Desça controlado permitindo que os joelhos venham em direção ao peito',
      'Empurre pelos calcanhares retornando ao topo sem travar o joelho',
      'A posição alta dos pés aumenta envolvimento de glúteos e isquiotibiais'
    ]::text[],
    ARRAY[
      'Quadril se levantar do banco na descida profunda',
      'Travar os joelhos violentamente no topo',
      'Usar apenas amplitude parcial perdendo o benefício da variação',
      'Pés muito próximos — dificulta o movimento e cria estresse desnecessário no joelho'
    ]::text[],
    'free', true
  ),

  -- 37
  (
    'Afundo reverso (reverse lunge)', 'afundo-reverso',
    'quadriceps', 'peso corporal',
    ARRAY['quadríceps (reto femoral)', 'quadríceps (vasto medial)']::text[],
    ARRAY['glúteo', 'isquiotibiais', 'adutores']::text[],
    'composto', 'push', 'lunge',
    'iniciante', true, 'sagital',
    3, '10-12', 60,
    ARRAY['hipertrofia', 'fundamental']::text[],
    ARRAY['reverse lunge', 'afundo recuado', 'passada pra tras', 'lunge reverso']::text[],
    ARRAY[
      'Em pé com pés juntos, mãos no quadril ou segurando halteres',
      'Dê um passo longo pra trás com um pé, descendo o joelho traseiro em direção ao chão',
      'O joelho da frente deve dobrar a 90° sem ultrapassar o bico do pé',
      'Empurre com o pé da frente retornando à posição inicial',
      'Menos estresse no joelho que o afundo convencional — preferível para iniciantes'
    ]::text[],
    ARRAY[
      'Dar um passo muito curto — o joelho da frente avança além do pé',
      'Tronco inclinado demais pra frente',
      'Joelho traseiro atingindo o chão com impacto — controlar a descida',
      'Não empurrar completamente pelo pé da frente pra voltar'
    ]::text[],
    'free', true
  ),

  -- 38
  (
    'Passada lateral (lateral lunge)', 'passada-lateral',
    'quadriceps', 'peso corporal',
    ARRAY['quadríceps (vasto medial)', 'adutores']::text[],
    ARRAY['glúteo', 'isquiotibiais', 'abdutores']::text[],
    'composto', 'push', 'lunge',
    'iniciante', true, 'frontal',
    3, '10-12', 60,
    ARRAY['hipertrofia', 'fundamental']::text[],
    ARRAY['lateral lunge', 'afundo lateral', 'passada pra lado', 'side lunge']::text[],
    ARRAY[
      'Em pé com pés juntos, mãos no quadril',
      'Dê um passo largo pra um lado flexionando apenas o joelho do lado que pisou',
      'A perna oposta permanece estendida com o pé plantado no chão',
      'Empurre de volta ao centro com o pé que pisou lateralmente',
      'Alterne os lados ou execute séries completas por lado'
    ]::text[],
    ARRAY[
      'Deixar o joelho da perna de apoio se fechar pra dentro',
      'Não manter o tronco ereto — leve inclinação pra frente é aceitável mas não excessiva',
      'Pé da perna estendida levantando do chão',
      'Amplitude insuficiente — a perna deve dobrar até ~90° no joelho'
    ]::text[],
    'free', true
  ),

  -- 39
  (
    'Wall squat (agachamento na parede)', 'wall-squat',
    'quadriceps', 'peso corporal',
    ARRAY['quadríceps (reto femoral)', 'quadríceps (vasto lateral)', 'quadríceps (vasto medial)']::text[],
    ARRAY['glúteo', 'isquiotibiais']::text[],
    'isolado', 'static', 'squat',
    'iniciante', false, 'sagital',
    3, '30s', 45,
    ARRAY['isometrico', 'resistencia', 'fundamental']::text[],
    ARRAY['agachamento parede', 'wall sit', 'isometrico quadriceps']::text[],
    ARRAY[
      'Posicione as costas contra a parede com pés a ~50cm da parede',
      'Desça deslizando as costas na parede até o joelho dobrar a 90°',
      'Mantenha coxas paralelas ao chão e joelhos diretamente acima dos tornozelos',
      'Mantenha a posição pelo tempo determinado respirando normalmente',
      'Para progredir: adicione anilha no colo ou estenda um pé'
    ]::text[],
    ARRAY[
      'Joelhos ultrapassando os pés — ajustar posicionamento dos pés',
      'Costas saindo da parede criando estresse lombar',
      'Joelhos abaixo de 90° — o ângulo reto é o ponto de maior ativação',
      'Prender a respiração durante o isométrico — respiração contínua é fundamental'
    ]::text[],
    'free', true
  ),

  -- 40
  (
    'Agachamento cossaco', 'agachamento-cossaco',
    'quadriceps', 'peso corporal',
    ARRAY['quadríceps (vasto medial)', 'adutores']::text[],
    ARRAY['glúteo', 'isquiotibiais', 'abdutores', 'panturrilha']::text[],
    'composto', 'push', 'squat',
    'intermediario', true, 'frontal',
    3, '8-10', 60,
    ARRAY['forca', 'hipertrofia']::text[],
    ARRAY['cossack squat', 'agachamento lateral unilateral', 'lateral squat']::text[],
    ARRAY[
      'Em pé com pés afastados (~2x largura dos ombros)',
      'Desça pra um lado flexionando esse joelho enquanto a perna oposta permanece estendida',
      'O pé da perna estendida pode ficar flat ou levantado no calcanhar (mobilidade)',
      'Desça até sentir o alongamento máximo na virilha da perna estendida',
      'Empurre de volta ao centro e repita pra o outro lado'
    ]::text[],
    ARRAY[
      'Pé da perna flexionada virando para fora demais — joelho deve seguir o pé',
      'Não ter mobilidade de tornozelo — trabalhar com calcanhar elevado primeiro',
      'Tronco caindo pra frente — manter postura ereta possível',
      'Amplitude forçada que cause dor articular — progredir gradualmente'
    ]::text[],
    'pro', true
  ),

  -- 41
  (
    'Agachamento com trap bar', 'agachamento-trap-bar',
    'quadriceps', 'trap-bar',
    ARRAY['quadríceps (reto femoral)', 'quadríceps (vasto lateral)', 'quadríceps (vasto medial)']::text[],
    ARRAY['glúteo', 'isquiotibiais', 'core']::text[],
    'composto', 'push', 'squat',
    'intermediario', false, 'sagital',
    4, '6-10', 90,
    ARRAY['forca', 'hipertrofia', 'potencia']::text[],
    ARRAY['trap bar squat', 'hex bar squat', 'agachamento barra hexagonal']::text[],
    ARRAY[
      'Entre dentro da trap bar com pés na largura dos ombros e segure os handles laterais',
      'A posição neutra dos handles reduz torque no pulso comparado à barra reta',
      'Descça mantendo o tronco mais ereto que o levantamento terra com trap bar',
      'Empurre pelos calcanhares retornando à posição inicial com extensão completa de quadril',
      'Permite mais carga que agachamento com barra por melhor distribuição do centro de massa'
    ]::text[],
    ARRAY[
      'Usar handles baixos da trap bar — para foco em quadríceps, usar handles altos',
      'Deixar os calcanhares levantarem na descida — mobilidade de tornozelo necessária',
      'Não ativar o core adequadamente antes de descer a carga',
      'Joelhos colapsando pra dentro na subida'
    ]::text[],
    'pro', true
  ),

  -- 42
  (
    'Leg extension unilateral (cadeira extensora uma perna)', 'leg-extension-unilateral',
    'quadriceps', 'máquina',
    ARRAY['quadríceps (reto femoral)', 'quadríceps (vasto medial)', 'quadríceps (vasto lateral)']::text[],
    ARRAY[]::text[],
    'isolado', 'push', 'push',
    'iniciante', true, 'sagital',
    3, '12-15', 45,
    ARRAY['hipertrofia', 'resistencia']::text[],
    ARRAY['unilateral leg extension', 'extensora uma perna', 'cadeira extensora unilateral']::text[],
    ARRAY[
      'Ajuste a máquina pra alinhar o eixo com o joelho',
      'Execute o movimento com apenas uma perna, carga reduzida a ~60% do bilateral',
      'Estenda o joelho completamente com breve pausa e rotação lateral do pé no topo',
      'Desça controlado em 2-3 segundos sem deixar o peso cair',
      'Identifica e corrige assimetrias entre os lados'
    ]::text[],
    ARRAY[
      'Usar a mesma carga do bilateral — risco de sobrecarga articular',
      'Não ajustar o eixo da máquina — estresse desnecessário no joelho',
      'Subir o quadril da cadeira pra ganhar amplitude',
      'Descida descontrolada perdendo o trabalho excêntrico'
    ]::text[],
    'free', true
  ),

  -- 43
  (
    'Agachamento barra baixa (low bar squat)', 'agachamento-barra-baixa',
    'quadriceps', 'barra',
    ARRAY['quadríceps (reto femoral)', 'quadríceps (vasto lateral)']::text[],
    ARRAY['glúteo', 'isquiotibiais', 'eretores espinhais']::text[],
    'composto', 'push', 'squat',
    'intermediario', false, 'sagital',
    4, '5-8', 120,
    ARRAY['forca', 'potencia', 'fundamental']::text[],
    ARRAY['low bar squat', 'agachamento powerlifter', 'squat baixo barra']::text[],
    ARRAY[
      'Posicione a barra mais abaixo no trapézio médio-inferior (vs. high bar que fica no trapézio superior)',
      'Pés levemente mais afastados e rotados externamente que no high bar',
      'O tronco inclina mais à frente — é normal nessa variação',
      'Desça mantendo o weight centrado sobre os médios dos pés',
      'Empurre pelos calcanhares e quadril — mais envolvimento de posterior que o high bar'
    ]::text[],
    ARRAY[
      'Colocar a barra no pescoço — dor e risco de lesão cervical',
      'Joelhos viajando muito à frente — na low bar o joelho avança menos',
      'Não ter estabilidade de cotovelo suficiente pra segurar a posição de barra baixa',
      'Levantar o calcanhar — correia ou levantador só se necessário, preferir mobilidade'
    ]::text[],
    'pro', true
  ),

  -- 44
  (
    'Bulgarian split squat com barra', 'bulgarian-split-squat-barra',
    'quadriceps', 'barra',
    ARRAY['quadríceps (reto femoral)', 'quadríceps (vasto lateral)', 'quadríceps (vasto medial)']::text[],
    ARRAY['glúteo', 'isquiotibiais', 'adutores']::text[],
    'composto', 'push', 'lunge',
    'avancado', true, 'sagital',
    4, '8-10', 90,
    ARRAY['forca', 'hipertrofia']::text[],
    ARRAY['rear foot elevated split squat barra', 'RFESS com barra', 'bulgaro barra']::text[],
    ARRAY[
      'Posicione a barra no trapézio (como agachamento) com pé traseiro elevado no banco',
      'Pé da frente avançado o suficiente para o joelho não ultrapassar o pé na descida',
      'Desça controlado até o joelho traseiro quase tocar o chão',
      'Mantenha o tronco mais ereto que no afundo — menos inclinação = mais quadríceps',
      'Empurre de volta ao topo pelo pé da frente sem usar o pé traseiro'
    ]::text[],
    ARRAY[
      'Pé da frente próximo demais — joelho ultrapassa o pé',
      'Tronco inclinando muito pra frente transferindo esforço para o glúteo',
      'Banco muito alto para o pé traseiro — 30-40cm é suficiente',
      'Pé traseiro pressionando o banco como suporte — é apoio de equilíbrio apenas'
    ]::text[],
    'master', true
  ),

  -- 45
  (
    'Pistol squat assistido', 'pistol-squat-assistido',
    'quadriceps', 'peso corporal',
    ARRAY['quadríceps (reto femoral)', 'quadríceps (vasto medial)']::text[],
    ARRAY['glúteo', 'isquiotibiais', 'panturrilha', 'core']::text[],
    'composto', 'push', 'squat',
    'avancado', true, 'sagital',
    3, '5-8', 90,
    ARRAY['forca', 'potencia']::text[],
    ARRAY['assisted pistol squat', 'agachamento unipodal assistido', 'pistol squat ajuda']::text[],
    ARRAY[
      'Fique ao lado de um suporte (poste, máquina) segurando com uma mão para equilíbrio',
      'Eleve uma perna estendida à frente do corpo',
      'Desça lentamente sobre a perna de suporte chegando o mais baixo possível',
      'Empurre de volta ao topo controlado',
      'Progredir reduzindo a assistência da mão conforme a força aumenta'
    ]::text[],
    ARRAY[
      'Colocar muito peso na mão de apoio anulando o desafio unilateral',
      'Joelho da perna de suporte colapsando pra dentro',
      'Pé da perna estendida tocando o chão — mantê-la paralela ao chão',
      'Não manter o tronco suficientemente ereto'
    ]::text[],
    'pro', true
  ),

  -- 46
  (
    'Agachamento overhead (OHS)', 'agachamento-overhead',
    'quadriceps', 'barra',
    ARRAY['quadríceps (reto femoral)', 'quadríceps (vasto lateral)', 'quadríceps (vasto intermédio)']::text[],
    ARRAY['deltoide', 'core', 'trapézio', 'glúteo']::text[],
    'composto', 'push', 'squat',
    'avancado', false, 'sagital',
    4, '5-8', 90,
    ARRAY['forca', 'potencia', 'funcional']::text[],
    ARRAY['overhead squat', 'agachamento com barra acima', 'OHS', 'squat overhead']::text[],
    ARRAY[
      'Posicione a barra em snatch grip (pegada larga) acima da cabeça com braços estendidos',
      'Pés na largura dos ombros ou um pouco mais abertos',
      'Desça mantendo a barra diretamente acima dos calcanhares durante toda a descida',
      'Tronco o mais ereto possível — mobilidade de quadril e tornozelo é fundamental',
      'Empurre de volta ao topo mantendo os braços completamente estendidos'
    ]::text[],
    ARRAY[
      'Barra à frente do centro — cai pra frente e perde equilíbrio',
      'Cotovelos dobrados tentando estabilizar a barra — braços completamente estendidos',
      'Mobilidade insuficiente de tornozelo forçando os calcanhares a levantarem',
      'Usar este exercício com carga pesada sem dominar a técnica — sério risco de lesão'
    ]::text[],
    'master', true
  ),

  -- 47
  (
    'Agachamento com anilha (plate squat)', 'agachamento-com-anilha',
    'quadriceps', 'anilha',
    ARRAY['quadríceps (reto femoral)', 'quadríceps (vasto medial)']::text[],
    ARRAY['glúteo', 'adutores']::text[],
    'composto', 'push', 'squat',
    'iniciante', false, 'sagital',
    3, '12-15', 60,
    ARRAY['hipertrofia', 'fundamental']::text[],
    ARRAY['plate squat', 'squat com peso na frente', 'agachamento anilha frontal']::text[],
    ARRAY[
      'Segure uma anilha com as duas mãos na frente do corpo à altura do peito',
      'Pés na largura dos ombros com pés levemente virados pra fora',
      'Desça mantendo o tronco mais ereto — a anilha na frente contrabalanceia',
      'Calcanhares no chão, joelhos seguindo os pés durante toda a descida',
      'Suba empurrando pelos calcanhares à posição inicial'
    ]::text[],
    ARRAY[
      'Deixar a anilha cair — mantê-la no nível do peito',
      'Joelhos colapsando pra dentro',
      'Calcanhares levantando — a anilha na frente deve ajudar o equilíbrio',
      'Amplitude insuficiente — pelo menos até paralela'
    ]::text[],
    'free', true
  ),

  -- 48
  (
    'Agachamento zercher', 'agachamento-zercher',
    'quadriceps', 'barra',
    ARRAY['quadríceps (reto femoral)', 'quadríceps (vasto medial)', 'quadríceps (vasto lateral)']::text[],
    ARRAY['bíceps braquial', 'glúteo', 'core', 'eretores espinhais']::text[],
    'composto', 'push', 'squat',
    'avancado', false, 'sagital',
    4, '6-8', 90,
    ARRAY['forca', 'potencia', 'funcional']::text[],
    ARRAY['zercher squat', 'agachamento zercher', 'squat dobra do cotovelo']::text[],
    ARRAY[
      'Posicione a barra na dobra dos cotovelos (fossa antecubital) com braços cruzados',
      'Pés levemente mais afastados que ombros com pés virados pra fora',
      'Desça mantendo cotovelos elevados e tronco ereto — a barra força postura ereta',
      'Desça até a profundidade máxima possível',
      'Empurre de volta ao topo mantendo a barra segura nos cotovelos'
    ]::text[],
    ARRAY[
      'Deixar os cotovelos caírem — a barra rola pra frente e o exercício colapsa',
      'Usar carga muito pesada que comprime os antebraços excessivamente',
      'Não usar proteção nos antebraços se a pressão da barra for muito intensa',
      'Levantar os calcanhares — necessita boa mobilidade de tornozelo'
    ]::text[],
    'master', true
  ),

  -- 49
  (
    'Step-up com barra', 'step-up-barra',
    'quadriceps', 'barra',
    ARRAY['quadríceps (reto femoral)', 'quadríceps (vasto medial)']::text[],
    ARRAY['glúteo', 'isquiotibiais', 'panturrilha']::text[],
    'composto', 'push', 'lunge',
    'intermediario', true, 'sagital',
    3, '8-10', 75,
    ARRAY['forca', 'hipertrofia']::text[],
    ARRAY['barbell step up', 'step up barra costas', 'subida caixa barra']::text[],
    ARRAY[
      'Posicione a barra no trapézio como agachamento',
      'Suba uma caixa/step de 30-50cm com um pé e empurre pelo calcanhar pra subir',
      'A perna que ficou abaixo não deve empurrar — todo o trabalho pelo pé da caixa',
      'Desça controlado com a perna de trás',
      'Alterne as pernas ou complete todas as repetições de um lado antes de trocar'
    ]::text[],
    ARRAY[
      'Empurrar pelo pé do chão pra ajudar a subida — isso anula o exercício',
      'Caixa muito baixa não cria estímulo suficiente (mín. 30cm)',
      'Tronco inclinando muito pra frente na subida',
      'Descida rápida e sem controle da perna que desce'
    ]::text[],
    'pro', true
  ),

  -- 50
  (
    'Leg press 45° pés juntos e baixos', 'leg-press-pes-juntos-baixos',
    'quadriceps', 'leg-press',
    ARRAY['quadríceps (reto femoral)', 'quadríceps (vasto lateral)', 'quadríceps (vasto medial)']::text[],
    ARRAY['glúteo']::text[],
    'composto', 'push', 'squat',
    'iniciante', false, 'sagital',
    3, '12-15', 75,
    ARRAY['hipertrofia']::text[],
    ARRAY['quad focused leg press', 'leg press estreito', 'pés juntos leg press']::text[],
    ARRAY[
      'Posicione os pés próximos ao centro inferior da plataforma, pés lado a lado e paralelos',
      'A posição baixa dos pés aumenta a extensão do joelho enfatizando quadríceps',
      'Desça controlado até ~90° de flexão no joelho',
      'Empurre de volta sem travar os joelhos',
      'Manter os calcanhares na plataforma durante todo o movimento'
    ]::text[],
    ARRAY[
      'Calcanhares levantando da plataforma — riscos para o joelho',
      'Flexão de joelho abaixo de 90° com peso excessivo — estresse articular',
      'Amplitude muito parcial perdendo o pico de ativação do quadríceps',
      'Pés virando pra fora mudando o foco do exercício'
    ]::text[],
    'free', true
  ),

-- =====================================================================
-- PANTURRILHA (+10)
-- =====================================================================

  -- 51
  (
    'Panturrilha no leg press', 'panturrilha-leg-press',
    'panturrilha', 'leg-press',
    ARRAY['gastrocnêmio', 'sóleo']::text[],
    ARRAY['tibial anterior']::text[],
    'isolado', 'push', 'push',
    'iniciante', false, 'sagital',
    4, '15-20', 45,
    ARRAY['hipertrofia', 'resistencia', 'fundamental']::text[],
    ARRAY['calf press leg press', 'panturrilha maquina leg press', 'calf raise leg press']::text[],
    ARRAY[
      'Sente no leg press e posicione apenas os antepés na parte inferior da plataforma',
      'Pernas completamente estendidas (joelhos levemente flexionados)',
      'Empurre a plataforma flexionando as panturrilhas (plantar-flexão)',
      'Segure no topo por 1-2 segundos contraindo ao máximo',
      'Desça controlado até o alongamento máximo (calcanhar abaixo do antepé)'
    ]::text[],
    ARRAY[
      'Usar os quadríceps empurrando a plataforma — movimento deve ser apenas do tornozelo',
      'Não chegar ao alongamento máximo na descida — a panturrilha precisa do estiramento',
      'Velocidade excessiva — panturrilha responde bem a tempo sob tensão',
      'Pés muito fechados ou abertos — natural é pés na largura dos ombros'
    ]::text[],
    'free', true
  ),

  -- 52
  (
    'Panturrilha em pé com barra', 'panturrilha-pe-barra',
    'panturrilha', 'barra',
    ARRAY['gastrocnêmio']::text[],
    ARRAY['sóleo', 'tibial anterior']::text[],
    'isolado', 'push', 'push',
    'iniciante', false, 'sagital',
    4, '12-15', 45,
    ARRAY['hipertrofia', 'forca']::text[],
    ARRAY['standing calf raise barbell', 'panturrilha barra costas', 'calf raise barra']::text[],
    ARRAY[
      'Posicione a barra no trapézio (como agachamento)',
      'Antepés apoiados numa plataforma elevada (degrau, paralelepípedo) pra amplitude máxima',
      'Desça os calcanhares até abaixo do nível do antepé (dorsiflexão máxima)',
      'Suba na ponta dos pés ao máximo (plantar-flexão máxima), pausa de 2 segundos',
      'Pés podem estar paralelos ou levemente abduzidos'
    ]::text[],
    ARRAY[
      'Não usar degrau — amplitude do piso plano é insuficiente pra hipertrofia de panturrilha',
      'Velocidade de mola (bounce) na descida — controle excêntrico é fundamental',
      'Joelhos flexionados durante o movimento — joelhos quase estendidos para focar no gastrocnêmio',
      'Não segurar no topo — pausa de 1-2s maximiza a contração'
    ]::text[],
    'free', true
  ),

  -- 53
  (
    'Panturrilha donkey (debruçado)', 'panturrilha-donkey',
    'panturrilha', 'peso corporal',
    ARRAY['gastrocnêmio']::text[],
    ARRAY['sóleo']::text[],
    'isolado', 'push', 'push',
    'intermediario', false, 'sagital',
    4, '15-20', 45,
    ARRAY['hipertrofia']::text[],
    ARRAY['donkey calf raise', 'panturrilha debruçado', 'calf raise debruçado', 'burro panturrilha']::text[],
    ARRAY[
      'Incline o tronco a 90° apoiando as mãos num banco ou suporte',
      'Joelhos levemente flexionados, antepés no degrau',
      'A posição inclinada do tronco aumenta o alongamento do gastrocnêmio',
      'Suba na ponta dos pés com pausa de 2s, desça até o alongamento completo',
      'Pode adicionar parceiro sentado no quadril ou colete de peso para progressão'
    ]::text[],
    ARRAY[
      'Tronco não estar a 90° reduz o estiramento e benefício da variação',
      'Joelhos flexionados demais mudando o foco para o sóleo',
      'Não manter os quadris estáveis durante o movimento',
      'Amplitude incompleta — a chave desta variação é o pré-estiramento máximo'
    ]::text[],
    'free', true
  ),

  -- 54
  (
    'Panturrilha sentada com barra', 'panturrilha-sentada-barra',
    'panturrilha', 'barra',
    ARRAY['sóleo']::text[],
    ARRAY['gastrocnêmio', 'tibial anterior']::text[],
    'isolado', 'push', 'push',
    'iniciante', false, 'sagital',
    4, '15-20', 45,
    ARRAY['hipertrofia', 'resistencia']::text[],
    ARRAY['seated calf raise barbell', 'panturrilha sóleo barra', 'sóleo sobrecarga barra']::text[],
    ARRAY[
      'Sente num banco com anilha ou barra sobre os joelhos',
      'Antepés no degrau, calcanhares livres para o movimento',
      'Com joelhos flexionados a ~90°, o gastrocnêmio é desativado — foco total no sóleo',
      'Suba na ponta dos pés ao máximo com pausa de 2 segundos',
      'Desça controlado até alongamento total do sóleo'
    ]::text[],
    ARRAY[
      'Joelhos muito estendidos ativando gastrocnêmio e perdendo o foco no sóleo',
      'Anilha colocada no meio da coxa em vez dos joelhos',
      'Descida rápida sem controle excêntrico',
      'Não usar degrau — o movimento plano não permite amplitude de sóleo suficiente'
    ]::text[],
    'free', true
  ),

  -- 55
  (
    'Panturrilha unilateral no leg press', 'panturrilha-unilateral-leg-press',
    'panturrilha', 'leg-press',
    ARRAY['gastrocnêmio', 'sóleo']::text[],
    ARRAY['tibial anterior']::text[],
    'isolado', 'push', 'push',
    'intermediario', true, 'sagital',
    3, '12-15', 45,
    ARRAY['hipertrofia']::text[],
    ARRAY['single leg calf press', 'panturrilha unilateral leg press', 'one leg calf leg press']::text[],
    ARRAY[
      'Sente no leg press com apenas um antepé na parte inferior da plataforma',
      'Perna oposta cruzada ou apoiada no lado da máquina',
      'Execute a plantar-flexão completa com a perna de trabalho',
      'Pausa de 2s no topo e desça controlado até alongamento total',
      'Identifica e corrige diferenças de força entre os lados'
    ]::text[],
    ARRAY[
      'Usar a mesma carga do bilateral — reduzir para 50-60%',
      'Perna oposta ajudando pressionando a plataforma',
      'Amplitude parcial sem explorar o estiramento completo',
      'Velocidade de ricochete eliminando tensão excêntrica'
    ]::text[],
    'free', true
  ),

  -- 56
  (
    'Panturrilha em pé na polia baixa', 'panturrilha-pe-polia-baixa',
    'panturrilha', 'polia',
    ARRAY['gastrocnêmio', 'sóleo']::text[],
    ARRAY[]::text[],
    'isolado', 'push', 'push',
    'intermediario', false, 'sagital',
    3, '15-20', 45,
    ARRAY['hipertrofia', 'resistencia']::text[],
    ARRAY['cable calf raise', 'panturrilha cabo baixo', 'calf polia']::text[],
    ARRAY[
      'Prenda um cinto de lastro à polia baixa e use na cintura, ou segure o cabo pela frente',
      'Fique de costas para a polia com antepés no degrau e calcanhares livres',
      'Suba na ponta dos pés ao máximo com pausa de 1-2s',
      'Desça controlado — a tensão constante do cabo é diferente da máquina',
      'Alternativa: usar cabo puxado pela frente com colete de mergulho pra estabilidade'
    ]::text[],
    ARRAY[
      'Cabo muito longo criando ângulo ineficiente de resistência',
      'Não usar degrau para amplitude completa',
      'Perder o equilíbrio sem suporte adequado',
      'Velocidade excessiva perdendo o trabalho excêntrico único do cabo'
    ]::text[],
    'pro', true
  ),

  -- 57
  (
    'Panturrilha caminhando (farmer walk pontas)', 'panturrilha-caminhando',
    'panturrilha', 'halteres',
    ARRAY['gastrocnêmio', 'sóleo']::text[],
    ARRAY['tibial anterior', 'core', 'quadríceps (vasto medial)']::text[],
    'isolado', 'push', 'carry',
    'intermediario', false, 'sagital',
    3, '20-30m', 60,
    ARRAY['resistencia', 'funcional', 'potencia']::text[],
    ARRAY['calf walk', 'caminhada ponta pe', 'tip toe walk', 'panturrilha funcional']::text[],
    ARRAY[
      'Segure halteres pesados ao lado do corpo',
      'Fique na ponta dos pés elevando os calcanhares completamente',
      'Caminhe pelas pontas dos pés mantendo os calcanhares elevados por toda a distância',
      'Mantenha o core ativado e tronco ereto durante a caminhada',
      'Progride com carga maior ou terreno irregular'
    ]::text[],
    ARRAY[
      'Calcanhares baixando no meio da caminhada — mantê-los elevados constantemente',
      'Passos muito largos criando instabilidade',
      'Não controlar a respiração durante o esforço',
      'Usar peso muito pesado que cause compensação postural'
    ]::text[],
    'pro', true
  ),

  -- 58
  (
    'Panturrilha na hack squat machine', 'panturrilha-hack-machine',
    'panturrilha', 'hack-machine',
    ARRAY['gastrocnêmio']::text[],
    ARRAY['sóleo']::text[],
    'isolado', 'push', 'push',
    'iniciante', false, 'sagital',
    4, '15-20', 45,
    ARRAY['hipertrofia', 'fundamental']::text[],
    ARRAY['hack squat calf raise', 'panturrilha hack', 'calf raise hack machine']::text[],
    ARRAY[
      'Posicione os antepés na parte inferior da plataforma da hack squat com pernas estendidas',
      'Ombros apoiados nas almofadas, joelhos levemente flexionados',
      'Empurre os calcanhares pra baixo (dorsiflexão) pra maximizar o pré-estiramento',
      'Suba na ponta dos pés ao máximo com pausa de 2s',
      'Desça controlado explorando amplitude total'
    ]::text[],
    ARRAY[
      'Dobrar os joelhos demais mudando o foco para o sóleo',
      'Não travar o mecanismo de segurança da máquina corretamente',
      'Amplitude parcial — o diferencial é a amplitude completa com pré-estiramento',
      'Velocidade de mola anulando tensão excêntrica'
    ]::text[],
    'free', true
  ),

  -- 59
  (
    'Tibial raise (dorsiflexão com placa)', 'tibial-raise-dorsiflexao',
    'panturrilha', 'anilha',
    ARRAY['tibial anterior']::text[],
    ARRAY['gastrocnêmio', 'sóleo']::text[],
    'isolado', 'pull', 'push',
    'intermediario', false, 'sagital',
    3, '15-20', 45,
    ARRAY['resistencia', 'forca']::text[],
    ARRAY['tibial raise', 'dorsiflexao anilha', 'tibialis raise', 'shin raise', 'tibial anterior']::text[],
    ARRAY[
      'Sente na borda de um banco com calcanhares no chão e pés livres',
      'Coloque uma anilha leve (5-10kg) sobre o pé (no antepé/metatarso)',
      'Eleve a ponta do pé o máximo possível (dorsiflexão) contraindo o tibial anterior',
      'Baixe controlado até o chão',
      'Treinar o tibial anterior previne "canela de faca" e melhora equilíbrio plantar/dorsal'
    ]::text[],
    ARRAY[
      'Usar anilha pesada demais antes de dominar o movimento',
      'Mover o joelho durante o exercício — apenas o tornozelo deve se mover',
      'Não ir até a dorsiflexão máxima',
      'Ignorar este músculo — desequilíbrio tibial/gastrocnêmio aumenta risco de shinplints'
    ]::text[],
    'pro', true
  ),

  -- 60
  (
    'Panturrilha isométrica na parede', 'panturrilha-isometrica-parede',
    'panturrilha', 'peso corporal',
    ARRAY['gastrocnêmio', 'sóleo']::text[],
    ARRAY['tibial anterior']::text[],
    'isolado', 'static', 'push',
    'iniciante', false, 'sagital',
    4, '30s', 30,
    ARRAY['isometrico', 'resistencia']::text[],
    ARRAY['calf isometric hold', 'panturrilha estatica', 'isometrico panturrilha parede']::text[],
    ARRAY[
      'Fique na ponta dos pés com as mãos levemente apoiadas na parede pra equilíbrio',
      'Suba o máximo possível na ponta dos pés e mantenha a posição',
      'Para progredir: faça unilateral ou eleve o antepé em degrau pra mais amplitude',
      'Mantenha a contração durante todo o tempo determinado sem deixar os calcanhares descer',
      'Respire normalmente durante o hold'
    ]::text[],
    ARRAY[
      'Segurar na parede com força anulando o desafio de equilíbrio',
      'Permitir que os calcanhares desçam parcialmente durante o hold',
      'Não progredir — o isométrico precisa de overload progressivo (tempo ou posição)',
      'Fazer imediatamente após séries de volume de panturrilha quando já exausta'
    ]::text[],
    'free', true
  )

ON CONFLICT DO NOTHING;
