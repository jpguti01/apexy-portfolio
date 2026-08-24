import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from '@react-pdf/renderer';
import type { StarterPlanBundle } from './engine';

interface StarterPdfInput {
  patientName: string;
  bundle: StarterPlanBundle;
  logoUrl: string;
}

const colors = {
  ink: '#10140b',
  muted: '#66705e',
  line: '#dfe5d8',
  lime: '#b7ef3a',
  limeSoft: '#f0fbd8',
  paper: '#fdfef9',
};

const s = StyleSheet.create({
  page: { padding: 38, fontFamily: 'Helvetica', fontSize: 9, color: colors.ink, backgroundColor: colors.paper },
  cover: { padding: 54, justifyContent: 'space-between' },
  logo: { width: 150, height: 48, objectFit: 'contain', objectPosition: 'left center' },
  eyebrow: { marginTop: 72, fontSize: 9, color: colors.muted, textTransform: 'uppercase', letterSpacing: 1.6 },
  coverTitle: { marginTop: 8, fontFamily: 'Helvetica-Bold', fontSize: 34, lineHeight: 1.05 },
  patientName: { marginTop: 18, fontFamily: 'Helvetica-Bold', fontSize: 22, color: '#587b00' },
  levelBand: { marginTop: 28, padding: 16, borderRadius: 8, backgroundColor: colors.limeSoft },
  levelTitle: { fontFamily: 'Helvetica-Bold', fontSize: 12 },
  levelBody: { marginTop: 5, color: colors.muted, lineHeight: 1.45 },
  validity: { marginTop: 16, fontFamily: 'Courier', color: colors.muted },
  coverFooter: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 14, color: colors.muted, lineHeight: 1.5 },
  pageHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.line, paddingBottom: 8, marginBottom: 18 },
  miniLogo: { width: 82, height: 26, objectFit: 'contain', objectPosition: 'left center' },
  pageLabel: { fontFamily: 'Helvetica-Bold', fontSize: 9, color: colors.muted },
  title: { fontFamily: 'Helvetica-Bold', fontSize: 20, marginBottom: 4 },
  subtitle: { color: colors.muted, marginBottom: 16, lineHeight: 1.4 },
  targetRow: { flexDirection: 'row', gap: 8, marginBottom: 18 },
  targetBox: { flex: 1, backgroundColor: colors.limeSoft, borderRadius: 6, padding: 9 },
  targetLabel: { color: colors.muted, fontSize: 7, textTransform: 'uppercase', letterSpacing: 0.8 },
  targetValue: { marginTop: 3, fontFamily: 'Helvetica-Bold', fontSize: 12 },
  meal: { borderWidth: 1, borderColor: colors.line, borderRadius: 7, marginBottom: 10, padding: 10 },
  mealHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7 },
  mealTitle: { fontFamily: 'Helvetica-Bold', fontSize: 11 },
  mealTime: { fontFamily: 'Courier', color: colors.muted },
  optionName: { color: '#587b00', fontFamily: 'Helvetica-Bold', marginBottom: 4 },
  foodRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 },
  foodQty: { fontFamily: 'Courier', color: colors.muted },
  dayCard: { borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 13, marginBottom: 13 },
  dayTitle: { fontFamily: 'Helvetica-Bold', fontSize: 14 },
  dayMeta: { color: colors.muted, marginTop: 3, marginBottom: 10 },
  exerciseRow: { paddingVertical: 6, borderTopWidth: 0.5, borderTopColor: colors.line },
  exerciseName: { fontFamily: 'Helvetica-Bold', fontSize: 10 },
  exerciseMeta: { color: colors.muted, marginTop: 2 },
  note: { marginTop: 3, fontSize: 8, color: colors.muted, lineHeight: 1.35 },
  warning: { marginTop: 12, padding: 12, borderRadius: 7, backgroundColor: '#f5f6f1', color: colors.muted, lineHeight: 1.45 },
  footer: { position: 'absolute', bottom: 18, left: 38, right: 38, borderTopWidth: 0.5, borderTopColor: colors.line, paddingTop: 6, fontSize: 7, color: colors.muted, textAlign: 'center' },
});

