import { Document, Page, Text, StyleSheet } from '@react-pdf/renderer';
import { ensureFontsRegistered } from '../fonts';
import { fmtDate } from '../formatters';
import type { DoctorBrand } from '../brand';
import { PageHeader } from '../components/PageHeader';
import { MealCard } from '../components/MealCard';
import { DailyTotalsBox } from '../components/DailyTotalsBox';
import { ShoppingListSidebar } from '../components/ShoppingListSidebar';
import { BrandedHero } from '../components/BrandedHero';
import { BrandedClosing } from '../components/BrandedClosing';

ensureFontsRegistered();

export interface NutritionPlanPdfInput {
  plan: {
    title: string;
    valid_from: string | null;
    valid_until: string | null;
    day_targets_json: { kcal?: number; protein_g?: number; carbs_g?: number; fat_g?: number } | null;
    shopping_list_json: Array<{ category: string; items: Array<{ name: string; quantity?: string }> }> | null;
  };
  meals: Array<{
    meal_type: string;
    time: string | null;
    foods_json: Array<{
      name?: string; weight_g?: number; grams?: number;
      protein_g?: number; carbs_g?: number; fat_g?: number;
      calories?: number; kcal?: number;
    }>;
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
  emittedLine: { fontFamily: 'Helvetica', fontSize: 8, color: '#999', marginTop: 20, textAlign: 'center', letterSpacing: 0.5 },
});

export function NutritionPlanPdf(props: NutritionPlanPdfInput) {
  // Agrega totais reais de todas as refeições
  const totals = props.meals.reduce(
    (acc, m) => {
      for (const f of m.foods_json) {
        acc.kcal += f.calories ?? f.kcal ?? 0;
        acc.protein += f.protein_g ?? 0;
        acc.carbs += f.carbs_g ?? 0;
        acc.fat += f.fat_g ?? 0;
      }
      return acc;
    },
    { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const targets = props.plan.day_targets_json ?? {};

  return (
    <Document title={`Plano Nutricional — ${props.patient.name}`} author={props.doctor.name}>
      {/* Capa */}
      <Page size="A4" style={s.page}>
        <BrandedHero
          brand={props.brand}
          doctorName={props.doctor.name}
          doctorCredential={props.doctor.credential}
          planKind="nutrition"
          patientName={props.patient.name}
          validFrom={props.plan.valid_from}
          validUntil={props.plan.valid_until}
        />
      </Page>

      {/* Conteúdo */}
      <Page size="A4" style={[s.page, s.contentPage]}>
        <PageHeader
          doctorName={props.doctor.name}
          doctorPhotoUrl={props.brand.photoUrl}
          patientName={props.patient.name}
        />

        {props.meals.map((m, i) => (
          <MealCard key={i} mealType={m.meal_type} time={m.time} foods={m.foods_json} />
        ))}

        <DailyTotalsBox
          kcal={totals.kcal}
          protein={totals.protein}
          carbs={totals.carbs}
          fat={totals.fat}
          targetKcal={targets.kcal}
          targetProtein={targets.protein_g}
          targetCarbs={targets.carbs_g}
          targetFat={targets.fat_g}
          accentColor={props.brand.accentColor}
        />

        {props.plan.shopping_list_json && (
          <ShoppingListSidebar groups={props.plan.shopping_list_json} />
        )}

        <Text style={s.emittedLine}>
          Plano emitido em {fmtDate(props.emittedAt)} · {props.doctor.name} · {props.doctor.credential}
        </Text>
      </Page>

      {/* Contracapa */}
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
