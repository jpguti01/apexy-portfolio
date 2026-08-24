-- Bulk expansion: posterior + gluteo + abdomen (+60 rows)
-- posterior: +18 (total ~22) | gluteo: +20 (total ~24) | abdomen: +22 (total ~30)
-- Tier distribution: ~60% free / 30% pro / 10% master

INSERT INTO public.exercise_library (
  name, slug, muscle_group, equipment, primary_muscles, secondary_muscles,
  mechanic, force_type, movement_pattern,
  difficulty, unilateral, plane_of_motion,
  default_sets, default_reps, default_rest_seconds,
  tags, search_aliases, execution_steps, common_mistakes,
  required_tier, is_public
) VALUES

-- ============================================================
-- POSTERIOR (+18)
-- ============================================================

  (
    'Nordic hamstring curl',
    'nordic-hamstring-curl',
    'posterior', 'peso corporal',
    ARRAY['bíceps femoral','semitendinoso']::text[],
    ARRAY['glúteo máximo','eretores espinhais']::text[],
    'composto', 'pull', 'hinge',
    'avancado', false, 'sagital',
    3, '4-6', 120,
    ARRAY['forca','hipertrofia','potencia']::text[],
    ARRAY['nordic curl','razor curl','russian curl']::text[],
    ARRAY['Ajoelhe com calcanhares fixados por parceiro ou suporte firme','Mantenha o quadril em extensão e o tronco alinhado do joelho ao ombro','Desça devagar controlando a fase excêntrica até o limite do controle muscular','Empurre com as mãos no chão para auxiliar na volta, mantendo tensão nos isquiotibiais']::text[],
    ARRAY['Quebrar o quadril em flexão durante a descida','Descer de forma descontrolada sem freio excêntrico','Não fixar bem os calcanhares antes de iniciar']::text[],
    'master', true
  ),

  (
    'Good morning com barra',
    'good-morning-com-barra',
    'posterior', 'barra',
    ARRAY['eretores espinhais','semitendinoso','semimembranoso']::text[],
    ARRAY['bíceps femoral','glúteo máximo','quadrado lombar']::text[],
    'composto', 'pull', 'hinge',
    'intermediario', false, 'sagital',
    4, '8-12', 90,
    ARRAY['forca','hipertrofia','fundamental']::text[],
    ARRAY['good morning','inclinação com barra','hip hinge barra']::text[],
    ARRAY['Posicione a barra na trapézio alto, pés na largura do quadril','Mantenha coluna neutra e joelhos levemente flexionados','Incline o tronco à frente empurrando o quadril para trás até sentir tensão nos isquiotibiais','Retorne acionando glúteo e posterior de coxa, estendendo o quadril']::text[],
    ARRAY['Arredondar a lombar durante a inclinação','Dobrar os joelhos excessivamente, transformando em agachamento','Usar peso excessivo sem dominar a mecânica do hip hinge']::text[],
    'pro', true
  ),

  (
    'Good morning com halteres',
    'good-morning-com-halteres',
    'posterior', 'halteres',
    ARRAY['eretores espinhais','bíceps femoral','semitendinoso']::text[],
    ARRAY['glúteo máximo','quadrado lombar']::text[],
    'composto', 'pull', 'hinge',
    'iniciante', false, 'sagital',
    3, '10-15', 75,
    ARRAY['forca','hipertrofia','mobilidade']::text[],
    ARRAY['good morning halteres','romanian deadlift iniciante']::text[],
    ARRAY['Segure os halteres atrás da cabeça ou na trapézio, pés na largura do quadril','Joelhos levemente flexionados, core ativado','Incline o tronco à frente empurrando o quadril para trás','Retorne à posição inicial acionando glúteo e posterior']::text[],
    ARRAY['Flexionar demais os joelhos','Perder a curvatura lombar neutra','Amplitude maior do que a mobilidade atual permite']::text[],
    'free', true
  ),

  (
    'Levantamento terra romeno com halteres',
    'levantamento-terra-romeno-com-halteres',
    'posterior', 'halteres',
    ARRAY['bíceps femoral','semitendinoso','semimembranoso']::text[],
    ARRAY['glúteo máximo','eretores espinhais']::text[],
    'composto', 'pull', 'hinge',
    'iniciante', false, 'sagital',
    3, '10-12', 75,
    ARRAY['hipertrofia','forca','fundamental']::text[],
    ARRAY['RDL halteres','terra romeno halteres','romanian deadlift halteres']::text[],
    ARRAY['Segure os halteres à frente das coxas, pés na largura do quadril','Joelhos levemente flexionados, coluna neutra durante todo o movimento','Deslize os halteres pelas pernas descendo até sentir tensão no posterior','Retorne acionando glúteo e isquiotibiais, estendendo o quadril']::text[],
    ARRAY['Arredondar as costas ao descer','Afastar os halteres do corpo durante a execução','Descer além da amplitude que permite manter a coluna neutra']::text[],
    'free', true
  ),

  (
    'Levantamento terra convencional',
    'levantamento-terra-convencional',
    'posterior', 'barra',
    ARRAY['bíceps femoral','eretores espinhais','glúteo máximo']::text[],
    ARRAY['quadrado lombar','semimembranoso','semitendinoso']::text[],
    'composto', 'pull', 'hinge',
    'intermediario', false, 'sagital',
    4, '5-8', 120,
    ARRAY['forca','hipertrofia','fundamental','potencia']::text[],
    ARRAY['deadlift','terra convencional','levantamento terra']::text[],
    ARRAY['Posicione os pés na largura do quadril com a barra sobre o médio pé','Agarre a barra com pegada prona ou alternada, quadril acima dos joelhos','Puxe o chão com os pés, mantenha a barra rente às pernas e coluna neutra','Estenda quadril e joelhos simultaneamente até a posição vertical']::text[],
    ARRAY['Arredondar a lombar na partida do chão','Deixar a barra afastar do corpo durante a puxada','Hiperextender a lombar no lockout']::text[],
    'free', true
  ),

  (
    'Levantamento terra sumo',
    'levantamento-terra-sumo',
    'posterior', 'barra',
    ARRAY['bíceps femoral','glúteo máximo','glúteo médio']::text[],
    ARRAY['eretores espinhais','quadrado lombar','semitendinoso']::text[],
    'composto', 'pull', 'hinge',
    'intermediario', false, 'sagital',
    4, '4-6', 120,
    ARRAY['forca','hipertrofia','fundamental']::text[],
    ARRAY['sumo deadlift','terra sumô','deadlift sumô']::text[],
    ARRAY['Posicione os pés largos com pontas para fora, barra sobre o médio pé','Agache até segurar a barra com os braços estendidos entre as pernas','Empurre o chão lateralmente com os pés mantendo coluna neutra','Suba estendendo quadril e joelhos de forma sincronizada']::text[],
    ARRAY['Deixar os joelhos colapsarem para dentro durante a subida','Não ativar o glúteo médio para manter estabilidade lateral','Inclinar excessivamente o tronco à frente, perdendo a mecânica sumo']::text[],
    'pro', true
  ),

  (
    'Mesa flexora unilateral',
    'mesa-flexora-unilateral',
    'posterior', 'máquina',
    ARRAY['bíceps femoral','semitendinoso']::text[],
    ARRAY['semimembranoso','gastrocnêmio']::text[],
    'isolado', 'pull', 'hinge',
    'iniciante', true, 'sagital',
    3, '10-15', 60,
    ARRAY['hipertrofia','isolado']::text[],
    ARRAY['leg curl unilateral','flexora membro a membro','mesa flexora single']::text[],
    ARRAY['Deite de bruços no aparelho com o joelho no final do suporte','Posicione o rolinho acima do calcanhar de uma perna de cada vez','Flexione o joelho trazendo o calcanhar em direção ao glúteo de forma controlada','Retorne lentamente sem soltar o peso no final']::text[],
    ARRAY['Elevar o quadril da mesa durante a flexão','Fazer o movimento com impulso sem controle excêntrico','Não trabalhar a amplitude completa de flexão']::text[],
    'free', true
  ),

  (
    'Flexora em pé na polia',
    'flexora-em-pe-na-polia',
    'posterior', 'polia',
    ARRAY['bíceps femoral','semitendinoso','semimembranoso']::text[],
    ARRAY['glúteo máximo','gastrocnêmio']::text[],
    'isolado', 'pull', 'hinge',
    'iniciante', true, 'sagital',
    3, '12-15', 60,
    ARRAY['hipertrofia','isolado']::text[],
    ARRAY['leg curl polia baixa','flexora polia em pé','standing leg curl']::text[],
    ARRAY['Prenda o tornozeleiro na polia baixa e fique de pé de frente para o aparelho','Apoie-se ligeiramente na estrutura, coluna neutra e core ativado','Flexione o joelho trazendo o calcanhar em direção ao glúteo mantendo o quadril fixo','Retorne controlando a fase excêntrica até a extensão completa']::text[],
    ARRAY['Mover o quadril para flexionar o joelho (compensação)','Usar carga excessiva comprometendo a amplitude','Não controlar a descida do calcanhar']::text[],
    'free', true
  ),

  (
    'Cadeira flexora com banda elástica',
    'cadeira-flexora-com-banda-elastica',
    'posterior', 'banda',
    ARRAY['bíceps femoral','semitendinoso']::text[],
    ARRAY['semimembranoso','gastrocnêmio']::text[],
    'isolado', 'pull', 'hinge',
    'iniciante', false, 'sagital',
    3, '15-20', 45,
    ARRAY['hipertrofia','resistencia']::text[],
    ARRAY['flexora banda','leg curl banda','isquiotibiais banda']::text[],
    ARRAY['Sente em cadeira firme e prenda a banda no tornozelo e em suporte fixo','Mantenha a coluna ereta e o quadril fixo na cadeira','Flexione os joelhos trazendo os calcanhares sob a cadeira','Retorne lentamente resistindo à tração da banda']::text[],
    ARRAY['Inclinar o tronco para frente para facilitar o movimento','Usar banda com resistência além da capacidade atual','Não controlar o retorno (fase excêntrica)']::text[],
    'free', true
  ),

  (
    'Stiff unilateral com haltere',
    'stiff-unilateral-com-haltere',
    'posterior', 'halteres',
    ARRAY['bíceps femoral','semitendinoso','semimembranoso']::text[],
    ARRAY['glúteo máximo','eretores espinhais']::text[],
    'composto', 'pull', 'hinge',
    'intermediario', true, 'sagital',
    3, '10-12', 75,
    ARRAY['hipertrofia','forca']::text[],
    ARRAY['single leg rdl','terra romeno unilateral','stiff uma perna']::text[],
    ARRAY['Fique em pé sobre uma perna segurando haltere ipsilateral ou bilateral','Incline o tronco à frente empurrando o quadril para trás e elevando a perna livre','Desça até sentir tensão no isquiotibial da perna de apoio com coluna neutra','Retorne acionando o glúteo e posterior de coxa até a posição vertical']::text[],
    ARRAY['Rotar o quadril da perna livre (abrir o quadril)','Flexionar excessivamente o joelho de apoio','Perder equilíbrio por falta de ativação do glúteo médio']::text[],
    'pro', true
  ),

  (
    'Leg curl na GHD',
    'leg-curl-na-ghd',
    'posterior', 'GHD',
    ARRAY['bíceps femoral','semitendinoso','semimembranoso']::text[],
    ARRAY['glúteo máximo','eretores espinhais']::text[],
    'composto', 'pull', 'hinge',
    'avancado', false, 'sagital',
    3, '6-10', 90,
    ARRAY['forca','hipertrofia','potencia']::text[],
    ARRAY['GHD leg curl','isquiotibiais GHD','natural leg curl']::text[],
    ARRAY['Posicione-se no GHD com os joelhos no suporte e calcanhares fixados','Mantenha os quadris alinhados e o tronco em posição neutra','Desça controlando a fase excêntrica até a extensão próxima do chão','Flexione os joelhos para retornar, acionando intensamente os isquiotibiais']::text[],
    ARRAY['Não fixar bem os calcanhares antes de começar','Deixar o quadril cair durante a execução','Usar o impulso dos braços para compensar a falta de força']::text[],
    'master', true
  ),

  (
    'Levantamento terra com trap bar',
    'levantamento-terra-com-trap-bar',
    'posterior', 'trap-bar',
    ARRAY['bíceps femoral','glúteo máximo','eretores espinhais']::text[],
    ARRAY['quadrado lombar','quadríceps','semitendinoso']::text[],
    'composto', 'pull', 'hinge',
    'iniciante', false, 'sagital',
    4, '5-8', 120,
    ARRAY['forca','hipertrofia','fundamental']::text[],
    ARRAY['trap bar deadlift','hex bar deadlift','terra hexagonal']::text[],
    ARRAY['Posicione-se no centro da trap bar com pés na largura do quadril','Agache segurando as alças laterais, coluna neutra e peito erguido','Empurre o chão com os pés estendendo joelhos e quadril simultaneamente','Suba em posição vertical e retorne controlando a descida']::text[],
    ARRAY['Deixar os joelhos colapsarem para dentro','Arredondar as costas por posição incorreta das alças','Hiperextender a lombar no ponto máximo']::text[],
    'free', true
  ),

  (
    'Isquiotibiais isométrico na parede',
    'isquiotibiais-isometrico-na-parede',
    'posterior', 'peso corporal',
    ARRAY['bíceps femoral','semitendinoso','semimembranoso']::text[],
    ARRAY['glúteo máximo','eretores espinhais']::text[],
    'isolado', 'static', 'hinge',
    'iniciante', false, 'sagital',
    3, '30s', 45,
    ARRAY['isometrico','resistencia','reabilitacao']::text[],
    ARRAY['isométrico isquiotibial','hamstring wall press','isquiotibial parede']::text[],
    ARRAY['Deite de costas com os pés apoiados na parede e joelhos a 90 graus','Pressione os calcanhares contra a parede ativando os isquiotibiais','Mantenha a pressão isométrica durante o tempo determinado','Respire normalmente sem prender a respiração']::text[],
    ARRAY['Prender a respiração durante a contração isométrica','Deixar o quadril elevar sem controle','Usar ângulo de joelho muito fechado (além de 90 graus) sem preparo']::text[],
    'free', true
  ),

  (
    'Kettlebell swing',
    'kettlebell-swing',
    'posterior', 'kettlebell',
    ARRAY['bíceps femoral','glúteo máximo','eretores espinhais']::text[],
    ARRAY['quadrado lombar','ombro','trapézio']::text[],
    'composto', 'pull', 'hinge',
    'intermediario', false, 'sagital',
    4, '15-20', 60,
    ARRAY['potencia','forca','resistencia','explosivo']::text[],
    ARRAY['swing kettlebell','kettlebell balanco','hip hinge swing']::text[],
    ARRAY['Posicione os pés ligeiramente além da largura do quadril com o kettlebell à frente','Empurre o kettlebell para trás entre as pernas como um pêndulo dobrando o quadril','Exploda o quadril para frente em extensão propulsando o kettlebell até a altura dos ombros','Deixe o peso desacelerar e retorne ao arco pendular controlando o core']::text[],
    ARRAY['Fazer agachamento em vez de hip hinge (flexão de joelhos excessiva)','Puxar o kettlebell com os braços em vez de explosão de quadril','Arredondar a lombar na fase de passagem entre as pernas']::text[],
    'pro', true
  ),

  (
    'Kettlebell swing unilateral',
    'kettlebell-swing-unilateral',
    'posterior', 'kettlebell',
    ARRAY['bíceps femoral','glúteo máximo']::text[],
    ARRAY['eretores espinhais','quadrado lombar','oblíquo externo']::text[],
    'composto', 'pull', 'hinge',
    'avancado', true, 'sagital',
    3, '12-15', 75,
    ARRAY['potencia','forca','core']::text[],
    ARRAY['single arm swing','swing unilateral','kettlebell uma mão']::text[],
    ARRAY['Execute o swing com uma mão segurando o kettlebell','Mantenha o quadril nivelado resistindo à rotação causada pela carga unilateral','Alterne de mão no ponto máximo da trajetória se optar por transferências','Mantenha o core ativado e coluna neutra durante todo o arco']::text[],
    ARRAY['Deixar o quadril rotar pelo lado da carga','Não ativar o core anti-rotacional para contrabalancear','Usar carga maior do que no swing bilateral ao iniciar']::text[],
    'master', true
  ),

  (
    'Levantamento terra romeno na smith',
    'levantamento-terra-romeno-na-smith',
    'posterior', 'smith',
    ARRAY['bíceps femoral','semitendinoso','semimembranoso']::text[],
    ARRAY['glúteo máximo','eretores espinhais']::text[],
    'composto', 'pull', 'hinge',
    'iniciante', false, 'sagital',
    3, '10-15', 75,
    ARRAY['hipertrofia','forca']::text[],
    ARRAY['smith machine RDL','terra romeno smith','stiff smith']::text[],
    ARRAY['Posicione-se dentro do smith com a barra à frente das coxas','Ajuste a altura de partida e libere os travas com rotação de pulso','Descend controlando a barra pelas pernas com joelhos levemente flexionados','Retorne ativando glúteo e isquiotibiais até a posição inicial']::text[],
    ARRAY['Deixar a barra afastar das pernas durante a descida','Usar o trilho do smith como desculpa para descuidar da postura','Travar os joelhos em extensão total durante o movimento']::text[],
    'free', true
  ),

  (
    'Flexão nórdica assistida',
    'flexao-nordica-assistida',
    'posterior', 'banda',
    ARRAY['bíceps femoral','semitendinoso']::text[],
    ARRAY['glúteo máximo','eretores espinhais']::text[],
    'composto', 'pull', 'hinge',
    'intermediario', false, 'sagital',
    3, '6-8', 90,
    ARRAY['forca','hipertrofia']::text[],
    ARRAY['nordic assistido','nordic com banda','progressão nordic curl']::text[],
    ARRAY['Fixe a banda elástica resistente na estrutura e ao redor do torso para assistência','Ajoelhe com calcanhares fixados, a banda reduz o peso efetivo na descida','Desça controlando a fase excêntrica com a assistência da banda','Empurre com mãos no chão para voltar, reduzindo progressivamente a assistência']::text[],
    ARRAY['Usar banda com resistência excessiva que elimina o trabalho excêntrico','Não progredir gradualmente reduzindo a assistência','Compensar com quadril em flexão durante a descida']::text[],
    'pro', true
  ),

  (
    'Extensão de quadril no cabo baixo (pull-through)',
    'pull-through-cabo-baixo',
    'posterior', 'polia',
    ARRAY['bíceps femoral','glúteo máximo','eretores espinhais']::text[],
    ARRAY['semitendinoso','semimembranoso','quadrado lombar']::text[],
    'composto', 'pull', 'hinge',
    'iniciante', false, 'sagital',
    3, '12-15', 60,
    ARRAY['hipertrofia','mobilidade','fundamental']::text[],
    ARRAY['cable pull through','hip thrust cabo','pull through polia']::text[],
    ARRAY['Fique de costas para a polia baixa segurando a corda entre as pernas','Afaste-se para criar tensão e posicione pés na largura dos ombros','Incline o tronco à frente empurrando o quadril para trás — hip hinge controlado','Estenda o quadril para frente voltando à posição vertical ativando glúteo e posterior']::text[],
    ARRAY['Fazer agachamento em vez de hip hinge','Puxar com os braços em vez de acionamento do quadril','Perder a tensão do cabo ficando muito próximo da polia']::text[],
    'free', true
  ),

