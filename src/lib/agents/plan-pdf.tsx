// PDF rendering pra plan_draft approvals.
// Recebe JSON estruturado do Claude (plano-generator) e gera PDF buffer
// usando @react-pdf/renderer. Renderiza no servidor (Node.js).

import React from 'react';
import { Document, Page, Text, View, StyleSheet, renderToBuffer, type DocumentProps } from '@react-pdf/renderer';

// Match com PlanDraft.json shape de src/lib/agents/runners/plano-generator.ts
export interface PlanJson {
  target_kcal: number;
  target_macros: { protein_g: number; carb_g: number; fat_g: number };
  meals: Array<{
    slot: 'cafe' | 'lanche' | 'almoco' | 'jantar' | 'ceia';
    time: string;
    title: string;
    items: Array<{ name: string; qty_g: number }>;
    estimated_kcal: number;
  }>;
}

export interface PlanPdfArgs {
  patientName: string;
  doctorName: string;
  generatedAt: string; // ISO
  plan: PlanJson;
  notes?: string;
}

// Cores alinhadas com Design 2.0 da Apex (lime + warm-dark)
const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: 'Helvetica',
    fontSize: 11,
    color: '#1a1a1f',
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: '#d4f56a',
    borderBottomStyle: 'solid',
  },
  brand: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a1a1f',
  },
  brandAccent: {
    color: '#7ea815',
  },
  dateText: {
    fontSize: 9,
    color: '#666',
  },
  patientBlock: {
    marginBottom: 16,
  },
  patientName: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  doctorText: {
    fontSize: 10,
    color: '#555',
  },
  macroBox: {
    backgroundColor: '#f5f9e8',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  macroItem: {
    alignItems: 'center',
  },
  macroLabel: {
    fontSize: 8,
    color: '#666',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  macroValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1a1a1f',
  },
  macroUnit: {
    fontSize: 9,
    color: '#666',
  },
  mealBlock: {
    marginBottom: 14,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7e0',
    borderStyle: 'solid',
  },
  mealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 6,
  },
  mealTime: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#7ea815',
  },
  mealTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 8,
    flex: 1,
  },
  mealKcal: {
    fontSize: 10,
    color: '#666',
  },
  itemList: {
    marginLeft: 4,
  },
  itemRow: {
    flexDirection: 'row',
    marginBottom: 2,
  },
  itemBullet: {
    width: 8,
    fontSize: 11,
    color: '#7ea815',
  },
  itemText: {
    fontSize: 11,
    flex: 1,
  },
  notesBlock: {
    marginTop: 16,
    padding: 12,
    backgroundColor: '#fef6e0',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#f59e0b',
    borderLeftStyle: 'solid',
  },
  notesLabel: {
    fontSize: 9,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    color: '#92400e',
    marginBottom: 4,
  },
  notesText: {
    fontSize: 10,
    color: '#1a1a1f',
    lineHeight: 1.4,
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 40,
    right: 40,
    fontSize: 8,
    color: '#999',
    textAlign: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e5e7e0',
    borderTopStyle: 'solid',
  },
});

const SLOT_LABELS: Record<string, string> = {
  cafe: 'Café',
  lanche: 'Lanche',
  almoco: 'Almoço',
  jantar: 'Jantar',
  ceia: 'Ceia',
};

function PlanDocument(args: PlanPdfArgs): React.ReactElement<DocumentProps> {
  const dateBR = new Date(args.generatedAt).toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'long', year: 'numeric',
  });
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.brand}>
            apex<Text style={styles.brandAccent}>y</Text>
          </Text>
          <Text style={styles.dateText}>Gerado em {dateBR}</Text>
        </View>

        <View style={styles.patientBlock}>
          <Text style={styles.patientName}>{args.patientName}</Text>
          <Text style={styles.doctorText}>Plano elaborado por {args.doctorName}</Text>
        </View>

        <View style={styles.macroBox}>
          <View style={styles.macroItem}>
            <Text style={styles.macroLabel}>Calorias</Text>
            <Text style={styles.macroValue}>{args.plan.target_kcal}</Text>
            <Text style={styles.macroUnit}>kcal/dia</Text>
          </View>
          <View style={styles.macroItem}>
            <Text style={styles.macroLabel}>Proteína</Text>
            <Text style={styles.macroValue}>{args.plan.target_macros.protein_g}g</Text>
            <Text style={styles.macroUnit}>proteína</Text>
          </View>
          <View style={styles.macroItem}>
            <Text style={styles.macroLabel}>Carbo</Text>
            <Text style={styles.macroValue}>{args.plan.target_macros.carb_g}g</Text>
            <Text style={styles.macroUnit}>carboidrato</Text>
          </View>
          <View style={styles.macroItem}>
            <Text style={styles.macroLabel}>Gordura</Text>
            <Text style={styles.macroValue}>{args.plan.target_macros.fat_g}g</Text>
            <Text style={styles.macroUnit}>gordura</Text>
          </View>
        </View>

        {args.plan.meals.map((meal, idx) => (
          <View key={idx} style={styles.mealBlock}>
            <View style={styles.mealHeader}>
              <Text style={styles.mealTime}>{meal.time}</Text>
              <Text style={styles.mealTitle}>
                {SLOT_LABELS[meal.slot] ?? meal.slot} · {meal.title}
              </Text>
              <Text style={styles.mealKcal}>≈ {meal.estimated_kcal} kcal</Text>
            </View>
            <View style={styles.itemList}>
              {meal.items.map((item, j) => (
                <View key={j} style={styles.itemRow}>
                  <Text style={styles.itemBullet}>•</Text>
                  <Text style={styles.itemText}>
                    {item.qty_g}g {item.name}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ))}

        {args.notes && (
          <View style={styles.notesBlock}>
            <Text style={styles.notesLabel}>Observações do profissional</Text>
            <Text style={styles.notesText}>{args.notes}</Text>
          </View>
        )}

        <Text style={styles.footer}>
          Plano gerado pelo Apex e revisado por {args.doctorName}. apexy.app
        </Text>
      </Page>
    </Document>
  );
}

/**
 * Renderiza o plano em PDF buffer (Uint8Array). Pode demorar 1-3s
 * por causa do bundle do react-pdf. Caller deve fazer fire-and-forget
 * ou aceitar latência.
 */
export async function renderPlanPdf(args: PlanPdfArgs): Promise<Uint8Array> {
  const doc = PlanDocument(args);
  const buffer = await renderToBuffer(doc);
  return new Uint8Array(buffer);
}
