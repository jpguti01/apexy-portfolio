"use client";

import { useEffect, useMemo } from "react";
import { useMessages } from "next-intl";

/**
 * Transitional safety net for legacy product surfaces that still render copy
 * directly in JSX. New work must use next-intl; this keeps a locale change
 * from leaving a mixed-language interface while those modules are migrated.
 */
const ENGLISH_COPY: Record<string, string> = {
  "Nova conversa": "New conversation",
  "Buscar conversa...": "Search conversations...",
  "Ultimos 30 dias": "Last 30 days",
  "Ultimos 7 dias": "Last 7 days",
  "Ontem": "Yesterday",
  "Hoje": "Today",
  "Contexto carregado": "Loaded context",
  "Tools disponiveis": "Available tools",
  "Selecione um paciente pra carregar o contexto.": "Select a patient to load context.",
  "Selecione um paciente ou lead pra habilitar as acoes.": "Select a patient or lead to enable actions.",
  "Acoes aprovadas aparecem aqui.": "Approved actions appear here.",
  "Audit log · hoje": "Audit log · today",
  "Apex ta ouvindo.": "Apex is listening.",
  "Cole dados do paciente ou escolha um atalho.": "Paste patient data or choose a shortcut.",
  "Toda acao e revisada antes de salvar.": "Every action is reviewed before saving.",
  "Comece com um prompt rapido": "Start with a quick prompt",
  "Calcular necessidade energetica": "Calculate energy needs",
  "Cutting com preservacao de massa magra": "Cutting while preserving lean mass",
  "Bulking lean - ganho de massa": "Lean bulking - muscle gain",
  "Distribuicao de macros AMDR": "AMDR macro distribution",
  "Treino hipertrofia (volume Schoenfeld)": "Hypertrophy training (Schoenfeld volume)",
  "Recomposicao corporal": "Body recomposition",
  "Retorno ao treino pos-lesao": "Return to training after injury",
  "Low-FODMAP - fase 1 (eliminacao)": "Low-FODMAP - phase 1 (elimination)",
  "Selecionar contexto...": "Select context...",
  "Selecionar paciente...": "Select patient...",
  "Selecionar lead...": "Select lead...",
  "Selecionar pagamento...": "Select payment...",
  "Cole plano nutricional, treino, composicao corporal - ou pergunte sobre o paciente...": "Paste a nutrition plan, workout, or body composition data - or ask about the patient...",
  "Enter para enviar": "Enter to send",
  "Shift+Enter nova linha": "Shift+Enter for a new line",
  "Anexar arquivo": "Attach file",
  "Seu saldo de pontos, recompensas disponiveis e historico. Voce ganha por uso, troca por beneficios reais.": "Your points balance, available rewards, and history. Earn through use and exchange points for real benefits.",
  "Saldo atual": "Current balance",
  "Multiplicador": "Multiplier",
  "Missoes da semana": "Weekly missions",
  "Concluidas": "Completed",
  "Publice 1 conteudo no catalogo": "Publish 1 item in the catalog",
  "Receba 1 avaliacao 5★": "Receive 1 five-star review",
  "Receba 2 avaliacoes 5★": "Receive 2 five-star reviews",
  "Voce cresce, a gente recompensa.": "You grow, we reward you.",
  "Como ganhar pontos": "How to earn points",
  "Como trocar": "How to redeem",
  "Niveis e perks": "Levels and perks",
  "Perguntas frequentes": "Frequently asked questions",
  "Posso mudar de plano a qualquer momento?": "Can I change plans at any time?",
  "Tem fidelidade ou multa por cancelamento?": "Is there a commitment or cancellation fee?",
  "Como funciona o trial de 14 dias?": "How does the 14-day trial work?",
  "Como funciona o Apex Rewards?": "How does Apex Rewards work?",
  "Quanto vale 1 ponto Apex?": "What is 1 Apex point worth?",
  "Como funciona o programa de indicacao?": "How does the referral program work?",
  "Quanto custa adicionar profissionais no Master?": "How much does it cost to add professionals to Master?",
  "Quem fica com a propriedade dos dados?": "Who owns the data?",
  "Quando faz sentido o plano Sob Medida?": "When does a custom plan make sense?",
  "Agenda": "Schedule",
  "Exportar (.ics)": "Export (.ics)",
  "Nova consulta": "New appointment",
  "Semana": "Week",
  "Lista": "List",
  "Recorrencia": "Recurrence",
  "Meus pacientes": "My patients",
  "pacientes vinculados a voce": "patients linked to you",
  "Buscar por nome ou objetivo...": "Search by name or goal...",
  "Mais recentes primeiro": "Most recent first",
  "Todos": "All",
  "Ativos (3d)": "Active (3d)",
  "Inativos (5d)": "Inactive (5d)",
  "Sem check-in": "No check-in",
  "Rascunhos": "Drafts",
  "Convite expirado": "Invitation expired",
  "Rascunho": "Draft",
  "Identidade & publico": "Identity & public profile",
  "Como voce aparece no sistema e no marketplace": "How you appear in the platform and marketplace",
  "Dados basicos": "Basic details",
  "Nome, contato e registro profissional": "Name, contact details, and professional registration",
  "Nome completo": "Full name",
  "Telefone": "Phone",
  "Especialidade": "Specialty",
  "Preview publico": "Public preview",
  "Perfil completo": "Full profile",
};

type LegacyLocale = "en" | "es" | "fr" | "de" | "zh-CN";
type OtherCopyRow = readonly [pt: string, es: string, fr: string, de: string, zh: string];

