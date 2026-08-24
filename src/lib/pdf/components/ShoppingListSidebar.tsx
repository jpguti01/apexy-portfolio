import { Text, View, StyleSheet } from '@react-pdf/renderer';

const s = StyleSheet.create({
  box: { marginTop: 12, padding: 10, borderRadius: 8, backgroundColor: '#f5f5f0' },
  title: { fontFamily: 'Helvetica-Bold', fontSize: 10, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 },
  group: { marginBottom: 8 },
  groupName: { fontFamily: 'Helvetica-Bold', fontSize: 9, color: '#666', marginBottom: 3 },
  item: { fontFamily: 'Helvetica', fontSize: 9, color: '#0a1400', paddingLeft: 4 },
});

interface ShoppingItem { name: string; quantity?: string }
interface ShoppingGroup { category: string; items: ShoppingItem[] }

export function ShoppingListSidebar(props: { groups: ShoppingGroup[] }) {
  if (!props.groups || props.groups.length === 0) return null;
  return (
    <View style={s.box} wrap={false}>
      <Text style={s.title}>— Lista de compras</Text>
      {props.groups.map((g, i) => (
        <View key={i} style={s.group}>
          <Text style={s.groupName}>{g.category}</Text>
          {g.items.map((item, j) => (
            <Text key={j} style={s.item}>• {item.name}{item.quantity ? ` — ${item.quantity}` : ''}</Text>
          ))}
        </View>
      ))}
    </View>
  );
}
