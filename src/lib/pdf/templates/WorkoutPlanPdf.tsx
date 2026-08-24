import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import { ensureFontsRegistered } from '../fonts';
import { fmtDate } from '../formatters';
import type { DoctorBrand } from '../brand';
import { PageHeader } from '../components/PageHeader';
import { ExerciseCard } from '../components/ExerciseCard';
import { BrandedHero } from '../components/BrandedHero';
import { BrandedClosing } from '../components/BrandedClosing';

ensureFontsRegistered();

export interface WorkoutPlanPdfInput {
  plan: {
    title: string;
    description: string | null;
    day_of_week: string | null;
  };
  exercises: Array<{
    name: string;
    sets: number;
    reps: string;
    rest_seconds: number | null;
    notes: string | null;
  }>;
  patient: { name: string };
  doctor: {
    name: string;
    credential: string;
    bio: string | null;
    phone: string | null;
    instagram: string | null;
    city: string | null;
    consultMode: string | null;
    publicSlug: string | null;
  };
  brand: DoctorBrand;
  qrCodes: {
    doctorPublicUrl: string | null;
    doctorQrDataUrl: string | null;
    apexyQrDataUrl: string;
  };
  emittedAt: Date;
}

const s = StyleSheet.create({
  page: { fontFamily: 'Helvetica', fontSize: 10, color: '#0a1400', backgroundColor: '#fdfdf9' },
  contentPage: { paddingTop: 32, paddingBottom: 48, paddingHorizontal: 40 },
  summary: { padding: 16, borderRadius: 10, borderWidth: 1, marginBottom: 20 },
  summaryTitle: { fontFamily: 'Helvetica-Bold', fontSize: 11, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 },
  summaryMeta: { fontFamily: 'Helvetica', fontSize: 10, color: '#666' },
  description: { fontFamily: 'Helvetica', fontSize: 10, color: '#0a1400', marginTop: 8, lineHeight: 1.5 },
  emittedLine: { fontFamily: 'Helvetica', fontSize: 8, color: '#999', marginTop: 20, textAlign: 'center', letterSpacing: 0.5 },
});

export function WorkoutPlanPdf(props: WorkoutPlanPdfInput) {
  return (
    <Document title={`Plano de Treino — ${props.patient.name}`} author={props.doctor.name}>
      <Page size="A4" style={s.page}>
        <BrandedHero
          brand={props.brand}
          doctorName={props.doctor.name}
          doctorCredential={props.doctor.credential}
          planKind="workout"
          patientName={props.patient.name}
          validFrom={null}
          validUntil={null}
        />
      </Page>

      <Page size="A4" style={[s.page, s.contentPage]}>
        <PageHeader
          doctorName={props.doctor.name}
          doctorPhotoUrl={props.brand.photoUrl}
          patientName={props.patient.name}
        />

        <View style={[s.summary, { borderColor: props.brand.accentColor }]}>
          <Text style={s.summaryTitle}>— {props.plan.title}</Text>
          {props.plan.day_of_week && <Text style={s.summaryMeta}>Dia da semana: {props.plan.day_of_week}</Text>}
          {props.exercises.length > 0 && <Text style={s.summaryMeta}>{props.exercises.length} exercícios</Text>}
          {props.plan.description && <Text style={s.description}>{props.plan.description}</Text>}
        </View>

        {props.exercises.map((ex, i) => (
          <ExerciseCard
            key={i}
            name={ex.name}
            sets={ex.sets}
            reps={ex.reps}
            restSeconds={ex.rest_seconds}
            notes={ex.notes}
          />
        ))}

        <Text style={s.emittedLine}>
          Plano emitido em {fmtDate(props.emittedAt)} · {props.doctor.name} · {props.doctor.credential}
        </Text>
      </Page>

      <Page size="A4" style={s.page}>
        <BrandedClosing
          brand={props.brand}
          doctorName={props.doctor.name}
          doctorCredential={props.doctor.credential}
          doctorBio={props.doctor.bio}
          doctorPhone={props.doctor.phone}
          doctorInstagram={props.doctor.instagram}
          doctorCity={props.doctor.city}
          consultMode={props.doctor.consultMode}
          doctorQrDataUrl={props.qrCodes.doctorQrDataUrl}
          doctorPublicUrl={props.qrCodes.doctorPublicUrl}
          apexyQrDataUrl={props.qrCodes.apexyQrDataUrl}
        />
      </Page>
    </Document>
  );
}
