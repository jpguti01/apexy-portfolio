/**
 * Renderiza um plano nutricional como HTML print-ready.
 *
 * Por quê HTML em vez de @react-pdf:
 *   @react-pdf/fontkit não consegue parsear fontes consistentemente em runtime
 *   Vercel — sem fonte custom, com data:URL, ou via filesystem path. HTML+CSS
 *   do browser não tem essa limitação: usa fontes do sistema + Google Fonts.
 *
 * Como o user obtém o PDF:
 *   O HTML auto-dispara window.print() ao carregar. Browser abre dialog de
 *   impressão, user escolhe "Save as PDF" → salva localmente OU envia direto
 *   pra impressora. Mesma marca, mesma estética, sem dependência de fontkit.
 */

import type { DoctorBrand } from '../brand';
import { fmtDate, fmtTime, fmtWeight, fmtKcal, fmtMacro } from '../formatters';

export interface NutritionPlanHtmlInput {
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
  apexyAssets: {
    wordmarkUrl: string;     // URL absoluta pra /brand/apexy-wordmark-t.png
    iconUrl: string;         // URL absoluta pra /brand/apexy-icon-t.png (lime)
    iconBlackUrl: string;    // URL absoluta pra /brand/apexy-icon-black.svg (preto, pra cabeçalho na barra lime)
  };
  emittedAt: Date;
}

