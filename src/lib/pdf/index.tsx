import { renderToBuffer } from '@react-pdf/renderer';
import { NutritionPlanPdf, type NutritionPlanPdfInput } from './templates/NutritionPlanPdf';
import { WorkoutPlanPdf, type WorkoutPlanPdfInput } from './templates/WorkoutPlanPdf';

export { NutritionPlanPdf, WorkoutPlanPdf };
export type { NutritionPlanPdfInput, WorkoutPlanPdfInput };
export { resolveDoctorBrand, type DoctorBrand } from './brand';
export { generateQrDataUrl } from './qr';
export { pdfCacheGet, pdfCacheSet, pdfCacheKey } from './cache';

export async function renderNutritionPdf(input: NutritionPlanPdfInput): Promise<Buffer> {
  return renderToBuffer(<NutritionPlanPdf {...input} />);
}

export async function renderWorkoutPdf(input: WorkoutPlanPdfInput): Promise<Buffer> {
  return renderToBuffer(<WorkoutPlanPdf {...input} />);
}