const OTHER_COPY_ROWS: OtherCopyRow[] = [
  ["Nova conversa", "Nueva conversación", "Nouvelle conversation", "Neue Unterhaltung", "新对话"],
  ["Buscar conversa...", "Buscar conversaciones...", "Rechercher des conversations...", "Unterhaltungen suchen...", "搜索对话..."],
  ["Últimos 30 dias", "Últimos 30 días", "30 derniers jours", "Letzte 30 Tage", "最近 30 天"],
  ["Últimos 7 dias", "Últimos 7 días", "7 derniers jours", "Letzte 7 Tage", "最近 7 天"],
  ["Ontem", "Ayer", "Hier", "Gestern", "昨天"],
  ["Hoje", "Hoy", "Aujourd'hui", "Heute", "今天"],
  ["Fechar", "Cerrar", "Fermer", "Schließen", "关闭"],
  ["Abrir conversas", "Abrir conversaciones", "Ouvrir les conversations", "Unterhaltungen öffnen", "打开对话"],
  ["Fechar menu", "Cerrar menú", "Fermer le menu", "Menü schließen", "关闭菜单"],
  ["Renomear", "Renombrar", "Renommer", "Umbenennen", "重命名"],
  ["Arquivar", "Archivar", "Archiver", "Archivieren", "归档"],
  ["Desarquivar", "Desarchivar", "Désarchiver", "Archivierung aufheben", "取消归档"],
  ["Apagar", "Eliminar", "Supprimer", "Löschen", "删除"],
  ["Esconder painel", "Ocultar panel", "Masquer le panneau", "Panel ausblenden", "隐藏面板"],
  ["Mostrar painel", "Mostrar panel", "Afficher le panneau", "Panel anzeigen", "显示面板"],
  ["Contexto carregado", "Contexto cargado", "Contexte chargé", "Geladener Kontext", "已加载上下文"],
  ["Tools disponíveis", "Herramientas disponibles", "Outils disponibles", "Verfügbare Tools", "可用工具"],
  ["Selecione um paciente pra carregar o contexto.", "Selecciona un paciente para cargar el contexto.", "Sélectionnez un patient pour charger le contexte.", "Wählen Sie einen Patienten, um den Kontext zu laden.", "请选择患者以加载上下文。"],
  ["Selecione um paciente ou lead pra habilitar as ações.", "Selecciona un paciente o lead para habilitar las acciones.", "Sélectionnez un patient ou prospect pour activer les actions.", "Wählen Sie einen Patienten oder Lead, um Aktionen zu aktivieren.", "请选择患者或潜在客户以启用操作。"],
  ["Ações aprovadas aparecem aqui.", "Las acciones aprobadas aparecen aquí.", "Les actions approuvées apparaissent ici.", "Genehmigte Aktionen erscheinen hier.", "已批准的操作会显示在这里。"],
  ["Audit log · hoje", "Registro de auditoría · hoy", "Journal d'audit · aujourd'hui", "Auditprotokoll · heute", "审计日志 · 今天"],
  ["Apex tá ouvindo.", "Apex está escuchando.", "Apex vous écoute.", "Apex hört zu.", "Apex 正在聆听。"],
  ["Cole dados do paciente ou escolha um atalho.", "Pega los datos del paciente o elige un atajo.", "Collez les données du patient ou choisissez un raccourci.", "Fügen Sie Patientendaten ein oder wählen Sie eine Schnellaktion.", "粘贴患者数据或选择快捷方式。"],
  ["Toda ação é revisada antes de salvar.", "Cada acción se revisa antes de guardarla.", "Chaque action est vérifiée avant l'enregistrement.", "Jede Aktion wird vor dem Speichern geprüft.", "每项操作都会在保存前审核。"],
  ["Comece com um prompt rápido", "Empieza con un prompt rápido", "Commencez par un prompt rapide", "Mit einem Schnell-Prompt starten", "从快捷提示开始"],
  ["Comece com um prompt pra leads", "Empieza con un prompt para leads", "Commencez par un prompt pour prospects", "Mit einem Lead-Prompt starten", "从潜在客户提示开始"],
  ["Comece com um prompt financeiro", "Empieza con un prompt financiero", "Commencez par un prompt financier", "Mit einem Finanz-Prompt starten", "从财务提示开始"],
  ["Comece com um prompt de intake", "Empieza con un prompt de admisión", "Commencez par un prompt d'admission", "Mit einem Aufnahme-Prompt starten", "从建档提示开始"],
  ["Calcular necessidade energética", "Calcular necesidades energéticas", "Calculer les besoins énergétiques", "Energiebedarf berechnen", "计算能量需求"],
  ["Cutting com preservação de massa magra", "Definición preservando la masa magra", "Sèche avec préservation de la masse maigre", "Definitionsphase mit Erhalt der Muskelmasse", "保留瘦体重的减脂"],
  ["Bulking lean — ganho de massa", "Volumen limpio — ganancia muscular", "Prise de masse sèche", "Lean Bulk — Muskelaufbau", "精益增肌"],
  ["Distribuição de macros AMDR", "Distribución de macros AMDR", "Répartition des macros AMDR", "AMDR-Makroverteilung", "AMDR 宏量营养素分配"],
  ["Treino hipertrofia (volume Schoenfeld)", "Entrenamiento de hipertrofia (volumen Schoenfeld)", "Entraînement hypertrophie (volume Schoenfeld)", "Hypertrophietraining (Schoenfeld-Volumen)", "增肌训练（Schoenfeld 训练量）"],
  ["Recomposição corporal", "Recomposición corporal", "Recomposition corporelle", "Körperrekomposition", "身体重塑"],
  ["Retorno ao treino pós-lesão", "Vuelta al entrenamiento tras una lesión", "Reprise après blessure", "Trainingsrückkehr nach Verletzung", "伤后恢复训练"],
  ["Low-FODMAP — fase 1 (eliminação)", "Low-FODMAP — fase 1 (eliminación)", "Low-FODMAP — phase 1 (élimination)", "Low-FODMAP — Phase 1 (Elimination)", "低 FODMAP — 第一阶段（排除期）"],
  ["Selecionar contexto...", "Seleccionar contexto...", "Sélectionner le contexte...", "Kontext auswählen...", "选择上下文..."],
  ["Selecionar paciente...", "Seleccionar paciente...", "Sélectionner un patient...", "Patient auswählen...", "选择患者..."],
  ["Selecionar lead...", "Seleccionar lead...", "Sélectionner un prospect...", "Lead auswählen...", "选择潜在客户..."],
  ["Selecionar pagamento...", "Seleccionar pago...", "Sélectionner un paiement...", "Zahlung auswählen...", "选择付款..."],
  ["Cole plano nutricional, treino, composição corporal — ou pergunte sobre o paciente...", "Pega un plan nutricional, entrenamiento o datos de composición corporal, o pregunta por el paciente...", "Collez un plan nutritionnel, un entraînement ou des données de composition corporelle, ou posez une question sur le patient...", "Fügen Sie Ernährungsplan, Training oder Körperdaten ein, oder fragen Sie nach dem Patienten...", "粘贴营养计划、训练或身体成分数据，或询问患者情况..."],
  ["Enter para enviar", "Enter para enviar", "Entrée pour envoyer", "Enter zum Senden", "按 Enter 发送"],
  ["Shift+Enter nova linha", "Shift+Enter para una nueva línea", "Maj+Entrée pour une nouvelle ligne", "Shift+Enter für eine neue Zeile", "Shift+Enter 换行"],
  ["Anexar arquivo", "Adjuntar archivo", "Joindre un fichier", "Datei anhängen", "附加文件"],
  ["Enviar", "Enviar", "Envoyer", "Senden", "发送"],
  ["Descartar", "Descartar", "Ignorer", "Verwerfen", "丢弃"],
  ["Revisão concluída.", "Revisión completada.", "Vérification terminée.", "Prüfung abgeschlossen.", "审核完成。"],
  ["Seu saldo de pontos, recompensas disponíveis e histórico. Você ganha por uso, troca por benefícios reais.", "Tu saldo de puntos, recompensas disponibles e historial. Gana con el uso y canjea por beneficios reales.", "Votre solde de points, les récompenses disponibles et votre historique. Gagnez en utilisant la plateforme et échangez vos points contre de vrais avantages.", "Punktestand, verfügbare Prämien und Verlauf. Durch Nutzung sammeln und gegen echte Vorteile einlösen.", "您的积分余额、可用奖励和历史记录。通过使用平台赚取积分并兑换实际权益。"],
  ["Saldo indisponível.", "Saldo no disponible.", "Solde indisponible.", "Punktestand nicht verfügbar.", "积分余额不可用。"],
  ["Saldo atual", "Saldo actual", "Solde actuel", "Aktueller Punktestand", "当前余额"],
  ["Multiplicador", "Multiplicador", "Multiplicateur", "Multiplikator", "倍数"],
  ["Missões da semana", "Misiones semanales", "Missions de la semaine", "Wochenmissionen", "每周任务"],
  ["Concluídas", "Completadas", "Terminées", "Abgeschlossen", "已完成"],
  ["Publice 1 conteúdo no catálogo", "Publica 1 contenido en el catálogo", "Publiez 1 contenu dans le catalogue", "1 Inhalt im Katalog veröffentlichen", "在目录中发布 1 项内容"],
  ["Receba 1 avaliação 5★", "Recibe 1 reseña de 5★", "Recevez 1 avis 5★", "1 Bewertung mit 5★ erhalten", "获得 1 条五星评价"],
  ["Receba 2 avaliações 5★", "Recibe 2 reseñas de 5★", "Recevez 2 avis 5★", "2 Bewertungen mit 5★ erhalten", "获得 2 条五星评价"],
  ["Você cresce, a gente recompensa.", "Tú creces, nosotros te recompensamos.", "Vous progressez, nous vous récompensons.", "Sie wachsen, wir belohnen Sie.", "您的成长，值得奖励。"],
  ["Como ganhar pontos", "Cómo ganar puntos", "Comment gagner des points", "So sammeln Sie Punkte", "如何赚取积分"],
  ["Como trocar", "Cómo canjear", "Comment échanger", "So lösen Sie Punkte ein", "如何兑换"],
  ["Níveis e perks", "Niveles y beneficios", "Niveaux et avantages", "Stufen und Vorteile", "等级与权益"],
  ["Perguntas frequentes", "Preguntas frecuentes", "Questions fréquentes", "Häufig gestellte Fragen", "常见问题"],
  ["Posso mudar de plano a qualquer momento?", "¿Puedo cambiar de plan en cualquier momento?", "Puis-je changer de forfait à tout moment ?", "Kann ich meinen Tarif jederzeit ändern?", "我可以随时更改套餐吗？"],
  ["Tem fidelidade ou multa por cancelamento?", "¿Hay permanencia o penalización por cancelación?", "Y a-t-il un engagement ou des frais d'annulation ?", "Gibt es eine Mindestlaufzeit oder Kündigungsgebühr?", "是否有合约期或取消费用？"],
  ["Como funciona o trial de 14 dias?", "¿Cómo funciona la prueba de 14 días?", "Comment fonctionne l'essai de 14 jours ?", "Wie funktioniert die 14-tägige Testphase?", "14 天试用如何运作？"],
  ["Como funciona o Apex Rewards?", "¿Cómo funciona Apex Rewards?", "Comment fonctionne Apex Rewards ?", "Wie funktioniert Apex Rewards?", "Apex Rewards 如何运作？"],
  ["Quanto vale 1 ponto Apex?", "¿Cuánto vale 1 punto Apex?", "Combien vaut 1 point Apex ?", "Wie viel ist 1 Apex-Punkt wert?", "1 个 Apex 积分价值多少？"],
  ["Como funciona o programa de indicação?", "¿Cómo funciona el programa de referidos?", "Comment fonctionne le programme de parrainage ?", "Wie funktioniert das Empfehlungsprogramm?", "推荐计划如何运作？"],
  ["Quanto custa adicionar profissionais no Master?", "¿Cuánto cuesta añadir profesionales en Master?", "Combien coûte l'ajout de professionnels au forfait Master ?", "Was kostet das Hinzufügen von Fachkräften im Master-Tarif?", "在 Master 套餐中添加专业人员需要多少钱？"],
  ["Quem fica com a propriedade dos dados?", "¿Quién conserva la propiedad de los datos?", "À qui appartiennent les données ?", "Wem gehören die Daten?", "数据归谁所有？"],
  ["Quando faz sentido o plano Sob Medida?", "¿Cuándo conviene un plan a medida?", "Quand un forfait sur mesure est-il pertinent ?", "Wann ist ein individueller Tarif sinnvoll?", "何时适合定制套餐？"],
  ["Agenda", "Agenda", "Agenda", "Kalender", "日程"],
  ["Exportar (.ics)", "Exportar (.ics)", "Exporter (.ics)", "Exportieren (.ics)", "导出 (.ics)"],
  ["Nova consulta", "Nueva consulta", "Nouvelle consultation", "Neuer Termin", "新建咨询"],
  ["Semana", "Semana", "Semaine", "Woche", "周"],
  ["Lista", "Lista", "Liste", "Liste", "列表"],
  ["Recorrência", "Recurrencia", "Récurrence", "Wiederholung", "重复"],
  ["Semana anterior", "Semana anterior", "Semaine précédente", "Vorherige Woche", "上一周"],
  ["Próxima semana", "Próxima semana", "Semaine suivante", "Nächste Woche", "下一周"],
  ["Livre", "Libre", "Libre", "Frei", "空闲"],
  ["Pré-reservado", "Pre-reservado", "Pré-réservé", "Vorreserviert", "已预订"],
  ["Aguarda pagamento", "Pendiente de pago", "En attente de paiement", "Zahlung ausstehend", "等待付款"],
  ["Confirmado", "Confirmado", "Confirmé", "Bestätigt", "已确认"],
  ["Bloqueado", "Bloqueado", "Bloqué", "Blockiert", "已锁定"],
  ["Criar horários em série", "Crear horarios en serie", "Créer des créneaux récurrents", "Serientermine erstellen", "创建重复时段"],
  ["Dias da semana", "Días de la semana", "Jours de la semaine", "Wochentage", "星期"],
  ["Início", "Inicio", "Début", "Beginn", "开始"],
  ["Fim", "Fin", "Fin", "Ende", "结束"],
  ["Duração (min)", "Duración (min)", "Durée (min)", "Dauer (Min.)", "时长（分钟）"],
  ["Repetir por quantas semanas", "Número de semanas", "Nombre de semaines", "Anzahl der Wochen", "重复周数"],
  ["Data e horário", "Fecha y hora", "Date et heure", "Datum und Uhrzeit", "日期和时间"],
  ["Paciente", "Paciente", "Patient", "Patient", "患者"],
  ["Detalhes", "Detalles", "Détails", "Details", "详情"],
  ["Cobrança", "Cobro", "Paiement", "Abrechnung", "收费"],
  ["Gerar cobrança via PIX", "Generar cobro por PIX", "Générer un paiement via PIX", "PIX-Zahlung erstellen", "通过 PIX 创建付款"],
  ["Meus pacientes", "Mis pacientes", "Mes patients", "Meine Patienten", "我的患者"],
  ["Buscar por nome ou objetivo...", "Buscar por nombre u objetivo...", "Rechercher par nom ou objectif...", "Nach Name oder Ziel suchen...", "按姓名或目标搜索..."],
  ["Mais recentes primeiro", "Más recientes primero", "Plus récents d'abord", "Neueste zuerst", "最新优先"],
  ["Nome (A-Z)", "Nombre (A-Z)", "Nom (A-Z)", "Name (A-Z)", "姓名 (A-Z)"],
  ["Último check-in", "Último check-in", "Dernier suivi", "Letzter Check-in", "最近打卡"],
  ["Todos", "Todos", "Tous", "Alle", "全部"],
  ["Ativos (3d)", "Activos (3d)", "Actifs (3j)", "Aktiv (3 T.)", "活跃（3 天）"],
  ["Inativos (5d)", "Inactivos (5d)", "Inactifs (5j)", "Inaktiv (5 T.)", "不活跃（5 天）"],
  ["Sem check-in", "Sin check-in", "Sans suivi", "Kein Check-in", "无打卡"],
  ["Rascunhos", "Borradores", "Brouillons", "Entwürfe", "草稿"],
  ["Convite expirado", "Invitación caducada", "Invitation expirée", "Einladung abgelaufen", "邀请已过期"],
  ["Rascunho", "Borrador", "Brouillon", "Entwurf", "草稿"],
  ["Nenhum paciente encontrado com esses filtros.", "No se encontraron pacientes con estos filtros.", "Aucun patient ne correspond à ces filtres.", "Keine Patienten mit diesen Filtern gefunden.", "未找到符合筛选条件的患者。"],
  ["Identidade & público", "Identidad y perfil público", "Identité et profil public", "Identität und öffentliches Profil", "身份与公开资料"],
  ["Como você aparece no sistema e no marketplace", "Cómo apareces en la plataforma y el marketplace", "Votre présentation sur la plateforme et la marketplace", "So erscheinen Sie auf der Plattform und im Marketplace", "您在平台和市场中的展示方式"],
  ["Dados básicos", "Datos básicos", "Informations de base", "Grunddaten", "基本信息"],
  ["Nome, contato e registro profissional", "Nombre, contacto y registro profesional", "Nom, coordonnées et numéro professionnel", "Name, Kontakt und Berufsregistrierung", "姓名、联系方式和执业注册"],
  ["Nome completo", "Nombre completo", "Nom complet", "Vollständiger Name", "全名"],
  ["Telefone", "Teléfono", "Téléphone", "Telefon", "电话"],
  ["Especialidade", "Especialidad", "Spécialité", "Fachgebiet", "专业领域"],
  ["Apresentação", "Presentación", "Présentation", "Vorstellung", "个人介绍"],
  ["Como você se descreve no marketplace. Auto-salva.", "Cómo te describes en el marketplace. Se guarda automáticamente.", "Votre description sur la marketplace. Enregistrement automatique.", "Ihre Beschreibung im Marketplace. Wird automatisch gespeichert.", "您在市场中的自我介绍。自动保存。"],
  ["Preview público", "Vista previa pública", "Aperçu public", "Öffentliche Vorschau", "公开预览"],
  ["Perfil completo", "Perfil completo", "Profil complet", "Vollständiges Profil", "完整资料"],
  ["Cartão", "Tarjeta", "Carte", "Karte", "卡片"],
  ["A partir de", "Desde", "À partir de", "Ab", "起价"],
  ["/ consulta", "/ consulta", "/ consultation", "/ Termin", "/ 次咨询"],
  ["Marca visual", "Identidad visual", "Identité visuelle", "Visuelle Marke", "视觉品牌"],
  ["Sua trilha de completude", "Tu ruta de completitud", "Votre parcours de complétion", "Ihr Vervollständigungsweg", "资料完善进度"],
  ["Tudo pronto neste nível", "Todo listo en este nivel", "Tout est prêt à ce niveau", "Auf dieser Stufe ist alles bereit", "此等级已全部完成"],
  ["Limpar", "Limpiar", "Effacer", "Leeren", "清除"],
  ["Copiado", "Copiado", "Copié", "Kopiert", "已复制"],
  ["Copiar", "Copiar", "Copier", "Kopieren", "复制"],
];

type FullCopyRow = readonly [pt: string, en: string, es: string, fr: string, de: string, zh: string];