function htmlEscape(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function meaningfulLabel(rawType: string): string {
  const map: Record<string, string> = {
    cafe_da_manha: 'Café da manhã',
    lanche: 'Lanche',
    almoco: 'Almoço',
    jantar: 'Jantar',
    ceia: 'Ceia',
  };
  return map[rawType] ?? rawType;
}

export function renderNutritionPlanHtml(input: NutritionPlanHtmlInput): string {
  const totals = input.meals.reduce(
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

  const targets = input.plan.day_targets_json ?? {};
  const accent = input.brand.accentColor;
  const accentSoft = input.brand.accentColorSoft;

  const consultModeLabel =
    input.doctor.consultMode === 'online' ? 'Atendimento online' :
    input.doctor.consultMode === 'presencial' ? 'Atendimento presencial' :
    input.doctor.consultMode === 'both' ? 'Atendimento online e presencial' :
    null;

  const validityLine = input.plan.valid_from
    ? `Vigência: ${fmtDate(input.plan.valid_from)}${input.plan.valid_until ? ` a ${fmtDate(input.plan.valid_until)}` : ''}`
    : '';

  const mealsHtml = input.meals.map((meal) => {
    const mealKcal = meal.foods_json.reduce((s, f) => s + (f.calories ?? f.kcal ?? 0), 0);
    const mealP = meal.foods_json.reduce((s, f) => s + (f.protein_g ?? 0), 0);
    const mealC = meal.foods_json.reduce((s, f) => s + (f.carbs_g ?? 0), 0);
    const mealG = meal.foods_json.reduce((s, f) => s + (f.fat_g ?? 0), 0);

    const foodsHtml = meal.foods_json
      .map((f) => {
        const grams = f.weight_g ?? f.grams;
        return `
        <li class="food-row">
          <span class="food-name">${htmlEscape(f.name ?? '—')}</span>
          <span class="food-weight">${fmtWeight(grams)}</span>
        </li>`;
      })
      .join('');

    return `
    <section class="meal-card">
      <header class="meal-header">
        <h3 class="meal-title">${htmlEscape(meaningfulLabel(meal.meal_type))}</h3>
        <span class="meal-time">${fmtTime(meal.time)}</span>
      </header>
      <ul class="food-list">${foodsHtml}</ul>
      <footer class="meal-macros">
        ${fmtKcal(mealKcal)} · P ${fmtMacro(mealP)} · C ${fmtMacro(mealC)} · G ${fmtMacro(mealG)}
      </footer>
    </section>`;
  }).join('');

  const shoppingHtml = input.plan.shopping_list_json && input.plan.shopping_list_json.length > 0
    ? `
    <section class="shopping-list">
      <h4 class="shopping-title">— Lista de compras</h4>
      ${input.plan.shopping_list_json.map((g) => `
        <div class="shopping-group">
          <p class="shopping-group-name">${htmlEscape(g.category)}</p>
          <ul>
            ${g.items.map((it) => `<li>${htmlEscape(it.name)}${it.quantity ? ` — ${htmlEscape(it.quantity)}` : ''}</li>`).join('')}
          </ul>
        </div>
      `).join('')}
    </section>` : '';

  // Macro bars helper
  const macroBar = (label: string, value: number, target: number | undefined, color: string) => {
    const t = target ?? value * 1.2;
    const pct = t > 0 ? Math.min(100, (value / t) * 100) : 0;
    return `
      <div class="macro-row">
        <div class="macro-row-label">
          <span>${label}</span>
          <span class="macro-row-value">${fmtMacro(value)}g${target ? ` / ${Math.round(target)}g` : ''}</span>
        </div>
        <div class="macro-bar-track"><div class="macro-bar-fill" style="width:${pct}%;background:${color}"></div></div>
      </div>`;
  };

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>Plano Nutricional — ${htmlEscape(input.patient.name)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    margin: 0; padding: 0;
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
    color: #0a1400;
    background: #f3f3f0;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    -webkit-font-smoothing: antialiased;
  }
  body {
    font-size: 10.5pt; line-height: 1.5; letter-spacing: 0;
    display: flex; justify-content: center;
    min-height: 100vh;
    font-feature-settings: "cv02","cv03","cv04","cv11";
    font-variant-numeric: tabular-nums;
  }
  h1, h2, h3, h4 { font-family: 'Inter', system-ui, sans-serif; font-weight: 800; letter-spacing: 0; }
  .mono { font-family: 'JetBrains Mono', 'Courier New', monospace; }

  /* Container fixo 794px (= 210mm @ 96dpi). Captura html2pdf usa esse. */
  #pdf-container { width: 794px; background: #fdfdf9; }

  /* ===== CAPA — duas barras lime (topo + base) cercando o corpo.
     Não dependemos de flex/min-height pra evitar branco — a base já
     tem barra lime fixa, então é fisicamente impossível sobrar branco. */
  .cover { width: 794px; background: #fdfdf9; }

  /* Faixa accent topo — edge to edge */
  .cover-band {
    width: 100%; height: 130px;
    background: ${accent};
    display: flex; align-items: center; justify-content: space-between;
    padding: 0 56px;
  }
  .cover-brand {
    display: flex; align-items: center; gap: 16px;
  }
  /* SVG inline — atributos DIRETOS no markup (sem CSS selectors aninhados
     que html2canvas pode ignorar). Tamanho generoso pra rendering nítido. */
  .cover-brand-icon { display: block; flex-shrink: 0; }
  .cover-brand-wordmark {
    font-family: 'Inter', sans-serif; font-weight: 900;
    font-size: 44px; color: #0a1400;
    letter-spacing: 0; line-height: 1;
    text-transform: uppercase;
  }
  .cover-doc-badge {
    font-family: 'JetBrains Mono', monospace;
    font-size: 9.5pt; font-weight: 500;
    background: #0a1400; color: #d4f56a;
    padding: 10px 18px;
    border-radius: 999px;
    letter-spacing: 0;
  }

  /* Corpo da capa */
  .cover-body { padding: 56px 56px 32px; }

  /* Faixa accent BASE — espelho do topo, garante zero branco no rodapé */
  .cover-bottom-band {
    width: 100%; height: 80px;
    background: ${accent};
    display: flex; align-items: center; justify-content: space-between;
    padding: 0 56px;
  }
  .cover-bottom-brand {
    font-family: 'Inter', sans-serif; font-weight: 600;
    font-size: 10pt; color: #0a1400;
    letter-spacing: 0; text-transform: uppercase;
  }
  .cover-bottom-page {
    font-family: 'JetBrains Mono', monospace;
    font-size: 9.5pt; color: #0a1400; font-weight: 500;
    letter-spacing: 0;
  }
  .doctor-cover-photo {
    width: 88px; height: 88px; border-radius: 50%;
    object-fit: cover; display: block;
    border: 4px solid #fff;
    box-shadow: 0 8px 20px rgba(0,0,0,0.10);
  }
  .doctor-cover-name {
    font-family: 'Inter', sans-serif; font-weight: 800;
    font-size: 18pt; color: #0a1400;
    margin-top: 16px; letter-spacing: 0;
  }
  .doctor-cover-meta {
    font-size: 9.5pt; color: #6b6b6b;
    margin-top: 3px;
  }
  .cover-rule {
    width: 100%; height: 1px; background: #e0e0e0;
    margin: 28px 0;
  }
  .cover-prep {
    font-family: 'Inter', sans-serif; font-weight: 500;
    font-size: 8.5pt; letter-spacing: 0; color: #999;
    text-transform: uppercase;
  }
  .cover-patient {
    font-family: 'Inter', sans-serif; font-weight: 900;
    font-size: 32pt; color: #0a1400; margin-top: 8px;
    line-height: 1.05; letter-spacing: 0;
  }
  .cover-validity {
    display: inline-block;
    font-family: 'JetBrains Mono', monospace;
    font-size: 9.5pt; color: #555; margin-top: 18px;
    padding-left: 22px; position: relative;
  }
  .cover-validity::before {
    content: ''; position: absolute;
    left: 0; top: 50%; width: 14px; height: 1px;
    background: #0a1400;
  }
  .cover-quote-block {
    margin-top: 36px;
    padding-left: 22px;
    border-left: 2px solid ${accent};
  }
  .cover-tagline {
    font-family: 'Inter', sans-serif; font-weight: 700;
    font-size: 15pt; color: #0a1400;
    line-height: 1.35; letter-spacing: 0;
  }
  .cover-tagline-author {
    margin-top: 10px;
    font-family: 'Inter', sans-serif; font-size: 9pt;
    color: #999; letter-spacing: 0;
  }

  /* Rodapé interno da capa (acima da barra lime base) */
  .cover-footer {
    margin-top: 56px; padding-top: 20px;
    display: flex; align-items: center; justify-content: space-between;
    border-top: 1px solid #e8e8e8;
  }
  .cover-footer-left {
    font-family: 'Inter', sans-serif; font-size: 9pt;
    color: #0a1400; font-weight: 500;
    letter-spacing: 0; text-transform: uppercase;
  }
  .cover-footer-page {
    font-family: 'JetBrains Mono', monospace;
    font-size: 9.5pt; color: #0a1400; font-weight: 500;
  }

  /* ===== CONTEÚDO (página 2-N) ===== */
  .content-page {
    width: 210mm;
    padding: 32px 40px 48px;
  }
  .content-header {
    display: flex; align-items: center; justify-content: space-between;
    padding-bottom: 8px; margin-bottom: 16px;
    border-bottom: 0.5px solid #e5e5e5;
  }
  .content-doctor { display: flex; align-items: center; gap: 6px; }
  .content-doctor-photo { width: 18px; height: 18px; border-radius: 9px; object-fit: cover; }
  .content-doctor-name { font-size: 9pt; color: #666; }
  .content-patient { font-family: 'Inter', sans-serif; font-weight: 700; font-size: 10pt; color: #0a1400; }
  .content-page-info { font-family: 'JetBrains Mono', monospace; font-size: 8pt; color: #999; }
  .content-apexy-tag { display: flex; align-items: center; gap: 4px; }
  .content-apexy-icon { width: 12px; height: 12px; opacity: 0.5; }

  .meal-card {
    margin-bottom: 14px; padding: 12px;
    border-radius: 8px; background: #fafaf7;
    border: 0.5px solid #e5e5e5;
    page-break-inside: avoid;
  }
  .meal-header {
    display: flex; align-items: baseline; justify-content: space-between;
    margin-bottom: 8px;
  }
  .meal-title { font-family: 'Inter', sans-serif; font-weight: 700; font-size: 13pt; color: #0a1400; }
  .meal-time { font-family: 'JetBrains Mono', monospace; font-size: 9pt; color: #999; }
  .food-list { list-style: none; }
  .food-row {
    display: flex; justify-content: space-between;
    padding: 2px 0; font-size: 10pt;
  }
  .food-name { color: #0a1400; flex: 1; }
  .food-weight { font-family: 'JetBrains Mono', monospace; font-size: 9pt; color: #666; }
  .meal-macros {
    margin-top: 8px; padding-top: 6px;
    border-top: 0.5px solid #e5e5e5;
    font-family: 'JetBrains Mono', monospace;
    font-size: 8pt; color: #666;
  }

  .daily-totals {
    margin-top: 16px; padding: 16px;
    border-radius: 10px; border: 1px solid ${accent};
    background: #fdfdf9;
    page-break-inside: avoid;
  }
  .daily-totals-title {
    font-family: 'Inter', sans-serif; font-weight: 800;
    font-size: 11pt; margin-bottom: 12px;
    text-transform: uppercase; letter-spacing: 0;
  }
  .kcal-row {
    display: flex; align-items: baseline; justify-content: space-between;
    margin-bottom: 12px;
  }
  .kcal-label { font-size: 10pt; color: #666; }
  .kcal-value { font-family: 'Inter', sans-serif; font-weight: 800; font-size: 24pt; }
  .macro-row { margin-bottom: 8px; }
  .macro-row-label {
    display: flex; justify-content: space-between;
    margin-bottom: 3px; font-size: 9pt; color: #666;
  }
  .macro-row-value { font-family: 'JetBrains Mono', monospace; font-size: 9pt; color: #0a1400; }
  .macro-bar-track {
    height: 4px; background: #eee; border-radius: 2px;
  }
  .macro-bar-fill { height: 4px; border-radius: 2px; }

  .shopping-list {
    margin-top: 12px; padding: 10px;
    border-radius: 8px; background: #f5f5f0;
    page-break-inside: avoid;
  }
  .shopping-title {
    font-family: 'Inter', sans-serif; font-weight: 800;
    font-size: 10pt; margin-bottom: 8px;
    text-transform: uppercase; letter-spacing: 0;
  }
  .shopping-group { margin-bottom: 8px; }
  .shopping-group-name { font-weight: 500; font-size: 9pt; color: #666; margin-bottom: 3px; }
  .shopping-list ul { list-style: none; padding-left: 4px; font-size: 9pt; }

  .emitted-line {
    margin-top: 20px;
    font-size: 8pt; color: #999; text-align: center;
    letter-spacing: 0;
  }

  /* ===== CONTRACAPA ===== */
  .closing { padding: 80px 40px 40px; }
  .closing-section-label {
    font-weight: 500; font-size: 9pt; letter-spacing: 0;
    color: #666; text-transform: uppercase; margin-bottom: 6px;
  }
  .closing-doctor-block {
    display: flex; gap: 24px; align-items: flex-start;
  }
  .closing-photo {
    width: 120px; height: 120px; border-radius: 60px;
    object-fit: cover;
    border: 3px solid #fff; box-shadow: 0 4px 12px rgba(0,0,0,0.08);
  }
  .closing-identity { flex: 1; }
  .closing-doctor-name {
    font-family: 'Inter', sans-serif; font-weight: 800;
    font-size: 22pt; color: #0a1400;
  }
  .closing-doctor-meta { font-size: 11pt; color: #666; margin-top: 4px; }
  .closing-bio {
    font-size: 10pt; color: #0a1400;
    margin-top: 14px; line-height: 1.5;
  }
  .contact-block { margin-top: 24px; display: flex; flex-direction: column; gap: 6px; font-size: 10pt; }
  .qr-section {
    margin-top: 28px;
    display: flex; align-items: center; gap: 12px;
  }
  .qr-img { width: 80px; height: 80px; }
  .qr-cta { flex: 1; font-size: 10pt; color: #666; }
  .qr-url { font-family: 'JetBrains Mono', monospace; font-size: 9pt; color: #0a1400; margin-top: 4px; word-break: break-all; }
  .html2pdf__page-break { page-break-before: always; }
  .apexy-band {
    margin-top: 40px; padding: 24px;
    border-radius: 12px; background: ${accentSoft};
    display: flex; flex-direction: column; align-items: center;
    page-break-inside: avoid;
  }
  .apexy-hook {
    font-family: 'Inter', sans-serif; font-weight: 700;
    font-size: 13pt; color: #0a1400;
    text-align: center; margin-bottom: 16px;
  }
  .apexy-band-wordmark { height: 32px; width: auto; margin-bottom: 18px; }
  .apexy-band-qr { width: 80px; height: 80px; margin-bottom: 12px; }
  .apexy-tagline { font-size: 10pt; color: #0a1400; text-align: center; }
  .apexy-band-url { font-weight: 500; font-size: 11pt; color: #0a1400; margin-top: 4px; }

  /* ===== LOADING OVERLAY ===== */
  .pdf-loader {
    position: fixed; inset: 0;
    background: rgba(10,20,0,0.85);
    display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    z-index: 9999;
    font-family: 'Inter', sans-serif; color: #fff;
  }
  .pdf-loader .spinner {
    width: 56px; height: 56px;
    border: 4px solid rgba(255,255,255,0.15);
    border-top-color: ${accent};
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
    margin-bottom: 24px;
  }
  @keyframes spin { to { transform: rotate(360deg); } }
  .pdf-loader p { font-size: 16px; font-weight: 500; }
  .pdf-loader .fallback {
    margin-top: 24px; font-size: 13px; opacity: 0.7;
  }
  .pdf-loader .fallback a {
    color: ${accent}; text-decoration: underline;
    cursor: pointer; margin-left: 8px;
  }
</style>
</head>
<body>

<div class="pdf-loader" id="pdf-loader">
  <div class="spinner"></div>
  <p>Gerando seu PDF...</p>
  <p class="fallback">
    Tá demorando? <a id="manual-print">Imprimir manualmente</a>
  </p>
</div>

<div id="pdf-container">

<!-- CAPA -->
<section class="cover">
  <div class="cover-band">
    <div class="cover-brand">
      <img src="${input.apexyAssets.iconBlackUrl}" alt="Apexy" class="cover-brand-icon" width="56" height="56" crossorigin="anonymous">
      <span class="cover-brand-wordmark">Apexy</span>
    </div>
    <span class="cover-doc-badge">PLANO Nº ${input.emittedAt.getFullYear()}.${String(input.emittedAt.getMonth() + 1).padStart(2, '0')}</span>
  </div>
  <div class="cover-body">
    <img src="${input.brand.photoUrl}" alt="" class="doctor-cover-photo" crossorigin="anonymous">
    <h1 class="doctor-cover-name">${htmlEscape(input.doctor.name)}</h1>
    <p class="doctor-cover-meta">${htmlEscape(input.doctor.credential)}</p>
    <div class="cover-rule"></div>
    <p class="cover-prep">Plano nutricional preparado para</p>
    <h2 class="cover-patient">${htmlEscape(input.patient.name)}</h2>
    ${validityLine ? `<span class="cover-validity">${htmlEscape(validityLine)}</span>` : ''}
    <div class="cover-quote-block">
      <p class="cover-tagline">"${htmlEscape(input.brand.tagline)}"</p>
      <p class="cover-tagline-author">— ${htmlEscape(input.doctor.name)}</p>
    </div>
    <div class="cover-footer">
      <span class="cover-footer-left">${htmlEscape(input.doctor.name)} · ${htmlEscape(input.doctor.credential)}</span>
      <span class="cover-footer-page">${fmtDate(input.emittedAt)}</span>
    </div>
  </div>
  <div class="cover-bottom-band">
    <span class="cover-bottom-brand">APEXY.APP</span>
    <span class="cover-bottom-page">01 / 03</span>
  </div>
</section>

<div class="html2pdf__page-break"></div>

<!-- CONTEÚDO -->
<section class="content-page">
  <header class="content-header">
    <div class="content-doctor">
      <img src="${input.brand.photoUrl}" class="content-doctor-photo" alt="" crossorigin="anonymous">
      <span class="content-doctor-name">${htmlEscape(input.doctor.name)}</span>
    </div>
    <span class="content-patient">${htmlEscape(input.patient.name)}</span>
    <div class="content-apexy-tag">
      <img src="${input.apexyAssets.iconUrl}" alt="" class="content-apexy-icon" crossorigin="anonymous">
      <span class="content-page-info">Plano alimentar</span>
    </div>
  </header>

  ${mealsHtml}

  <section class="daily-totals">
    <h4 class="daily-totals-title">— Totais do dia</h4>
    <div class="kcal-row">
      <span class="kcal-label">Calorias</span>
      <span class="kcal-value">${Math.round(totals.kcal)} kcal</span>
    </div>
    ${macroBar('Proteína', totals.protein, targets.protein_g, '#9cc84a')}
    ${macroBar('Carboidrato', totals.carbs, targets.carbs_g, '#f5a05a')}
    ${macroBar('Gordura', totals.fat, targets.fat_g, '#b57cf5')}
  </section>

  ${shoppingHtml}

  <p class="emitted-line">
    Plano emitido em ${fmtDate(input.emittedAt)} · ${htmlEscape(input.doctor.name)} · ${htmlEscape(input.doctor.credential)}
  </p>
</section>

<div class="html2pdf__page-break"></div>

<!-- CONTRACAPA -->
<section class="closing">
  <p class="closing-section-label">— Sobre sua/seu especialista</p>
  <div class="closing-doctor-block">
    <img src="${input.brand.photoUrl}" alt="" class="closing-photo" crossorigin="anonymous">
    <div class="closing-identity">
      <h2 class="closing-doctor-name">${htmlEscape(input.doctor.name)}</h2>
      <p class="closing-doctor-meta">${htmlEscape(input.doctor.credential)}</p>
      ${input.doctor.bio ? `<p class="closing-bio">${htmlEscape(input.doctor.bio)}</p>` : ''}
    </div>
  </div>
  <div class="contact-block">
    ${input.doctor.phone ? `<p>WhatsApp: ${htmlEscape(input.doctor.phone)}</p>` : ''}
    ${input.doctor.instagram ? `<p>Instagram: @${htmlEscape(input.doctor.instagram)}</p>` : ''}
    ${(input.doctor.city || consultModeLabel) ? `<p>${htmlEscape([input.doctor.city, consultModeLabel].filter(Boolean).join(' · '))}</p>` : ''}
  </div>
  ${input.qrCodes.doctorQrDataUrl && input.qrCodes.doctorPublicUrl ? `
    <div class="qr-section">
      <img src="${input.qrCodes.doctorQrDataUrl}" alt="QR" class="qr-img">
      <div class="qr-cta">
        Conheça mais →
        <p class="qr-url">${htmlEscape(input.qrCodes.doctorPublicUrl)}</p>
      </div>
    </div>` : ''}
  <div class="apexy-band">
    <img src="${input.apexyAssets.wordmarkUrl}" alt="Apexy" class="apexy-band-wordmark" crossorigin="anonymous">
    <p class="apexy-hook">Quer um acompanhamento como esse?</p>
    <img src="${input.qrCodes.apexyQrDataUrl}" alt="Apexy QR" class="apexy-band-qr">
    <p class="apexy-tagline">Plataforma de saúde, treino e nutrição</p>
    <p class="apexy-band-url">apexy.app</p>
  </div>
</section>

</div><!-- /#pdf-container -->

<script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.2/html2pdf.bundle.min.js" crossorigin="anonymous"></script>
<script>
(async () => {
  const filename = ${JSON.stringify(`Plano_Nutricional_${input.patient.name.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`)};
  const loader = document.getElementById('pdf-loader');
  const manualPrint = document.getElementById('manual-print');
  if (manualPrint) manualPrint.addEventListener('click', () => { if (loader) loader.style.display='none'; window.print(); });

  // Espera fontes carregarem
  try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) {}
  // Espera todas as imagens (incluindo SVG da logo) carregarem
  const imgs = Array.from(document.images);
  await Promise.all(imgs.map((img) => img.complete ? Promise.resolve() : new Promise((resolve) => {
    img.addEventListener('load', resolve, { once: true });
    img.addEventListener('error', resolve, { once: true });
  })));
  // Folga adicional pra rasterizar
  await new Promise(r => setTimeout(r, 300));

  // Esconde o loader durante a captura (não queremos ele no PDF)
  if (loader) loader.style.display = 'none';

  try {
    const opt = {
      margin: 0,
      filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, allowTaint: true, logging: false, backgroundColor: '#fdfdf9' },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['legacy'], avoid: ['.meal-card', '.daily-totals', '.apexy-band', '.shopping-list'] }
    };

    // Captura o container fixo 794px (NÃO o body — body pode estar mais largo no viewport)
    const container = document.getElementById('pdf-container');
    if (!container) throw new Error('pdf-container nao encontrado');

    await window.html2pdf().set(opt).from(container).save();

    // Após salvar, fecha aba (browser pode bloquear se não foi aberta via script)
    setTimeout(() => { try { window.close(); } catch (e) {} }, 800);
  } catch (err) {
    // Fallback: re-mostra loader com instruções de print manual
    console.error('html2pdf falhou:', err);
    if (loader) {
      loader.style.display = 'flex';
      const p = loader.querySelector('p');
      if (p) p.textContent = 'Falha ao gerar PDF automaticamente. Use a impressão manual:';
      window.print();
    }
  }
})();
</script>
</body>
</html>`;
}