const MEAL_LABELS: Record<string, string> = {
  cafe: 'Café da manhã',
  lanche_manha: 'Lanche da manhã',
  almoco: 'Almoço',
  lanche_tarde: 'Lanche da tarde',
  jantar: 'Jantar',
};

function Header({ logoUrl, label }: { logoUrl: string; label: string }) {
  return (
    <View style={s.pageHeader} fixed>
      {/* React PDF Image has no HTML alt prop. */}
      { }
      <Image src={logoUrl} style={s.miniLogo} />
      <Text style={s.pageLabel}>{label}</Text>
    </View>
  );
}

function Footer({ bundle }: { bundle: StarterPlanBundle }) {
  return (
    <Text style={s.footer} fixed>
      Apexy · Plano inicial automatizado · Válido de {bundle.validFrom} a {bundle.validUntil} · apexy.app
    </Text>
  );
}

function Cover(props: StarterPdfInput & { kind: 'nutrition' | 'workout' }) {
  const nutrition = props.kind === 'nutrition';
  return (
    <Page size="A4" style={[s.page, s.cover]}>
      <View>
        { }
        <Image src={props.logoUrl} style={s.logo} />
        <Text style={s.eyebrow}>Programa inicial · 30 dias</Text>
        <Text style={s.coverTitle}>{nutrition ? 'Plano alimentar inicial' : 'Plano de treino inicial'}</Text>
        <Text style={s.patientName}>{props.patientName}</Text>
        <View style={s.levelBand}>
          <Text style={s.levelTitle}>
            Nível {nutrition ? props.bundle.nutritionLevel : props.bundle.trainingLevel} ·{' '}
            {nutrition ? props.bundle.nutritionLevelName : props.bundle.trainingLevelName}
          </Text>
          <Text style={s.levelBody}>
            {nutrition
              ? 'Estrutura alimentar básica personalizada pelas respostas do seu cadastro.'
              : 'Rotina personalizada pelo seu nível, disponibilidade e ambiente de treino.'}
          </Text>
        </View>
        <Text style={s.validity}>Vigência: {props.bundle.validFrom} a {props.bundle.validUntil}</Text>
      </View>
      <Text style={s.coverFooter}>
        Este documento é a sua orientação inicial automatizada. Ele não substitui avaliação, diagnóstico ou acompanhamento de nutricionista, médico ou profissional de educação física.
      </Text>
    </Page>
  );
}

