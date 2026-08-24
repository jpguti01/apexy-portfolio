export type MealFood = {
  name: string;
  quantity: number;
  unit: string;
  weight_g?: number;
  protein_g?: number;
  fat_g?: number;
  carbs_g?: number;
  calories?: number;
};

export type MealEntry = {
  meal_type: string;
  time: string | null;
  foods_json: unknown;
  sort_order?: number;
  observations?: string | null;
};

export type AlertEntry = {
  type: string;
  icon: string;
  title: string;
  body: string;
};

export type PlanHTMLData = {
  patientName: string;
  patientGoal: string | null;
  heightCm: number | null;
  currentWeightKg: number | null;
  birthDate: string | null;
  planTitle: string;
  planValidFrom: string;
  meals: MealEntry[];
  alerts: AlertEntry[];
};

function calcAge(birthDate: string): number {
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

function parseFoods(json: unknown): MealFood[] {
  if (!Array.isArray(json)) return [];
  return json
    .filter((f): f is Record<string, unknown> => typeof f === "object" && f !== null && "name" in f)
    .map((f) => ({
      name: String(f.name ?? ""),
      quantity: Number(f.quantity ?? 0),
      unit: String(f.unit ?? ""),
      weight_g: Number(f.weight_g ?? 0),
      protein_g: Number(f.protein_g ?? 0),
      fat_g: Number(f.fat_g ?? 0),
      carbs_g: Number(f.carbs_g ?? 0),
      calories: Number(f.calories ?? 0),
    }));
}

function renderMeals(meals: MealEntry[]): string {
  return meals
    .map((meal) => {
      const foods = parseFoods(meal.foods_json);
      const totalCal = foods.reduce((s, f) => s + (f.calories ?? 0), 0);
      const totalP = foods.reduce((s, f) => s + (f.protein_g ?? 0), 0);
      const totalC = foods.reduce((s, f) => s + (f.carbs_g ?? 0), 0);
      const totalF = foods.reduce((s, f) => s + (f.fat_g ?? 0), 0);

      const ingredientRows = foods
        .map(
          (f) => `
          <li class="ingredient">
            <span class="ingredient-dot" style="background:#d4f56a"></span>
            <span class="ingredient-name">${f.name}${f.weight_g ? ` (${f.weight_g}g)` : ""}</span>
            ${f.quantity ? `<span class="ingredient-qty">${f.quantity} ${f.unit}</span>` : ""}
          </li>`
        )
        .join("");

      const macroSection =
        totalCal > 0
          ? `<div class="meal-macros">
              <div class="mm"><div class="mm-val c-teal">${totalP.toFixed(0)}g</div><div class="mm-label">Proteína</div></div>
              <div class="mm"><div class="mm-val c-orange">${totalF.toFixed(0)}g</div><div class="mm-label">Gordura</div></div>
              <div class="mm"><div class="mm-val c-green">${totalC.toFixed(0)}g</div><div class="mm-label">Carbo</div></div>
             </div>`
          : "";

      const obsSection = meal.observations
        ? `<p class="meal-note">${meal.observations}</p>`
        : "";

      return `
      <div class="meal-card" onclick="this.classList.toggle('open')">
        <div class="meal-header">
          ${meal.time ? `<span class="meal-time">${String(meal.time).slice(0, 5)}</span>` : ""}
          <div class="meal-icon" style="background:rgba(212,245,106,0.1)">A</div>
          <div class="meal-title-wrap">
            <div class="meal-name">${meal.meal_type}</div>
          </div>
          ${totalCal > 0 ? `<div><div class="meal-kcal">${totalCal.toFixed(0)}</div><div class="meal-kcal-label">kcal</div></div>` : ""}
          <span class="meal-chevron">▶</span>
        </div>
        <div class="meal-body">
          <div class="meal-inner">
            <ul class="ingredients">${ingredientRows}</ul>
            ${macroSection}
            ${obsSection}
          </div>
        </div>
      </div>`;
    })
    .join("");
}

function renderAlerts(alerts: AlertEntry[]): string {
  if (!alerts.length) return "";
  return alerts
    .map(
      (a) => `
    <div class="alert-card ${a.type}">
      <span class="alert-icon">${a.icon}</span>
      <div>
        <div class="alert-title">${a.title}</div>
        <div class="alert-body">${a.body}</div>
      </div>
    </div>`
    )
    .join("");
}

export function generatePlanHTML(data: PlanHTMLData): string {
  const { patientName, patientGoal, heightCm, currentWeightKg, birthDate, planTitle, planValidFrom, meals, alerts } = data;

  const firstName = patientName.split(" ")[0];
  const age = birthDate ? calcAge(birthDate) : null;
  const bmi =
    currentWeightKg && heightCm
      ? (currentWeightKg / (heightCm / 100) ** 2).toFixed(1)
      : null;

  const statsChips = [
    currentWeightKg ? `${currentWeightKg} kg` : null,
    heightCm ? `${heightCm} cm` : null,
    age ? `${age} anos` : null,
    bmi ? `IMC ${bmi}` : null,
  ]
    .filter(Boolean)
    .map((s) => `<span class="chip">${s}</span>`)
    .join("");

  const goalChip = patientGoal ? `<span class="chip teal">${patientGoal}</span>` : "";

  const validDate = new Date(planValidFrom).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${firstName} — Plano de Saúde</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{--bg:#0a0a0a;--bg2:#111111;--bg3:#1a1a1a;--border:rgba(255,255,255,0.07);--border2:rgba(255,255,255,0.13);--text:#f0ece3;--muted:#888580;--accent:#d4f56a;--orange:#f5874a;--teal:#d4f56a;--red:#f55a5a;--purple:#b57cf5;--r:14px}
body{background:var(--bg);color:var(--text);font-family:'Inter',system-ui,-apple-system,'Segoe UI',sans-serif;line-height:1.6;min-height:100vh;overflow-x:hidden;font-feature-settings:"cv02","cv03","cv04","cv11";font-variant-numeric:tabular-nums}
.hero{padding:60px 24px 32px;max-width:860px;margin:0 auto}
.hero-eyebrow{font-family:'Inter',sans-serif;font-size:11px;letter-spacing:0;text-transform:uppercase;color:var(--accent);margin-bottom:16px}
.hero h1{font-family:'Inter',sans-serif;font-size:clamp(36px,7vw,72px);font-weight:900;line-height:1;letter-spacing:0}
.hero h1 span{color:var(--accent)}
.hero-sub{margin-top:16px;font-size:14px;color:var(--muted);max-width:480px;line-height:1.9}
.profile-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}
.chip{font-family:'Inter',sans-serif;font-size:11px;font-weight:700;letter-spacing:0;padding:5px 13px;border-radius:100px;border:.5px solid var(--border2);color:var(--muted);background:var(--bg3)}
.chip.teal{border-color:rgba(212,245,106,0.3);color:var(--teal);background:rgba(212,245,106,0.07)}
.section{max-width:860px;margin:0 auto;padding:0 24px 48px}
.section-title{font-family:'Inter',sans-serif;font-size:11px;letter-spacing:0;text-transform:uppercase;color:var(--muted);margin-bottom:18px;display:flex;align-items:center;gap:12px}
.section-title::after{content:'';flex:1;height:.5px;background:var(--border2)}
.meals{display:flex;flex-direction:column;gap:2px}
.meal-card{background:var(--bg2);border:.5px solid var(--border);border-radius:var(--r);overflow:hidden;transition:border-color .25s}
.meal-card:hover{border-color:var(--border2)}
.meal-header{display:flex;align-items:center;gap:14px;padding:18px 20px;cursor:pointer;user-select:none}
.meal-time{font-family:'Inter',sans-serif;font-size:11px;letter-spacing:0;color:var(--muted);min-width:48px}
.meal-icon{width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0}
.meal-title-wrap{flex:1}
.meal-name{font-family:'Inter',sans-serif;font-size:15px;font-weight:700;letter-spacing:0}
.meal-kcal{font-family:'Inter',sans-serif;font-size:14px;font-weight:700;color:var(--accent);text-align:right}
.meal-kcal-label{font-size:10px;color:var(--muted);font-weight:400}
.meal-chevron{color:var(--muted);font-size:11px;transition:transform .3s}
.meal-card.open .meal-chevron{transform:rotate(90deg)}
.meal-body{max-height:0;overflow:hidden;transition:max-height .4s cubic-bezier(.4,0,.2,1)}
.meal-card.open .meal-body{max-height:800px}
.meal-inner{padding:16px 20px 20px;border-top:.5px solid var(--border)}
.ingredients{list-style:none;display:flex;flex-direction:column;gap:8px}
.ingredient{display:flex;align-items:center;gap:10px;font-size:14px}
.ingredient-dot{width:6px;height:6px;border-radius:50%;flex-shrink:0}
.ingredient-name{flex:1;color:var(--text)}
.ingredient-qty{font-size:12px;color:var(--muted);font-family:'Inter',sans-serif;font-weight:600;background:var(--bg3);padding:3px 10px;border-radius:100px}
.meal-macros{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:16px}
.mm{background:var(--bg3);border-radius:10px;padding:10px;text-align:center}
.mm-val{font-family:'Inter',sans-serif;font-size:18px;font-weight:800}
.mm-label{font-size:10px;color:var(--muted);margin-top:2px;letter-spacing:0;text-transform:uppercase}
.meal-note{font-size:12px;color:var(--muted);margin-top:12px;line-height:1.6}
.alert-card{border-radius:var(--r);padding:16px 18px;margin-bottom:10px;border:.5px solid;display:flex;gap:12px;align-items:flex-start}
.alert-card.yellow{background:rgba(212,245,106,.05);border-color:rgba(212,245,106,.2)}
.alert-card.orange{background:rgba(245,135,74,.05);border-color:rgba(245,135,74,.2)}
.alert-card.red{background:rgba(245,90,90,.05);border-color:rgba(245,90,90,.2)}
.alert-card.teal{background:rgba(212,245,106,.05);border-color:rgba(212,245,106,.2)}
.alert-card.purple{background:rgba(181,124,245,.05);border-color:rgba(181,124,245,.2)}
.alert-icon{font-size:20px;flex-shrink:0;margin-top:2px}
.alert-title{font-family:'Inter',sans-serif;font-size:13px;font-weight:700;margin-bottom:4px}
.alert-body{font-size:13px;color:var(--muted);line-height:1.65}
.c-green{color:var(--accent)}.c-orange{color:var(--orange)}.c-teal{color:var(--teal)}
footer{text-align:center;padding:32px;font-size:11px;color:var(--muted);font-family:'Inter',sans-serif;letter-spacing:0;text-transform:uppercase}
</style>
</head>
<body>
<div class="hero">
  <p class="hero-eyebrow">Apex Performance · Health &amp; Consultancy</p>
  <h1>Olá, <span>${firstName}</span></h1>
  <p class="hero-sub">
    Plano personalizado: <strong>${planTitle}</strong><br>
    Vigência a partir de ${validDate}
  </p>
  <div class="profile-chips">
    ${statsChips}
    ${goalChip}
  </div>
</div>

${alerts.length > 0 ? `
<div class="section">
  <p class="section-title">Alertas &amp; Suplementos</p>
  ${renderAlerts(alerts)}
</div>` : ""}

<div class="section">
  <p class="section-title">Plano Alimentar</p>
  <div class="meals">
    ${renderMeals(meals)}
  </div>
</div>

<footer>Gerado por Apex Performance · ${new Date().toLocaleDateString("pt-BR")}</footer>
</body>
</html>`;
}