const EXTRA_COPY_ROWS: FullCopyRow[] = [
  ["Assinar Master Duo", "Subscribe to Master Duo", "Suscribirse a Master Duo", "S'abonner a Master Duo", "Master Duo abonnieren", "订阅 Master Duo"],
  ["Voce esta aqui", "You are here", "Estas aqui", "Vous etes ici", "Du bist hier", "你在这里"],
  ["Plano atual", "Current plan", "Plan actual", "Forfait actuel", "Aktueller Plan", "当前方案"],
  ["Mais escolhido", "Most chosen", "Mas elegido", "Le plus choisi", "Am haeufigsten gewaehlt", "最常选择"],
  ["Melhor valor", "Best value", "Mejor valor", "Meilleur rapport valeur", "Bester Wert", "最佳价值"],
  ["Base inicial por IA", "AI starter base", "Base inicial con IA", "Base initiale IA", "KI-Startbasis", "AI 入门基础"],
  ["O essencial para criar habito, receber uma base personalizada e entender sua rotina sem custo.", "The essentials to build the habit, receive a personalized base, and understand your routine at no cost.", "Lo esencial para crear el habito, recibir una base personalizada y entender tu rutina sin costo.", "L'essentiel pour creer l'habitude, recevoir une base personnalisee et comprendre votre routine gratuitement.", "Das Wesentliche, um Gewohnheit aufzubauen, eine personalisierte Basis zu erhalten und deine Routine kostenlos zu verstehen.", "建立习惯、获得个性化基础并免费理解日常节奏。"],
  ["Onboarding escolhe 1 dieta base para voce", "Onboarding chooses 1 starter diet for you", "El onboarding elige 1 dieta base para ti", "L'onboarding choisit 1 diete de base pour vous", "Das Onboarding waehlt 1 Basis-Ernaehrung fuer dich", "入门流程会为你选择 1 个基础饮食方案"],
  ["Onboarding escolhe 1 treino base para voce", "Onboarding chooses 1 starter workout for you", "El onboarding elige 1 entrenamiento base para ti", "L'onboarding choisit 1 entrainement de base pour vous", "Das Onboarding waehlt 1 Basis-Training fuer dich", "入门流程会为你选择 1 个基础训练方案"],
  ["Check-in diario, agua e progresso conectados", "Daily check-in, water, and progress connected", "Check-in diario, agua y progreso conectados", "Check-in quotidien, eau et progression connectes", "Taeglicher Check-in, Wasser und Fortschritt verbunden", "每日打卡、饮水和进度已连接"],
  ["Receitas ficam como dicas culinarias no catalogo", "Recipes stay as cooking tips in the catalog", "Las recetas quedan como consejos culinarios en el catalogo", "Les recettes restent des conseils culinaires dans le catalogue", "Rezepte bleiben als Kochtipps im Katalog", "食谱作为烹饪建议保留在目录中"],
  ["1 especialista", "1 specialist", "1 especialista", "1 specialiste", "1 Fachperson", "1 位专家"],
  ["Acompanhamento humano com um especialista escolhido por voce e revisoes periodicas.", "Human coaching with one specialist chosen by you and periodic reviews.", "Acompanamiento humano con un especialista elegido por ti y revisiones periodicas.", "Suivi humain avec un specialiste choisi par vous et des revues periodiques.", "Menschliche Betreuung mit einer von dir gewaehlten Fachperson und regelmaessigen Reviews.", "由你选择的 1 位专家提供人工跟进和定期复盘。"],
  ["1 especialista dedicado na area escolhida", "1 dedicated specialist in your chosen area", "1 especialista dedicado en el area elegida", "1 specialiste dedie dans le domaine choisi", "1 dedizierte Fachperson im gewaehlten Bereich", "所选领域的 1 位专属专家"],
  ["Plano principal montado por especialista", "Main plan built by a specialist", "Plan principal creado por un especialista", "Plan principal cree par un specialiste", "Hauptplan von einer Fachperson erstellt", "由专家制定的主计划"],
  ["Chat, agenda e revisoes conectados", "Chat, schedule, and reviews connected", "Chat, agenda y revisiones conectados", "Chat, agenda et revues connectes", "Chat, Kalender und Reviews verbunden", "聊天、日程和复盘已连接"],
  ["2 especialistas", "2 specialists", "2 especialistas", "2 specialistes", "2 Fachpersonen", "2 位专家"],
  ["Nutricionista + personal integrados no mesmo plano, com consultoria e revisao mensal.", "Dietitian + trainer integrated in one plan, with consulting and monthly review.", "Nutricionista + entrenador integrados en un mismo plan, con consultoria y revision mensual.", "Nutritionniste + coach integres dans un meme forfait, avec conseil et revue mensuelle.", "Ernaehrungscoach + Trainer in einem Plan, mit Beratung und monatlichem Review.", "营养师 + 教练集成在同一方案中，含咨询和月度复盘。"],
  ["2 especialistas dedicados", "2 dedicated specialists", "2 especialistas dedicados", "2 specialistes dedies", "2 dedizierte Fachpersonen", "2 位专属专家"],
  ["Add-on para especialista Top quando quiser escalar", "Top specialist add-on when you want to scale", "Add-on de especialista Top cuando quieras escalar", "Option specialiste Top quand vous voulez aller plus loin", "Top-Fachperson als Add-on, wenn du skalieren willst", "需要升级时可加购 Top 专家"],
  ["Especialista Top", "Top Specialist", "Especialista Top", "Specialiste Top", "Top-Fachperson", "Top 专家"],
  ["Add-on premium", "Premium add-on", "Add-on premium", "Option premium", "Premium-Add-on", "高级加购"],
  ["Para contratar profissionais mais disputados ou adicionar outra especialidade ao seu time.", "Hire highly demanded professionals or add another specialty to your team.", "Contrata profesionales mas demandados o agrega otra especialidad a tu equipo.", "Engagez des professionnels tres demandes ou ajoutez une autre specialite a votre equipe.", "Buche stark nachgefragte Profis oder ergaenze dein Team um eine weitere Fachrichtung.", "聘请更热门的专业人员，或为你的团队增加其他专长。"],
  ["Sob consulta", "Custom quote", "Bajo consulta", "Sur devis", "Auf Anfrage", "需咨询报价"],
  ["Escalavel", "Scalable", "Escalable", "Evolutif", "Skalierbar", "可扩展"],
  ["Nutri, personal, medico, fisio ou psicologo quando fizer sentido", "Dietitian, trainer, physician, physio, or psychologist when it makes sense", "Nutri, entrenador, medico, fisio o psicologo cuando tenga sentido", "Nutritionniste, coach, medecin, kine ou psychologue quand c'est pertinent", "Ernaehrung, Training, Medizin, Physio oder Psychologie, wenn es sinnvoll ist", "在合适时可选营养、教练、医生、理疗或心理专家"],
  ["Preco exibido antes do checkout individual", "Price shown before the individual checkout", "Precio mostrado antes del checkout individual", "Prix affiche avant le paiement individuel", "Preis wird vor dem Einzel-Checkout angezeigt", "个别结账前显示价格"],
  ["Mantem seu plano atual e adiciona o especialista", "Keep your current plan and add the specialist", "Mantiene tu plan actual y agrega el especialista", "Conservez votre forfait actuel et ajoutez le specialiste", "Behalte deinen aktuellen Plan und fuege die Fachperson hinzu", "保留当前方案并添加专家"],
  ["Pagamento separado com split Apexy automatico", "Separate payment with automatic Apexy split", "Pago separado con split Apexy automatico", "Paiement separe avec split Apexy automatique", "Separate Zahlung mit automatischem Apexy-Split", "单独付款，Apexy 自动拆分"],
  ["Ideal para objetivos complexos ou performance", "Ideal for complex goals or performance", "Ideal para objetivos complejos o performance", "Ideal pour objectifs complexes ou performance", "Ideal fuer komplexe Ziele oder Performance", "适合复杂目标或表现提升"],
  ["Ver especialistas Top", "View Top specialists", "Ver especialistas Top", "Voir les specialistes Top", "Top-Fachpersonen ansehen", "查看 Top 专家"],
  ["Quatro caminhos: base IA, 1 especialista, dupla integrada ou especialista Top.", "Four paths: AI base, 1 specialist, integrated duo, or Top specialist.", "Cuatro caminos: base IA, 1 especialista, dupla integrada o especialista Top.", "Quatre chemins : base IA, 1 specialiste, duo integre ou specialiste Top.", "Vier Wege: KI-Basis, 1 Fachperson, integriertes Duo oder Top-Fachperson.", "四种路径：AI 基础、1 位专家、集成双人组或 Top 专家。"],
  ["No Master Duo do paciente, cada especialista recebe R$ 110 por ciclo e a Apexy fica com a fatia operacional. Em consulta avulsa, 85%. Sem surpresas.", "In the patient's Master Duo, each specialist receives R$ 110 per cycle and Apexy keeps the operating share. For one-off consultations, you keep 85%. No surprises.", "En el Master Duo del paciente, cada especialista recibe R$ 110 por ciclo y Apexy conserva la parte operativa. En consultas sueltas, te quedas con el 85%. Sin sorpresas.", "Dans le Master Duo du patient, chaque specialiste recoit R$ 110 par cycle et Apexy garde la part operationnelle. Pour une consultation ponctuelle, vous gardez 85 %. Sans surprise.", "Im Master Duo des Patienten erhaelt jede Fachperson R$ 110 pro Zyklus und Apexy behaelt den operativen Anteil. Bei Einzelterminen behaeltst du 85 %. Keine Ueberraschungen.", "在患者的 Master Duo 中，每位专家每个周期获得 R$ 110，Apexy 保留运营份额。单次咨询中，专家获得 85%。没有意外。"],
  ["Plano de Action", "Action Plan", "Plan de acción", "Plan d'action", "Aktionsplan", "行动计划"],
  ["Pending meal plan", "Pending meal plan", "Plan alimentario pendiente", "Plan alimentaire en attente", "Ernährungsplan ausstehend", "饮食计划待处理"],
  ["Training not registrado yet", "Workout not registered yet", "Entrenamiento aún no registrado", "Entraînement pas encore enregistré", "Training noch nicht eingetragen", "训练尚未登记"],
  ["Abrir dieta", "Open diet", "Abrir dieta", "Ouvrir la diète", "Ernährung öffnen", "打开饮食"],
  ["Ver split", "View split", "Ver división", "Voir la répartition", "Split ansehen", "查看拆分"],
  ["Plano de Ação", "Action Plan", "Plan de acción", "Plan d'action", "Aktionsplan", "行动计划"],
  ["Execute o que move seu plano hoje.", "Do the action that moves your plan today.", "Haz la acción que mueve tu plan hoy.", "Réalisez l'action qui fait avancer votre plan aujourd'hui.", "Erledige heute die Aktion, die deinen Plan voranbringt.", "完成今天推动计划前进的行动。"],
  ["Plano alimentar pendente", "Meal plan pending", "Plan alimentario pendiente", "Plan alimentaire en attente", "Ernährungsplan ausstehend", "饮食计划待处理"],
  ["Treino ainda não cadastrado", "Workout not registered yet", "Entrenamiento aún no registrado", "Entraînement pas encore enregistré", "Training noch nicht eingetragen", "训练尚未登记"],
  ["Seu plano alimentar ainda não foi cadastrado.", "Your meal plan has not been created yet.", "Tu plan alimentario aún no fue creado.", "Votre plan alimentaire n'a pas encore été créé.", "Dein Ernährungsplan wurde noch nicht erstellt.", "你的饮食计划尚未创建。"],
  ["Seu treino ainda não foi cadastrado.", "Your workout has not been created yet.", "Tu entrenamiento aún no fue creado.", "Votre entraînement n'a pas encore été créé.", "Dein Training wurde noch nicht erstellt.", "你的训练尚未创建。"],
  ["Assim que seu plano entrar, a próxima refeição aparece aqui com botão direto de registro.", "Once your plan is ready, the next meal appears here with a direct log button.", "Cuando tu plan esté listo, la próxima comida aparecerá aquí con un botón directo de registro.", "Dès que votre plan est prêt, le prochain repas apparaît ici avec un bouton d'enregistrement direct.", "Sobald dein Plan bereit ist, erscheint die nächste Mahlzeit hier mit direktem Protokoll-Button.", "计划准备好后，下一餐会显示在这里，并带有直接记录按钮。"],
  ["Quando o treino entrar, ele vira ação principal do dia.", "Once your workout is ready, it becomes the main action of the day.", "Cuando el entrenamiento esté listo, se convierte en la acción principal del día.", "Dès que l'entraînement est prêt, il devient l'action principale du jour.", "Sobald dein Training bereit ist, wird es zur Hauptaktion des Tages.", "训练准备好后，它会成为当天的主要行动。"],
  ["Gerar dieta + treino agora", "Generate diet + workout now", "Generar dieta + entrenamiento ahora", "Générer diète + entraînement maintenant", "Ernährung + Training jetzt erstellen", "立即生成饮食 + 训练"],
  ["Gerar plano", "Generate plan", "Generar plan", "Générer le plan", "Plan erstellen", "生成计划"],
  ["Gerar treino pronto", "Generate ready workout", "Generar entrenamiento listo", "Générer un entraînement prêt", "Fertiges Training erstellen", "生成现成训练"],
  ["Criar dieta manual", "Create diet manually", "Crear dieta manual", "Créer une diète manuelle", "Ernährung manuell erstellen", "手动创建饮食"],
  ["Use vírgulas para separar alimentos. Receita fica no catálogo; aqui é a estrutura do seu dia.", "Use commas to separate foods. Recipes stay in the catalog; this is the structure of your day.", "Usa comas para separar alimentos. Las recetas quedan en el catálogo; aquí va la estructura de tu día.", "Utilisez des virgules pour séparer les aliments. Les recettes restent dans le catalogue ; ici, c'est la structure de votre journée.", "Trenne Lebensmittel mit Kommas. Rezepte bleiben im Katalog; hier geht es um die Struktur deines Tages.", "用逗号分隔食物。食谱留在目录中；这里是你一天的结构。"],
  ["Gere dieta e treino juntos para começar hoje, ou monte sua dieta manualmente. Receitas ficam como dicas culinárias no catálogo.", "Generate diet and workout together to start today, or build your diet manually. Recipes stay as cooking tips in the catalog.", "Genera dieta y entrenamiento juntos para empezar hoy, o arma tu dieta manualmente. Las recetas quedan como consejos culinarios en el catálogo.", "Générez diète et entraînement ensemble pour commencer aujourd'hui, ou créez votre diète manuellement. Les recettes restent comme conseils culinaires dans le catalogue.", "Erstelle Ernährung und Training zusammen, um heute zu starten, oder baue deine Ernährung manuell. Rezepte bleiben als Kochtipps im Katalog.", "一起生成饮食和训练即可今天开始，或手动创建饮食。食谱作为烹饪建议保留在目录中。"],
  ["Escolha um modelo pronto da IA ou crie seu treino manual na área de Treino.", "Choose a ready AI template or create your manual workout in the Workout area.", "Elige un modelo listo de IA o crea tu entrenamiento manual en el área de Entreno.", "Choisissez un modèle IA prêt ou créez votre entraînement manuel dans la zone Entraînement.", "Wähle eine fertige KI-Vorlage oder erstelle dein manuelles Training im Trainingsbereich.", "选择一个现成 AI 模板，或在训练区创建手动训练。"],
  ["Criar meu treino", "Create my workout", "Crear mi entrenamiento", "Créer mon entraînement", "Mein Training erstellen", "创建我的训练"],
  ["Criar sozinho", "Create on my own", "Crear por mi cuenta", "Créer moi-même", "Selbst erstellen", "自行创建"],
  ["Criar meu plano", "Create my plan", "Crear mi plan", "Créer mon plan", "Meinen Plan erstellen", "创建我的计划"],
  ["Criar treino manual", "Create manual workout", "Crear entrenamiento manual", "Créer un entraînement manuel", "Manuelles Training erstellen", "创建手动训练"],
  ["Sem refeições programadas", "No meals scheduled", "Sin comidas programadas", "Aucun repas programmé", "Keine Mahlzeiten geplant", "暂无已安排餐食"],
  ["Sem refeições no plano hoje.", "No meals in the plan today.", "No hay comidas en el plan hoy.", "Aucun repas dans le plan aujourd'hui.", "Heute sind keine Mahlzeiten im Plan.", "今天计划中没有餐食。"],
  ["Próxima refeição", "Next meal", "Próxima comida", "Prochain repas", "Nächste Mahlzeit", "下一餐"],
  ["Confira a aba Dieta para revisar o plano completo.", "Open the Diet tab to review the full plan.", "Revisa la pestaña Dieta para ver el plan completo.", "Consultez l'onglet Diète pour revoir le plan complet.", "Öffne den Ernährungs-Tab, um den vollständigen Plan zu prüfen.", "打开饮食标签查看完整计划。"],
  ["Ver dieta", "View diet", "Ver dieta", "Voir la diète", "Ernährung ansehen", "查看饮食"],
  ["Descanso ativo hoje", "Active recovery today", "Descanso activo hoy", "Récupération active aujourd'hui", "Aktive Erholung heute", "今天主动恢复"],
  ["Use o dia para recuperar, caminhar leve e manter a dieta alinhada.", "Use the day to recover, walk lightly, and keep your diet aligned.", "Usa el día para recuperar, caminar suave y mantener la dieta alineada.", "Utilisez la journée pour récupérer, marcher doucement et garder la diète alignée.", "Nutze den Tag zur Erholung, für leichtes Gehen und eine passende Ernährung.", "利用今天恢复、轻松步行并保持饮食一致。"],
  ["Ver divisão", "View split", "Ver división", "Voir la répartition", "Split ansehen", "查看拆分"],
  ["Treino de hoje", "Today's workout", "Entrenamiento de hoy", "Entraînement du jour", "Heutiges Training", "今日训练"],
  ["Iniciar treino", "Start workout", "Iniciar entrenamiento", "Démarrer l'entraînement", "Training starten", "开始训练"],
  ["Nenhum plano de treino ainda.", "No workout plan yet.", "Aún no hay plan de entrenamiento.", "Aucun plan d'entraînement pour le moment.", "Noch kein Trainingsplan.", "暂无训练计划。"],
  ["Crie um treino pronto ou registre o seu", "Create a ready workout or log your own", "Crea un entrenamiento listo o registra el tuyo", "Créez un entraînement prêt ou enregistrez le vôtre", "Erstelle ein fertiges Training oder protokolliere dein eigenes", "创建现成训练或记录自己的训练"],
  ["Você pode montar um treino manual por grupos musculares agora, testar um modelo do catálogo ou aguardar o especialista publicar sua rotina.", "You can build a manual workout by muscle groups now, try a catalog template, or wait for your specialist to publish your routine.", "Puedes armar un entrenamiento manual por grupos musculares, probar un modelo del catálogo o esperar a que tu especialista publique tu rutina.", "Vous pouvez créer un entraînement manuel par groupes musculaires, tester un modèle du catalogue ou attendre que votre spécialiste publie votre routine.", "Du kannst jetzt ein manuelles Training nach Muskelgruppen erstellen, eine Katalogvorlage testen oder warten, bis dein Spezialist deine Routine veröffentlicht.", "你可以按肌群创建手动训练，试用目录模板，或等待专家发布你的计划。"],
  ["Ver treinos prontos", "View ready workouts", "Ver entrenamientos listos", "Voir les entraînements prêts", "Fertige Trainings ansehen", "查看现成训练"],
  ["Modelo do treino", "Workout template", "Modelo de entrenamiento", "Modèle d'entraînement", "Trainingsvorlage", "训练模板"],
  ["Grupos musculares", "Muscle groups", "Grupos musculares", "Groupes musculaires", "Muskelgruppen", "肌群"],
  ["Nome do treino", "Workout name", "Nombre del entrenamiento", "Nom de l'entraînement", "Trainingsname", "训练名称"],
  ["Duração (min)", "Duration (min)", "Duración (min)", "Durée (min)", "Dauer (Min.)", "时长（分钟）"],
  ["Observações", "Notes", "Observaciones", "Notes", "Notizen", "备注"],
  ["Como foi o treino?", "How was the workout?", "¿Cómo fue el entrenamiento?", "Comment s'est passé l'entraînement ?", "Wie war das Training?", "训练感觉如何？"],
  ["Adicionar foto ou vídeo", "Add photo or video", "Agregar foto o video", "Ajouter une photo ou vidéo", "Foto oder Video hinzufügen", "添加照片或视频"],
  ["Registrar treino", "Log workout", "Registrar entrenamiento", "Enregistrer l'entraînement", "Training protokollieren", "记录训练"],
  ["Registrar treino avulso", "Log one-off workout", "Registrar entrenamiento individual", "Enregistrer une séance ponctuelle", "Einzeltraining protokollieren", "记录单次训练"],
  ["Treino em preparação", "Workout in preparation", "Entrenamiento en preparación", "Entraînement en préparation", "Training in Vorbereitung", "训练准备中"],
  ["Seu treino ainda não foi publicado", "Your workout has not been published yet", "Tu entrenamiento aún no se ha publicado", "Votre entraînement n'a pas encore été publié", "Dein Training wurde noch nicht veröffentlicht", "你的训练尚未发布"],
  ["Plano de treino profissional", "Professional workout plan", "Plan de entrenamiento profesional", "Plan d'entraînement professionnel", "Professioneller Trainingsplan", "专业训练计划"],
  ["Treino progressivo montado pelo personal, com carga e variação.", "Progressive workout built by your trainer, with load and variation.", "Entrenamiento progresivo armado por tu entrenador, con carga y variación.", "Entraînement progressif créé par votre coach, avec charge et variation.", "Progressives Training vom Coach mit Belastung und Variation.", "由教练制定的渐进训练，包含负荷和变化。"],
  ["Conhecer Pro", "Explore Pro", "Conocer Pro", "Découvrir Pro", "Pro ansehen", "了解 Pro"],
  ["Compare os planos", "Compare plans", "Compara los planes", "Comparer les forfaits", "Tarife vergleichen", "比较方案"],
  ["Quatro caminhos: criar sozinho, IA assistida ou acompanhamento humano.", "Four paths: create on your own, AI-assisted, or with human coaching.", "Cuatro caminos: crear por tu cuenta, con IA asistida o con acompañamiento humano.", "Quatre chemins : créer vous-même, avec l'IA ou avec un suivi humain.", "Vier Wege: selbst erstellen, KI-gestützt oder mit menschlicher Betreuung.", "四种路径：自行创建、AI 辅助或真人指导。"],
  ["Pagamento via PIX, boleto ou cartão. Sem fidelidade: cancele quando quiser.", "Pay by PIX, boleto, or card. No commitment: cancel anytime.", "Pago por PIX, boleto o tarjeta. Sin permanencia: cancela cuando quieras.", "Paiement par PIX, boleto ou carte. Sans engagement : annulez quand vous voulez.", "Zahlung per PIX, Boleto oder Karte. Ohne Bindung: jederzeit kündbar.", "支持 PIX、票据或银行卡付款。无长期绑定：随时取消。"],
  ["Assinar Pro", "Subscribe to Pro", "Suscribirse a Pro", "S'abonner à Pro", "Pro abonnieren", "订阅 Pro"],
  ["Assinar Master", "Subscribe to Master", "Suscribirse a Master", "S'abonner à Master", "Master abonnieren", "订阅 Master"],
  ["Adicionar cartão", "Add card", "Agregar tarjeta", "Ajouter une carte", "Karte hinzufügen", "添加银行卡"],
  ["Pagar com PIX", "Pay with PIX", "Pagar con PIX", "Payer avec PIX", "Mit PIX zahlen", "使用 PIX 支付"],
  ["Pagar com boleto", "Pay with boleto", "Pagar con boleto", "Payer par boleto", "Mit Boleto zahlen", "使用票据支付"],
  ["Pagamento confirmado", "Payment confirmed", "Pago confirmado", "Paiement confirmé", "Zahlung bestätigt", "付款已确认"],
  ["Seu plano foi ativado.", "Your plan has been activated.", "Tu plan fue activado.", "Votre forfait a été activé.", "Dein Tarif wurde aktiviert.", "你的方案已激活。"],
  ["Como funciona o pagamento?", "How does payment work?", "¿Cómo funciona el pago?", "Comment fonctionne le paiement ?", "Wie funktioniert die Zahlung?", "付款如何运作？"],
  ["Você pode pagar com PIX, boleto ou cartão. Quando o pagamento é confirmado, o plano ativa automaticamente e a tela muda para o novo nível.", "You can pay by PIX, boleto, or card. Once payment is confirmed, the plan activates automatically and the screen switches to the new tier.", "Puedes pagar con PIX, boleto o tarjeta. Cuando el pago se confirma, el plan se activa automáticamente y la pantalla cambia al nuevo nivel.", "Vous pouvez payer par PIX, boleto ou carte. Une fois le paiement confirmé, le forfait s'active automatiquement et l'écran passe au nouveau niveau.", "Du kannst per PIX, Boleto oder Karte zahlen. Nach Bestätigung wird der Tarif automatisch aktiviert und die Ansicht wechselt auf die neue Stufe.", "你可以使用 PIX、票据或银行卡付款。付款确认后，方案会自动激活，界面切换到新等级。"],
  ["Posso cancelar a qualquer momento?", "Can I cancel anytime?", "¿Puedo cancelar en cualquier momento?", "Puis-je annuler à tout moment ?", "Kann ich jederzeit kündigen?", "我可以随时取消吗？"],
  ["Sim. O acesso ao plano continua ativo até o fim do ciclo já pago. Não há multa nem taxa de cancelamento.", "Yes. Access stays active until the end of the paid cycle. There is no cancellation fee.", "Sí. El acceso sigue activo hasta el final del ciclo pagado. No hay multa ni tasa de cancelación.", "Oui. L'accès reste actif jusqu'à la fin du cycle déjà payé. Il n'y a pas de frais d'annulation.", "Ja. Der Zugang bleibt bis zum Ende des bezahlten Zyklus aktiv. Es gibt keine Kündigungsgebühr.", "可以。访问权限会保留到已付周期结束，没有取消罚金或费用。"],
  ["Hidratação", "Hydration", "Hidratación", "Hydratation", "Hydration", "补水"],
  ["Adicionar agua", "Add water", "Agregar agua", "Ajouter de l'eau", "Wasser hinzufügen", "添加饮水"],
  ["Desfazer último", "Undo last", "Deshacer último", "Annuler le dernier", "Letzten rückgängig machen", "撤销上一次"],
  ["Check-in salvo", "Check-in saved", "Check-in guardado", "Check-in enregistré", "Check-in gespeichert", "打卡已保存"],
  ["Fazer check-in", "Check in", "Hacer check-in", "Faire le check-in", "Einchecken", "打卡"],
  ["Último check-in", "Last check-in", "Último check-in", "Dernier check-in", "Letzter Check-in", "上次打卡"],
  ["Peso 7 dias", "7-day weight", "Peso 7 días", "Poids sur 7 jours", "Gewicht 7 Tage", "7 天体重"],
  ["Faça dois check-ins com peso para liberar sua curva de evolução.", "Complete two weight check-ins to unlock your progress curve.", "Haz dos check-ins con peso para liberar tu curva de evolución.", "Faites deux check-ins avec poids pour débloquer votre courbe d'évolution.", "Mache zwei Check-ins mit Gewicht, um deine Entwicklungskurve freizuschalten.", "完成两次体重打卡即可解锁进度曲线。"],
  ["Wearables conectados", "Connected wearables", "Wearables conectados", "Objets connectés reliés", "Verbundene Wearables", "已连接穿戴设备"],
  ["Gerenciar apps", "Manage apps", "Gestionar apps", "Gérer les apps", "Apps verwalten", "管理应用"],
  ["Ativar vinculação", "Enable linking", "Activar vinculación", "Activer la liaison", "Verknüpfung aktivieren", "启用连接"],
  ["Apex Connect ativo", "Apex Connect active", "Apex Connect activo", "Apex Connect actif", "Apex Connect aktiv", "Apex Connect 已启用"],
  ["Conexão em nuvem", "Cloud connection", "Conexión en la nube", "Connexion cloud", "Cloud-Verbindung", "云端连接"],
  ["Sua vitrine pública", "Your public profile", "Tu vitrina pública", "Votre vitrine publique", "Dein öffentliches Profil", "你的公开主页"],
  ["Seu @ na Apexy", "Your @ on Apexy", "Tu @ en Apexy", "Votre @ sur Apexy", "Dein @ auf Apexy", "你的 Apexy @"],
  ["Perfil publico", "Public profile", "Perfil público", "Profil public", "Öffentliches Profil", "公开主页"],
  ["Perfil público", "Public profile", "Perfil público", "Profil public", "Öffentliches Profil", "公开主页"],
  ["Nome de exibição", "Display name", "Nombre visible", "Nom affiché", "Anzeigename", "显示名称"],
  ["Username", "Username", "Nombre de usuario", "Nom d'utilisateur", "Benutzername", "用户名"],
  ["Handle", "Handle", "Handle", "Identifiant", "Handle", "账号名"],
  ["Preview do link", "Link preview", "Vista previa del enlace", "Aperçu du lien", "Link-Vorschau", "链接预览"],
  ["Começar a publicar", "Start publishing", "Empezar a publicar", "Commencer à publier", "Mit dem Veröffentlichen beginnen", "开始发布"],
  ["Restam apenas 50 selos de Pioneiro.", "Only 50 Pioneer badges left.", "Solo quedan 50 sellos de Pionero.", "Il ne reste que 50 badges Pionnier.", "Nur noch 50 Pionier-Abzeichen übrig.", "仅剩 50 个先锋徽章。"],
  ["Publique seu primeiro vídeo no Pulse ou uma receita válida para entrar no grupo inicial da comunidade.", "Publish your first Pulse video or a valid recipe to join the first community cohort.", "Publica tu primer video en Pulse o una receta válida para entrar en el grupo inicial de la comunidad.", "Publiez votre première vidéo Pulse ou une recette valide pour rejoindre le premier groupe de la communauté.", "Veröffentliche dein erstes Pulse-Video oder ein gültiges Rezept, um der ersten Community-Gruppe beizutreten.", "发布你的第一个 Pulse 视频或有效食谱，即可加入首批社区。"],
  ["Criar conteúdo", "Create content", "Crear contenido", "Créer du contenu", "Inhalt erstellen", "创建内容"],
  ["Ver Pulse", "View Pulse", "Ver Pulse", "Voir Pulse", "Pulse ansehen", "查看 Pulse"],
  ["Novidades", "What's new", "Novedades", "Nouveautés", "Neuigkeiten", "新功能"],
  ["Um radar rápido das mudanças importantes da Apexy: o que mudou, quem é impactado e onde agir.", "A quick radar of important Apexy changes: what changed, who is impacted, and where to act.", "Un radar rápido de los cambios importantes de Apexy: qué cambió, quién se ve impactado y dónde actuar.", "Un radar rapide des changements importants d'Apexy : ce qui a changé, qui est impacté et où agir.", "Ein schneller Überblick über wichtige Apexy-Änderungen: was sich geändert hat, wer betroffen ist und wo gehandelt werden muss.", "快速查看 Apexy 重要变化：改了什么、影响谁、在哪里行动。"],
  ["Entrenamiento", "Training", "Entrenamiento", "Entraînement", "Training", "训练"],
  ["Tus planes e historial de entrenamientos", "Your plans and workout history", "Tus planes e historial de entrenamientos", "Vos plans et historique d'entraînement", "Deine Pläne und Trainingshistorie", "你的计划和训练历史"],
  ["Semana de entrenamiento", "Training week", "Semana de entrenamiento", "Semaine d'entraînement", "Trainingswoche", "训练周"],
  ["Registrar entrenamiento", "Log workout", "Registrar entrenamiento", "Enregistrer l'entraînement", "Training protokollieren", "记录训练"],
  ["Nombre del entrenamiento", "Workout name", "Nombre del entrenamiento", "Nom de l'entraînement", "Trainingsname", "训练名称"],
  ["Duración (min)", "Duration (min)", "Duración (min)", "Durée (min)", "Dauer (Min.)", "时长（分钟）"],
  ["¿Cómo fue el entrenamiento?", "How was the workout?", "¿Cómo fue el entrenamiento?", "Comment s'est passé l'entraînement ?", "Wie war das Training?", "训练感觉如何？"],
  ["Agregar foto o video", "Add photo or video", "Agregar foto o video", "Ajouter une photo ou vidéo", "Foto oder Video hinzufügen", "添加照片或视频"],
  ["Ver entrenamientos del catálogo", "View catalog workouts", "Ver entrenamientos del catálogo", "Voir les entraînements du catalogue", "Katalog-Trainings ansehen", "查看目录训练"],
  ["Iniciar entrenamiento", "Start workout", "Iniciar entrenamiento", "Démarrer l'entraînement", "Training starten", "开始训练"],
  ["Login streak", "Login streak", "Racha de acceso", "Série de connexions", "Login-Serie", "登录连续记录"],
  ["Sem streak ativo. Comece logando hoje.", "No active streak. Start by logging in today.", "No hay una racha activa. Empieza accediendo hoy.", "Aucune série active. Commencez en vous connectant aujourd'hui.", "Keine aktive Serie. Melden Sie sich heute an.", "暂无连续记录。今天登录即可开始。"],
  ["Proteção automática", "Automatic protection", "Protección automática", "Protection automatique", "Automatischer Schutz", "自动保护"],
  ["Ativa quando você atinge streak ≥ 7 dias. Se perder 1 dia, gasta 300 pts automaticamente pra preservar.", "Activates after a 7-day streak. If you miss one day, 300 points are used automatically to preserve it.", "Se activa al alcanzar una racha de 7 días. Si pierdes un día, usa 300 puntos automáticamente para conservarla.", "S'active après une série de 7 jours. En cas de jour manqué, 300 points sont utilisés automatiquement pour la préserver.", "Wird ab einer 7-Tage-Serie aktiv. Bei einem verpassten Tag werden automatisch 300 Punkte zum Erhalt eingesetzt.", "连续登录达到 7 天后启用。若漏签 1 天，将自动使用 300 积分保留记录。"],
  ["Disponível com streak ≥ 7 dias. Continue logando pra desbloquear.", "Available with a 7-day streak. Keep logging in to unlock it.", "Disponible con una racha de 7 días. Sigue accediendo para desbloquearla.", "Disponible après une série de 7 jours. Continuez à vous connecter pour la débloquer.", "Ab einer 7-Tage-Serie verfügbar. Melden Sie sich weiter an, um sie freizuschalten.", "连续登录 7 天后可用。继续登录即可解锁。"],
  ["Disponível a partir de 7 dias de streak", "Available after a 7-day streak", "Disponible a partir de una racha de 7 días", "Disponible après une série de 7 jours", "Ab einer 7-Tage-Serie verfügbar", "连续登录 7 天后可用"],
  ["Ativar", "Enable", "Activar", "Activer", "Aktivieren", "启用"],
  ["Desativar", "Disable", "Desactivar", "Désactiver", "Deaktivieren", "停用"],
  ["Conquistas", "Achievements", "Logros", "Succès", "Erfolge", "成就"],
  ["Desbloqueadas", "Unlocked", "Desbloqueados", "Débloqués", "Freigeschaltet", "已解锁"],
  ["Marcos vitalícios — desbloqueados ficam permanentes no seu perfil.", "Lifetime milestones stay permanently on your profile once unlocked.", "Los hitos vitalicios permanecen en tu perfil al desbloquearse.", "Les jalons à vie restent définitivement sur votre profil une fois débloqués.", "Lebenslange Meilensteine bleiben nach dem Freischalten dauerhaft im Profil.", "终身里程碑解锁后会永久显示在您的资料中。"],
  ["Suas missões serão geradas no próximo acesso. Atualize a página em 1-2 minutos.", "Your missions will be generated on your next visit. Refresh the page in 1-2 minutes.", "Tus misiones se generarán en el próximo acceso. Actualiza la página en 1-2 minutos.", "Vos missions seront générées lors du prochain accès. Actualisez la page dans 1 à 2 minutes.", "Ihre Missionen werden beim nächsten Zugriff erstellt. Aktualisieren Sie die Seite in 1-2 Minuten.", "您的任务将在下次访问时生成。请在 1-2 分钟后刷新页面。"],
  ["Todas as missões da semana completas! Volta na segunda pra próxima safra.", "All weekly missions completed! Come back Monday for the next set.", "¡Todas las misiones semanales completadas! Vuelve el lunes para el siguiente grupo.", "Toutes les missions de la semaine sont terminées ! Revenez lundi pour la prochaine série.", "Alle Wochenmissionen abgeschlossen! Am Montag gibt es neue.", "本周任务已全部完成！周一回来领取下一组任务。"],
  ["Progresso de nível", "Level progress", "Progreso de nivel", "Progression de niveau", "Stufenfortschritt", "等级进度"],
  ["Perk atual:", "Current perk:", "Beneficio actual:", "Avantage actuel :", "Aktueller Vorteil:", "当前权益："],
  ["Resgatar pontos", "Redeem points", "Canjear puntos", "Échanger des points", "Punkte einlösen", "兑换积分"],
  ["Resgatar", "Redeem", "Canjear", "Échanger", "Einlösen", "兑换"],
  ["Programa de indicação", "Referral program", "Programa de referidos", "Programme de parrainage", "Empfehlungsprogramm", "推荐计划"],
  ["Indicações", "Referrals", "Referidos", "Parrainages", "Empfehlungen", "推荐"],
  ["Créditos ganhos", "Credits earned", "Créditos ganados", "Crédits gagnés", "Verdiente Guthaben", "已赚取额度"],
  ["Bônus de mês grátis desbloqueado — será creditado na próxima renovação.", "Free-month bonus unlocked — it will be applied at the next renewal.", "Bono de mes gratis desbloqueado; se aplicará en la próxima renovación.", "Bonus d'un mois gratuit débloqué — il sera appliqué au prochain renouvellement.", "Bonusmonat freigeschaltet — er wird bei der nächsten Verlängerung gutgeschrieben.", "免费月份奖励已解锁，将在下次续费时抵扣。"],
  ["Histórico de pontos", "Points history", "Historial de puntos", "Historique des points", "Punkteverlauf", "积分历史"],
  ["Sem pontos ainda", "No points yet", "Aún no hay puntos", "Aucun point pour le moment", "Noch keine Punkte", "暂无积分"],
  ["Atenda consultas, receba avaliações 5★, indique colegas. Cada ação vale pontos.", "Complete appointments, receive 5-star reviews, and refer colleagues. Every action earns points.", "Atiende consultas, recibe reseñas de 5★ y recomienda colegas. Cada acción suma puntos.", "Assurez des consultations, recevez des avis 5★ et parrainez des collègues. Chaque action rapporte des points.", "Führen Sie Termine durch, erhalten Sie 5-Sterne-Bewertungen und empfehlen Sie Kollegen. Jede Aktion bringt Punkte.", "完成咨询、获得五星评价并推荐同行。每项操作都能赚取积分。"],
  ["Sem resgates ainda", "No redemptions yet", "Aún no hay canjes", "Aucun échange pour le moment", "Noch keine Einlösungen", "暂无兑换记录"],
  ["Use seus pontos pra desbloquear créditos de IA, descontos, boost no marketplace ou meses grátis.", "Use points to unlock AI credits, discounts, marketplace boosts, or free months.", "Usa tus puntos para desbloquear créditos de IA, descuentos, impulso en el marketplace o meses gratis.", "Utilisez vos points pour débloquer des crédits IA, des remises, une mise en avant sur la marketplace ou des mois gratuits.", "Nutzen Sie Punkte für KI-Guthaben, Rabatte, Marketplace-Boosts oder Gratismonate.", "使用积分兑换 AI 额度、折扣、市场推广或免费月份。"],
  ["Novo perk desbloqueado.", "New perk unlocked.", "Nuevo beneficio desbloqueado.", "Nouvel avantage débloqué.", "Neuer Vorteil freigeschaltet.", "已解锁新权益。"],
  ["Consulta paga", "Paid appointment", "Consulta pagada", "Consultation payée", "Bezahlter Termin", "已付款咨询"],
  ["Paciente novo", "New patient", "Paciente nuevo", "Nouveau patient", "Neuer Patient", "新患者"],
  ["Avaliação 5★", "5-star review", "Reseña de 5★", "Avis 5★", "5-Sterne-Bewertung", "五星评价"],
  ["Indicação convertida", "Converted referral", "Referido convertido", "Parrainage converti", "Konvertierte Empfehlung", "推荐转化"],
  ["Conteúdo publicado", "Content published", "Contenido publicado", "Contenu publié", "Inhalt veröffentlicht", "已发布内容"],
  ["Bônus administrativo", "Administrative bonus", "Bono administrativo", "Bonus administratif", "Administrativer Bonus", "管理奖励"],
  ["Proteção de streak", "Streak protection", "Protección de racha", "Protection de série", "Serienschutz", "连续记录保护"],
  ["+50 mensagens Apex", "+50 Apex messages", "+50 mensajes Apex", "+50 messages Apex", "+50 Apex-Nachrichten", "+50 条 Apex 消息"],
  ["R$ 50 desconto", "R$50 discount", "Descuento de R$ 50", "Remise de 50 R$", "50 R$ Rabatt", "R$ 50 折扣"],
  ["Badge Top Nutri", "Top Nutritionist badge", "Insignia Top Nutri", "Badge Top Nutritionniste", "Top-Ernährungsberater-Badge", "顶级营养师徽章"],
  ["1 mês grátis", "1 free month", "1 mes gratis", "1 mois gratuit", "1 Gratismonat", "免费 1 个月"],
  ["programa ativo · missões, indicação e resgates", "active program · missions, referrals, and rewards", "programa activo · misiones, referidos y canjes", "programme actif · missions, parrainages et échanges", "aktives Programm · Missionen, Empfehlungen und Prämien", "活动计划 · 任务、推荐和兑换"],
  ["Cada consulta atendida, paciente trazido, conteúdo criado e indicação ativada vira", "Every completed appointment, new patient, published content, and successful referral earns", "Cada consulta atendida, paciente conseguido, contenido creado y referido activado genera", "Chaque consultation, nouveau patient, contenu créé et parrainage activé rapporte des", "Jeder Termin, neue Patient, erstellte Inhalt und erfolgreiche Empfehlung bringt", "每次咨询、新患者、内容发布和成功推荐都会获得"],
  ["pontos Apex", "Apex points", "puntos Apex", "points Apex", "Apex-Punkte", "Apex 积分"],
  ["desconto na fatura, boost no marketplace ou meses grátis.", "invoice discounts, marketplace boosts, or free months.", "descuentos en la factura, impulso en el marketplace o meses gratis.", "des remises sur facture, une mise en avant sur la marketplace ou des mois gratuits.", "Rechnungsrabatte, Marketplace-Boosts oder Gratismonate.", "账单折扣、市场推广或免费月份。"],
  ["Consulta confirmada via Apex", "Appointment confirmed through Apex", "Consulta confirmada mediante Apex", "Consultation confirmée via Apex", "Über Apex bestätigter Termin", "通过 Apex 确认咨询"],
  ["Paciente novo via marketplace", "New patient through marketplace", "Paciente nuevo mediante marketplace", "Nouveau patient via la marketplace", "Neuer Patient über den Marketplace", "通过市场获得新患者"],
  ["Avaliação 5★ recebida do paciente", "5-star review received from patient", "Reseña de 5★ recibida del paciente", "Avis 5★ reçu du patient", "5-Sterne-Bewertung vom Patienten", "收到患者五星评价"],
  ["Indicação aceita (vira Pro/Master)", "Referral accepted (becomes Pro/Master)", "Referido aceptado (se convierte en Pro/Master)", "Parrainage accepté (devient Pro/Master)", "Empfehlung angenommen (wird Pro/Master)", "推荐成功（升级为 Pro/Master）"],
  ["Conteúdo postado no catálogo", "Content published in catalog", "Contenido publicado en el catálogo", "Contenu publié dans le catalogue", "Inhalt im Katalog veröffentlicht", "在目录中发布内容"],
  ["Mês completo como assinante", "Full month as a subscriber", "Mes completo como suscriptor", "Mois complet en tant qu'abonné", "Voller Monat als Abonnent", "完整订阅月"],
  ["Onboarding 100% completo", "Onboarding 100% complete", "Onboarding 100% completo", "Onboarding terminé à 100 %", "Onboarding zu 100 % abgeschlossen", "入门流程 100% 完成"],
  ["+50 mensagens Apex Clínico", "+50 Apex Clinical messages", "+50 mensajes Apex Clínico", "+50 messages Apex Clinique", "+50 Apex Clinical-Nachrichten", "+50 条 Apex Clinical 消息"],
  ["1 mês grátis no plano atual", "1 free month on current plan", "1 mes gratis en el plan actual", "1 mois gratuit sur le forfait actuel", "1 Gratismonat im aktuellen Tarif", "当前套餐免费 1 个月"],
  ["O que está incluído", "What's included", "Qué está incluido", "Ce qui est inclus", "Was enthalten ist", "包含内容"],
  ["setup único", "one-time setup", "configuración única", "configuration unique", "einmalige Einrichtung", "一次性设置"],
  ["infra dedicada + manutenção", "dedicated infrastructure + maintenance", "infraestructura dedicada + mantenimiento", "infrastructure dédiée + maintenance", "dedizierte Infrastruktur + Wartung", "专用基础设施 + 维护"],
  ["Quantos pacientes você atende? A gente recomenda o plano ideal e mostra quanto economiza.", "How many patients do you serve? We'll recommend the ideal plan and show your savings.", "¿Cuántos pacientes atiendes? Recomendamos el plan ideal y mostramos cuánto ahorras.", "Combien de patients suivez-vous ? Nous recommandons le forfait idéal et estimons vos économies.", "Wie viele Patienten betreuen Sie? Wir empfehlen den passenden Tarif und zeigen Ihre Ersparnis.", "您服务多少位患者？我们会推荐合适的套餐并显示可节省的费用。"],
  ["Visão linha-a-linha pra decidir com os olhos abertos.", "A line-by-line view for an informed decision.", "Comparación línea por línea para decidir con toda la información.", "Une vue ligne par ligne pour décider en toute connaissance de cause.", "Zeile für Zeile vergleichen und fundiert entscheiden.", "逐项比较，帮助您做出明智决定。"],
  ["Como nos comparamos", "How we compare", "Cómo nos comparamos", "Notre comparaison", "Unser Vergleich", "我们的对比"],
  ["Preço", "Price", "Precio", "Prix", "Preis", "价格"],
  ["IA clínica", "Clinical AI", "IA clínica", "IA clinique", "Klinische KI", "临床 AI"],
  ["ROI imediato", "Immediate ROI", "ROI inmediato", "ROI immédiat", "Sofortiger ROI", "即时投资回报"],
  ["IA que trabalha por você", "AI that works for you", "IA que trabaja por ti", "Une IA qui travaille pour vous", "KI, die für Sie arbeitet", "为您工作的 AI"],
  ["Próximas evoluções por plano", "Upcoming improvements by plan", "Próximas mejoras por plan", "Prochaines évolutions par forfait", "Kommende Verbesserungen je Tarif", "各套餐后续改进"],
  ["Dados criptografados", "Encrypted data", "Datos cifrados", "Données chiffrées", "Verschlüsselte Daten", "加密数据"],
  ["Saldo atual · Nível", "Current balance · Level", "Saldo actual · Nivel", "Solde actuel · Niveau", "Aktueller Punktestand · Stufe", "当前余额 · 等级"],
  ["em créditos · lifetime", "in credits · lifetime", "en créditos · total histórico", "en crédits · total cumulé", "als Guthaben · insgesamt", "额度 · 累计"],
  ["no plano", "on the", "en el plan", "avec le forfait", "im Tarif", "套餐"],
  ["Completar todas as missões esta semana =", "Complete every mission this week =", "Completar todas las misiones esta semana =", "Terminer toutes les missions cette semaine =", "Alle Missionen dieser Woche abschließen =", "完成本周所有任务 ="],
  ["bônus.", "bonus.", "de bono.", "de bonus.", "Bonus.", "奖励。"],
  ["Você tem", "You have", "Tienes", "Vous avez", "Sie haben", "您有"],
  ["pra trocar.", "available to redeem.", "disponibles para canjear.", "à échanger.", "zum Einlösen.", "可用于兑换。"],
  ["Faltam", "You need", "Faltan", "Il manque", "Es fehlen", "还差"],
  ["indicações pagantes pra ganhar 1 mês grátis bônus.", "paid referrals to earn a free bonus month.", "referidos de pago para ganar un mes gratis adicional.", "parrainages payants pour gagner un mois gratuit supplémentaire.", "zahlende Empfehlungen für einen zusätzlichen Gratismonat.", "个付费推荐即可获得额外免费月份。"],
  ["Seu multiplicador", "Your multiplier", "Tu multiplicador", "Votre multiplicateur", "Ihr Multiplikator", "您的倍数"],
  ["em todos os pontos ganhos no plano", "on all points earned with the", "en todos los puntos ganados con el plan", "sur tous les points gagnés avec le forfait", "auf alle im Tarif gesammelten Punkte", "适用于该套餐赚取的所有积分"],
  ["Perguntas frequentes", "Frequently asked questions", "Preguntas frecuentes", "Questions fréquentes", "Häufig gestellte Fragen", "常见问题"],
  ["Se ficou alguma dúvida", "Questions?", "¿Tienes alguna duda?", "Une question ?", "Noch Fragen?", "如有疑问"],
  ["Troca por créditos de IA,", "Redeem them for AI credits,", "Canjéalos por créditos de IA,", "Échangez-les contre des crédits IA,", "Lösen Sie sie gegen KI-Guthaben ein,", "可兑换 AI 额度、"],
  ["É um loop de mão dupla — você ajuda a gente a crescer, a gente te ajuda a economizar e a brilhar mais.", "It's a two-way loop: you help us grow, and we help you save and stand out.", "Es un ciclo de beneficio mutuo: tú nos ayudas a crecer y nosotros te ayudamos a ahorrar y destacar.", "C'est un cercle vertueux : vous nous aidez à grandir, nous vous aidons à économiser et à vous démarquer.", "Ein Kreislauf mit beiderseitigem Nutzen: Sie helfen uns zu wachsen, wir helfen Ihnen zu sparen und sichtbarer zu werden.", "这是互惠循环：您帮助我们成长，我们帮助您节省成本并脱颖而出。"],
  ["Sim. Upgrades são imediatos e a diferença é cobrada proporcional ao período restante. Downgrades entram em vigor no fim do ciclo atual.", "Yes. Upgrades take effect immediately and the prorated difference is charged for the remaining period. Downgrades take effect at the end of the current cycle.", "Sí. Los upgrades son inmediatos y la diferencia se cobra proporcionalmente al período restante. Los downgrades entran en vigor al final del ciclo actual.", "Oui. Les passages à un forfait supérieur sont immédiats et la différence est facturée au prorata de la période restante. Les passages à un forfait inférieur prennent effet à la fin du cycle en cours.", "Ja. Upgrades gelten sofort; die Differenz wird anteilig für die Restlaufzeit berechnet. Downgrades gelten zum Ende des aktuellen Abrechnungszeitraums.", "可以。升级立即生效，并按剩余周期补收差额；降级将在当前周期结束后生效。"],
  ["Não. Cancele quando quiser. Plano anual: você mantém o acesso até o fim do período pago. Mensal: até o fim do mês corrente.", "No. Cancel whenever you want. With an annual plan, access continues until the paid period ends; with a monthly plan, until the end of the current month.", "No. Cancela cuando quieras. En el plan anual mantienes el acceso hasta el final del período pagado; en el mensual, hasta el final del mes en curso.", "Non. Résiliez quand vous le souhaitez. Avec un forfait annuel, l'accès reste actif jusqu'à la fin de la période payée ; avec un forfait mensuel, jusqu'à la fin du mois en cours.", "Nein. Sie können jederzeit kündigen. Beim Jahrestarif bleibt der Zugang bis zum Ende des bezahlten Zeitraums bestehen, beim Monatstarif bis zum Monatsende.", "没有。您可以随时取消。年付套餐可使用至已付费周期结束，月付套餐可使用至当月月底。"],
  ["A proteção comercial ativa hoje é a garantia de 7 dias com reembolso total. O checkout deixa claro o valor, o ciclo e o plano antes da confirmação, e você pode cancelar sem multa.", "The current purchase protection is a 7-day full-refund guarantee. Checkout clearly shows the price, billing cycle, and plan before confirmation, and you can cancel without a fee.", "La protección de compra actual es una garantía de 7 días con reembolso total. El checkout muestra claramente el precio, el ciclo y el plan antes de confirmar, y puedes cancelar sin penalización.", "La protection d'achat actuelle est une garantie de remboursement intégral de 7 jours. Le paiement affiche clairement le prix, le cycle et le forfait avant confirmation, sans frais d'annulation.", "Der aktuelle Käuferschutz ist eine 7-tägige Geld-zurück-Garantie. Vor der Bestätigung zeigt der Checkout Preis, Abrechnungszeitraum und Tarif klar an; eine Kündigung ist gebührenfrei.", "目前提供 7 天全额退款保障。确认前，结账页面会清楚显示价格、计费周期和套餐，且取消不收取费用。"],
  ["Você ganha pontos por cada ação que faz a Apex melhor (atender pacientes, indicar colegas, postar conteúdo). Troca pontos por créditos Apex Clínico, descontos na fatura, boost no marketplace, ou upgrades temporários. Multiplicador maior em planos pagos: 1× Free, 1.5× Pro, 2× Master. Pontos expiram após 12 meses sem uso — é um programa pra quem usa de verdade.", "You earn points for actions that improve Apex, such as serving patients, referring colleagues, and publishing content. Redeem them for Apex Clinical credits, invoice discounts, marketplace boosts, or temporary upgrades. Paid plans have higher multipliers: 1× Free, 1.5× Pro, and 2× Master. Points expire after 12 months without activity.", "Ganas puntos por acciones que mejoran Apex, como atender pacientes, recomendar colegas y publicar contenido. Canjéalos por créditos de Apex Clínico, descuentos en facturas, impulso en el marketplace o upgrades temporales. Los planes de pago tienen multiplicadores mayores: 1× Free, 1,5× Pro y 2× Master. Los puntos caducan tras 12 meses sin uso.", "Vous gagnez des points grâce aux actions qui améliorent Apex : consultations, parrainages et publication de contenu. Échangez-les contre des crédits Apex Clinique, des remises sur facture, une mise en avant sur la marketplace ou des améliorations temporaires. Les forfaits payants offrent un multiplicateur supérieur : 1× Free, 1,5× Pro et 2× Master. Les points expirent après 12 mois sans activité.", "Sie sammeln Punkte durch Aktionen, die Apex verbessern, etwa Termine, Empfehlungen und veröffentlichte Inhalte. Einlösbar sind sie für Apex Clinical-Guthaben, Rechnungsrabatte, Marketplace-Boosts oder temporäre Upgrades. Bezahlte Tarife bieten höhere Multiplikatoren: 1× Free, 1,5× Pro und 2× Master. Punkte verfallen nach 12 Monaten ohne Aktivität.", "您可通过完成咨询、推荐同行和发布内容等操作赚取积分。积分可兑换 Apex Clinical 额度、账单折扣、市场推广或临时升级。付费套餐倍数更高：Free 1×、Pro 1.5×、Master 2×。积分连续 12 个月未使用将过期。"],
  ["Cada nutri tem um código único. Quando alguém usa seu código pra virar Pro/Master, você ganha R$ 30 em crédito + 300 pontos. O indicado ganha 10% off na primeira fatura. A partir de 5 indicados pagantes: 1 mês grátis bônus. Vale a pena indicar — em 5 indicações você zera meses da sua mensalidade.", "Each professional has a unique code. When someone uses it to join Pro or Master, you receive R$30 in credit plus 300 points, and they get 10% off their first invoice. Five paying referrals unlock an extra free month.", "Cada profesional tiene un código único. Cuando alguien lo usa para contratar Pro o Master, recibes R$ 30 de crédito y 300 puntos, y esa persona obtiene un 10% de descuento en su primera factura. Cinco referidos de pago desbloquean un mes gratis adicional.", "Chaque professionnel dispose d'un code unique. Lorsqu'une personne l'utilise pour souscrire à Pro ou Master, vous recevez 30 R$ de crédit et 300 points, et elle bénéficie de 10 % de remise sur sa première facture. Cinq parrainages payants débloquent un mois gratuit supplémentaire.", "Jede Fachkraft erhält einen persönlichen Code. Nutzt ihn jemand für Pro oder Master, erhalten Sie 30 R$ Guthaben plus 300 Punkte; die geworbene Person erhält 10 % Rabatt auf die erste Rechnung. Fünf zahlende Empfehlungen schalten einen zusätzlichen Gratismonat frei.", "每位专业人员都有唯一推荐码。有人使用该码订阅 Pro 或 Master 后，您可获得 R$30 额度和 300 积分，对方首张账单享 9 折。5 个付费推荐可解锁额外免费月份。"],
  ["Master inclui até 3 profissionais. Acima disso: R$ 49/mês por profissional adicional, com login separado, agenda própria e pacientes próprios.", "Master includes up to 3 professionals. Additional seats cost R$49/month each and include a separate login, schedule, and patient list.", "Master incluye hasta 3 profesionales. Cada profesional adicional cuesta R$ 49/mes e incluye acceso, agenda y pacientes propios.", "Master inclut jusqu'à 3 professionnels. Chaque place supplémentaire coûte 49 R$/mois et dispose de son propre accès, agenda et portefeuille de patients.", "Master umfasst bis zu 3 Fachkräfte. Jeder zusätzliche Platz kostet 49 R$/Monat und erhält einen eigenen Zugang, Kalender und Patientenbestand.", "Master 最多包含 3 位专业人员。每增加一位收费 R$49/月，并拥有独立登录、日程和患者列表。"],
  ["Você. Todos os dados clínicos, prescrições e histórico são seus — exporte a qualquer momento (Pro+). Cumprimos LGPD; não usamos dados de pacientes pra treinar modelos.", "You do. All clinical data, prescriptions, and history belong to you and can be exported at any time on Pro and above. We comply with LGPD and do not use patient data to train models.", "Tú. Todos los datos clínicos, prescripciones e historial te pertenecen y puedes exportarlos en cualquier momento con Pro o superior. Cumplimos la LGPD y no usamos datos de pacientes para entrenar modelos.", "Vous. Toutes les données cliniques, prescriptions et historiques vous appartiennent et sont exportables à tout moment avec Pro ou supérieur. Nous respectons la LGPD et n'utilisons pas les données des patients pour entraîner des modèles.", "Sie. Alle klinischen Daten, Verordnungen und Verläufe gehören Ihnen und können ab Pro jederzeit exportiert werden. Wir erfüllen die LGPD und verwenden Patientendaten nicht zum Trainieren von Modellen.", "归您所有。所有临床数据、处方和历史记录均属于您，Pro 及以上套餐可随时导出。我们遵守 LGPD，不使用患者数据训练模型。"],
  ["Marca própria total, infra dedicada, IA customizada pro seu protocolo, ou integrações com sistemas legados. A partir de ~10 profissionais ou requisitos regulatórios específicos.", "Choose a custom plan for full branding, dedicated infrastructure, AI tailored to your protocol, or legacy-system integrations, typically from about 10 professionals or for specific regulatory requirements.", "El plan a medida es ideal para marca propia completa, infraestructura dedicada, IA adaptada a tu protocolo o integraciones con sistemas heredados, normalmente desde unos 10 profesionales o con requisitos regulatorios específicos.", "Le forfait sur mesure convient à une marque entièrement personnalisée, une infrastructure dédiée, une IA adaptée à votre protocole ou des intégrations avec des systèmes existants, généralement à partir d'une dizaine de professionnels ou pour des exigences réglementaires spécifiques.", "Ein individueller Tarif eignet sich für vollständiges Branding, dedizierte Infrastruktur, protokollspezifische KI oder Legacy-Integrationen, meist ab etwa 10 Fachkräften oder bei besonderen regulatorischen Anforderungen.", "如需完整自有品牌、专用基础设施、按协议定制的 AI 或旧系统集成，通常在团队约 10 人以上或有特定合规要求时适合选择定制套餐。"],
  ["Suas conversas aparecem aqui.", "Your conversations appear here.", "Tus conversaciones aparecen aquí.", "Vos conversations apparaissent ici.", "Ihre Unterhaltungen erscheinen hier.", "您的对话会显示在这里。"],
  ["Toda ação no Apex fica registrada.", "Every Apex action is recorded.", "Cada acción de Apex queda registrada.", "Chaque action Apex est enregistrée.", "Jede Apex-Aktion wird protokolliert.", "每项 Apex 操作都会被记录。"],
  ["Nenhuma conversa encontrada.", "No conversations found.", "No se encontraron conversaciones.", "Aucune conversation trouvée.", "Keine Unterhaltungen gefunden.", "未找到对话。"],
  ["Mais antigos", "Older", "Más antiguos", "Plus anciens", "Älter", "更早"],
  ["Arquivadas", "Archived", "Archivadas", "Archivées", "Archiviert", "已归档"],
  ["Histórico local · criptografado por sessão.", "Local history · encrypted per session.", "Historial local · cifrado por sesión.", "Historique local · chiffré par session.", "Lokaler Verlauf · pro Sitzung verschlüsselt.", "本地历史 · 按会话加密。"],
  ["Toda ação aprovada vai pro", "Every approved action is sent to", "Cada acción aprobada se envía a", "Chaque action approuvée est envoyée vers", "Jede genehmigte Aktion wird gesendet an", "每项已批准操作都会发送到"],
  ["Financeiro", "Finance", "Finanzas", "Finance", "Finanzen", "财务"],
  ["Cole texto bruto: WhatsApp, formulário, notas. Ou digite 'marcar consulta segunda 14h pra <Paciente>'...", "Paste raw text from WhatsApp, forms, or notes. Or type 'schedule an appointment Monday at 2pm for <Patient>'...", "Pega texto de WhatsApp, formularios o notas. O escribe 'programar consulta el lunes a las 14:00 para <Paciente>'...", "Collez du texte depuis WhatsApp, un formulaire ou des notes. Ou saisissez « planifier une consultation lundi à 14 h pour <Patient> »...", "Fügen Sie Text aus WhatsApp, Formularen oder Notizen ein. Oder schreiben Sie: 'Termin Montag um 14 Uhr für <Patient> planen'...", "粘贴 WhatsApp、表单或笔记文本，或输入“为<患者>安排周一 14:00 的咨询”..."],
  ["Pergunte sobre o lead, peça draft de mensagem, qualificação...", "Ask about the lead, request a message draft, or qualify them...", "Pregunta por el lead, pide un borrador de mensaje o califícalo...", "Posez une question sur le prospect, demandez un brouillon de message ou qualifiez-le...", "Fragen Sie nach dem Lead, fordern Sie einen Nachrichtenentwurf an oder qualifizieren Sie ihn...", "询问潜在客户、请求消息草稿或进行资格评估..."],
  ["Pergunte sobre cobranças, drafte mensagem, sugira ação...", "Ask about payments, draft a message, or suggest an action...", "Pregunta por cobros, redacta un mensaje o sugiere una acción...", "Posez une question sur les paiements, rédigez un message ou suggérez une action...", "Fragen Sie nach Zahlungen, erstellen Sie eine Nachricht oder schlagen Sie eine Aktion vor...", "询问付款、起草消息或建议操作..."],
  ["Aprovar e salvar", "Approve and save", "Aprobar y guardar", "Approuver et enregistrer", "Genehmigen und speichern", "批准并保存"],
  ["Salvando...", "Saving...", "Guardando...", "Enregistrement...", "Speichern...", "正在保存..."],
  ["Aguardando aprovação", "Awaiting approval", "Pendiente de aprobación", "En attente d'approbation", "Wartet auf Genehmigung", "等待批准"],
  ["Ações revisadas", "Reviewed actions", "Acciones revisadas", "Actions vérifiées", "Geprüfte Aktionen", "已审核操作"],
  ["ação proposta", "proposed action", "acción propuesta", "action proposée", "vorgeschlagene Aktion", "项建议操作"],
  ["ações propostas", "proposed actions", "acciones propuestas", "actions proposées", "vorgeschlagene Aktionen", "项建议操作"],
  ["Nenhuma ação revisada hoje", "No actions reviewed today", "No hay acciones revisadas hoy", "Aucune action vérifiée aujourd'hui", "Heute keine Aktionen geprüft", "今天尚未审核操作"],
  ["Toda mudança passa pela sua revisão", "Every change goes through your review", "Cada cambio pasa por tu revisión", "Chaque changement passe par votre validation", "Jede Änderung wird von Ihnen geprüft", "每项变更都需经过您的审核"],
  ["Apex processando contexto...", "Apex is processing context...", "Apex está procesando el contexto...", "Apex traite le contexte...", "Apex verarbeitet den Kontext...", "Apex 正在处理上下文..."],
  ["Aplicando alterações...", "Applying changes...", "Aplicando cambios...", "Application des modifications...", "Änderungen werden angewendet...", "正在应用变更..."],
];

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[—–]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase();
}

