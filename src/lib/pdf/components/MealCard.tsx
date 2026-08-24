import { Text, View, StyleSheet } from '@react-pdf/renderer';
import { fmtTime, fmtWeight, fmtKcal, fmtMacro } from '../formatters';

interface Food {
  name?: string;
  weight_g?: number;
  grams?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  calories?: number;
  kcal?: number;
}

const s = StyleSheet.create({
  card: { marginBottom: 14, padding: 12, borderRadius: 8, backgroundColor: '#fafaf7', borderWidth: 0.5, borderColor: '#e5e5e5' },
  header: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 },
  title: { fontFamily: 'Helvetica-Bold', fontSize: 13, color: '#0a1400' },
  time: { fontFamily: 'Courier', fontSize: 9, color: '#999' },
  foods: { gap: 3 },
  foodRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  foodName: { fontFamily: 'Helvetica', fontSize: 10, color: '#0a1400', flex: 1 },
  foodWeight: { fontFamily: 'Courier', fontSize: 9, color: '#666' },
  macroLine: { marginTop: 8, paddingTop: 6, borderTopWidth: 0.5, borderTopColor: '#e5e5e5', fontFamily: 'Courier', fontSize: 8, color: '#666' },
});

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

export function MealCard(props: {
  mealType: string;
  time: string | null;
  foods: Food[];
}) {
  const totalKcal = props.foods.reduce((sum, f) => sum + (f.calories ?? f.kcal ?? 0), 0);
  const totalP = props.foods.reduce((sum, f) => sum + (f.protein_g ?? 0), 0);
  const totalC = props.foods.reduce((sum, f) => sum + (f.carbs_g ?? 0), 0);
  const totalG = props.foods.reduce((sum, f) => sum + (f.fat_g ?? 0), 0);

  return (
    <View style={s.card} wrap={false}>
      <View style={s.header}>
        <Text style={s.title}>{meaningfulLabel(props.mealType)}</Text>
        <Text style={s.time}>{fmtTime(props.time)}</Text>
      </View>
      <View style={s.foods}>
        {props.foods.map((f, i) => {
          const grams = f.weight_g ?? f.grams;
          return (
            <View key={i} style={s.foodRow}>
              <Text style={s.foodName}>{f.name ?? '—'}</Text>
              <Text style={s.foodWeight}>{fmtWeight(grams)}</Text>
            </View>
          );
        })}
      </View>
      <Text style={s.macroLine}>
        {fmtKcal(totalKcal)} · P {fmtMacro(totalP)} · C {fmtMacro(totalC)} · G {fmtMacro(totalG)}
      </Text>
    </View>
  );
}