-- ============================================================
-- GLUTEO (+20)
-- ============================================================

  (
    'Hip thrust com haltere',
    'hip-thrust-com-haltere',
    'gluteo', 'halteres',
    ARRAY['glúteo máximo']::text[],
    ARRAY['bíceps femoral','glúteo médio']::text[],
    'composto', 'push', 'hinge',
    'iniciante', false, 'sagital',
    3, '12-15', 75,
    ARRAY['hipertrofia','forca','fundamental']::text[],
    ARRAY['hip thrust halteres','ponte glúteo haltere','elevacao pelvica haltere']::text[],
    ARRAY['Apoie as escápulas em banco firme com haltere no quadril','Pés na largura do quadril com joelhos a 90 graus no pico do movimento','Desça controlando o quadril até perto do chão','Suba empurrando o quadril para cima apertando o glúteo no topo']::text[],
    ARRAY['Hiperextender a lombar no topo compensando o glúteo fraco','Não atingir 90 graus de flexão de joelho no pico','Deixar os joelhos colapsarem para dentro durante a subida']::text[],
    'free', true
  ),

  (
    'Hip thrust na máquina',
    'hip-thrust-na-maquina',
    'gluteo', 'máquina',
    ARRAY['glúteo máximo']::text[],
    ARRAY['bíceps femoral','glúteo médio']::text[],
    'composto', 'push', 'hinge',
    'iniciante', false, 'sagital',
    4, '10-15', 75,
    ARRAY['hipertrofia','forca']::text[],
    ARRAY['máquina de hip thrust','thrust machine','glute drive machine']::text[],
    ARRAY['Sente no aparelho com as costas no encosto e o coxim de acolchoamento no quadril','Posicione os pés na plataforma na largura do quadril','Empurre o quadril para cima contra o coxim até extensão completa apertando o glúteo','Retorne controlando o quadril em direção à posição inicial sem relaxar o glúteo']::text[],
    ARRAY['Deixar o encosto deslizar durante o movimento','Não travar a extensão de quadril no topo com contração máxima','Usar amplitude reduzida por excesso de carga']::text[],
    'free', true
  ),

  (
    'Glúteo na polia unilateral (donkey kick)',
    'gluteo-na-polia-unilateral-donkey-kick',
    'gluteo', 'polia',
    ARRAY['glúteo máximo']::text[],
    ARRAY['eretores espinhais','bíceps femoral']::text[],
    'isolado', 'pull', 'hinge',
    'iniciante', true, 'sagital',
    3, '15-20', 45,
    ARRAY['hipertrofia','isolado']::text[],
    ARRAY['donkey kick polia','extensão de quadril polia','glúteo cabo quatro apoios']::text[],
    ARRAY['Posicione em quatro apoios com tornozeleira presa na polia baixa','Mantenha o core ativado e coluna neutra sem rotação de quadril','Estenda o quadril para trás e para cima mantendo o joelho flexionado a 90 graus','Contraia o glúteo no pico e retorne lentamente sem deixar o peso pousar']::text[],
    ARRAY['Rotar o quadril para o lado ao estender a perna','Arquear excessivamente a lombar para ganhar amplitude','Executar com velocidade sem controle do glúteo']::text[],
    'free', true
  ),

  (
    'Abdução de quadril em pé na polia',
    'abducao-de-quadril-em-pe-na-polia',
    'gluteo', 'polia',
    ARRAY['glúteo médio','glúteo mínimo']::text[],
    ARRAY['tensor da fáscia lata','glúteo máximo']::text[],
    'isolado', 'pull', 'rotation',
    'iniciante', true, 'frontal',
    3, '15-20', 45,
    ARRAY['hipertrofia','isolado']::text[],
    ARRAY['abdução polia','cable hip abduction','abdução glúteo médio polia']::text[],
    ARRAY['Prenda o tornozeleiro na polia baixa na perna trabalhada','Fique de lado para a máquina apoiando levemente com uma mão','Abduza a perna (afaste lateralmente) mantendo o tronco estável','Retorne controlando sem cruzar além da posição neutra']::text[],
    ARRAY['Inclinar o tronco para o lado para ganhar amplitude','Usar carga excessiva que recruta mais o quadrado lombar do que o glúteo médio','Fazer o movimento rápido sem controle excêntrico']::text[],
    'free', true
  ),

  (
    'Abdução de quadril sentado na máquina',
    'abducao-de-quadril-sentado-na-maquina',
    'gluteo', 'máquina',
    ARRAY['glúteo médio','glúteo mínimo']::text[],
    ARRAY['tensor da fáscia lata']::text[],
    'isolado', 'push', 'rotation',
    'iniciante', false, 'frontal',
    3, '15-20', 45,
    ARRAY['hipertrofia','isolado']::text[],
    ARRAY['abdutora','máquina abdutora','hip abduction machine']::text[],
    ARRAY['Sente com as costas apoiadas e joelhos no suporte acolchoado','Abra as pernas empurrando os joelhos contra o acolchoamento externo','Leve a amplitude máxima com controle mantendo o tronco firme','Retorne lentamente resistindo ao fechamento das pernas']::text[],
    ARRAY['Balançar o tronco para ajudar o movimento','Não controlar a fase excêntrica (fechar rápido)','Usar amplitude além da capacidade com lombar saindo do encosto']::text[],
    'free', true
  ),

  (
    'Agachamento sumô para glúteo',
    'agachamento-sumo-para-gluteo',
    'gluteo', 'halteres',
    ARRAY['glúteo máximo','glúteo médio']::text[],
    ARRAY['bíceps femoral','quadríceps','adutores']::text[],
    'composto', 'push', 'squat',
    'iniciante', false, 'sagital',
    3, '12-15', 60,
    ARRAY['hipertrofia','forca','fundamental']::text[],
    ARRAY['sumô haltere','sumo squat','agachamento wide stance']::text[],
    ARRAY['Pés mais afastados que a largura dos ombros com pontas dos pés para fora','Segure um haltere com ambas as mãos na vertical entre as pernas','Agache profundo mantendo os joelhos alinhados com os pés','Suba ativando glúteo e adutores, apertando no topo do movimento']::text[],
    ARRAY['Deixar os joelhos colapsarem para dentro','Não agachar profundo o suficiente para ativar o glúteo máximo','Usar amplitude de pé estreita em vez de wide stance']::text[],
    'free', true
  ),

  (
    'Elevação pélvica com joelho estendido',
    'elevacao-pelvica-com-joelho-estendido',
    'gluteo', 'peso corporal',
    ARRAY['glúteo máximo']::text[],
    ARRAY['eretores espinhais','bíceps femoral']::text[],
    'composto', 'push', 'hinge',
    'intermediario', false, 'sagital',
    3, '12-15', 60,
    ARRAY['hipertrofia','mobilidade']::text[],
    ARRAY['ponte perna estendida','hip bridge perna reta','glúteo perna estendida']::text[],
    ARRAY['Deite de costas com uma perna estendida e a outra com joelho a 90 graus','Pressione o calcanhar da perna dobrada contra o chão elevando o quadril','Mantenha a perna estendida elevada ao mesmo nível do quadril','Contraia o glúteo no topo e retorne com controle']::text[],
    ARRAY['Deixar o quadril do lado da perna estendida cair','Não atingir extensão total de quadril no pico','Perder o alinhamento do tronco por fraqueza do core']::text[],
    'pro', true
  ),

  (
    'Elevação pélvica unilateral (single leg bridge)',
    'elevacao-pelvica-unilateral',
    'gluteo', 'peso corporal',
    ARRAY['glúteo máximo']::text[],
    ARRAY['bíceps femoral','glúteo médio','eretores espinhais']::text[],
    'composto', 'push', 'hinge',
    'intermediario', true, 'sagital',
    3, '12-15', 60,
    ARRAY['hipertrofia','forca']::text[],
    ARRAY['single leg bridge','ponte unilateral','hip bridge unilateral']::text[],
    ARRAY['Deite de costas, uma perna dobrada com pé no chão, outra estendida elevada','Pressione o calcanhar contra o chão e eleve o quadril até a extensão completa','Mantenha a perna livre paralela ao chão durante todo o movimento','Contraia o glúteo fortemente no topo e desça com controle']::text[],
    ARRAY['Deixar a perna livre cair durante a execução','Não atingir extensão total de quadril','Perder estabilidade lateral por glúteo médio fraco']::text[],
    'free', true
  ),

  (
    'Afundo reverso com ênfase em glúteo',
    'afundo-reverso-enfase-gluteo',
    'gluteo', 'peso corporal',
    ARRAY['glúteo máximo']::text[],
    ARRAY['bíceps femoral','quadríceps','glúteo médio']::text[],
    'composto', 'push', 'lunge',
    'iniciante', true, 'sagital',
    3, '10-12', 60,
    ARRAY['hipertrofia','forca','fundamental']::text[],
    ARRAY['reverse lunge glúteo','afundo para trás','lunge reverso']::text[],
    ARRAY['Fique em pé com pés juntos, core ativado','Dê um passo longo para trás com uma perna posicionando o joelho traseiro próximo ao chão','Incline levemente o tronco à frente para aumentar o recrutamento do glúteo anterior','Volte à posição inicial empurrando o calcanhar dianteiro contra o chão']::text[],
    ARRAY['Dar passo muito curto reduzindo o recrutamento do glúteo','Deixar o joelho dianteiro avançar muito além da ponta do pé','Não tocar suavemente o joelho traseiro no chão na amplitude completa']::text[],
    'free', true
  ),

  (
    'Bulgarian split squat',
    'bulgarian-split-squat',
    'gluteo', 'halteres',
    ARRAY['glúteo máximo','quadríceps']::text[],
    ARRAY['glúteo médio','bíceps femoral','eretores espinhais']::text[],
    'composto', 'push', 'lunge',
    'intermediario', true, 'sagital',
    4, '8-12', 90,
    ARRAY['forca','hipertrofia','fundamental']::text[],
    ARRAY['agachamento búlgaro','split squat búlgaro','rear foot elevated split squat']::text[],
    ARRAY['Posicione o pé traseiro no banco com calcanhar ou peito do pé','Pé dianteiro suficientemente à frente para o joelho não passar da ponta do pé','Desça o joelho traseiro em direção ao chão mantendo o tronco ereto','Empurre pelo calcanhar dianteiro para subir ativando glúteo e quadríceps']::text[],
    ARRAY['Posicionar o pé dianteiro perto demais do banco','Deixar o tronco inclinar para frente excessivamente','Não descer profundo o suficiente para ativar o glúteo máximo']::text[],
    'pro', true
  ),

  (
    'Agachamento com banda de resistência',
    'agachamento-com-banda-de-resistencia',
    'gluteo', 'banda',
    ARRAY['glúteo máximo','glúteo médio','quadríceps']::text[],
    ARRAY['bíceps femoral','eretores espinhais']::text[],
    'composto', 'push', 'squat',
    'iniciante', false, 'sagital',
    3, '15-20', 60,
    ARRAY['hipertrofia','resistencia','forca']::text[],
    ARRAY['squat banda','agachamento mini-band','agachamento elástico glúteo']::text[],
    ARRAY['Posicione a banda acima dos joelhos ou ao redor dos quadris para resistência externa','Pés na largura dos ombros com pontas levemente para fora','Agache empurrando os joelhos contra a banda resistindo ao colapso interno','Suba apertando o glúteo no topo e resistindo à tração da banda']::text[],
    ARRAY['Deixar os joelhos colapsarem para dentro cedendo à banda','Não usar tensão suficiente na banda (muito frouxa)','Perder profundidade de agachamento por compensação com a banda']::text[],
    'free', true
  ),

  (
    'Glúteo isométrico com banda',
    'gluteo-isometrico-com-banda',
    'gluteo', 'banda',
    ARRAY['glúteo médio','glúteo mínimo']::text[],
    ARRAY['tensor da fáscia lata','glúteo máximo']::text[],
    'isolado', 'static', 'core',
    'iniciante', false, 'frontal',
    3, '30s', 45,
    ARRAY['isometrico','resistencia']::text[],
    ARRAY['isométrico glúteo médio','clamshell isométrico','gluteo médio banda estático']::text[],
    ARRAY['Deite de lado com a banda posicionada acima dos joelhos','Quadril flexionado a 45 graus e joelhos sobrepostos','Abra os joelhos separando-os contra a banda até o ângulo de trabalho','Mantenha a posição isométrica durante o tempo determinado sem oscilações']::text[],
    ARRAY['Deixar o quadril superior rotar para trás','Não manter a tensão constante na banda durante o isométrico','Usar banda com resistência muito leve sem desafio muscular']::text[],
    'free', true
  ),

  (
    'Clamshell com banda',
    'clamshell-com-banda',
    'gluteo', 'banda',
    ARRAY['glúteo médio','glúteo mínimo']::text[],
    ARRAY['piriforme','tensor da fáscia lata']::text[],
    'isolado', 'pull', 'rotation',
    'iniciante', true, 'frontal',
    3, '15-20', 45,
    ARRAY['hipertrofia','mobilidade','resistencia']::text[],
    ARRAY['clamshell','molusco','abertura lateral com banda']::text[],
    ARRAY['Deite de lado com a banda acima dos joelhos e quadris flexionados a 45 graus','Mantenha os calcanhares unidos e abra o joelho superior como uma concha abrindo','Suba até o limite da amplitude sem rotação do quadril superior','Retorne lentamente resistindo à banda sem deixar o joelho cair rápido']::text[],
    ARRAY['Rotar o quadril superior para trás ao abrir o joelho','Usar amplitude além do que o glúteo médio controla isoladamente','Fazer o movimento muito rápido sem contração no pico']::text[],
    'free', true
  ),

  (
    'Step-up no banco com halteres',
    'step-up-no-banco-com-halteres',
    'gluteo', 'halteres',
    ARRAY['glúteo máximo','quadríceps']::text[],
    ARRAY['glúteo médio','bíceps femoral','eretores espinhais']::text[],
    'composto', 'push', 'lunge',
    'iniciante', true, 'sagital',
    3, '10-12', 60,
    ARRAY['forca','hipertrofia','funcional']::text[],
    ARRAY['step up banco','subida no banco','step up halteres']::text[],
    ARRAY['Posicione o pé completo sobre o banco com o calcanhar firmemente apoiado','Segure os halteres nas laterais com braços estendidos','Empurre pelo calcanhar para subir sem impulso da perna que fica no chão','Desça controlando o peso até o pé traseiro tocar suavemente o chão']::text[],
    ARRAY['Usar o pé do chão para impulsionar a subida ao invés do calcanhar do banco','Banco muito alto que compromete o alinhamento do joelho','Inclinar o tronco excessivamente para compensar']::text[],
    'free', true
  ),

  (
    'Extensão de quadril em quatro apoios com banda',
    'extensao-de-quadril-quatro-apoios-com-banda',
    'gluteo', 'banda',
    ARRAY['glúteo máximo']::text[],
    ARRAY['bíceps femoral','eretores espinhais']::text[],
    'isolado', 'pull', 'hinge',
    'iniciante', true, 'sagital',
    3, '15-20', 45,
    ARRAY['hipertrofia','resistencia']::text[],
    ARRAY['donkey kick banda','extensão quadril banda','glúteo máximo banda quatro apoios']::text[],
    ARRAY['Posicione em quatro apoios com a banda ao redor do pé da perna trabalhada e fixada à frente','Mantenha coluna neutra e core ativado durante todo o exercício','Estenda o quadril para trás e para cima resistindo à tensão da banda','Contraia o glúteo no topo e retorne controlando sem deixar a banda puxar o quadril à frente']::text[],
    ARRAY['Rotar o quadril para o lado ao estender','Arquear excessivamente a lombar para ganhar amplitude','Executar com velocidade sem controle da banda']::text[],
    'free', true
  ),

  (
    'Glúteo no TRX (hip hinge suspenso)',
    'gluteo-no-trx-hip-hinge-suspenso',
    'gluteo', 'TRX',
    ARRAY['glúteo máximo']::text[],
    ARRAY['bíceps femoral','core','eretores espinhais']::text[],
    'composto', 'push', 'hinge',
    'intermediario', false, 'sagital',
    3, '12-15', 60,
    ARRAY['forca','hipertrofia','mobilidade']::text[],
    ARRAY['TRX hip hinge','TRX glute bridge','suspensão glúteo']::text[],
    ARRAY['Deite de costas com calcanhares nos pegadores do TRX e quadril no chão','Pressione os calcanhares contra as alças elevando o quadril pelo drive do glúteo','Mantenha o tronco e os joelhos alinhados no pico da contração','Retorne lentamente controlando a instabilidade das alças']::text[],
    ARRAY['Não ativar o core pra estabilizar as alças instáveis','Deixar os joelhos flectirem demais mudando o padrão de hinge','Executar rápido sem aproveitar a instabilidade para recrutamento muscular maior']::text[],
    'pro', true
  ),

  (
    'Lateral band walk',
    'lateral-band-walk',
    'gluteo', 'banda',
    ARRAY['glúteo médio','glúteo mínimo']::text[],
    ARRAY['tensor da fáscia lata','quadríceps']::text[],
    'isolado', 'static', 'rotation',
    'iniciante', false, 'frontal',
    3, '20 passos', 45,
    ARRAY['resistencia','mobilidade','funcional']::text[],
    ARRAY['caminhada lateral banda','monster walk','band walk lateral']::text[],
    ARRAY['Posicione a banda acima dos joelhos e semi-agache com coluna neutra','Dê passos laterais mantendo a banda sempre tensionada — não aproxime os pés completamente','Mantenha o semi-agachamento durante toda a sequência de passos','Repita para ambos os lados com passos iguais']::text[],
    ARRAY['Deixar os pés juntarem completamente aliviando a tensão da banda','Ficar muito ereto perdendo o semi-agachamento de trabalho','Fazer passos muito curtos sem tensão adequada na banda']::text[],
    'free', true
  ),

  (
    'Hip thrust isométrico',
    'hip-thrust-isometrico',
    'gluteo', 'peso corporal',
    ARRAY['glúteo máximo']::text[],
    ARRAY['bíceps femoral','eretores espinhais']::text[],
    'isolado', 'static', 'hinge',
    'iniciante', false, 'sagital',
    3, '45s', 45,
    ARRAY['isometrico','resistencia','hipertrofia']::text[],
    ARRAY['isométrico glúteo','ponte isométrica','hip bridge hold']::text[],
    ARRAY['Apoie as escápulas no banco e eleve o quadril até extensão completa','Contraia o glúteo maximamente e mantenha a posição sem oscilar','Respire de forma controlada sem deixar o quadril cair durante a expiração','Mantenha os joelhos a 90 graus durante todo o isométrico']::text[],
    ARRAY['Deixar o quadril ceder aos poucos durante a manutenção','Hiperextender a lombar no topo em vez de contração pura do glúteo','Não ativar o glúteo maximamente antes de iniciar a contagem']::text[],
    'free', true
  ),

  (
    'Agachamento com salto',
    'agachamento-com-salto',
    'gluteo', 'peso corporal',
    ARRAY['glúteo máximo','quadríceps']::text[],
    ARRAY['bíceps femoral','glúteo médio','gastrocnêmio']::text[],
    'composto', 'push', 'squat',
    'intermediario', false, 'sagital',
    3, '10-12', 75,
    ARRAY['explosivo','potencia','forca']::text[],
    ARRAY['jump squat','agachamento explosivo','squat jump']::text[],
    ARRAY['Posicione os pés na largura dos ombros com pontas levemente para fora','Agache até a coxa paralela ao chão mantendo o tronco ereto','Exploda verticalmente através do quadril e dos tornozelos saindo do chão','Aterrisse suavemente no médio pé, absorvendo o impacto no agachamento']::text[],
    ARRAY['Aterrissar no calcanhar sem absorção de impacto','Não atingir profundidade adequada antes do salto','Joelhos colapsarem para dentro na aterrissagem']::text[],
    'pro', true
  ),

  (
    'Agachamento búlgaro com barra',
    'agachamento-bulgaro-com-barra',
    'gluteo', 'barra',
    ARRAY['glúteo máximo','quadríceps']::text[],
    ARRAY['glúteo médio','bíceps femoral','eretores espinhais']::text[],
    'composto', 'push', 'lunge',
    'avancado', true, 'sagital',
    4, '6-8', 120,
    ARRAY['forca','hipertrofia','potencia']::text[],
    ARRAY['split squat búlgaro barra','RFESS barra','bulgarian squat barra']::text[],
    ARRAY['Posicione a barra nas costas (trapézio alto ou baixo) e o pé traseiro no banco','Pé dianteiro à frente suficiente para joelho não passar da ponta do pé na descida','Desça controlando o joelho traseiro em direção ao chão mantendo tronco ereto','Suba empurrando pelo calcanhar dianteiro — glúteo e quadríceps como motores']::text[],
    ARRAY['Colocar o pé dianteiro muito perto do banco','Deixar o joelho dianteiro colapsar para dentro na subida','Usar carga antes de dominar o movimento com peso corporal ou halteres']::text[],
    'master', true
  ),