const COPY_BY_LOCALE: Record<LegacyLocale, Record<string, string>> = {
  en: { ...ENGLISH_COPY, ...Object.fromEntries(EXTRA_COPY_ROWS.map((row) => [row[0], row[1]])) },
  es: { ...Object.fromEntries(OTHER_COPY_ROWS.map((row) => [row[0], row[1]])), ...Object.fromEntries(EXTRA_COPY_ROWS.map((row) => [row[0], row[2]])) },
  fr: { ...Object.fromEntries(OTHER_COPY_ROWS.map((row) => [row[0], row[2]])), ...Object.fromEntries(EXTRA_COPY_ROWS.map((row) => [row[0], row[3]])) },
  de: { ...Object.fromEntries(OTHER_COPY_ROWS.map((row) => [row[0], row[3]])), ...Object.fromEntries(EXTRA_COPY_ROWS.map((row) => [row[0], row[4]])) },
  "zh-CN": { ...Object.fromEntries(OTHER_COPY_ROWS.map((row) => [row[0], row[4]])), ...Object.fromEntries(EXTRA_COPY_ROWS.map((row) => [row[0], row[5]])) },
};

const LOOKUPS = Object.fromEntries(
  (Object.keys(COPY_BY_LOCALE) as LegacyLocale[]).map((locale) => [
    locale,
    new Map(Object.entries(COPY_BY_LOCALE[locale]).map(([key, value]) => [normalize(key), value])),
  ]),
) as Record<LegacyLocale, Map<string, string>>;

