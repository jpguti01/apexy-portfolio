-- Bulk expansion: peito + costas + ombro (+73 rows)
-- peito: +25 (total ~33)  costas: +30 (total ~41)  ombro: +18 (total ~28)
-- Tier distribution target: ~60% free / ~30% pro / ~10% master
-- Idempotente via ON CONFLICT DO NOTHING

INSERT INTO public.exercise_library (
  name, slug, muscle_group, equipment, primary_muscles, secondary_muscles,
  mechanic, force_type, movement_pattern,
  difficulty, unilateral, plane_of_motion,
  default_sets, default_reps, default_rest_seconds,
  tags, search_aliases, execution_steps, common_mistakes,
  required_tier, is_public
) VALUES

-- ============================================================
-- PEITO (+25)
-- ============================================================

  (
    'Supino reto pegada fechada com barra', 'supino-reto-pegada-fechada-barra',
    'peito', 'barra',
    ARRAY['peitoral maior','tríceps']::text[],
    ARRAY['deltóide anterior']::text[],
    'composto', 'push', 'push',
    'intermediario', false, 'sagital',
    4, '8-12', 90,
    ARRAY['forca','hipertrofia']::text[],
    ARRAY['close-grip bench press','supino fechado','narrow grip bench']::text[],
    ARRAY['Deite no banco reto e posicione as mãos na largura dos ombros ou levemente mais fechado','Desça a barra de forma controlada até o esterno inferior, cotovelos próximos ao tronco','No ponto mais baixo, sinta o alongamento do peitoral sem soltar a barra no peito','Empurre verticalmente até quase travar os cotovelos, sem deixar os ombros subirem da palca']::text[],
    ARRAY['Cotovelos abertos em 90° sobrecarrega o ombro — mantenha a cerca de 45-60° do tronco','Pegada muito abaixo da largura dos ombros força excessivamente o punho','Bouncing da barra no peito tira tensão do músculo e coloca na articulação','Não travar a escápula na palca antes de iniciar o movimento']::text[],
    'free', true
  ),

  (
    'Supino declinado com halteres', 'supino-declinado-halteres',
    'peito', 'halteres',
    ARRAY['peitoral maior']::text[],
    ARRAY['tríceps','deltóide anterior']::text[],
    'composto', 'push', 'push',
    'intermediario', false, 'sagital',
    4, '10-15', 90,
    ARRAY['hipertrofia']::text[],
    ARRAY['decline dumbbell press','supino declinado halter']::text[],
    ARRAY['Ajuste o banco em declive de 30-45° e sente-se segurando os halteres sobre as coxas','Deite e posicione os halteres na altura do peitoral inferior, cotovelos levemente abaixo do nível do banco','Empurre os halteres para cima e levemente para dentro, aproximando-os no topo sem bater','Desça de forma controlada abrindo os cotovelos até sentir o alongamento do peitoral inferior']::text[],
    ARRAY['Deixar os halteres caírem muito para o lado aumenta risco de lesão no ombro','Não prender a respiração — expire na subida, inspire na descida','Deixar os quadris levantarem do banco perde o ângulo de declive correto']::text[],
    'pro', true
  ),

  (
    'Supino inclinado na máquina', 'supino-inclinado-maquina',
    'peito', 'máquina',
    ARRAY['peitoral maior']::text[],
    ARRAY['deltóide anterior','tríceps']::text[],
    'composto', 'push', 'push',
    'iniciante', false, 'sagital',
    3, '12-15', 75,
    ARRAY['hipertrofia','resistencia']::text[],
    ARRAY['incline chest press machine','supino inclinado maquina']::text[],
    ARRAY['Ajuste o assento para que as alças fiquem na altura do peitoral superior','Sente-se com a coluna apoiada e os pés no chão','Empurre as alças para frente até quase travar os cotovelos, sem protrair os ombros','Volte lentamente ao ponto de maior alongamento sem soltar a tensão']::text[],
    ARRAY['Assento muito alto faz o movimento virar um desenvolvimento de ombro','Curvar a coluna para aumentar a carga tira ênfase do peitoral','Fazer o movimento rápido demais com carga alta aumenta risco articular']::text[],
    'free', true
  ),

  (
    'Supino reto na máquina', 'supino-reto-maquina',
    'peito', 'máquina',
    ARRAY['peitoral maior']::text[],
    ARRAY['tríceps','deltóide anterior']::text[],
    'composto', 'push', 'push',
    'iniciante', false, 'sagital',
    3, '12-15', 75,
    ARRAY['hipertrofia','resistencia']::text[],
    ARRAY['chest press machine','supino maquina convergente']::text[],
    ARRAY['Regule o assento de forma que as alças fiquem na linha do meio do peitoral','Apoie totalmente as costas no encosto e plante os pés no chão ou na plataforma da máquina','Empurre as alças para frente de forma explosiva controlada, sem projetar o pescoço','Volte de forma lenta mantendo tensão constante no peitoral']::text[],
    ARRAY['Protrair os ombros no final do movimento retira tensão do peitoral','Banco muito baixo muda o ângulo e sobrecarrega o ombro','Usar pegada muito aberta diminui amplitude de movimento']::text[],
    'free', true
  ),

  (
    'Crucifixo inclinado com halteres', 'crucifixo-inclinado-halteres',
    'peito', 'halteres',
    ARRAY['peitoral maior']::text[],
    ARRAY['deltóide anterior','coracobrachial']::text[],
    'isolado', 'push', 'push',
    'intermediario', false, 'transversal',
    3, '12-15', 75,
    ARRAY['hipertrofia']::text[],
    ARRAY['incline dumbbell fly','crucifixo inclinado halter']::text[],
    ARRAY['Ajuste o banco entre 30-45° de inclinação e deite com os halteres posicionados acima do peitoral superior','Abra os braços controladamente formando um arco, mantendo leve flexão dos cotovelos durante todo o movimento','Desça até sentir o alongamento no peitoral superior, sem deixar os cotovelos caírem abaixo da linha do banco','Feche os braços contraindo o peitoral, sem bater os halteres no topo']::text[],
    ARRAY['Cotovelos completamente estendidos sobrecarregam o ligamento do cotovelo','Descer demais abre excessivamente o ombro e aumenta risco de lesão superior do labrum','Usar carga muito alta em crucifixo compromete a amplitude de movimento']::text[],
    'pro', true
  ),

  (
    'Crossover alto na polia', 'crossover-alto-polia',
    'peito', 'polia',
    ARRAY['peitoral maior']::text[],
    ARRAY['coracobrachial']::text[],
    'isolado', 'push', 'push',
    'intermediario', false, 'transversal',
    3, '12-15', 60,
    ARRAY['hipertrofia']::text[],
    ARRAY['high cable crossover','crossover polia alta','cable fly high']::text[],
    ARRAY['Posicione as polias na altura máxima e segure as alças com a palma para baixo','Dê um passo à frente para criar tensão, com leve inclinação do tronco para frente','Traga as mãos para baixo e para o centro, cruzando levemente uma na frente da outra','Volte lentamente abrindo os braços até sentir o alongamento sem deixar a tensão sumir']::text[],
    ARRAY['Balançar o tronco para ganhar impulso retira tensão do peitoral','Cruzar muito as mãos muda o ângulo e diminui a eficácia sobre o peitoral inferior','Cotovelos completamente esticados aumentam risco de lesão na articulação']::text[],
    'free', true
  ),

  (
    'Crossover baixo na polia', 'crossover-baixo-polia',
    'peito', 'polia',
    ARRAY['peitoral maior']::text[],
    ARRAY['deltóide anterior']::text[],
    'isolado', 'push', 'push',
    'intermediario', false, 'transversal',
    3, '12-15', 60,
    ARRAY['hipertrofia']::text[],
    ARRAY['low cable crossover','cable chest fly low','crossover polia baixa']::text[],
    ARRAY['Posicione as polias na posição mais baixa e segure as alças com a palma para cima ou neutra','Incline levemente o tronco à frente, mantendo a lombar neutra','Traga as mãos para cima e para o centro cruzando levemente, como se abraçasse alguém','Retorne de forma controlada até sentir o peitoral superior totalmente alongado']::text[],
    ARRAY['Elevar muito os cotovelos transforma o exercício em uma elevação frontal','Puxar com os bíceps em vez de contrair o peitoral é erro muito comum','Não controlar o excêntrico elimina metade do estímulo de crescimento']::text[],
    'free', true
  ),

  (
    'Flexão de braço clássica', 'flexao-de-braco-classica',
    'peito', 'peso corporal',
    ARRAY['peitoral maior']::text[],
    ARRAY['tríceps','deltóide anterior','core']::text[],
    'composto', 'push', 'push',
    'iniciante', false, 'sagital',
    3, '15-20', 60,
    ARRAY['forca','resistencia','calistenia','fundamental']::text[],
    ARRAY['push-up','flexao de peito','pushup','flexao classica']::text[],
    ARRAY['Posicione as mãos levemente mais largas que os ombros com os dedos apontando para frente','Mantenha o corpo em linha reta da cabeça aos calcanhares, ativando o core e glúteos','Desça controladamente até o peito quase tocar o chão, cotovelos a cerca de 45° do tronco','Empurre o chão para longe de você, voltando à posição inicial sem deixar os quadris subirem ou caírem']::text[],
    ARRAY['Deixar os quadris elevados ou afundados quebra a linha do corpo e sobrecarrega a lombar','Cotovelos abrindo mais de 90° sobrecarrega o ombro anterior','Não completar a amplitude reduz o estímulo e cria desequilíbrios posturais']::text[],
    'free', true
  ),

  (
    'Flexão de braço fechada', 'flexao-de-braco-fechada',
    'peito', 'peso corporal',
    ARRAY['tríceps','peitoral maior']::text[],
    ARRAY['deltóide anterior']::text[],
    'composto', 'push', 'push',
    'intermediario', false, 'sagital',
    3, '12-15', 60,
    ARRAY['forca','hipertrofia','calistenia']::text[],
    ARRAY['diamond push-up','flexao diamante','close-grip push-up','flexao fechada']::text[],
    ARRAY['Posicione as mãos formando um losango com os polegares e indicadores tocando-se sob o esterno','Mantenha o corpo reto e os cotovelos encostados ao tronco durante toda a descida','Desça até o peito quase tocar as mãos, sentindo a contração no tríceps','Empurre de volta subindo de forma controlada sem deixar os cotovelos abrirem']::text[],
    ARRAY['Deixar os cotovelos abrirem elimina a ênfase no tríceps','Posicionar as mãos muito abaixo do esterno ou no abdômen força excessivamente o punho','Descida muito rápida não gera o estímulo excêntrico que caracteriza o exercício']::text[],
    'free', true
  ),

  (
    'Flexão de braço com pés elevados', 'flexao-de-braco-pes-elevados',
    'peito', 'peso corporal',
    ARRAY['peitoral maior']::text[],
    ARRAY['deltóide anterior','tríceps']::text[],
    'composto', 'push', 'push',
    'intermediario', false, 'sagital',
    3, '10-15', 75,
    ARRAY['hipertrofia','calistenia']::text[],
    ARRAY['decline push-up','flexao com pes elevados','push-up pes no banco']::text[],
    ARRAY['Coloque os pés em uma superfície elevada (banco, caixa, degrau) e posicione as mãos no chão','Quanto mais elevados os pés, maior a ênfase no peitoral superior','Desça controladamente mantendo o corpo alinhado e os cotovelos a 45° do tronco','Empurre o chão até os braços ficarem quase estendidos, contraindo o peitoral']::text[],
    ARRAY['Elevar os pés acima de 60cm sem ter base de força suficiente sobrecarrega os ombros','Deixar a lombar afundar cria tensão lombar desnecessária','Fazer o movimento rápido demais elimina o controle excêntrico']::text[],
    'free', true
  ),

  (
    'Supino com halteres pegada neutra', 'supino-halteres-pegada-neutra',
    'peito', 'halteres',
    ARRAY['peitoral maior']::text[],
    ARRAY['tríceps','deltóide anterior']::text[],
    'composto', 'push', 'push',
    'intermediario', false, 'sagital',
    4, '10-12', 90,
    ARRAY['hipertrofia']::text[],
    ARRAY['neutral grip dumbbell press','supino pegada neutra halter','hammer press']::text[],
    ARRAY['Deite no banco reto segurando os halteres com as palmas voltadas uma para a outra','Posicione os halteres na altura do peitoral com os cotovelos a cerca de 60° do tronco','Empurre os halteres para cima de forma controlada, mantendo a pegada neutra durante todo o movimento','Desça até sentir o alongamento no peitoral, com os halteres na linha do esterno']::text[],
    ARRAY['Rotacionar os punhos para pronado durante o movimento remove a vantagem da pegada neutra para o ombro','Deixar os cotovelos caírem muito para o lado sobrecarrega o ombro','Aproximar demais os halteres no topo cria risco de baterem e perder o controle']::text[],
    'pro', true
  ),

  (
    'Pullover com halter', 'pullover-com-halter',
    'peito', 'halteres',
    ARRAY['peitoral maior']::text[],
    ARRAY['latíssimo','tríceps','romboides']::text[],
    'isolado', 'push', 'pull',
    'intermediario', false, 'sagital',
    3, '12-15', 75,
    ARRAY['hipertrofia']::text[],
    ARRAY['dumbbell pullover','pullover chest','chest pullover halter']::text[],
    ARRAY['Deite transversalmente sobre o banco com apenas as escápulas apoiadas, quadris levemente abaixo do nível do banco','Segure um halter com as duas mãos por baixo da anilha superior, com leve flexão dos cotovelos','Leve o halter para trás da cabeça em arco, inalando e expandindo o tórax ao máximo','Traga de volta para cima do peito em arco controlado, expirando e contraindo o peitoral']::text[],
    ARRAY['Cotovelos completamente estendidos durante o movimento força o ligamento do cotovelo','Não apoiar corretamente as escápulas no banco causa instabilidade e risco de queda','Usar carga excessiva limita a amplitude que é o ponto principal do exercício']::text[],
    'pro', true
  ),

  (
    'Supino no Smith inclinado', 'supino-smith-inclinado',
    'peito', 'smith',
    ARRAY['peitoral maior']::text[],
    ARRAY['deltóide anterior','tríceps']::text[],
    'composto', 'push', 'push',
    'intermediario', false, 'sagital',
    4, '8-12', 90,
    ARRAY['forca','hipertrofia']::text[],
    ARRAY['incline smith machine press','smith press inclinado']::text[],
    ARRAY['Configure o banco em 30-45° de inclinação e posicione-o de forma que a barra fique sobre o peitoral superior ao descer','Segure a barra levemente mais larga que a largura dos ombros e destrave girando os pulsos','Desça controladamente até a barra tocar a linha da clavícula, mantendo as escápulas retraídas','Empurre de volta até quase travar os cotovelos e trave a barra no topo de cada série']::text[],
    ARRAY['Não posicionar o banco corretamente faz a barra tocar pontos errados do corpo','O Smith guia o movimento em linha reta — ajuste o banco para compensar a trajetória natural de arco','Descer rápido sem controle aumenta risco para o ombro anterior']::text[],
    'master', true
  ),

  (
    'Supino no Smith reto', 'supino-smith-reto',
    'peito', 'smith',
    ARRAY['peitoral maior']::text[],
    ARRAY['tríceps','deltóide anterior']::text[],
    'composto', 'push', 'push',
    'iniciante', false, 'sagital',
    4, '10-12', 90,
    ARRAY['forca','hipertrofia']::text[],
    ARRAY['flat smith machine press','smith bench press']::text[],
    ARRAY['Posicione o banco reto sob a barra do Smith de forma que a barra fique sobre o meio do peitoral','Segure com pegada levemente mais larga que os ombros e destrave a barra girando os pulsos','Desça em linha reta até a barra tocar o esterno, mantendo as escápulas deprimidas e retraídas','Empurre de volta até quase a extensão total, sem hiperestender os cotovelos']::text[],
    ARRAY['O movimento reto do Smith não replica a curva natural do supino livre — compensar inclinando levemente para trás','Colocar os pés no banco perde o enraizamento e instabiliza o movimento','Não travar a escápula no banco deixa o ombro em posição vulnerável']::text[],
    'pro', true
  ),

  (
    'Mergulho no paralelo com foco no peito', 'mergulho-paralelo-foco-peito',
    'peito', 'peso corporal',
    ARRAY['peitoral maior']::text[],
    ARRAY['tríceps','deltóide anterior']::text[],
    'composto', 'push', 'push',
    'intermediario', false, 'sagital',
    4, '8-12', 90,
    ARRAY['forca','hipertrofia','calistenia','fundamental']::text[],
    ARRAY['chest dip','paralelas peito','dip peitoral','dips']::text[],
    ARRAY['Segure as barras paralelas e eleve o corpo mantendo os braços estendidos','Incline o tronco 30-45° para frente e deixe os cotovelos se abrirem levemente para os lados ao descer','Desça até os cotovelos ficarem entre 90° e paralelos ao chão para maximizar o trabalho do peitoral','Empurre de volta à posição inicial sem hiperestender os cotovelos no topo']::text[],
    ARRAY['Tronco muito ereto transforma o exercício em extensão de tríceps','Cotovelos abertos demais sobrecarrega o manguito rotador','Descida abaixo de 90° no cotovelo sem ter mobilidade adequada causa impacto no ombro']::text[],
    'free', true
  ),

  (
    'Voador com halteres no banco reto', 'voador-halteres-banco-reto',
    'peito', 'halteres',
    ARRAY['peitoral maior']::text[],
    ARRAY['coracobrachial','deltóide anterior']::text[],
    'isolado', 'push', 'push',
    'intermediario', false, 'transversal',
    3, '12-15', 75,
    ARRAY['hipertrofia']::text[],
    ARRAY['flat dumbbell fly','crucifixo reto halter','chest fly']::text[],
    ARRAY['Deite no banco reto com os halteres diretamente acima do peitoral e palmas voltadas uma para a outra','Abra os braços em arco como se você abraçasse uma árvore grande, mantendo leve flexão dos cotovelos','Desça até os halteres ficarem na altura do banco ou levemente abaixo, sem forçar o alongamento','Feche os braços de volta ao ponto de partida contraindo o peitoral, sem tocar os halteres no topo']::text[],
    ARRAY['Usar carga muito pesada em crucifixo compromete a técnica e aumenta risco para o ombro','Cotovelos completamente estendidos coloca estresse excessivo no ligamento do cotovelo','Deixar os halteres descer abaixo do banco sem controle pode causar lesão no labrum']::text[],
    'free', true
  ),

  (
    'Supino declinado na máquina', 'supino-declinado-maquina',
    'peito', 'máquina',
    ARRAY['peitoral maior']::text[],
    ARRAY['tríceps','deltóide anterior']::text[],
    'composto', 'push', 'push',
    'iniciante', false, 'sagital',
    3, '12-15', 75,
    ARRAY['hipertrofia','resistencia']::text[],
    ARRAY['decline chest press machine','supino declinado maquina']::text[],
    ARRAY['Ajuste o assento para que as alças fiquem alinhadas ao peitoral inferior','Apoie as costas no encosto e os pés na plataforma, mantendo o core ativo','Empurre as alças para frente até quase travar os cotovelos, com leve convergência','Volte lentamente sentindo o peitoral inferior alongar']::text[],
    ARRAY['Assento muito alto redireciona o trabalho para o peitoral médio','Empurrar muito rápido perde a tensão constante característica da máquina','Manter os ombros protraídos é o erro mais comum — retrair as escápulas antes de cada série']::text[],
    'free', true
  ),

  (
    'Crossover com banda elástica', 'crossover-banda-elastica',
    'peito', 'banda',
    ARRAY['peitoral maior']::text[],
    ARRAY['coracobrachial','deltóide anterior']::text[],
    'isolado', 'push', 'push',
    'iniciante', false, 'transversal',
    3, '15-20', 45,
    ARRAY['hipertrofia','resistencia']::text[],
    ARRAY['resistance band crossover','crossover elastico','banda elastica peito']::text[],
    ARRAY['Prenda a banda em uma estrutura acima da cabeça dos dois lados','Posicione-se no centro e segure os fins da banda com cada mão, levemente à frente do corpo','Puxe as mãos para baixo e para o centro cruzando levemente, como no crossover de polia','Retorne controladamente resistindo à tensão da banda no excêntrico']::text[],
    ARRAY['Usar uma banda com tensão muito alta limita a amplitude de movimento','Não ancorar a banda em altura correta muda o ângulo do exercício','Fazer muito rápido elimina o benefício da tensão crescente da banda']::text[],
    'free', true
  ),

  (
    'Supino unilateral com halter', 'supino-unilateral-halter',
    'peito', 'halteres',
    ARRAY['peitoral maior']::text[],
    ARRAY['tríceps','core','deltóide anterior']::text[],
    'composto', 'push', 'push',
    'avancado', true, 'sagital',
    4, '10-12', 90,
    ARRAY['forca','hipertrofia']::text[],
    ARRAY['single arm dumbbell press','supino um braco','one arm chest press']::text[],
    ARRAY['Deite no banco reto com apenas um halter, o outro braço apoiado no banco ou segurando a lateral','Mantenha o core contraído e evite que o tronco rotacione para o lado do halter','Empurre o halter verticalmente até quase travar o cotovelo, mantendo a escápula no banco','Desça controladamente sentindo o peitoral do lado trabalhado — o desequilíbrio exige maior ativação do core']::text[],
    ARRAY['Permitir que o tronco gire para compensar a assimetria elimina o benefício unilateral','Usar carga muito pesada compromete o controle e a simetria do movimento','Não manter a escápula retraída e deprimida cria impacto no ombro']::text[],
    'pro', true
  ),

  (
    'Supino com correntes', 'supino-com-correntes',
    'peito', 'barra',
    ARRAY['peitoral maior']::text[],
    ARRAY['tríceps','deltóide anterior']::text[],
    'composto', 'push', 'push',
    'avancado', false, 'sagital',
    4, '5-8', 180,
    ARRAY['forca','potencia']::text[],
    ARRAY['chain bench press','supino correntes','accommodating resistance bench']::text[],
    ARRAY['Ancore correntes nos dois lados da barra de forma que parte delas fique no chão na posição mais baixa','Realize o supino com a técnica padrão — as correntes adicionam resistência progressiva conforme você empurra','Na posição mais alta as correntes estão totalmente suspensas, maximizando a carga no lockout','Foco no controle na descida — correntes aumentam a velocidade da barra']::text[],
    ARRAY['Correntes mal ancoradas podem escorregar e criar desequilíbrio perigoso','Não ter base sólida de supino antes de usar correntes é erro fundamental','Deixar o arco lombar excessivo perde transferência de força da cadeia posterior']::text[],
    'master', true
  ),

  (
    'Landmine press para peito', 'landmine-press-peito',
    'peito', 'landmine',
    ARRAY['peitoral maior','deltóide anterior']::text[],
    ARRAY['tríceps','core']::text[],
    'composto', 'push', 'push',
    'avancado', true, 'sagital',
    4, '10-12', 90,
    ARRAY['forca','hipertrofia']::text[],
    ARRAY['landmine chest press','landmine unilateral press','t-bar press peito']::text[],
    ARRAY['Encaixe uma extremidade da barra no suporte de landmine e segure a outra extremidade com uma mão na altura do ombro','Fique em pé ou de joelhos com os pés afastados na largura dos ombros para estabilidade','Empurre a barra para frente e levemente para cima seguindo o arco natural da barra','Retorne controladamente ao ombro resistindo ao arco de volta']::text[],
    ARRAY['Deixar o cotovelo sair muito do lado perde o ângulo de ativação do peitoral','Não fixar o suporte de landmine corretamente antes de cada uso é perigoso','Usar o braço contralateral para empurrar na coxa elimina o desafio de estabilidade']::text[],
    'master', true
  ),

  (
    'Supino inclinado pegada aberta', 'supino-inclinado-pegada-aberta',
    'peito', 'barra',
    ARRAY['peitoral maior']::text[],
    ARRAY['deltóide anterior','tríceps']::text[],
    'composto', 'push', 'push',
    'intermediario', false, 'sagital',
    4, '8-12', 90,
    ARRAY['forca','hipertrofia']::text[],
    ARRAY['wide grip incline bench press','supino inclinado pegada larga']::text[],
    ARRAY['Configure o banco em 30-45° e posicione as mãos cerca de 5-10 cm mais largas que a pegada padrão','O ponto de toque da barra é a linha da clavícula, não o meio do peitoral','Desça controladamente mantendo os cotovelos em linha com os pulsos','Empurre de volta até quase travar, sentindo a contração máxima no peitoral superior']::text[],
    ARRAY['Pegada excessivamente aberta reduz a amplitude de movimento e força o ombro','Deixar a barra tocar muito abaixo descaracteriza o exercício inclinado','Ombros protraídos é erro clássico de iniciantes — retrair as escápulas antes de iniciar']::text[],
    'pro', true
  ),

  (
    'Voador unilateral no peck deck', 'voador-unilateral-peck-deck',
    'peito', 'máquina',
    ARRAY['peitoral maior']::text[],
    ARRAY['coracobrachial']::text[],
    'isolado', 'push', 'push',
    'intermediario', true, 'transversal',
    3, '12-15', 60,
    ARRAY['hipertrofia']::text[],
    ARRAY['single arm pec deck','voador unilateral maquina','pec deck one arm']::text[],
    ARRAY['Ajuste o assento da máquina peck deck e use apenas uma das alças de cada vez','Sente-se com o antebraço posicionado no apoio acolchoado e a mão na alça','Traga o braço para o centro de forma controlada, contraindo o peitoral do lado trabalhado','Retorne lentamente até sentir o peitoral completamente alongado — o trabalho unilateral aumenta amplitude']::text[],
    ARRAY['Deixar o cotovelo subir acima do ombro muda o ângulo e sobrecarrega o ombro anterior','Rotar o tronco para o lado oposto perde a isolação do peitoral','Usar carga muito alta unilateralmente causa descompensação postural']::text[],
    'pro', true
  ),

  (
    'Supino declinado pegada fechada com barra', 'supino-declinado-pegada-fechada-barra',
    'peito', 'barra',
    ARRAY['peitoral maior','tríceps']::text[],
    ARRAY['deltóide anterior']::text[],
    'composto', 'push', 'push',
    'avancado', false, 'sagital',
    4, '8-10', 120,
    ARRAY['forca','hipertrofia']::text[],
    ARRAY['decline close grip bench','supino declinado fechado','decline narrow grip bench']::text[],
    ARRAY['Posicione o banco em declive e prenda os pés no apoio para segurança','Segure a barra com pegada na largura dos ombros ou levemente mais fechada','Desça a barra até o peitoral inferior mantendo os cotovelos próximos ao tronco','Empurre com foco em extensão do cotovelo — combina peitoral inferior com tríceps']::text[],
    ARRAY['Não prender os pés no apoio do banco declinado é perigoso','Cotovelos muito abertos diminui a ênfase no tríceps que é o diferencial do exercício','Usar amplitude parcial por excesso de carga é o erro mais frequente']::text[],
    'master', true
  ),

