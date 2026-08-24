import { Text, View, StyleSheet } from '@react-pdf/renderer';

const s = StyleSheet.create({
  card: { marginBottom: 10, padding: 10, borderRadius: 8, backgroundColor: '#fafaf7', borderWidth: 0.5, borderColor: '#e5e5e5' },
  header: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  name: { fontFamily: 'Helvetica-Bold', fontSize: 12, color: '#0a1400', flex: 1 },
  sets: { fontFamily: 'Courier', fontSize: 10, color: '#0a1400' },
  meta: { marginTop: 4, fontFamily: 'Helvetica', fontSize: 9, color: '#666' },
  notes: { marginTop: 4, fontFamily: 'Helvetica', fontSize: 9, color: '#666' },
});

export function ExerciseCard(props: {
  name: string;
  sets: number;
  reps: string;
  restSeconds: number | null;
  notes: string | null;
}) {
  return (
    <View style={s.card} wrap={false}>
      <View style={s.header}>
        <Text style={s.name}>{props.name}</Text>
        <Text style={s.sets}>{props.sets}×{props.reps}</Text>
      </View>
      {props.restSeconds && <Text style={s.meta}>Descanso: {props.restSeconds}s</Text>}
      {props.notes && <Text style={s.notes}>{props.notes}</Text>}
    </View>
  );
}
