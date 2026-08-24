import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { DEFAULT_PAYOUT_MINIMUM_CENTS } from '@/lib/payouts/settings'

type PixKeyType = '' | 'cpf' | 'cnpj' | 'email' | 'phone' | 'random'

interface FinishPayload {
  council: string
  council_region: string
  council_number: string
  verified: boolean
  display_name: string
  tagline?: string
  bio: string
  specialties: string[]
  price_brl: number
  billing_model: 'monthly' | 'pay_per_consultation' | 'package_3m'
  payout_pix_key?: string
  payout_pix_key_type?: PixKeyType
}

function validatePix(key: string, type: PixKeyType): { ok: true } | { ok: false; error: string } {
  if (!type) return { ok: false, error: 'Selecione o tipo da chave PIX.' }
  const k = key.trim()
  if (!k) return { ok: false, error: 'Chave PIX vazia.' }
  switch (type) {
    case 'cpf':
      return k.replace(/\D/g, '').length === 11
        ? { ok: true }
        : { ok: false, error: 'CPF deve ter 11 dígitos.' }
    case 'cnpj':
      return k.replace(/\D/g, '').length === 14
        ? { ok: true }
        : { ok: false, error: 'CNPJ deve ter 14 dígitos.' }
    case 'email':
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(k)
        ? { ok: true }
        : { ok: false, error: 'E-mail inválido.' }
    case 'phone': {
      const d = k.replace(/\D/g, '').length
      return d >= 10 && d <= 13
        ? { ok: true }
        : { ok: false, error: 'Telefone deve ter 10-13 dígitos.' }
    }
    case 'random':
      return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(k)
        ? { ok: true }
        : { ok: false, error: 'Chave aleatória deve ser UUID 8-4-4-4-12.' }
  }
  return { ok: false, error: 'Tipo de chave inválido.' }
}

/**
 * Persists the professional onboarding result.
 *
 * Requires the user to already be authenticated AND have a `profiles` row
 * with role = 'doctor'. The doctors row was created at signup with `crn`
 * (which holds the registration number regardless of council type) and
 * `specialty`. This route only updates the values the user may have
 * adjusted during onboarding, plus flips the marketplace listing on.
 *
 * Writes to:
 *  - doctors (crn = "<region> <number>", is_listed_in_marketplace=true)
 *  - doctor_settings (bio, price_primeira_consulta) — upsert
 *  - profiles (name) — only if display_name was typed
 *
 * Specialties tags are NOT inserted here — those go via doctor_tags
 * upsert which depends on the tag catalog matching (separate task).
 */