-- ============================================================
-- COSTAS (+30)
-- ============================================================

  (
    'Remada curvada com halteres', 'remada-curvada-halteres',
    'costas', 'halteres',
    ARRAY['latíssimo','romboides']::text[],
    ARRAY['bíceps','deltóide posterior','trapézio']::text[],
    'composto', 'pull', 'pull',
    'iniciante', false, 'sagital',
    4, '10-12', 90,
    ARRAY['forca','hipertrofia','fundamental']::text[],
    ARRAY['dumbbell bent over row','remada com halteres','two arm dumbbell row']::text[],
    ARRAY['Posicione-se com os pés na largura dos quadris, joelhos levemente flexionados e incline o tronco a 45-60°','Segure os halteres com os braços estendidos abaixo do tronco, palmas voltadas uma para a outra','Puxe os halteres em direção ao abdômen inferior contraindo as escápulas, cotovelos próximos ao tronco','Desça controladamente alongando completamente o latíssimo antes da próxima repetição']::text[],
    ARRAY['Inclinar o tronco muito para cima transforma em remada alta e perde latíssimo','Levantar com a lombar — a coluna deve permanecer neutra durante toda a série','Puxar com os bíceps em vez de iniciar o movimento com a retração escapular']::text[],
    'free', true
  ),

  (
    'Remada baixa na polia pegada neutra', 'remada-baixa-polia-pegada-neutra',
    'costas', 'polia',
    ARRAY['latíssimo','romboides']::text[],
    ARRAY['bíceps','deltóide posterior']::text[],
    'composto', 'pull', 'pull',
    'iniciante', false, 'sagital',
    4, '10-12', 90,
    ARRAY['hipertrofia','fundamental']::text[],
    ARRAY['seated cable row neutral grip','remada sentada neutra','close grip seated row']::text[],
    ARRAY['Sente na máquina de remada e segure a alça triângulo com as palmas voltadas uma para a outra','Inicie com os braços estendidos e leve inclinação do tronco para frente para sentir o latíssimo alongado','Puxe a alça em direção ao abdômen inferior enquanto endireita o tronco e retrai as escápulas','Retorne estendendo os braços e protraindo levemente as escápulas — não arredonde a lombar']::text[],
    ARRAY['Arredondar a lombar para gerar mais alcance sobrecarrega os discos vertebrais','Usar impulsão do tronco para puxar cargas maiores tira o trabalho das costas','Puxar muito alto ativa mais trapézio e menos latíssimo']::text[],
    'free', true
  ),

  (
    'Pull-down pegada pronada larga', 'pull-down-pegada-pronada-larga',
    'costas', 'polia',
    ARRAY['latíssimo']::text[],
    ARRAY['bíceps','romboides','trapézio']::text[],
    'composto', 'pull', 'pull',
    'iniciante', false, 'frontal',
    4, '10-12', 90,
    ARRAY['hipertrofia','fundamental']::text[],
    ARRAY['lat pulldown wide grip','pull-down larga','pulldown pronado']::text[],
    ARRAY['Sente na máquina de pull-down com os joelhos fixos sob o apoio, pegada na barra mais larga que os ombros','Inicie com os braços estendidos acima e leve inclinação do tronco para trás','Puxe a barra em direção ao peitoral superior, iniciando com depressão das escápulas e depois cotovelos','Retorne de forma lenta e controlada até os braços ficarem completamente estendidos']::text[],
    ARRAY['Inclinar demais o tronco para trás transforma em remada em vez de pull-down','Puxar a barra atrás da cabeça aumenta risco de lesão cervical e do manguito rotador','Soltar rápido no excêntrico elimina metade do estímulo de hipertrofia']::text[],
    'free', true
  ),

  (
    'Pull-down pegada supinada', 'pull-down-pegada-supinada',
    'costas', 'polia',
    ARRAY['latíssimo']::text[],
    ARRAY['bíceps','romboides']::text[],
    'composto', 'pull', 'pull',
    'iniciante', false, 'frontal',
    4, '10-12', 90,
    ARRAY['hipertrofia']::text[],
    ARRAY['reverse grip pulldown','underhand lat pulldown','pull-down pegada invertida']::text[],
    ARRAY['Segure a barra do pull-down com pegada supinada na largura dos ombros','Sente com os joelhos fixos sob o apoio e leve inclinação do tronco para trás','Puxe a barra até o queixo ou parte superior do peitoral, cotovelos apontando para o chão','Retorne controladamente até a extensão completa dos braços']::text[],
    ARRAY['Pegada supinada aumenta ativação de bíceps — planejar o treino considerando isso','Inclinar muito o tronco para trás perde a especificidade do pull-down','Deixar os ombros subirem no ponto mais alto elimina a depressão escapular que ativa o latíssimo']::text[],
    'free', true
  ),

  (
    'Pull-down pegada neutra', 'pull-down-pegada-neutra',
    'costas', 'polia',
    ARRAY['latíssimo']::text[],
    ARRAY['bíceps','romboides']::text[],
    'composto', 'pull', 'pull',
    'iniciante', false, 'frontal',
    4, '10-12', 90,
    ARRAY['hipertrofia']::text[],
    ARRAY['neutral grip pulldown','v-bar pulldown','pull-down triangulo']::text[],
    ARRAY['Use a alça triângulo ou alças paralelas e sente com os joelhos fixos','Inicie com os braços estendidos e pegada neutra','Puxe a alça até o queixo ou o peitoral superior, cotovelos próximos ao tronco','Retorne de forma lenta até a extensão total — a pegada neutra é a versão mais amigável ao ombro']::text[],
    ARRAY['Puxar atrás da cabeça cria risco para a cervical','Não fixar os joelhos sob o apoio causa elevação do corpo em vez de puxada da barra','Fazer muito rápido elimina o ponto de contração máxima no peito']::text[],
    'free', true
  ),

  (
    'Barra fixa pegada pronada larga', 'barra-fixa-pegada-pronada-larga',
    'costas', 'peso corporal',
    ARRAY['latíssimo']::text[],
    ARRAY['bíceps','romboides','trapézio']::text[],
    'composto', 'pull', 'pull',
    'intermediario', false, 'frontal',
    4, '6-10', 120,
    ARRAY['forca','hipertrofia','calistenia','fundamental']::text[],
    ARRAY['wide grip pull-up','barra larga','pullup pronado','wide pullup']::text[],
    ARRAY['Segure a barra com pegada pronada mais larga que os ombros','Parta da posição morta com os braços totalmente estendidos, ativando o core','Puxe até o queixo ou o peito ultrapassar a barra, iniciando com a depressão e retração das escápulas','Desça controladamente até a posição morta — não solte o movimento de uma vez']::text[],
    ARRAY['Usar impulso do quadril para hipertrofia elimina a força necessária','Não chegar à posição morta encurta a amplitude e perde o trabalho excêntrico','Fechar o queixo em vez de levar o peito à barra limita o range e reduz ativação do latíssimo']::text[],
    'free', true
  ),

  (
    'Remada unilateral com halteres apoiada no banco', 'remada-unilateral-halteres-apoiada-banco',
    'costas', 'halteres',
    ARRAY['latíssimo','romboides']::text[],
    ARRAY['bíceps','deltóide posterior','trapézio']::text[],
    'composto', 'pull', 'pull',
    'iniciante', true, 'sagital',
    4, '10-12', 90,
    ARRAY['hipertrofia','fundamental']::text[],
    ARRAY['dumbbell one arm row bench','remada apoiada banco','single arm dumbbell row']::text[],
    ARRAY['Apoie o joelho e a mão do mesmo lado no banco, deixando o outro pé no chão para estabilidade','Segure o halter com o braço estendido diretamente abaixo do ombro','Puxe o halter em direção ao quadril puxando o cotovelo para trás e para cima','Desça controladamente até o braço ficar completamente estendido — não rotacione o tronco']::text[],
    ARRAY['Rotar o tronco para ganhar mais amplitude transforma em swing e retira o trabalho da costa','Puxar o cotovelo muito para fora ativa mais deltóide posterior e menos latíssimo','Não estender completamente o braço na descida limita o range e a ativação do latíssimo']::text[],
    'free', true
  ),

  (
    'Remada Pendlay com barra', 'remada-pendlay-barra',
    'costas', 'barra',
    ARRAY['latíssimo','romboides','trapézio']::text[],
    ARRAY['bíceps','deltóide posterior','eretores espinhais']::text[],
    'composto', 'pull', 'pull',
    'intermediario', false, 'sagital',
    5, '5-8', 120,
    ARRAY['forca','hipertrofia']::text[],
    ARRAY['pendlay row','strict barbell row','remada Pendlay']::text[],
    ARRAY['Posicione-se com o tronco paralelo ao chão, joelhos levemente flexionados','A barra deve estar no chão a cada repetição — inicie cada rep do zero','Puxe a barra explosivamente em direção ao umbigo, deixando-a tocar suavemente no abdômen','Baixe a barra de volta ao chão de forma controlada e resete antes da próxima rep']::text[],
    ARRAY['Não retornar a barra ao chão entre repetições não é Pendlay — vira remada curvada comum','Arredondar a lombar com o tronco horizontal aumenta muito o risco de lesão','Puxar com os braços antes de retrair as escápulas é o erro mais comum de coordenação']::text[],
    'pro', true
  ),

  (
    'Remada curvada com barra pegada supinada', 'remada-curvada-barra-pegada-supinada',
    'costas', 'barra',
    ARRAY['latíssimo','romboides']::text[],
    ARRAY['bíceps','trapézio','deltóide posterior']::text[],
    'composto', 'pull', 'pull',
    'intermediario', false, 'sagital',
    4, '8-12', 90,
    ARRAY['forca','hipertrofia']::text[],
    ARRAY['underhand barbell row','supinated bent over row','remada supinada barra']::text[],
    ARRAY['Incline o tronco a 45° com a barra segura em pegada supinada na largura dos ombros','Puxe a barra em direção ao abdômen inferior, cotovelos próximos ao tronco','A pegada supinada permite maior amplitude de movimento e maior ativação do latíssimo inferior','Retorne controladamente estendendo os braços sem perder a posição do tronco']::text[],
    ARRAY['Pegada supinada é menos estável que pronada — use carga levemente menor no começo','Deixar os cotovelos se abrirem muito para o lado reduz a ativação do latíssimo','Curvar a coluna lombar para puxar mais peso é o erro mais perigoso neste exercício']::text[],
    'pro', true
  ),

  (
    'Levantamento terra romeno com halteres', 'levantamento-terra-romeno-halteres',
    'costas', 'halteres',
    ARRAY['eretores espinhais','latíssimo']::text[],
    ARRAY['romboides','trapézio']::text[],
    'composto', 'pull', 'hinge',
    'iniciante', false, 'sagital',
    4, '10-12', 90,
    ARRAY['forca','hipertrofia','fundamental']::text[],
    ARRAY['Romanian deadlift dumbbells','RDL halteres','stiff leg deadlift dumbbells']::text[],
    ARRAY['Fique em pé com os pés na largura dos quadris segurando os halteres na frente das coxas','Incline o tronco para frente empurrando os quadris para trás, mantendo a coluna neutra','Desça os halteres acompanhando a linha das pernas até sentir o alongamento máximo dos isquiotibiais','Empurre os quadris de volta à posição neutra contraindo os glúteos ao final do movimento']::text[],
    ARRAY['Arredondar a lombar ao descer é o erro mais perigoso neste exercício','Flexionar muito os joelhos transforma o RDL em levantamento terra convencional — mantenha joelhos quase estendidos','Deixar os halteres se afastarem do corpo aumenta o braço de alavanca e sobrecarrega a lombar']::text[],
    'free', true
  ),

  (
    'Remada cavalinho com halteres', 'remada-cavalinho-halteres',
    'costas', 'halteres',
    ARRAY['latíssimo','romboides','trapézio']::text[],
    ARRAY['bíceps','deltóide posterior','eretores espinhais']::text[],
    'composto', 'pull', 'pull',
    'intermediario', false, 'sagital',
    4, '10-12', 90,
    ARRAY['hipertrofia']::text[],
    ARRAY['dumbbell T-bar row','chest supported row dumbbells','remada apoiada halteres']::text[],
    ARRAY['Ajuste o banco a 45° para apoio do peito ou use um banco inclinado','Apoie o peito no encosto do banco e deixe os braços pendurados com os halteres','Puxe os halteres para os lados do peito retraindo e deprimindo as escápulas','Desça controladamente até a extensão total — o apoio elimina a compensação lombar']::text[],
    ARRAY['Não apoiar o peito completamente no banco permite que o tronco se levante durante a puxada','Puxar os halteres muito alto ativa mais trapézio que latíssimo','Usar carga excessiva sem o apoio do banco correto causa lesão lombar']::text[],
    'pro', true
  ),

  (
    'Pull-down unilateral na polia', 'pull-down-unilateral-polia',
    'costas', 'polia',
    ARRAY['latíssimo']::text[],
    ARRAY['romboides','bíceps']::text[],
    'isolado', 'pull', 'pull',
    'intermediario', true, 'frontal',
    3, '12-15', 75,
    ARRAY['hipertrofia']::text[],
    ARRAY['single arm pulldown','lat pulldown one arm','pull-down um braco']::text[],
    ARRAY['Use a alça de mão única na polia alta e sente ou fique de joelhos','Estenda o braço completamente acima, permitindo que a escápula suba e o latíssimo alargue','Puxe a alça em direção ao ombro do mesmo lado, descendo o cotovelo próximo ao corpo','Retorne lentamente até a extensão completa — o trabalho unilateral permite maior amplitude']::text[],
    ARRAY['Rotacionar o tronco para o lado contrário elimina a ativação isolada do latíssimo','Não chegar à extensão completa no topo reduz o range e o alongamento do latíssimo','Puxar com o bíceps em vez de iniciar com a escápula é o erro de coordenação mais comum']::text[],
    'pro', true
  ),

  (
    'Remada na máquina chest supported', 'remada-maquina-chest-supported',
    'costas', 'máquina',
    ARRAY['latíssimo','romboides']::text[],
    ARRAY['bíceps','deltóide posterior','trapézio']::text[],
    'composto', 'pull', 'pull',
    'iniciante', false, 'sagital',
    4, '12-15', 75,
    ARRAY['hipertrofia','resistencia']::text[],
    ARRAY['chest supported row machine','remada apoiada maquina','machine row']::text[],
    ARRAY['Ajuste o assento e o apoio para o peito de forma que os braços fiquem paralelos ao chão quando estendidos','Apoie o peito completamente no suporte e segure as alças com a pegada desejada','Puxe as alças em direção ao abdômen superior retraindo fortemente as escápulas','Retorne de forma lenta e controlada até os braços ficarem estendidos']::text[],
    ARRAY['Não apoiar o peito completamente no suporte permite oscilação e perde a vantagem da máquina','Usar pegada muito larga muda o padrão e ativa mais deltóide posterior','Fazer muito rápido perde o componente excêntrico que é a maior vantagem da máquina']::text[],
    'free', true
  ),

  (
    'Remada australiana (inverted row)', 'remada-australiana-inverted-row',
    'costas', 'peso corporal',
    ARRAY['latíssimo','romboides']::text[],
    ARRAY['bíceps','deltóide posterior','trapézio']::text[],
    'composto', 'pull', 'pull',
    'iniciante', false, 'sagital',
    3, '12-15', 75,
    ARRAY['hipertrofia','calistenia','resistencia','fundamental']::text[],
    ARRAY['inverted row','australian pull-up','remada invertida barra','bodyweight row']::text[],
    ARRAY['Posicione uma barra em altura de quadril a peito em um rack ou Smith','Deite abaixo da barra e segure-a com pegada pronada levemente mais larga que os ombros','Mantenha o corpo reto como uma prancha e puxe o peito até a barra','Desça controladamente voltando à posição inicial com os braços estendidos']::text[],
    ARRAY['Deixar os quadris caírem ao puxar perde a posição de prancha e sobrecarrega a lombar','Quanto mais vertical o corpo maior a facilidade — progrida abaixando a barra','Fechar o queixo em vez de tocar o peito na barra limita a retração escapular']::text[],
    'free', true
  ),

  (
    'Remada alta com halteres', 'remada-alta-halteres',
    'costas', 'halteres',
    ARRAY['trapézio','deltóide medial']::text[],
    ARRAY['romboides','bíceps']::text[],
    'composto', 'pull', 'pull',
    'iniciante', false, 'frontal',
    3, '12-15', 75,
    ARRAY['hipertrofia']::text[],
    ARRAY['dumbbell upright row','remada alta halter','upright row dumbbells']::text[],
    ARRAY['Fique em pé segurando os halteres na frente das coxas com pegada pronada, mãos na largura dos ombros','Puxe os halteres verticalmente para cima mantendo-os próximos ao corpo','Os cotovelos devem subir acima das mãos e chegar na altura dos ombros','Desça controladamente até a posição inicial']::text[],
    ARRAY['Puxar os halteres muito perto do corpo cria impacto no acrômio','Cotovelos abaixo das mãos perde a ativação do trapézio','Halteres permitem posição das mãos mais natural — preferir à barra reta para saúde do ombro']::text[],
    'free', true
  ),

  (
    'Levantamento terra romeno convencional', 'levantamento-terra-romeno-convencional',
    'costas', 'barra',
    ARRAY['eretores espinhais','latíssimo']::text[],
    ARRAY['glúteo máximo','isquiotibiais','trapézio']::text[],
    'composto', 'pull', 'hinge',
    'intermediario', false, 'sagital',
    4, '8-10', 120,
    ARRAY['forca','hipertrofia','fundamental']::text[],
    ARRAY['Romanian deadlift barbell','RDL barra','stiff leg deadlift']::text[],
    ARRAY['Segure a barra com pegada pronada ou mista na largura dos quadris, pés afastados na largura dos ombros','Empurre os quadris para trás enquanto inclina o tronco para frente, deixando a barra deslizar pelas pernas','Desça até sentir o máximo de alongamento nos isquiotibiais, geralmente até a metade da tíbia','Empurre os quadris de volta à posição vertical contraindo os glúteos no topo']::text[],
    ARRAY['Arredondar a lombar ao descer é perigoso — reduzir carga ou amplitude se não conseguir manter coluna neutra','Joelhos completamente estendidos bloqueados aumenta risco para os ligamentos do joelho','Afastar a barra das pernas aumenta o braço de alavanca e sobrecarrega a lombar']::text[],
    'free', true
  ),

  (
    'Encolhimento com trapézio na polia', 'encolhimento-trapezio-polia',
    'costas', 'polia',
    ARRAY['trapézio']::text[],
    ARRAY['romboides','eretores espinhais']::text[],
    'isolado', 'pull', 'pull',
    'iniciante', false, 'frontal',
    4, '12-15', 60,
    ARRAY['hipertrofia','resistencia']::text[],
    ARRAY['cable shrug','shrug polia','encolhimento trapezo cabo']::text[],
    ARRAY['Posicione a polia na altura mais baixa possível e segure a barra ou alça com pegada pronada','Fique ereto com os braços estendidos ao longo do corpo','Eleve os ombros verticalmente o máximo possível sem rotacionar','Desça os ombros lentamente — não deixe o peso cair por conta própria']::text[],
    ARRAY['Rotar os ombros para frente ou para trás não adiciona ativação do trapézio e aumenta risco','Fazer movimentos rápidos e balísticos sobrecarrega os discos cervicais','Usar carga tão alta que impede o range completo elimina o trabalho do trapézio superior']::text[],
    'free', true
  ),

  (
    'Remada curvada com kettlebell', 'remada-curvada-kettlebell',
    'costas', 'kettlebell',
    ARRAY['latíssimo','romboides']::text[],
    ARRAY['bíceps','deltóide posterior','trapézio']::text[],
    'composto', 'pull', 'pull',
    'intermediario', true, 'sagital',
    4, '10-12', 90,
    ARRAY['hipertrofia','forca']::text[],
    ARRAY['kettlebell row','remada kettlebell curvada','KB row']::text[],
    ARRAY['Posicione-se com o tronco inclinado a 45° segurando um kettlebell de cada vez','A pegada neutra do kettlebell posiciona o cotovelo próximo ao tronco naturalmente','Puxe o kettlebell em direção ao abdômen inferior retraindo a escápula','Desça controladamente até o braço ficar completamente estendido']::text[],
    ARRAY['O formato do kettlebell cria desafio extra na estabilidade — não deixar oscilar para os lados','Inclinação do tronco muito vertical transforma em remada alta','Deixar o punho dobrar ao segurar o kettlebell causa tensão desnecessária no antebraço']::text[],
    'pro', true
  ),

  (
    'Barra fixa com peso adicional', 'barra-fixa-com-peso-adicional',
    'costas', 'peso corporal',
    ARRAY['latíssimo']::text[],
    ARRAY['bíceps','romboides','trapézio']::text[],
    'composto', 'pull', 'pull',
    'avancado', false, 'frontal',
    5, '3-6', 180,
    ARRAY['forca','hipertrofia']::text[],
    ARRAY['weighted pull-up','barra com peso','weighted chin-up']::text[],
    ARRAY['Use um cinto de dipping ou coloque um halter entre os pés para adicionar carga','Execute a barra fixa com técnica perfeita — o peso extra exige controle maior','Puxe até o peito ultrapassar a barra, não apenas o queixo','Desça completamente — o trabalho excêntrico pesado é o principal motor de força']::text[],
    ARRAY['Adicionar peso antes de dominar o peso corporal com técnica limpa é o erro principal','Não manter o core ativo faz o corpo balançar','Dar a carga via halter entre os pés é menos estável que o cinto — preferir o cinto se disponível']::text[],
    'pro', true
  ),

  (
    'Remada serrote elbow flared', 'remada-serrote-elbow-flared',
    'costas', 'halteres',
    ARRAY['romboides','trapézio']::text[],
    ARRAY['deltóide posterior','infraespinhal']::text[],
    'isolado', 'pull', 'pull',
    'intermediario', true, 'transversal',
    4, '12-15', 75,
    ARRAY['hipertrofia']::text[],
    ARRAY['meadows row','elbow out dumbbell row','remada cotovelo aberto']::text[],
    ARRAY['Apoie a mão do lado oposto no banco, com o pé do mesmo lado no chão afastado','Segure o halter com o braço livre e o cotovelo apontado para o lado não para trás','Puxe o halter em direção à axila com o cotovelo saindo para o lado','Essa técnica ativa mais romboides e deltóide posterior que a remada convencional']::text[],
    ARRAY['Cotovelo saindo demais para o lado cria estresse desnecessário no ombro','Usar carga muito pesada impede a amplitude completa que diferencia este do serrote padrão','Não retrair a escápula no ponto de contração máxima perde o benefício para os romboides']::text[],
    'pro', true
  ),

  (
    'Remada baixa na polia com corda', 'remada-baixa-polia-corda',
    'costas', 'polia',
    ARRAY['romboides','trapézio']::text[],
    ARRAY['bíceps','deltóide posterior']::text[],
    'isolado', 'pull', 'pull',
    'intermediario', false, 'transversal',
    3, '12-15', 75,
    ARRAY['hipertrofia']::text[],
    ARRAY['seated cable row rope','remada sentada corda','cable row rope']::text[],
    ARRAY['Fixe a corda dupla na polia baixa e sente na máquina de remada com os joelhos levemente flexionados','Segure as duas pontas da corda com as palmas voltadas uma para a outra','Puxe a corda separando as pontas ao chegar no abdômen para maior ativação dos romboides','Retorne controladamente estendendo os braços e protraindo levemente as escápulas']::text[],
    ARRAY['Não separar a corda no final elimina o principal benefício da variação com corda','Inclinar o tronco para trás além do neutro usa o peso corporal em vez de força das costas','Fazer o excêntrico muito rápido elimina metade do estímulo de hipertrofia']::text[],
    'free', true
  ),

  (
    'Pullover com barra no banco', 'pullover-barra-banco',
    'costas', 'barra',
    ARRAY['latíssimo']::text[],
    ARRAY['peitoral maior','tríceps','romboides']::text[],
    'composto', 'pull', 'pull',
    'avancado', false, 'sagital',
    4, '8-10', 90,
    ARRAY['hipertrofia']::text[],
    ARRAY['barbell pullover','pullover barra','straight arm pullover barbell']::text[],
    ARRAY['Deite no banco reto com a cabeça próxima à extremidade e segure a barra com pegada pronada larga','Inicie com a barra sobre o peito e braços levemente flexionados nos cotovelos','Leve a barra para trás da cabeça em arco controlado até sentir máximo alongamento do latíssimo','Traga de volta para sobre o peito ativando o latíssimo — mantenha os cotovelos levemente dobrados']::text[],
    ARRAY['Cotovelos completamente estendidos sobrecarregam o ligamento do cotovelo — manter leve flexão','Usar a barra reta ao invés do EZ bar aumenta tensão nos punhos','Usar carga excessiva que reduz a amplitude elimina o principal benefício do exercício']::text[],
    'master', true
  ),

  (
    'Remada cavalinho na máquina plate loaded', 'remada-cavalinho-maquina-plate-loaded',
    'costas', 'máquina',
    ARRAY['latíssimo','romboides','trapézio']::text[],
    ARRAY['bíceps','deltóide posterior','eretores espinhais']::text[],
    'composto', 'pull', 'pull',
    'intermediario', false, 'sagital',
    4, '10-12', 90,
    ARRAY['forca','hipertrofia']::text[],
    ARRAY['T-bar row machine','plate loaded row','remada maquina T-bar']::text[],
    ARRAY['Posicione-se na máquina T-bar com o peito no apoio e as mãos nas alças','Ajuste a altura do apoio de forma que o tronco fique paralelo ao chão ou levemente acima','Puxe as alças em direção ao abdômen retraindo fortemente as escápulas no ponto de contração','Desça controladamente até a extensão completa dos braços']::text[],
    ARRAY['Não apoiar o peito no suporte elimina a proteção para a lombar','Usar pegada muito larga muda o padrão de ativação para mais deltóide posterior','Adicionar carga excessiva com técnica ruim é muito comum neste equipamento']::text[],
    'pro', true
  ),

  (
    'Superman isométrico', 'superman-isometrico',
    'costas', 'peso corporal',
    ARRAY['eretores espinhais']::text[],
    ARRAY['glúteo máximo','romboides','trapézio']::text[],
    'isolado', 'static', 'core',
    'iniciante', false, 'sagital',
    3, '30s', 60,
    ARRAY['isometrico','core','mobilidade','resistencia']::text[],
    ARRAY['superman hold','superman exercise','extensao de tronco isometrica','back extension']::text[],
    ARRAY['Deite de barriga para baixo com os braços estendidos à frente na posição de super-herói','Simultâneamente eleve os braços, o peito e as pernas do chão usando a força dos eretores e glúteos','Mantenha a posição pelo tempo determinado, respirando normalmente','Desça controladamente sem bater no chão']::text[],
    ARRAY['Elevar demais a cabeça cria compressão cervical — olhar para baixo com pescoço neutro','Fazer a versão dinâmica sem segurar perde o foco em resistência isométrica','Prender a respiração durante o hold eleva a pressão intracraniana desnecessariamente']::text[],
    'free', true
  ),

  (
    'Barra fixa com pausa no topo', 'barra-fixa-com-pausa-no-topo',
    'costas', 'peso corporal',
    ARRAY['latíssimo']::text[],
    ARRAY['bíceps','romboides','trapézio']::text[],
    'composto', 'pull', 'pull',
    'avancado', false, 'frontal',
    4, '5-8', 120,
    ARRAY['forca','hipertrofia','isometrico']::text[],
    ARRAY['dead hang pull-up with pause','chin-up pause','barra com pausa no topo']::text[],
    ARRAY['Execute a barra fixa normal e ao chegar no topo mantenha por 2-3 segundos','A pausa isométrica aumenta o tempo sob tensão e o trabalho de retração escapular','Desça de forma controlada após a pausa usando eccentric lento para máximo estímulo','Execute menos repetições mas com qualidade máxima']::text[],
    ARRAY['Adicionar pausa antes de ter base de força para fazer barra limpa não é recomendado','Não segurar o core durante a pausa cria oscilação do corpo','Fazer a pausa apenas nos primeiros reps e perder a técnica não gera adaptação uniforme']::text[],
    'master', true
  ),

  (
    'Remada alta na polia', 'remada-alta-polia-costas',
    'costas', 'polia',
    ARRAY['trapézio','romboides']::text[],
    ARRAY['deltóide posterior','bíceps']::text[],
    'composto', 'pull', 'pull',
    'iniciante', false, 'sagital',
    3, '12-15', 75,
    ARRAY['hipertrofia','resistencia']::text[],
    ARRAY['cable upright row','remada alta cabo polia','cable high row']::text[],
    ARRAY['Posicione-se de frente para a polia baixa com a alça reta ou barra','Puxe a alça para cima mantendo-a próxima ao corpo, cotovelos subindo acima das mãos','Leve até a altura do queixo ou pescoço com os cotovelos acima das mãos durante todo o movimento','Retorne controladamente até os braços ficarem quase estendidos']::text[],
    ARRAY['Cotovelos caindo abaixo das mãos durante a puxada perde a ativação do trapézio','Inclinar excessivamente o tronco para trás usa o peso corporal em vez de força das costas','Puxar abaixo da linha dos ombros transforma em pull-down e não remada alta']::text[],
    'free', true
  ),

  (
    'Levantamento terra Jefferson', 'levantamento-terra-jefferson',
    'costas', 'barra',
    ARRAY['eretores espinhais','latíssimo','trapézio']::text[],
    ARRAY['glúteo máximo','quadríceps','core']::text[],
    'composto', 'pull', 'hinge',
    'avancado', false, 'sagital',
    4, '5-6', 180,
    ARRAY['forca','potencia']::text[],
    ARRAY['jefferson deadlift','jefferson squat','straddle deadlift']::text[],
    ARRAY['Posicione-se sobre a barra com ela entre as pernas perpendicular ao corpo','Segure a barra com uma mão na frente e outra atrás, alternando o lado a cada série','Mantenha a coluna neutra e eleve o peso usando quadríceps e glúteos simultaneamente','O movimento é assimétrico por natureza — a consciência corporal é fundamental para segurança']::text[],
    ARRAY['Este é um exercício avançado — dominar o DL convencional é pré-requisito','A assimetria pode criar desequilíbrios se não alternar os lados a cada série ou treino','Não manter o tronco rígido durante a subida é perigoso com cargas pesadas']::text[],
    'master', true
  ),

  (
    'Face pull com polia para costas', 'face-pull-polia-costas',
    'costas', 'polia',
    ARRAY['trapézio','romboides','deltóide posterior']::text[],
    ARRAY['infraespinhal','supraespinhal','redondo menor']::text[],
    'isolado', 'pull', 'pull',
    'iniciante', false, 'transversal',
    3, '15-20', 60,
    ARRAY['hipertrofia','resistencia','mobilidade']::text[],
    ARRAY['face pull cable costas','face pull traps romboides','cable face pull rear delt']::text[],
    ARRAY['Posicione a polia na altura dos olhos ou levemente acima e use a corda dupla','Puxe a corda em direção ao rosto separando os braços no final do movimento','No ponto final as mãos devem estar ao lado do rosto com os cotovelos no nível dos ombros','Retorne controladamente — é um exercício de alta reps com carga moderada']::text[],
    ARRAY['Usar carga pesada transforma o exercício em remada e perde a rotação externa','Puxar abaixo do rosto ativa mais latíssimo que romboides e trapézio médio','Não separar a corda no final elimina o trabalho do manguito rotador']::text[],
    'free', true
  ),