function translateDynamic(value: string, locale: LegacyLocale): string | null {
  const compact = value.replace(/\s+/g, " ").trim();
  const normalized = normalize(compact);
  let normalizedMatch = normalized.match(/^plano anual: ate (\d+) meses gratis no master duo$/i);
  if (normalizedMatch) {
    const n = normalizedMatch[1];
    return {
      en: `Annual plan: up to ${n} months free on Master Duo`,
      es: `Plan anual: hasta ${n} meses gratis en Master Duo`,
      fr: `Forfait annuel : jusqu'a ${n} mois gratuits sur Master Duo`,
      de: `Jahresplan: bis zu ${n} Monate kostenlos bei Master Duo`,
      "zh-CN": `年度方案：Master Duo 最多免费 ${n} 个月`,
    }[locale];
  }

  normalizedMatch = normalized.match(/^(\d+) (mes|meses) gratis$/i);
  if (normalizedMatch) {
    const n = normalizedMatch[1];
    return {
      en: `${n} ${n === "1" ? "month" : "months"} free`,
      es: `${n} ${n === "1" ? "mes" : "meses"} gratis`,
      fr: `${n} ${n === "1" ? "mois gratuit" : "mois gratuits"}`,
      de: `${n} ${n === "1" ? "Monat" : "Monate"} kostenlos`,
      "zh-CN": `免费 ${n} 个月`,
    }[locale];
  }

  normalizedMatch = normalized.match(/^(.+)\/mes equivalente$/i);
  if (normalizedMatch) {
    return {
      en: `${normalizedMatch[1]}/month equivalent`,
      es: `${normalizedMatch[1]}/mes equivalente`,
      fr: `${normalizedMatch[1]}/mois equivalent`,
      de: `${normalizedMatch[1]}/Monat effektiv`,
      "zh-CN": `${normalizedMatch[1]}/月等效`,
    }[locale];
  }
  let match = compact.match(/^(\d+) pacientes? vinculados? a você$/i);
  if (match) {
    const n = match[1];
    return {
      en: `${n} ${n === "1" ? "patient" : "patients"} linked to you`,
      es: `${n} ${n === "1" ? "paciente vinculado" : "pacientes vinculados"} a ti`,
      fr: `${n} ${n === "1" ? "patient associé" : "patients associés"} à votre compte`,
      de: `${n} ${n === "1" ? "verknüpfter Patient" : "verknüpfte Patienten"}`,
      "zh-CN": `已关联 ${n} 位患者`,
    }[locale];
  }

  match = compact.match(/^(\d+) (ação aprovada|ações aprovadas) hoje$/i);
  if (match) {
    const n = match[1];
    return {
      en: `${n} approved ${n === "1" ? "action" : "actions"} today`,
      es: `${n} ${n === "1" ? "acción aprobada" : "acciones aprobadas"} hoy`,
      fr: `${n} ${n === "1" ? "action approuvée" : "actions approuvées"} aujourd'hui`,
      de: `${n} ${n === "1" ? "genehmigte Aktion" : "genehmigte Aktionen"} heute`,
      "zh-CN": `今天已批准 ${n} 项操作`,
    }[locale];
  }

  match = compact.match(/^(\d+)d atrás$/i);
  if (match) {
    return {
      en: `${match[1]}d ago`,
      es: `hace ${match[1]}d`,
      fr: `il y a ${match[1]}j`,
      de: `vor ${match[1]} T.`,
      "zh-CN": `${match[1]} 天前`,
    }[locale];
  }

  match = compact.match(/^Arquivadas \((\d+)\)$/i);
  if (match) {
    return {
      en: `Archived (${match[1]})`, es: `Archivadas (${match[1]})`, fr: `Archivées (${match[1]})`,
      de: `Archiviert (${match[1]})`, "zh-CN": `已归档（${match[1]}）`,
    }[locale];
  }

  match = compact.match(/^Ações revisadas \((\d+)\)$/i);
  if (match) {
    return {
      en: `Reviewed actions (${match[1]})`, es: `Acciones revisadas (${match[1]})`, fr: `Actions vérifiées (${match[1]})`,
      de: `Geprüfte Aktionen (${match[1]})`, "zh-CN": `已审核操作（${match[1]}）`,
    }[locale];
  }

  match = compact.match(/^Aguardando aprovação [—-] (\d+) (ação proposta|ações propostas)$/i);
  if (match) {
    const n = match[1];
    return {
      en: `Awaiting approval — ${n} proposed ${n === "1" ? "action" : "actions"}`,
      es: `Pendiente de aprobación — ${n} ${n === "1" ? "acción propuesta" : "acciones propuestas"}`,
      fr: `En attente d'approbation — ${n} ${n === "1" ? "action proposée" : "actions proposées"}`,
      de: `Wartet auf Genehmigung — ${n} ${n === "1" ? "vorgeschlagene Aktion" : "vorgeschlagene Aktionen"}`,
      "zh-CN": `等待批准 — ${n} 项建议操作`,
    }[locale];
  }

  match = compact.match(/^Faltam ([\d.,]+) pts$/i);
  if (match) {
    return {
      en: `${match[1]} pts needed`, es: `Faltan ${match[1]} pts`, fr: `Il manque ${match[1]} pts`,
      de: `Noch ${match[1]} Pkt.`, "zh-CN": `还差 ${match[1]} 积分`,
    }[locale];
  }
  return null;
}