-- ============================================================
-- ABDOMEN (+22)
-- ============================================================

  (
    'Prancha frontal com elevação de braço',
    'prancha-frontal-com-elevacao-de-braco',
    'abdomen', 'peso corporal',
    ARRAY['transverso abdominal','oblíquo externo']::text[],
    ARRAY['reto abdominal','eretores espinhais','glúteo máximo']::text[],
    'isolado', 'static', 'core',
    'intermediario', true, 'sagital',
    3, '8-10', 60,
    ARRAY['core','isometrico','antirotacao']::text[],
    ARRAY['prancha dinâmica','plank braço elevado','anti-rotação prancha']::text[],
    ARRAY['Inicie em prancha frontal com cotovelos ou mãos no chão','Ative o core maximamente e estabilize o quadril sem oscilação','Eleve um braço à frente mantendo o quadril completamente nivelado','Retorne e alterne os braços mantendo o tronco como uma tábua']::text[],
    ARRAY['Deixar o quadril rotar ao elevar o braço','Prender a respiração durante a fase de elevação','Elevar demais o braço perdendo estabilidade escapular']::text[],
    'free', true
  ),

  (
    'Prancha frontal com elevação de perna',
    'prancha-frontal-com-elevacao-de-perna',
    'abdomen', 'peso corporal',
    ARRAY['transverso abdominal','glúteo máximo']::text[],
    ARRAY['reto abdominal','eretores espinhais','oblíquo externo']::text[],
    'isolado', 'static', 'core',
    'intermediario', true, 'sagital',
    3, '8-10', 60,
    ARRAY['core','isometrico']::text[],
    ARRAY['plank perna elevada','prancha unilateral perna','plank leg raise']::text[],
    ARRAY['Assuma a posição de prancha frontal com corpo alinhado do calcanhar ao ombro','Contraia o core e eleve uma perna sem mover o quadril ou o tronco','Mantenha a perna elevada por 2 segundos e retorne com controle','Alterne as pernas mantendo a estabilidade lombo-pélvica']::text[],
    ARRAY['Elevar o quadril do lado que permanece no chão','Arquear a lombar ao elevar a perna','Prender a respiração durante a contração']::text[],
    'free', true
  ),

  (
    'Prancha dinâmica (plank to push-up)',
    'prancha-dinamica-plank-to-push-up',
    'abdomen', 'peso corporal',
    ARRAY['reto abdominal','transverso abdominal']::text[],
    ARRAY['oblíquo externo','tríceps','peitoral']::text[],
    'composto', 'push', 'core',
    'intermediario', false, 'sagital',
    3, '10-12', 60,
    ARRAY['core','forca','resistencia']::text[],
    ARRAY['plank to push up','prancha dinâmica','up-down plank']::text[],
    ARRAY['Inicie na prancha no cotovelo e suba para a prancha na mão um braço de cada vez','Mantenha o quadril nivelado resistindo à rotação durante a transição','Desça de volta ao cotovelo com controle um braço de cada vez','Alterne o braço que lidera a subida a cada repetição']::text[],
    ARRAY['Rotar o quadril durante a transição sobe-desce','Mover muito rápido sem estabilidade do core','Não alternar o braço líder causando desequilíbrio muscular']::text[],
    'pro', true
  ),

  (
    'Dead bug',
    'dead-bug',
    'abdomen', 'peso corporal',
    ARRAY['transverso abdominal','reto abdominal']::text[],
    ARRAY['oblíquo interno','eretores espinhais']::text[],
    'isolado', 'static', 'core',
    'iniciante', true, 'sagital',
    3, '8-10', 60,
    ARRAY['core','antiextensao','mobilidade']::text[],
    ARRAY['dead bug','bug morto','anti-extensão lombar']::text[],
    ARRAY['Deite de costas com braços estendidos para o teto e quadris e joelhos a 90 graus','Pressione a lombar contra o chão ativando o transverso abdominal','Estenda um braço para trás e a perna oposta para baixo simultaneamente mantendo a lombar no chão','Retorne e alterne os lados controlando a estabilidade lombar']::text[],
    ARRAY['Deixar a lombar arquear ao estender os membros','Estender a perna mais do que o core permite manter a lombar plana','Prender a respiração — o exercício exige expiração controlada']::text[],
    'free', true
  ),

  (
    'Abdominal supra com bola suíça',
    'abdominal-supra-com-bola-suica',
    'abdomen', 'swiss-ball',
    ARRAY['reto abdominal']::text[],
    ARRAY['oblíquo externo','oblíquo interno','transverso abdominal']::text[],
    'isolado', 'pull', 'core',
    'iniciante', false, 'sagital',
    3, '12-15', 60,
    ARRAY['hipertrofia','core','mobilidade']::text[],
    ARRAY['crunch bola suíça','abdominal swiss ball','crunch fitball']::text[],
    ARRAY['Sente na bola e deite arqueando levemente sobre ela com lombar apoiada','Mãos atrás da cabeça ou cruzadas no peito','Flexione o tronco trazendo as costelas em direção ao quadril usando apenas o reto abdominal','Desça estendendo completamente sobre a curvatura da bola para maior amplitude']::text[],
    ARRAY['Puxar o pescoço com as mãos durante a flexão','Não usar a amplitude extra que a bola oferece na fase excêntrica','Balançar com impulso em vez de controlar toda a amplitude']::text[],
    'free', true
  ),

  (
    'Abdominal na polia com rotação',
    'abdominal-na-polia-com-rotacao',
    'abdomen', 'polia',
    ARRAY['oblíquo externo','oblíquo interno']::text[],
    ARRAY['reto abdominal','transverso abdominal']::text[],
    'isolado', 'pull', 'rotation',
    'intermediario', false, 'transversal',
    3, '12-15', 60,
    ARRAY['core','rotacao','hipertrofia']::text[],
    ARRAY['woodchop polia','lenhador oblíquo','rotação polia abdominal']::text[],
    ARRAY['Posicione-se de lado para a polia com os pés na largura dos ombros','Segure a corda ou alça com ambas as mãos do lado da polia','Rotacione o tronco afastando as mãos da polia mantendo os braços semi-estendidos','Retorne controlando a rotação sem deixar a polia puxar de volta']::text[],
    ARRAY['Usar só os braços sem rotação do tronco','Mover os quadris junto com o tronco perdendo a especificidade dos oblíquos','Fazer a rotação com velocidade excessiva sem controle']::text[],
    'pro', true
  ),

  (
    'Elevação de pernas no banco',
    'elevacao-de-pernas-no-banco',
    'abdomen', 'banco',
    ARRAY['reto abdominal','oblíquo interno']::text[],
    ARRAY['transverso abdominal','iliopsoas']::text[],
    'isolado', 'pull', 'core',
    'intermediario', false, 'sagital',
    3, '12-15', 60,
    ARRAY['core','hipertrofia']::text[],
    ARRAY['leg raise banco','abdominal infra banco','elevação pernas sentado']::text[],
    ARRAY['Sente na ponta do banco segurando as laterais para suporte','Inclina o tronco levemente para trás com coluna neutra','Eleve as pernas estendidas até 90 graus ou joelhos ao peito','Desça controlando a lombar sem deixar as pernas cair com impulso']::text[],
    ARRAY['Jogar o tronco para trás para compensar as pernas','Deixar a lombar arquear excessivamente na descida','Usar impulso para subir as pernas em vez de contração abdominal']::text[],
    'free', true
  ),

  (
    'Elevação de pernas na barra fixa',
    'elevacao-de-pernas-na-barra-fixa',
    'abdomen', 'barra',
    ARRAY['reto abdominal','oblíquo interno']::text[],
    ARRAY['transverso abdominal','iliopsoas','latíssimo do dorso']::text[],
    'composto', 'pull', 'core',
    'avancado', false, 'sagital',
    3, '8-12', 75,
    ARRAY['core','hipertrofia','forca']::text[],
    ARRAY['hanging leg raise','elevação pernas barra','toes to bar']::text[],
    ARRAY['Suspenda-se na barra com pegada pronada e ombros baixos','Ative o core e flexione os quadris elevando as pernas até 90 graus (ou mais)','Controle a descida sem balançar o corpo — movimento puramente de quadril e abdômen','Para a versão avançada (toes to bar), toque a barra com os pés na subida']::text[],
    ARRAY['Balançar o corpo para ganhar impulso','Usar os braços para subir em vez de força abdominal','Descer as pernas sem controle criando impulso para a próxima rep']::text[],
    'pro', true
  ),

  (
    'Abdominal oblíquo com haltere (side bend)',
    'abdominal-obliquo-com-haltere-side-bend',
    'abdomen', 'halteres',
    ARRAY['oblíquo externo','oblíquo interno']::text[],
    ARRAY['quadrado lombar','transverso abdominal']::text[],
    'isolado', 'pull', 'core',
    'iniciante', true, 'frontal',
    3, '12-15', 45,
    ARRAY['hipertrofia','core']::text[],
    ARRAY['side bend','inclinação lateral','oblíquo haltere']::text[],
    ARRAY['Fique em pé com o haltere em uma das mãos e a outra na cabeça','Incline lateralmente com controle descendo o haltere ao longo da perna','Suba usando o oblíquo oposto ao haltere sem usar impulso','Repita o número de repetições e troque de lado']::text[],
    ARRAY['Não controlar a fase excêntrica (caída lateral)','Rotar o tronco durante a flexão lateral','Usar carga tão pesada que limita a amplitude']::text[],
    'free', true
  ),

  (
    'Russian twist',
    'russian-twist',
    'abdomen', 'peso corporal',
    ARRAY['oblíquo externo','oblíquo interno']::text[],
    ARRAY['reto abdominal','transverso abdominal']::text[],
    'isolado', 'pull', 'rotation',
    'iniciante', false, 'transversal',
    3, '20 toques', 45,
    ARRAY['core','rotacao','resistencia']::text[],
    ARRAY['russian twist','torção russa','oblíquo rotação sentado']::text[],
    ARRAY['Sente com joelhos semiflexionados e tronco a 45 graus — quadril como fulcro','Mãos unidas à frente ou segurando carga leve','Rotacione o tronco de lado a lado mantendo o tronco inclinado sem oscilar','Cada toque em um lado conta como uma repetição']::text[],
    ARRAY['Mover só os braços sem rotação real do tronco','Perder o ângulo de 45 graus ficando muito ereto ou muito deitado','Prender a respiração durante as rotações']::text[],
    'free', true
  ),

  (
    'Russian twist com medicine ball',
    'russian-twist-com-medicine-ball',
    'abdomen', 'anilha',
    ARRAY['oblíquo externo','oblíquo interno']::text[],
    ARRAY['reto abdominal','transverso abdominal']::text[],
    'isolado', 'pull', 'rotation',
    'intermediario', false, 'transversal',
    3, '15-20', 60,
    ARRAY['core','rotacao','hipertrofia']::text[],
    ARRAY['russian twist peso','rotação russa anilha','twist abdominal anilha']::text[],
    ARRAY['Execute o Russian Twist segurando uma anilha ou medicine ball','Mantenha os pés elevados ou no chão conforme a dificuldade desejada','Toque a carga lateralmente de cada lado fazendo o tronco rotacionar ativamente','Controle a velocidade — mais lento = mais recrutamento dos oblíquos']::text[],
    ARRAY['Jogar a carga de um lado para o outro sem controle rotacional','Usar peso muito elevado comprometendo a técnica de rotação','Prender a respiração durante as rotações consecutivas']::text[],
    'pro', true
  ),

  (
    'Abdominal no slider (mountain climber lento)',
    'abdominal-no-slider-mountain-climber-lento',
    'abdomen', 'slider',
    ARRAY['transverso abdominal','reto abdominal']::text[],
    ARRAY['oblíquo externo','quadríceps','eretores espinhais']::text[],
    'composto', 'pull', 'core',
    'intermediario', false, 'sagital',
    3, '10-12', 60,
    ARRAY['core','resistencia','antiextensao']::text[],
    ARRAY['mountain climber slider','sliders abdômen','mountain climber lento']::text[],
    ARRAY['Inicie na posição de prancha alta com sliders sob os pés','Ative o core e puxe um joelho em direção ao peito deslizando o slider','Estenda de volta lentamente controlando a lombar durante a extensão','Alterne as pernas mantendo o quadril nivelado e o core ativado']::text[],
    ARRAY['Elevar o quadril ao puxar o joelho','Deixar a lombar ceder durante a extensão da perna','Fazer o movimento rápido perdendo o benefício anti-extensão']::text[],
    'pro', true
  ),

  (
    'Pallof press (anti-rotação)',
    'pallof-press-anti-rotacao',
    'abdomen', 'polia',
    ARRAY['transverso abdominal','oblíquo externo','oblíquo interno']::text[],
    ARRAY['reto abdominal','eretores espinhais','glúteo médio']::text[],
    'isolado', 'push', 'core',
    'intermediario', false, 'transversal',
    3, '10-12', 60,
    ARRAY['core','antirotacao','isometrico']::text[],
    ARRAY['pallof press','anti-rotação polia','pressão anti-rotação']::text[],
    ARRAY['Posicione-se de lado para a polia na altura do peito segurando a alça com ambas as mãos','Afaste-se da polia até criar tensão e posicione pés na largura dos ombros','Empurre a alça para frente estendendo os braços resistindo à rotação do tronco','Mantenha a posição por 2 segundos e retorne sem deixar a polia rotar o tronco']::text[],
    ARRAY['Deixar o tronco rotar ao estender os braços','Ficar muito próximo da polia sem tensão adequada','Usar os braços para resistir em vez do core (ceder o tronco)']::text[],
    'master', true
  ),

  (
    'Rollout com roda abdominal no joelho',
    'rollout-roda-abdominal-no-joelho',
    'abdomen', 'peso corporal',
    ARRAY['reto abdominal','transverso abdominal']::text[],
    ARRAY['eretores espinhais','latíssimo do dorso','oblíquo externo']::text[],
    'composto', 'pull', 'core',
    'intermediario', false, 'sagital',
    3, '8-10', 75,
    ARRAY['core','antiextensao','forca']::text[],
    ARRAY['ab wheel joelhos','rollout abdominal joelhos','roda abdominal regressão']::text[],
    ARRAY['Ajoelhe-se segurando a roda abdominal à frente com core ativado','Role para frente lentamente mantendo a lombar neutra — não afundar ou arquear','Vá até a amplitude que o core suporta sem perder a posição espinhal','Puxe de volta para a posição inicial acionando o reto abdominal e o latíssimo']::text[],
    ARRAY['Deixar a lombar afundar durante o roll para frente','Ir além da amplitude que o core controla','Puxar de volta com os braços em vez do abdômen']::text[],
    'pro', true
  ),

  (
    'Prancha lateral com elevação de quadril',
    'prancha-lateral-com-elevacao-de-quadril',
    'abdomen', 'peso corporal',
    ARRAY['oblíquo externo','oblíquo interno']::text[],
    ARRAY['glúteo médio','transverso abdominal']::text[],
    'isolado', 'static', 'core',
    'intermediario', true, 'frontal',
    3, '12-15', 60,
    ARRAY['core','forca','antiflexao']::text[],
    ARRAY['side plank dip','prancha lateral dinâmica','oblíquo prancha lateral']::text[],
    ARRAY['Assuma a posição de prancha lateral no antebraço com corpo alinhado','Desça o quadril até próximo ao chão sem tocar','Suba o quadril acima da linha do corpo usando os oblíquos ativamente','Retorne ao neutro com controle — cada baixo e alto é uma repetição']::text[],
    ARRAY['Rotacionar o tronco ao elevar o quadril','Descer o quadril além da capacidade de controle','Não manter a escápula estável no cotovelo de apoio']::text[],
    'pro', true
  ),

  (
    'Abdominal infra com slider',
    'abdominal-infra-com-slider',
    'abdomen', 'slider',
    ARRAY['reto abdominal','transverso abdominal']::text[],
    ARRAY['oblíquo interno','iliopsoas']::text[],
    'isolado', 'pull', 'core',
    'intermediario', false, 'sagital',
    3, '10-12', 60,
    ARRAY['core','hipertrofia','antiextensao']::text[],
    ARRAY['pike slider','pique com slider','abdominal infra sliders']::text[],
    ARRAY['Inicie na posição de prancha alta com sliders sob os pés','Puxe os pés em direção às mãos elevando o quadril em V (posição de pique)','Mantenha os joelhos estendidos durante toda a amplitude','Retorne estendendo as pernas até a posição inicial com controle da lombar']::text[],
    ARRAY['Dobrar os joelhos ao puxar para facilitar o movimento','Deixar a lombar afundar na posição de prancha','Fazer o pique jogando o quadril de forma abrupta']::text[],
    'pro', true
  ),

  (
    'Abdominal curto isométrico',
    'abdominal-curto-isometrico',
    'abdomen', 'peso corporal',
    ARRAY['reto abdominal']::text[],
    ARRAY['oblíquo externo','transverso abdominal']::text[],
    'isolado', 'static', 'core',
    'iniciante', false, 'sagital',
    3, '30s', 45,
    ARRAY['isometrico','resistencia','core']::text[],
    ARRAY['crunch isométrico','abdominal hold','flexão tronco isométrico']::text[],
    ARRAY['Deite de costas com joelhos a 90 graus e mãos atrás da cabeça','Eleve o tronco até 30 graus do chão — posição de crunch parcial','Mantenha a contração isométrica respirando normalmente durante o tempo','Não use a cervical para manter a posição — o trabalho é do abdômen']::text[],
    ARRAY['Prender a respiração durante todo o isométrico','Usar o pescoço como alavanca para elevar o tronco','Deixar o tronco cair gradualmente durante o isométrico']::text[],
    'free', true
  ),

  (
    'Tesoura abdominal',
    'tesoura-abdominal',
    'abdomen', 'peso corporal',
    ARRAY['reto abdominal','oblíquo interno']::text[],
    ARRAY['transverso abdominal','iliopsoas']::text[],
    'isolado', 'static', 'core',
    'iniciante', false, 'sagital',
    3, '15-20', 45,
    ARRAY['core','resistencia','antiextensao']::text[],
    ARRAY['scissor kicks','tesoura pernas','flutter kicks']::text[],
    ARRAY['Deite de costas com mãos sob o glúteo para apoio lombar','Eleve as pernas a 45 graus do chão com core ativado','Alterne as pernas em movimento de tesoura mantendo-as estendidas','Mantenha a lombar pressionada contra o chão durante toda a série']::text[],
    ARRAY['Deixar a lombar arquear ao perto do chão','Dobrar os joelhos para facilitar sem manter a tensão abdominal','Fazer o movimento rápido sem controle das pernas']::text[],
    'free', true
  ),

  (
    'V-up',
    'v-up',
    'abdomen', 'peso corporal',
    ARRAY['reto abdominal','oblíquo externo']::text[],
    ARRAY['transverso abdominal','iliopsoas','quadríceps']::text[],
    'composto', 'pull', 'core',
    'avancado', false, 'sagital',
    3, '10-15', 60,
    ARRAY['core','hipertrofia','forca']::text[],
    ARRAY['jackknife','V sit up','canivete abdominal']::text[],
    ARRAY['Deite de costas com braços estendidos atrás da cabeça e pernas estendidas','Simultaneamente eleve as pernas e o tronco formando um V no pico','Toque as mãos nos pés ou tornozelos no ponto máximo de contração','Retorne lentamente baixando tronco e pernas de volta ao chão com controle']::text[],
    ARRAY['Jogar os braços para a frente com impulso sem controlar o core','Dobrar os joelhos para facilitar o V','Não controlar a descida de tronco e pernas — fase excêntrica é fundamental']::text[],
    'pro', true
  ),

  (
    'Abdominal com rolamento (ab rollout em pé)',
    'ab-rollout-em-pe',
    'abdomen', 'peso corporal',
    ARRAY['reto abdominal','transverso abdominal']::text[],
    ARRAY['latíssimo do dorso','eretores espinhais','oblíquo externo']::text[],
    'composto', 'pull', 'core',
    'avancado', false, 'sagital',
    3, '5-8', 90,
    ARRAY['core','forca','antiextensao']::text[],
    ARRAY['ab wheel em pé','standing ab rollout','roda abdominal em pé']::text[],
    ARRAY['Fique em pé com a roda abdominal no chão à frente dos pés','Role para frente descendo o tronco próximo ao chão com core máximo','Mantenha a lombar neutra resistindo à extensão durante todo o roll','Puxe de volta à posição inicial ativando fortemente o reto abdominal']::text[],
    ARRAY['Deixar a lombar ceder criando hiperlordose durante o roll','Fazer sem base suficiente — dominar a versão de joelhos antes','Puxar de volta com os braços em vez do core']::text[],
    'master', true
  ),

  (
    'Hollow body rock',
    'hollow-body-rock',
    'abdomen', 'peso corporal',
    ARRAY['reto abdominal','transverso abdominal']::text[],
    ARRAY['oblíquo externo','glúteo máximo','quadríceps']::text[],
    'isolado', 'static', 'core',
    'intermediario', false, 'sagital',
    3, '30s', 60,
    ARRAY['core','isometrico','antiextensao']::text[],
    ARRAY['hollow body','banana shape','hollow rock']::text[],
    ARRAY['Deite de costas com braços estendidos atrás da cabeça e pernas estendidas','Eleve braços, ombros e pernas do chão mantendo a posição em C côncavo','Mantenha a lombar pressionada contra o chão — sem espaço entre lombar e chão','Para o rock: balance suavemente frente e trás mantendo o shape de banana']::text[],
    ARRAY['Deixar a lombar sair do chão na versão estática','Abrir a posição (V em vez de C côncavo) perdendo o hollow shape','Elevar muito as pernas perdendo a tensão abdominal']::text[],
    'free', true
  ),

  (
    'Abdominal infra com miniband',
    'abdominal-infra-com-miniband',
    'abdomen', 'banda',
    ARRAY['reto abdominal','transverso abdominal']::text[],
    ARRAY['oblíquo interno','iliopsoas']::text[],
    'isolado', 'pull', 'core',
    'iniciante', false, 'sagital',
    3, '12-15', 45,
    ARRAY['core','resistencia','antiextensao']::text[],
    ARRAY['leg raise miniband','elevação pernas banda','infra abdominal banda elástica']::text[],
    ARRAY['Deite de costas com miniband ao redor dos pés e pernas a 90 graus','Pressione a lombar contra o chão ativando o transverso abdominal','Desça as pernas estendidas resistindo à banda até o ângulo que suporta sem arquear','Retorne puxando as pernas até 90 graus usando o reto abdominal']::text[],
    ARRAY['Deixar a lombar arquear ao descer as pernas','Usar a banda apenas na subida sem resistência controlada na descida','Dobrar os joelhos para facilitar o movimento']::text[],
    'free', true
  )

ON CONFLICT DO NOTHING;
