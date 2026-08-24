import { Text, View, StyleSheet } from '@react-pdf/renderer';
import { fmtMacro } from '../formatters';

const s = StyleSheet.create({
  box: { marginTop: 16, padding: 16, borderRadius: 10, borderWidth: 1 },
  title: { fontFamily: 'Helvetica-Bold', fontSize: 11, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 },
  kcalRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 },
  kcalLabel: { fontFamily: 'Helvetica', fontSize: 10, color: '#666' },
  kcalValue: { fontFamily: 'Helvetica-Bold', fontSize: 24 },
  macroRow: { marginBottom: 8 },
  macroLabel: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 },
  macroName: { fontFamily: 'Helvetica', fontSize: 9, color: '#666' },
  macroValue: { fontFamily: 'Courier', fontSize: 9, color: '#0a1400' },
  barTrack: { height: 4, backgroundColor: '#eee', borderRadius: 2 },
  barFill: { height: 4, borderRadius: 2 },
});

const MACRO_COLORS = {
  protein: '#9cc84a',
  carbs: '#f5a05a',
  fat: '#b57cf5',
};

function Bar({ value, target, color }: { value: number; target: number; color: string }) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  return (
    <View style={s.barTrack}>
      <View style={[s.barFill, { width: `${pct}%`, backgroundColor: color }]} />
    </View>
  );
}

export function DailyTotalsBox(props: {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  targetKcal?: number;
  targetProtein?: number;
  targetCarbs?: number;
  targetFat?: number;
  accentColor: string;
}) {
  return (
    <View style={[s.box, { borderColor: props.accentColor, backgroundColor: '#fdfdf9' }]}>
      <Text style={s.title}>— Totais do dia</Text>

      <View style={s.kcalRow}>
        <Text style={s.kcalLabel}>Calorias</Text>
        <Text style={s.kcalValue}>{Math.round(props.kcal)} kcal</Text>
      </View>

      <View style={s.macroRow}>
        <View style={s.macroLabel}>
          <Text style={s.macroName}>Proteína</Text>
          <Text style={s.macroValue}>{fmtMacro(props.protein)}g{props.targetProtein ? ` / ${Math.round(props.targetProtein)}g` : ''}</Text>
        </View>
        <Bar value={props.protein} target={props.targetProtein ?? props.protein * 1.2} color={MACRO_COLORS.protein} />
      </View>

      <View style={s.macroRow}>
        <View style={s.macroLabel}>
          <Text style={s.macroName}>Carboidrato</Text>
          <Text style={s.macroValue}>{fmtMacro(props.carbs)}g{props.targetCarbs ? ` / ${Math.round(props.targetCarbs)}g` : ''}</Text>
        </View>
        <Bar value={props.carbs} target={props.targetCarbs ?? props.carbs * 1.2} color={MACRO_COLORS.carbs} />
      </View>

      <View style={s.macroRow}>
        <View style={s.macroLabel}>
          <Text style={s.macroName}>Gordura</Text>
          <Text style={s.macroValue}>{fmtMacro(props.fat)}g{props.targetFat ? ` / ${Math.round(props.targetFat)}g` : ''}</Text>
        </View>
        <Bar value={props.fat} target={props.targetFat ?? props.fat * 1.2} color={MACRO_COLORS.fat} />
      </View>
    </View>
  );
}