function NutritionDocument(props: StarterPdfInput) {
  const targets = props.bundle.targets;
  return (
    <Document title={`Plano alimentar inicial — ${props.patientName}`} author="Apexy">
      <Cover {...props} kind="nutrition" />
      {props.bundle.nutrition.days.map((day) => (
        <Page key={day.day} size="A4" style={s.page}>
          <Header logoUrl={props.logoUrl} label={`ALIMENTAÇÃO · DIA ${day.day}`} />
          <Text style={s.title}>Dia {day.day}</Text>
          <Text style={s.subtitle}>Use a primeira opção ou troque pela alternativa equivalente apresentada no aplicativo.</Text>
          <View style={s.targetRow}>
            {[
              ['Energia', `${targets.kcal} kcal`],
              ['Proteína', `${targets.protein_g} g`],
              ['Carboidrato', `${targets.carbs_g} g`],
              ['Gordura', `${targets.fat_g} g`],
            ].map(([label, value]) => (
              <View key={label} style={s.targetBox}>
                <Text style={s.targetLabel}>{label}</Text>
                <Text style={s.targetValue}>{value}</Text>
              </View>
            ))}
          </View>
          {day.meals.map((meal) => {
            const option = meal.options[0];
            return (
              <View key={`${day.day}-${meal.type}`} style={s.meal} wrap={false}>
                <View style={s.mealHeader}>
                  <Text style={s.mealTitle}>{MEAL_LABELS[meal.type] ?? meal.type}</Text>
                  <Text style={s.mealTime}>{meal.time}</Text>
                </View>
                <Text style={s.optionName}>{option.name}</Text>
                {option.foods.map((food) => (
                  <View key={`${food.name}-${food.qty}`} style={s.foodRow}>
                    <Text>{food.name}</Text>
                    <Text style={s.foodQty}>{food.qty}</Text>
                  </View>
                ))}
              </View>
            );
          })}
          <Footer bundle={props.bundle} />
        </Page>
      ))}
      <Page size="A4" style={s.page}>
        <Header logoUrl={props.logoUrl} label="COMO USAR" />
        <Text style={s.title}>Seu primeiro mês é um ponto de partida.</Text>
        <Text style={s.subtitle}>Acompanhe fome, saciedade, energia, treino, sono e aderência. Não altere medicação ou tratamento por causa deste documento.</Text>
        {props.bundle.nutrition.warnings.map((warning) => (
          <Text key={warning} style={s.warning}>{warning}</Text>
        ))}
        <Text style={s.warning}>
          Para ajustes semanais, interpretação de exames, sintomas, fotos, medidas e progressão personalizada, contrate acompanhamento de um especialista verificado na Apexy.
        </Text>
        <Footer bundle={props.bundle} />
      </Page>
    </Document>
  );
}

function WorkoutDocument(props: StarterPdfInput) {
  return (
    <Document title={`Plano de treino inicial — ${props.patientName}`} author="Apexy">
      <Cover {...props} kind="workout" />
      {props.bundle.workout.weekly_split.map((day) => (
        <Page key={day.day_label} size="A4" style={s.page}>
          <Header logoUrl={props.logoUrl} label={`TREINO · ${day.day_label.toUpperCase()}`} />
          <View style={s.dayCard}>
            <Text style={s.dayTitle}>{day.title}</Text>
            <Text style={s.dayMeta}>Duração estimada: {day.estimated_duration_min} min · Nível {props.bundle.trainingLevel}</Text>
            {day.exercises.map((exercise) => (
              <View key={`${day.day_label}-${exercise.name}`} style={s.exerciseRow} wrap={false}>
                <Text style={s.exerciseName}>{exercise.name}</Text>
                <Text style={s.exerciseMeta}>{exercise.sets} séries · {exercise.reps} repetições · {exercise.rest_seconds}s de descanso</Text>
                {exercise.notes && <Text style={s.note}>{exercise.notes}</Text>}
              </View>
            ))}
          </View>
          <Text style={s.warning}>
            Faça aquecimento progressivo. Interrompa diante de dor, tontura, falta de ar desproporcional ou perda de controle técnico. Não use este plano para reabilitação de lesão.
          </Text>
          <Footer bundle={props.bundle} />
        </Page>
      ))}
      <Page size="A4" style={s.page}>
        <Header logoUrl={props.logoUrl} label="PRÓXIMO PASSO" />
        <Text style={s.title}>Treinar é executar, medir e ajustar.</Text>
        <Text style={s.subtitle}>Registre cargas, repetições, esforço, fotos e medidas no aplicativo durante os 30 dias.</Text>
        <Text style={s.warning}>
          O acompanhamento contratado conecta esses registros a um profissional, que pode corrigir execução por vídeo, ajustar volume, trocar exercícios e progredir o plano conforme sua resposta real.
        </Text>
        <Footer bundle={props.bundle} />
      </Page>
    </Document>
  );
}

export async function renderStarterNutritionPdf(input: StarterPdfInput): Promise<Buffer> {
  return renderToBuffer(<NutritionDocument {...input} />);
}

export async function renderStarterWorkoutPdf(input: StarterPdfInput): Promise<Buffer> {
  return renderToBuffer(<WorkoutDocument {...input} />);
}