function translate(value: string, locale: string, generatedLookup?: Map<string, string>) {
  if (!(locale in LOOKUPS)) return value;
  const leading = value.match(/^\s*/)?.[0] ?? "";
  const trailing = value.match(/\s*$/)?.[0] ?? "";
  const translated = generatedLookup?.get(normalize(value))
    ?? LOOKUPS[locale as LegacyLocale].get(normalize(value))
    ?? translateDynamic(value, locale as LegacyLocale);
  return translated ? `${leading}${translated}${trailing}` : value;
}

function shouldSkip(node: Node) {
  const parent = node.parentElement;
  if (!parent) return true;
  return ["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE", "PRE"].includes(parent.tagName) || parent.closest("[data-no-legacy-localize]") !== null;
}

type LocalizedValueState = { source: string; rendered: string };

const TEXT_VALUE_STATE = new WeakMap<Text, LocalizedValueState>();
const ATTRIBUTE_VALUE_STATE = new WeakMap<Element, Map<string, LocalizedValueState>>();

function localizeTrackedValue(
  current: string,
  locale: string,
  generatedLookup: Map<string, string>,
  previous?: LocalizedValueState,
): LocalizedValueState {
  const source = previous && current === previous.rendered ? previous.source : current;
  const rendered = locale === "pt-BR" ? source : translate(source, locale, generatedLookup);
  return { source, rendered };
}