export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  let body: FinishPayload
  try {
    body = (await req.json()) as FinishPayload
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  // Auth + role check ANTES de qualquer validação de payload — não vazar
  // schema de validação pra usuários sem direito.
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role, country')
    .eq('user_id', user.id)
    .single()

  if (!profile) return NextResponse.json({ error: 'Profile missing' }, { status: 400 })
  if (profile.role !== 'doctor') {
    return NextResponse.json({ error: 'Not a doctor profile' }, { status: 403 })
  }
  const councilNumber = body.council_number?.trim()
  const councilRegion = body.council_region?.trim()
  const council = body.council?.trim().toUpperCase()
  if (!councilNumber || !council || councilNumber.length > 80 || (councilRegion?.length ?? 0) > 40) {
    return NextResponse.json({ error: 'Credencial profissional inválida.' }, { status: 400 })
  }

  // PIX é obrigatório no onboarding — sem ele o doctor "ativa" mas não recebe.
  const pixType = (body.payout_pix_key_type ?? '') as PixKeyType
  const pixKey = (body.payout_pix_key ?? '').trim()
  const pixValidation = validatePix(pixKey, pixType)
  if (!pixValidation.ok) {
    return NextResponse.json({ error: pixValidation.error }, { status: 400 })
  }
  const payoutSettingsAcceptedAt = new Date().toISOString()

  const { data: doctor } = await supabase
    .from('doctors')
    .select('id, crn')
    .eq('profile_id', profile.id)
    .maybeSingle()

  // Compose crn from region+number (e.g. "SP-3 12345"). doctors.crn is a
  // single TEXT field that stores the full registration regardless of
  // council type (CRN/CREF/CRM/Outro is implicit in `specialty`).
  const composedCrn =
    [councilRegion, councilNumber].filter(Boolean).join(' ') || null

  let existingCredential: {
    credential_number: string
    verification_status: string
  } | null = null
  if (doctor?.id) {
    const { data: credential, error: credentialFetchError } = await supabase
      .from('professional_credentials')
      .select('credential_number, verification_status')
      .eq('doctor_id', doctor.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (credentialFetchError) {
      return NextResponse.json({ error: `credential: ${credentialFetchError.message}` }, { status: 500 })
    }
    existingCredential = credential ?? null
  }
  const credentialLocked = Boolean(existingCredential || doctor?.crn?.trim())
  if (credentialLocked) {
    const storedDoctorCrn = doctor?.crn?.trim() || null
    const storedCredentialNumber = existingCredential?.credential_number?.trim() || null
    const sameDoctorCrn = !storedDoctorCrn || storedDoctorCrn === composedCrn
    const sameCredentialNumber = !storedCredentialNumber || storedCredentialNumber === councilNumber
    if (!sameDoctorCrn || !sameCredentialNumber) {
      return NextResponse.json(
        { error: 'Credencial profissional bloqueada para auditoria. Para corrigir registro, solicite revisao pelo suporte/admin.' },
        { status: 423 },
      )
    }
  }

  let doctorId = doctor?.id
  if (!doctorId) {
    let { data: created, error: createErr } = await supabase
      .from('doctors')
      .insert({
        profile_id: profile.id,
        crn: composedCrn,
        is_listed_in_marketplace: false,
        payout_auto_enabled: true,
        payout_minimum_cents: DEFAULT_PAYOUT_MINIMUM_CENTS,
        payout_pix_key: pixKey,
        payout_pix_key_type: pixType,
        payout_terms_accepted_at: payoutSettingsAcceptedAt,
      })
      .select('id')
      .single()
    if (createErr && isMissingAutoPayoutColumn(createErr)) {
      const retry = await supabase
        .from('doctors')
        .insert({
          profile_id: profile.id,
          crn: composedCrn,
          is_listed_in_marketplace: false,
          payout_pix_key: pixKey,
          payout_pix_key_type: pixType,
        })
        .select('id')
        .single()
      created = retry.data
      createErr = retry.error
    }
    if (createErr || !created) {
      return NextResponse.json(
        { error: createErr?.message ?? 'Could not create doctor row' },
        { status: 500 },
      )
    }
    doctorId = created.id
  } else {
    let { error: updateErr } = await supabase
      .from('doctors')
      .update({
        ...(credentialLocked ? {} : { crn: composedCrn }),
        is_listed_in_marketplace: false,
        payout_auto_enabled: true,
        payout_minimum_cents: DEFAULT_PAYOUT_MINIMUM_CENTS,
        payout_pix_key: pixKey,
        payout_pix_key_type: pixType,
        payout_terms_accepted_at: payoutSettingsAcceptedAt,
      })
      .eq('id', doctorId)
    if (updateErr && isMissingAutoPayoutColumn(updateErr)) {
      const retry = await supabase
        .from('doctors')
        .update({
          ...(credentialLocked ? {} : { crn: composedCrn }),
          is_listed_in_marketplace: false,
          payout_pix_key: pixKey,
          payout_pix_key_type: pixType,
        })
        .eq('id', doctorId)
      updateErr = retry.error
    }
    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 })
    }
  }

  const credentialType = `${(profile.country ?? 'BR').toUpperCase()}_${council}`
  if (!existingCredential) {
    const { error: credentialError } = await supabase
      .from('professional_credentials')
      .insert({
        doctor_id: doctorId,
        country: (profile.country ?? 'BR').toUpperCase(),
        credential_type: credentialType,
        credential_number: councilNumber,
        issuing_body: councilRegion || council,
        verification_status: 'pending',
        verified_at: null,
      })
    if (credentialError) {
      return NextResponse.json({ error: `credential: ${credentialError.message}` }, { status: 500 })
    }
  }

  const { error: settingsErr } = await supabase.from('doctor_settings').upsert(
    {
      doctor_id: doctorId,
      bio: body.bio?.trim() || null,
      tagline: body.tagline?.trim() || null,
      price_primeira_consulta: body.price_brl,
    },
    { onConflict: 'doctor_id' },
  )
  if (settingsErr) {
    return NextResponse.json({ error: settingsErr.message }, { status: 500 })
  }

  if (body.display_name?.trim()) {
    await supabase
      .from('profiles')
      .update({ name: body.display_name.trim() })
      .eq('id', profile.id)
  }

  // Persist specialty tags. body.specialties holds slugs (e.g. "nutri-hipertrofia")
  // that must match specialty_tags.slug filtered by the doctor's specialty. We
  // re-read the doctor row to get the canonical specialty for validation.
  const { data: doctorRow } = await supabase
    .from('doctors')
    .select('specialty')
    .eq('id', doctorId)
    .single()

  const slugs = Array.isArray(body.specialties)
    ? body.specialties.filter((s): s is string => typeof s === 'string').slice(0, 5)
    : []

  if (doctorRow?.specialty && slugs.length > 0) {
    const { data: tags } = await supabase
      .from('specialty_tags')
      .select('id, slug')
      .eq('specialty', doctorRow.specialty)
      .in('slug', slugs)

    const tagIds = (tags ?? []).map((t) => t.id)

    // Replace strategy mirrors /api/doctor-settings/tags PUT: clear then insert.
    await supabase.from('doctor_tags').delete().eq('doctor_id', doctorId)

    if (tagIds.length > 0) {
      const rows = tagIds.map((tag_id) => ({ doctor_id: doctorId, tag_id }))
      const { error: tagsErr } = await supabase.from('doctor_tags').insert(rows)
      if (tagsErr) {
        return NextResponse.json({ error: `tags: ${tagsErr.message}` }, { status: 500 })
      }
    }
  } else if (slugs.length === 0) {
    // User cleared selection — wipe any existing rows.
    await supabase.from('doctor_tags').delete().eq('doctor_id', doctorId)
  }

  return NextResponse.json({ ok: true, doctor_id: doctorId, verification_status: 'pending' })
}

function isMissingAutoPayoutColumn(error: { code?: string; message?: string }) {
  if (error.code === '42703') return true
  return /payout_auto_enabled|payout_minimum_cents|payout_terms_accepted_at/i.test(error.message ?? '')
}
