import { NextResponse } from 'next/server';
import { requirePortal } from '@/lib/auth/require';
import { createAdminClient } from '@/lib/supabase/server';
import { PHYSICAL_SKUS } from '@/lib/rewards-engine/physical-skus';

export const dynamic = 'force-dynamic';

interface BrindeRow {
  id: string;
  patient_id: string;
  reward_payload: {
    sku?: string;
    shipping?: {
      recipient_name?: string;
      cep?: string;
      address?: string;
      number?: string;
      complement?: string;
      neighborhood?: string;
      city?: string;
      state?: string;
      phone?: string;
      size?: string;
      notes?: string;
    };
  };
  status: string;
  external_ref: string | null;
  notes: string | null;
  created_at: string;
  patients: { id: string; profiles: { id: string; name: string | null; email: string | null } | null } | null;
}

function csvEscape(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  let s = String(value);
  // Prevent CSV formula injection (Excel/Sheets execute =, +, -, @, tab, CR as formula).
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * GET /api/admin/rewards/export-csv?status=pending_shipping
 *
 * Admin-only CSV export pra etiquetas batch. Default: pending_shipping
 * (drafts aguardando envio). Aceita ?status=shipped|pending|all também.
 */
export async function GET(req: Request) {
  await requirePortal('admin');
  const { searchParams } = new URL(req.url);
  const statusFilter = searchParams.get('status') ?? 'pending_shipping';

  const admin = createAdminClient();
  const query = admin
    .from('patient_rewards')
    .select(`
      id, patient_id, reward_payload, status, external_ref, notes, created_at,
      patients (id, profiles (id, name, email))
    `)
    .eq('reward_type', 'physical')
    .order('created_at', { ascending: false });

  if (statusFilter !== 'all') {
    query.eq('status', statusFilter);
  }

  const { data } = await query;
  const rows = (data ?? []) as unknown as BrindeRow[];

  const headers = [
    'id', 'created_at', 'status', 'sku', 'sku_label', 'patient_name', 'patient_email',
    'recipient_name', 'cep', 'address', 'number', 'complement',
    'neighborhood', 'city', 'state', 'phone', 'size', 'notes', 'external_ref',
  ];

  const lines: string[] = [headers.join(',')];
  for (const r of rows) {
    const ship = r.reward_payload?.shipping ?? {};
    const sku = r.reward_payload?.sku ?? '';
    const skuCfg = sku ? PHYSICAL_SKUS[sku] : undefined;
    const cols = [
      r.id,
      r.created_at,
      r.status,
      sku,
      skuCfg?.label ?? '',
      r.patients?.profiles?.name ?? '',
      r.patients?.profiles?.email ?? '',
      ship.recipient_name ?? '',
      ship.cep ?? '',
      ship.address ?? '',
      ship.number ?? '',
      ship.complement ?? '',
      ship.neighborhood ?? '',
      ship.city ?? '',
      ship.state ?? '',
      ship.phone ?? '',
      ship.size ?? '',
      ship.notes ?? r.notes ?? '',
      r.external_ref ?? '',
    ].map(csvEscape).join(',');
    lines.push(cols);
  }

  const csv = lines.join('\n');
  const filename = `brindes-${statusFilter}-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