export function LegacyStaticCopyLocalizer({ locale }: { locale: string }) {
  const messages = useMessages();
  const generatedLookup = useMemo(() => {
    const rows = (messages.legacy ?? {}) as unknown as Record<string, { source?: string; text?: string }>;
    return new Map(
      Object.values(rows)
        .filter((row) => row?.source && row?.text)
        .map((row) => [normalize(row.source!), row.text!]),
    );
  }, [messages]);

  useEffect(() => {
    if (locale !== "pt-BR" && !(locale in LOOKUPS)) return;

    const apply = (root: Node) => {
      const nodes: Text[] = root.nodeType === Node.TEXT_NODE ? [root as Text] : [];
      if (root.nodeType !== Node.TEXT_NODE) {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) nodes.push(walker.currentNode as Text);
      }
      for (const node of nodes) {
        if (shouldSkip(node)) continue;
        const current = node.nodeValue ?? "";
        const state = localizeTrackedValue(current, locale, generatedLookup, TEXT_VALUE_STATE.get(node));
        TEXT_VALUE_STATE.set(node, state);
        if (state.rendered !== current) node.nodeValue = state.rendered;
      }

      const selector = "[placeholder], [title], [aria-label]";
      const elements: Element[] = [];
      if (root === document.body) {
        elements.push(...document.querySelectorAll(selector));
      } else if (root instanceof Element) {
        if (root.matches(selector)) elements.push(root);
        elements.push(...root.querySelectorAll(selector));
      } else {
        return;
      }

      for (const element of elements) {
        const states = ATTRIBUTE_VALUE_STATE.get(element) ?? new Map<string, LocalizedValueState>();
        ATTRIBUTE_VALUE_STATE.set(element, states);
        for (const attribute of ["placeholder", "title", "aria-label"] as const) {
          const value = element.getAttribute(attribute);
          if (!value) continue;
          const state = localizeTrackedValue(value, locale, generatedLookup, states.get(attribute));
          states.set(attribute, state);
          if (state.rendered !== value) element.setAttribute(attribute, state.rendered);
        }
      }
    };

    let observer: MutationObserver | null = null;
    let cancelled = false;
    const start = () => {
      if (cancelled) return;
      apply(document.body);
      observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          mutation.addedNodes.forEach(apply);
          if (mutation.type === "characterData") apply(mutation.target);
          if (mutation.type === "attributes") apply(mutation.target);
        }
      });
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["placeholder", "title", "aria-label"],
      });
    };

    // The root contains streaming/Suspense segments. Mutating their server HTML
    // before selective hydration completes creates false hydration mismatches.
    const timer = window.setTimeout(start, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      observer?.disconnect();
    };
  }, [generatedLookup, locale]);

  return null;
}