-- ============================================================
-- OMBRO (+18)
-- ============================================================

  (
    'Desenvolvimento com barra por trás da cabeça', 'desenvolvimento-barra-atras-cabeca',
    'ombro', 'barra',
    ARRAY['deltóide medial','deltóide anterior']::text[],
    ARRAY['trapézio','tríceps','deltóide posterior']::text[],
    'composto', 'push', 'push',
    'avancado', false, 'frontal',
    4, '8-10', 90,
    ARRAY['forca','hipertrofia']::text[],
    ARRAY['behind the neck press','press por tras da cabeca','BNP','military press behind neck']::text[],
    ARRAY['Sente no banco com apoio para as costas e barra sobre os ombros','Empurre a barra verticalmente para cima sem inclinar o pescoço para frente','No topo os braços devem estar quase estendidos sem hiperestender os cotovelos','Desça controladamente até a barra ficar na altura das orelhas ou levemente abaixo']::text[],
    ARRAY['Exercício contraindicado para quem tem problemas no manguito rotador ou mobilidade limitada de ombro','Pescoço protraído para frente para a barra não bater cria compressão cervical grave','Usar amplitude completa abaixo das orelhas sobrecarrega excessivamente o ombro anterior e manguito']::text[],
    'master', true
  ),

  (
    'Elevação frontal com barra', 'elevacao-frontal-barra',
    'ombro', 'barra',
    ARRAY['deltóide anterior']::text[],
    ARRAY['peitoral maior','trapézio']::text[],
    'isolado', 'push', 'push',
    'iniciante', false, 'sagital',
    3, '12-15', 60,
    ARRAY['hipertrofia','resistencia']::text[],
    ARRAY['barbell front raise','front raise barra','elevacao frontal barra reta']::text[],
    ARRAY['Fique em pé com a barra na frente das coxas com pegada pronada na largura dos ombros','Eleve a barra à frente do corpo até a linha dos ombros, mantendo os cotovelos quase estendidos','Desça controladamente sem deixar a barra bater nas coxas','Evite inclinação do tronco para trás — use o core para manter o tronco estático']::text[],
    ARRAY['Usar impulsão do tronco para elevar a barra é o erro mais comum','Elevar acima da linha dos ombros ativa mais trapézio do que deltóide anterior','Usar carga muito pesada que impede o controle excêntrico minimiza o estímulo de hipertrofia']::text[],
    'free', true
  ),

  (
    'Elevação lateral inclinada com halteres', 'elevacao-lateral-inclinada-halteres',
    'ombro', 'halteres',
    ARRAY['deltóide medial']::text[],
    ARRAY['supraespinhal','trapézio']::text[],
    'isolado', 'push', 'push',
    'intermediario', true, 'frontal',
    4, '12-15', 60,
    ARRAY['hipertrofia']::text[],
    ARRAY['incline lateral raise','leaning lateral raise','elevacao lateral curvada halteres']::text[],
    ARRAY['Segure uma estrutura com uma mão e incline o corpo lateralmente para o lado oposto','Segure o halter na mão livre com o braço estendido ao longo do corpo','Eleve o halter lateralmente até a linha dos ombros — a inclinação aumenta o ROM no deltóide medial','Desça controladamente e repita — alterne os lados a cada série']::text[],
    ARRAY['Inclinar menos de 20° não traz o benefício adicional de ROM','Usar carga muito pesada impossibilita controlar o excêntrico','Rotacionar o tronco para ganhar amplitude elimina o isolamento do deltóide medial']::text[],
    'pro', true
  ),

  (
    'Desenvolvimento com halteres sentado', 'desenvolvimento-halteres-sentado',
    'ombro', 'halteres',
    ARRAY['deltóide anterior','deltóide medial']::text[],
    ARRAY['tríceps','trapézio','serrátil anterior']::text[],
    'composto', 'push', 'push',
    'iniciante', false, 'frontal',
    4, '10-12', 90,
    ARRAY['forca','hipertrofia','fundamental']::text[],
    ARRAY['seated dumbbell press','overhead press dumbbells sentado','shoulder press halteres']::text[],
    ARRAY['Sente num banco com encosto e posicione os halteres ao lado da cabeça com os cotovelos a 90°','Empurre os halteres verticalmente para cima aproximando-os levemente no topo sem bater','Desça controladamente até os cotovelos ficarem na linha ou levemente abaixo dos ombros','Mantenha o core ativo e evite arcar a lombar para empurrar a carga']::text[],
    ARRAY['Arcar a lombar para facilitar a subida cria lesão lombar acumulativa','Deixar os halteres se inclinarem com punho dobrado cria estresse desnecessário no punho','Descer abaixo de 90° no cotovelo sem mobilidade adequada sobrecarrega o manguito']::text[],
    'free', true
  ),

  (
    'Elevação lateral com polia cruzada', 'elevacao-lateral-polia-cruzada',
    'ombro', 'polia',
    ARRAY['deltóide medial']::text[],
    ARRAY['supraespinhal','trapézio']::text[],
    'isolado', 'push', 'push',
    'intermediario', true, 'frontal',
    4, '15-20', 60,
    ARRAY['hipertrofia','resistencia']::text[],
    ARRAY['cable lateral raise cross body','cross cable lateral raise','elevacao lateral cruzada']::text[],
    ARRAY['Posicione a polia na posição mais baixa e use a alça de mão única','Segure a alça com a mão oposta ao lado da polia com o braço cruzando na frente do corpo','Eleve o braço lateralmente até a paralela com o chão com leve flexão do cotovelo','Retorne controladamente — a polia cruzada mantém tensão no ponto de menor ROM']::text[],
    ARRAY['Não cruzar suficientemente o braço na posição inicial reduz a tensão no ponto de menor ROM','Elevar acima da linha dos ombros muda o ângulo e ativa mais trapézio','Usar polia com carga muito pesada torna o movimento não controlável unilateralmente']::text[],
    'pro', true
  ),

  (
    'Desenvolvimento militar em pé', 'desenvolvimento-militar-em-pe',
    'ombro', 'barra',
    ARRAY['deltóide anterior','deltóide medial']::text[],
    ARRAY['trapézio','tríceps','serrátil anterior','core']::text[],
    'composto', 'push', 'push',
    'intermediario', false, 'frontal',
    5, '5-8', 120,
    ARRAY['forca','hipertrofia','fundamental']::text[],
    ARRAY['standing military press','overhead press standing','strict press em pe']::text[],
    ARRAY['Fique em pé com a barra ao nível do queixo, pegada levemente mais larga que os ombros','Ative o core, glúteos e pernas para criar base sólida','Empurre a barra verticalmente, movendo a cabeça levemente para trás para deixar a barra passar','Retorne a cabeça ao centro e desça a barra de volta ao queixo de forma controlada']::text[],
    ARRAY['Inclinar o tronco para trás transforma em press inclinado e aumenta risco lombar','Não ativar o core permite hiperlordose lombar sob cargas pesadas','Mover a cabeça para o lado em vez de para trás e de volta cria a cervical em posição de risco']::text[],
    'free', true
  ),

  (
    'Crucifixo invertido na máquina pec deck', 'crucifixo-invertido-maquina-pec-deck',
    'ombro', 'máquina',
    ARRAY['deltóide posterior']::text[],
    ARRAY['romboides','trapézio','infraespinhal']::text[],
    'isolado', 'pull', 'pull',
    'iniciante', false, 'transversal',
    4, '15-20', 60,
    ARRAY['hipertrofia','resistencia']::text[],
    ARRAY['reverse pec deck','rear delt fly machine','pec deck invertido ombro']::text[],
    ARRAY['Sente de frente para a máquina peck deck ao contrário do uso normal e segure as alças','As alças devem estar na altura dos ombros com os braços ligeiramente flexionados nos cotovelos','Abra os braços para os lados como se fossem asas, contraindo o deltóide posterior e romboides','Retorne controladamente sem bater as alças na posição inicial']::text[],
    ARRAY['Sentar ao contrário da máquina pode ser desconfortável — ajustar a altura corretamente é fundamental','Dobrar muito os cotovelos transforma em remada e perde o isolamento do deltóide posterior','Usar impulsão do tronco elimina o trabalho isolado que é o objetivo']::text[],
    'free', true
  ),

  (
    'Press com kettlebell em pé', 'press-kettlebell-em-pe',
    'ombro', 'kettlebell',
    ARRAY['deltóide anterior','deltóide medial']::text[],
    ARRAY['tríceps','trapézio','core']::text[],
    'composto', 'push', 'push',
    'intermediario', false, 'frontal',
    4, '8-12', 90,
    ARRAY['forca','hipertrofia']::text[],
    ARRAY['kettlebell military press','KB press','kettlebell overhead press']::text[],
    ARRAY['Limpe o kettlebell para a posição de rack com o kettlebell descansando no antebraço na altura do ombro','Mantenha o punho neutro e o kettlebell apoiado no antebraço, não apenas na mão','Empurre o kettlebell verticalmente até o braço ficar estendido com o punho rotacionando naturalmente para fora','Desça controladamente de volta à posição de rack sem deixar o kettlebell cair']::text[],
    ARRAY['O kettlebell é instável — não controlar o punho deixa o peso cair na posição errada','Não fazer a transição suave de rack para press coloca o punho em risco','Usar o KB muito pesado sem dominar a posição de rack é perigoso']::text[],
    'pro', true
  ),

  (
    'Elevação lateral com banda elástica', 'elevacao-lateral-banda-elastica',
    'ombro', 'banda',
    ARRAY['deltóide medial']::text[],
    ARRAY['supraespinhal','trapézio']::text[],
    'isolado', 'push', 'push',
    'iniciante', false, 'frontal',
    3, '15-20', 45,
    ARRAY['hipertrofia','resistencia']::text[],
    ARRAY['band lateral raise','resistance band lateral raise','elevacao lateral elastico']::text[],
    ARRAY['Pise no meio da banda elástica e segure as extremidades com as mãos ao longo do corpo','Eleve os braços lateralmente com leve flexão dos cotovelos até a linha dos ombros','A resistência da banda aumenta conforme o braço eleva — ponto de maior tensão no topo','Desça controladamente resistindo à banda para maximizar o trabalho excêntrico']::text[],
    ARRAY['Usar uma banda muito resistente impede chegar à linha dos ombros — escolher tensão adequada','Elevar além da linha dos ombros aumenta risco de impacto subacromial','Pisar apenas na beirada da banda cria desequilíbrio na tensão entre os dois lados']::text[],
    'free', true
  ),

  (
    'Elevação frontal com polia', 'elevacao-frontal-polia',
    'ombro', 'polia',
    ARRAY['deltóide anterior']::text[],
    ARRAY['peitoral maior','trapézio']::text[],
    'isolado', 'push', 'push',
    'intermediario', false, 'sagital',
    3, '15-20', 60,
    ARRAY['hipertrofia','resistencia']::text[],
    ARRAY['cable front raise','front raise polia','elevacao frontal cabo']::text[],
    ARRAY['Posicione a polia na altura mais baixa e segure a alça com uma ou duas mãos à frente das coxas','Eleve o braço à frente até a linha dos ombros mantendo leve flexão dos cotovelos','A polia mantém tensão constante ao longo de todo o movimento — vantagem sobre os halteres','Desça controladamente sem deixar a carga puxar o ombro para frente']::text[],
    ARRAY['Elevar acima da linha dos ombros aumenta risco de impacto subacromial','Deixar o ombro protruir para frente no ponto mais alto é o erro postural mais frequente','Usar impulsão do tronco elimina o trabalho isolado do deltóide anterior']::text[],
    'free', true
  ),

  (
    'Press no Smith para ombro', 'press-smith-ombro',
    'ombro', 'smith',
    ARRAY['deltóide anterior','deltóide medial']::text[],
    ARRAY['tríceps','trapézio']::text[],
    'composto', 'push', 'push',
    'intermediario', false, 'frontal',
    4, '10-12', 90,
    ARRAY['forca','hipertrofia']::text[],
    ARRAY['smith machine overhead press','smith press ombro','shoulder press smith']::text[],
    ARRAY['Sente no banco com encosto ou fique em pé com a barra do Smith ao nível do queixo','Ajuste o ponto de descanso da barra para que fique na altura dos ombros ao travar','Empurre a barra verticalmente — o Smith guia em linha reta, posicionar o corpo corretamente é fundamental','Desça até a altura do queixo e empurre de volta sem hiperestender os cotovelos']::text[],
    ARRAY['O Smith força a trajetória reta — posicionar-se corretamente é fundamental para não forçar o ombro','Não destravar corretamente a barra no Smith pode causar queda acidental','Usar a máquina para treinar em falha é vantagem — mas requer atenção ao destravamento']::text[],
    'pro', true
  ),

  (
    'Elevação lateral na máquina', 'elevacao-lateral-maquina',
    'ombro', 'máquina',
    ARRAY['deltóide medial']::text[],
    ARRAY['supraespinhal','trapézio']::text[],
    'isolado', 'push', 'push',
    'iniciante', false, 'frontal',
    4, '15-20', 60,
    ARRAY['hipertrofia','resistencia']::text[],
    ARRAY['lateral raise machine','machine lateral raise','elevacao lateral maquina peso']::text[],
    ARRAY['Ajuste o assento para que o pivô da máquina fique alinhado com a articulação do ombro','Apoie os cotovelos nos pads e mantenha o tronco reto com o core ativo','Eleve os braços lateralmente até a paralela com o chão de forma controlada','Desça lentamente para maximizar o trabalho excêntrico no deltóide medial']::text[],
    ARRAY['Pivô desalinhado com o ombro cria movimento compensatório e diminui eficácia','Elevar além da paralela não aumenta o trabalho do deltóide medial e pode causar impacto','Fazer o movimento rápido demais perde o contato com o músculo']::text[],
    'free', true
  ),

  (
    'Crucifixo invertido com halteres em pé', 'crucifixo-invertido-halteres-em-pe',
    'ombro', 'halteres',
    ARRAY['deltóide posterior']::text[],
    ARRAY['romboides','trapézio','infraespinhal','redondo menor']::text[],
    'isolado', 'pull', 'pull',
    'iniciante', false, 'transversal',
    4, '15-20', 60,
    ARRAY['hipertrofia','resistencia']::text[],
    ARRAY['standing rear delt fly','bent over lateral raise','crucifixo posterior em pe']::text[],
    ARRAY['Incline o tronco a 70-90° para frente com os halteres pendurados abaixo do peito, palmas voltadas uma para a outra','Eleve os braços lateralmente até a linha dos ombros mantendo leve flexão dos cotovelos','No ponto mais alto rotacione levemente os punhos para baixo para maior ativação do deltóide posterior','Desça controladamente sem usar o tronco como alavanca']::text[],
    ARRAY['Inclinação insuficiente do tronco ativa mais trapézio que deltóide posterior','Usar impulsão do tronco na subida é o erro mais comum e elimina o isolamento','Cotovelos completamente estendidos sobrecarregam a articulação do cotovelo']::text[],
    'free', true
  ),

  (
    'W-raise com halteres', 'w-raise-halteres',
    'ombro', 'halteres',
    ARRAY['deltóide posterior','infraespinhal']::text[],
    ARRAY['romboides','trapézio','redondo menor']::text[],
    'isolado', 'pull', 'pull',
    'intermediario', false, 'transversal',
    3, '15-20', 60,
    ARRAY['hipertrofia','mobilidade']::text[],
    ARRAY['W raise rear delt','Y-T-W exercise','rotacao externa halteres','W raise ombro']::text[],
    ARRAY['Deite de bruços em um banco inclinado com os halteres pendurados abaixo','Eleve os braços para o lado formando a letra W com os cotovelos dobrados a 90°','Rotacione os antebraços para cima no ponto mais alto, apontando os dedos para o teto','Desça controladamente — é um exercício de carga baixa e alta amplitude']::text[],
    ARRAY['Usar carga muito pesada impossibilita a rotação externa que é o ponto do exercício','Não fazer a rotação externa ao final da elevação transforma em elevação lateral comum','Este exercício é de saúde do ombro — nunca usar carga que comprometa a técnica']::text[],
    'pro', true
  ),

  (
    'Desenvolvimento unilateral com halter em pé', 'desenvolvimento-unilateral-halter-em-pe',
    'ombro', 'halteres',
    ARRAY['deltóide anterior','deltóide medial']::text[],
    ARRAY['tríceps','trapézio','core']::text[],
    'composto', 'push', 'push',
    'intermediario', true, 'frontal',
    4, '10-12', 90,
    ARRAY['forca','hipertrofia']::text[],
    ARRAY['single arm dumbbell press standing','one arm shoulder press','press unilateral halter']::text[],
    ARRAY['Fique em pé segurando um halter ao lado do ombro com o cotovelo flexionado','Ative o core fortemente para evitar que o tronco incline para o lado do halter','Empurre o halter verticalmente até o braço ficar estendido — o work unilateral exige estabilização de core','Desça de volta ao ombro controladamente e repita antes de trocar o lado']::text[],
    ARRAY['Inclinar o tronco para o lado oposto para ajudar a empurrar é compensação que perde o benefício','Não ativar o core faz o quadril sair para o lado e perde a base de força','Segurar o braço livre ao lado do corpo em vez de estendido dificulta o equilíbrio']::text[],
    'pro', true
  ),

  (
    'Landmine press para ombro', 'landmine-press-ombro',
    'ombro', 'landmine',
    ARRAY['deltóide anterior','peitoral maior']::text[],
    ARRAY['tríceps','serrátil anterior','core']::text[],
    'composto', 'push', 'push',
    'avancado', true, 'sagital',
    4, '10-12', 90,
    ARRAY['forca','hipertrofia']::text[],
    ARRAY['landmine shoulder press','landmine press ombro','t-bar press overhead']::text[],
    ARRAY['Encaixe a extremidade da barra no suporte de landmine e segure a outra extremidade com uma mão na altura do ombro','Fique em posição de afundo ou de joelhos para criar estabilidade na base','Empurre a barra seguindo o arco natural de dentro para fora e para cima','Retorne controladamente seguindo o arco inverso — o landmine é amigável ao ombro por não ser linha reta']::text[],
    ARRAY['O arco do landmine é pré-determinado pela barra — tentar forçar linha reta cria risco para o ombro','Não fixar corretamente a extremidade no suporte de landmine antes do exercício é perigoso','Usar o landmine antes de ter boa base de press padrão não aproveita os benefícios da variação']::text[],
    'master', true
  ),

  (
    'Press com barra por cima unilateral (waiter press)', 'press-waiter-barra-unilateral',
    'ombro', 'halteres',
    ARRAY['deltóide anterior','deltóide medial']::text[],
    ARRAY['tríceps','supraespinhal','serrátil anterior']::text[],
    'isolado', 'push', 'push',
    'avancado', true, 'sagital',
    3, '10-12', 90,
    ARRAY['hipertrofia','mobilidade']::text[],
    ARRAY['waiter press','press garcom','bottoms up press halter']::text[],
    ARRAY['Segure o halter pela base com os cotovelos apontando para baixo e o halter acima da mão como um garçom','Empurre o halter verticalmente para cima mantendo a base para cima durante todo o movimento','O instável da pegada ativa o manguito rotador e o serrátil anterior de forma extra','Desça controladamente mantendo o controle do halter']::text[],
    ARRAY['Este exercício exige excelente controle do punho — usar carga muito leve inicialmente','Deixar o halter tombar compromete o trabalho de estabilização que é o ponto principal','Fazer sem ter estabilidade de ombro adequada cria risco para o manguito rotador']::text[],
    'master', true
  ),

  -- +1 peito (total 25)
  (
    'Supino com barra pegada aberta declinada', 'supino-barra-pegada-aberta-declinada',
    'peito', 'barra',
    ARRAY['peitoral maior']::text[],
    ARRAY['tríceps','deltóide anterior']::text[],
    'composto', 'push', 'push',
    'intermediario', false, 'sagital',
    4, '10-12', 90,
    ARRAY['hipertrofia','forca']::text[],
    ARRAY['wide grip decline bench press','supino declinado pegada larga']::text[],
    ARRAY['Configure o banco em declive de 30° e posicione as mãos 5-10 cm mais largas que a pegada padrão','Prenda os pés no apoio e deite de forma que a barra fique sobre o peitoral inferior','Desça a barra controladamente até o peitoral inferior, sentindo o alongamento nas fibras baixas','Empurre de volta à extensão, mantendo a pegada aberta para maximizar a abertura escapular']::text[],
    ARRAY['Pegada muito larga reduz o ROM e coloca estresse excessivo no ombro anterior','Não prender os pés no apoio declinado é uma falha de segurança crítica','Arco lombar excessivo perde ativação do peitoral e transfere esforço para a lombar']::text[],
    'pro', true
  ),

  -- +2 costas (total 30)
  (
    'Remada na polia com barra reta', 'remada-polia-barra-reta',
    'costas', 'polia',
    ARRAY['latíssimo','romboides']::text[],
    ARRAY['bíceps','deltóide posterior','trapézio']::text[],
    'composto', 'pull', 'pull',
    'iniciante', false, 'sagital',
    4, '10-12', 90,
    ARRAY['hipertrofia','fundamental']::text[],
    ARRAY['straight bar cable row','remada sentada barra reta','seated row barbell attachment']::text[],
    ARRAY['Sente na máquina de remada e fixe a barra reta na polia baixa com pegada pronada','Inicie com os braços estendidos e leve inclinação do tronco para frente','Puxe a barra em direção ao umbigo enquanto endireita o tronco e retrai as escápulas','Retorne estendendo os braços controladamente sem arredondar a lombar']::text[],
    ARRAY['Pegada pronada na barra reta faz o cotovelo sair mais — ativar escápula primeiro','A barra reta limita a amplitude em relação à neutra — saber quando usar cada variação','Arredondar a lombar para ganhar mais alcance sobrecarrega os discos vertebrais']::text[],
    'free', true
  ),

  (
    'Remada baixa na polia pegada larga', 'remada-baixa-polia-pegada-larga',
    'costas', 'polia',
    ARRAY['trapézio','romboides']::text[],
    ARRAY['bíceps','deltóide posterior','latíssimo']::text[],
    'composto', 'pull', 'pull',
    'iniciante', false, 'sagital',
    4, '12-15', 75,
    ARRAY['hipertrofia']::text[],
    ARRAY['wide grip seated row','remada sentada pegada aberta','lat cable row wide']::text[],
    ARRAY['Use a barra longa ou alças separadas para criar pegada pronada mais larga que os ombros','Sente na máquina de remada com os joelhos levemente flexionados','Puxe a barra em direção ao peitoral superior em vez do abdômen — a pegada larga muda o alvo','Retorne controladamente até a extensão completa protraindo as escápulas']::text[],
    ARRAY['Pegar muito largo torna difícil a retração total da escápula','Puxar para o abdômen em vez do peitoral muda o ângulo e perde a vantagem da pegada aberta','Balançar o tronco é o erro mais comum em máquinas de remada']::text[],
    'free', true
  ),

  -- +1 ombro (total 18)
  (
    'Elevação lateral com halteres sentado', 'elevacao-lateral-halteres-sentado',
    'ombro', 'halteres',
    ARRAY['deltóide medial']::text[],
    ARRAY['supraespinhal','trapézio']::text[],
    'isolado', 'push', 'push',
    'iniciante', false, 'frontal',
    4, '15-20', 60,
    ARRAY['hipertrofia','resistencia']::text[],
    ARRAY['seated lateral raise','lateral raise sitting','elevacao lateral sentado halteres']::text[],
    ARRAY['Sente na borda de um banco com os halteres ao lado do corpo e os pés no chão','Eleve os braços lateralmente com leve flexão dos cotovelos até a linha dos ombros','Sentado elimina a possibilidade de usar impulso do tronco — mais isolamento','Desça controladamente sentindo o deltóide medial controlar todo o excêntrico']::text[],
    ARRAY['Elevar acima da linha dos ombros aumenta a ativação do trapézio em detrimento do deltóide medial','Usar carga muito pesada faz o tronco oscilar mesmo sentado','Não controlar o excêntrico joga fora metade do estímulo de hipertrofia']::text[],
    'free', true
  )

ON CONFLICT DO NOTHING;
