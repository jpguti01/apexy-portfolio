'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Camera, Save, LogOut, Crown, Check, Volume2, Vibrate, AlertCircle, Bell, Mail, MessageCircle, Shield, FileText, Trash2, ExternalLink, Download, X, Brain, Lock, Activity } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { useTranslations } from 'next-intl'
import { createClient } from '@/lib/supabase/client'
import { LogoutTransition } from '@/components/brand/logout-transition'

type PlanTier = 'free' | 'pro' | 'master'

type Props = {
  userId: string
  profileId: string
  email: string
  name: string
  phone: string
  avatarUrl: string
  goal: string
  birthDate: string
  plan: PlanTier
  subscriptionExpiresAt?: string | null
}

export function AccountSettings({ userId, profileId, email, name, phone, avatarUrl, goal, birthDate, plan, subscriptionExpiresAt }: Props) {
  const t = useTranslations('account')
  const router = useRouter()
  const PLAN_LABEL: Record<PlanTier, string> = {
    free: t('plan_label.free'),
    pro: t('plan_label.pro'),
    master: t('plan_label.master'),
  }
  const deleteKeyword = t('delete_modal.confirm_keyword')
  const [form, setForm] = useState({ name, phone, goal, birthDate })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [avatar, setAvatar] = useState(avatarUrl)
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [soundEnabled, setSoundEnabled] = useState(() => {
    if (typeof window === 'undefined') return true
    return localStorage.getItem('apex_sound_enabled') !== 'false'
  })
  const [vibrationEnabled, setVibrationEnabled] = useState(() => {
    if (typeof window === 'undefined') return true
    return localStorage.getItem('apex_vibration_enabled') !== 'false'
  })
  const [pushEnabled, setPushEnabled] = useState(() => {
    if (typeof window === 'undefined') return true
    return localStorage.getItem('apex_push_enabled') !== 'false'
  })
  const [emailEnabled, setEmailEnabled] = useState(() => {
    if (typeof window === 'undefined') return true
    return localStorage.getItem('apex_email_enabled') !== 'false'
  })
  const [whatsappEnabled, setWhatsappEnabled] = useState(() => {
    if (typeof window === 'undefined') return false
    return localStorage.getItem('apex_whatsapp_enabled') === 'true'
  })
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteText, setDeleteText] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const handleExport = async () => {
    setExporting(true)
    setExportError(null)
    try {
      const res = await fetch('/api/me/export', { method: 'POST' })
      if (!res.ok) {
        setExportError(t('privacy.export_failed'))
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `apexy-export-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch {
      setExportError(t('privacy.export_error'))
    } finally {
      setExporting(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    setDeleteError(null)
    try {
      const res = await fetch('/api/me/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation: deleteText }),
      })
      const j = await res.json()
      if (!res.ok) {
        setDeleteError(j.error ?? t('delete_modal.default_error'))
        setDeleting(false)
        return
      }
      // sucesso → desloga e redireciona
      const supabase = createClient()
      await supabase.auth.signOut()
      router.push('/login')
    } catch {
      setDeleteError(t('delete_modal.connection_error'))
      setDeleting(false)
    }
  }

  const togglePref = (key: 'sound' | 'vibration' | 'push' | 'email' | 'whatsapp') => {
    const map = {
      sound: [soundEnabled, setSoundEnabled, 'apex_sound_enabled'] as const,
      vibration: [vibrationEnabled, setVibrationEnabled, 'apex_vibration_enabled'] as const,
      push: [pushEnabled, setPushEnabled, 'apex_push_enabled'] as const,
      email: [emailEnabled, setEmailEnabled, 'apex_email_enabled'] as const,
      whatsapp: [whatsappEnabled, setWhatsappEnabled, 'apex_whatsapp_enabled'] as const,
    }
    const [current, setter, storageKey] = map[key]
    const next = !current
    setter(next)
    localStorage.setItem(storageKey, String(next))
  }

  const toggleSound = () => togglePref('sound')
  const toggleVibration = () => togglePref('vibration')

  const initials = form.name
    .split(' ')
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const handleSave = async () => {
    setSaving(true)
    setSaveError(null)
    const supabase = createClient()

    const [profileResult, patientResult] = await Promise.all([
      supabase
        .from('profiles')
        .update({ name: form.name, phone: form.phone })
        .eq('user_id', userId),
      supabase
        .from('patients')
        .upsert(
          { profile_id: profileId, goal: form.goal || null, birth_date: form.birthDate || null },
          { onConflict: 'profile_id' }
        ),
    ])

    setSaving(false)

    const err = profileResult.error || patientResult.error
    if (err) {
      setSaveError(t('actions.save_error'))
      return
    }

    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
    router.refresh()
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setAvatarError(null)
    setUploadingAvatar(true)

    const supabase = createClient()
    const ext = file.name.split('.').pop()
    const path = `avatars/${userId}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(path, file, { upsert: true })

    if (uploadError) {
      setUploadingAvatar(false)
      setAvatarError(t('avatar.upload_failed'))
      return
    }

    const { data: urlData } = supabase.storage
      .from('avatars')
      .getPublicUrl(path)

    const publicUrl = urlData.publicUrl

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ avatar_url: publicUrl })
      .eq('user_id', userId)

    setUploadingAvatar(false)

    if (updateError) {
      setAvatarError(t('avatar.upload_save_failed'))
      return
    }

    setAvatar(publicUrl)
    router.refresh()
  }

  const handleLogout = async () => {
    if (leaving) return
    setLeaving(true)
    const supabase = createClient()
    await Promise.all([
      supabase.auth.signOut(),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ])
    router.push('/login')
  }

  return (
    <div className="space-y-6">
      {/* Avatar */}
      <div className="bg-app-bg2 border border-border-strong rounded-card p-6 flex items-center gap-5">
        <div className="relative group">
          {avatar ? (
            <img
              src={avatar}
              alt={t('avatar.alt')}
              className="w-20 h-20 rounded-full object-cover border-2 border-brand-primary/30"
            />
          ) : (
            <div className="w-20 h-20 rounded-full bg-brand-primary/10 border-2 border-brand-primary/30 flex items-center justify-center">
              <span className="font-syne text-2xl font-extrabold text-brand-primary">{initials}</span>
            </div>
          )}
          <label className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
            <Camera size={20} className="text-white" />
            <input type="file" accept="image/*" className="hidden" disabled={uploadingAvatar} onChange={handleAvatarUpload} />
          </label>
        </div>
        <div>
          <p className="font-syne text-lg font-bold text-text-primary">{form.name || t('avatar.default_name')}</p>
          <p className="text-sm text-text-muted">{email}</p>
          {uploadingAvatar && (
            <p className="text-xs text-text-muted mt-1">{t('avatar.uploading')}</p>
          )}
          {avatarError && (
            <p className="text-xs text-danger mt-1 flex items-center gap-1.5">
              <AlertCircle size={12} /> {avatarError}
            </p>
          )}
          <div className="mt-2">
            {plan === 'master' ? (
              <span className="inline-flex items-center gap-1.5 font-syne text-[10px] font-bold tracking-[0.08em] px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-500">
                <Crown size={12} /> {PLAN_LABEL.master}
              </span>
            ) : plan === 'pro' ? (
              <span className="inline-flex items-center gap-1.5 font-syne text-[10px] font-bold tracking-[0.08em] px-3 py-1 rounded-full bg-brand-orange/10 border border-brand-orange/30 text-brand-orange">
                <Crown size={12} /> {PLAN_LABEL.pro}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-syne text-[10px] font-bold tracking-[0.08em] px-3 py-1 rounded-full bg-app-bg3 border border-border-strong text-text-muted">
                {PLAN_LABEL.free}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Dados pessoais */}
      <div className="bg-app-bg2 border border-border-strong rounded-card p-6">
        <p className="font-syne text-[10px] font-bold tracking-[0.14em] uppercase text-text-muted border-b border-border-subtle pb-3 mb-5">
          {t('personal.section')}
        </p>
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-text-muted mb-1.5 font-syne font-semibold tracking-wide">{t('personal.name_label')}</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
              className="input-field"
              placeholder={t('personal.name_placeholder')}
            />
          </div>
          <div>
            <label className="block text-xs text-text-muted mb-1.5 font-syne font-semibold tracking-wide">{t('personal.email_label')}</label>
            <input
              type="email"
              value={email}
              disabled
              className="input-field opacity-50 cursor-not-allowed"
            />
          </div>
          <div>
            <label className="block text-xs text-text-muted mb-1.5 font-syne font-semibold tracking-wide">{t('personal.phone_label')}</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))}
              className="input-field"
              placeholder={t('personal.phone_placeholder')}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-text-muted mb-1.5 font-syne font-semibold tracking-wide">{t('personal.birth_label')}</label>
              <input
                type="date"
                value={form.birthDate}
                onChange={(e) => setForm(f => ({ ...f, birthDate: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs text-text-muted mb-1.5 font-syne font-semibold tracking-wide">{t('personal.goal_label')}</label>
              <input
                type="text"
                value={form.goal}
                onChange={(e) => setForm(f => ({ ...f, goal: e.target.value }))}
                className="input-field"
                placeholder={t('personal.goal_placeholder')}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Plano & Assinatura */}
      <div className="bg-app-bg2 border border-border-strong rounded-card p-6">
        <p className="font-syne text-[10px] font-bold tracking-[0.14em] uppercase text-text-muted border-b border-border-subtle pb-3 mb-5">
          {t('plans.section')}
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Free */}
          <div className={`rounded-card border p-5 ${plan === 'free' ? 'border-brand-primary/40 bg-brand-primary/5' : 'border-border-strong bg-app-bg3/50'}`}>
            <p className="font-syne text-sm font-bold text-text-primary mb-1">{t('plans.free.title')}</p>
            <p className="text-xs text-text-muted mb-3">{t('plans.free.tagline')}</p>
            <ul className="space-y-1.5 text-xs text-text-muted">
              <li className="flex items-center gap-2"><Check size={12} className="text-brand-primary" /> {t('plans.free.perks.checkin')}</li>
              <li className="flex items-center gap-2"><Check size={12} className="text-brand-primary" /> {t('plans.free.perks.diet_auto')}</li>
              <li className="flex items-center gap-2"><Check size={12} className="text-brand-primary" /> {t('plans.free.perks.workout_auto')}</li>
              <li className="flex items-center gap-2"><Check size={12} className="text-brand-primary" /> {t('plans.free.perks.chat_ai')}</li>
            </ul>
            {plan === 'free' && (
              <p className="mt-3 font-syne text-[10px] font-bold text-brand-primary tracking-wide">{t('plans.current')}</p>
            )}
          </div>
          {/* Pro */}
          <div className={`rounded-card border p-5 relative overflow-hidden ${plan === 'pro' ? 'border-brand-orange/40 bg-brand-orange/5' : 'border-border-strong bg-app-bg3/50'}`}>
            <div className="absolute top-0 right-0 bg-brand-orange text-app-bg font-syne text-[9px] font-bold tracking-wider px-3 py-1 rounded-bl-card">
              PRO
            </div>
            <p className="font-syne text-sm font-bold text-text-primary mb-1">{t('plans.pro.title')}</p>
            <p className="text-xs text-text-muted mb-3">{t('plans.pro.tagline')}</p>
            <ul className="space-y-1.5 text-xs text-text-muted">
              <li className="flex items-center gap-2"><Check size={12} className="text-brand-orange" /> {t('plans.pro.perks.all_free')}</li>
              <li className="flex items-center gap-2"><Check size={12} className="text-brand-orange" /> {t('plans.pro.perks.diet_pro')}</li>
              <li className="flex items-center gap-2"><Check size={12} className="text-brand-orange" /> {t('plans.pro.perks.workout_pro')}</li>
              <li className="flex items-center gap-2"><Check size={12} className="text-brand-orange" /> {t('plans.pro.perks.export_html')}</li>
              <li className="flex items-center gap-2"><Check size={12} className="text-brand-orange" /> {t('plans.pro.perks.priority_support')}</li>
            </ul>
            {plan === 'pro' ? (
              <p className="mt-3 font-syne text-[10px] font-bold text-brand-orange tracking-wide">{t('plans.current')}</p>
            ) : plan === 'free' ? (
              <Link
                href="/plano-profissional?upgrade=pro"
                className="mt-3 w-full inline-flex items-center justify-center bg-brand-orange text-app-bg font-syne text-xs font-bold py-2.5 rounded-lg hover:opacity-90 transition-opacity"
              >
                {t('plans.upgrade_cta')}
              </Link>
            ) : (
              <p className="mt-3 font-syne text-[10px] font-bold text-text-muted tracking-wide">{t('plans.included_in_master')}</p>
            )}
          </div>
          {/* Master */}
          <div className={`rounded-card border p-5 relative overflow-hidden ${plan === 'master' ? 'border-purple-500/40 bg-purple-500/5' : 'border-border-strong bg-app-bg3/50'}`}>
            <div className="absolute top-0 right-0 bg-purple-500 text-white font-syne text-[9px] font-bold tracking-wider px-3 py-1 rounded-bl-card">
              MASTER
            </div>
            <p className="font-syne text-sm font-bold text-text-primary mb-1">{t('plans.master.title')}</p>
            <p className="text-xs text-text-muted mb-3">{t('plans.master.tagline')}</p>
            <ul className="space-y-1.5 text-xs text-text-muted">
              <li className="flex items-center gap-2"><Check size={12} className="text-purple-500" /> {t('plans.master.perks.all_pro')}</li>
              <li className="flex items-center gap-2"><Check size={12} className="text-purple-500" /> {t('plans.master.perks.in_person')}</li>
              <li className="flex items-center gap-2"><Check size={12} className="text-purple-500" /> {t('plans.master.perks.direct_specialist')}</li>
              <li className="flex items-center gap-2"><Check size={12} className="text-purple-500" /> {t('plans.master.perks.chat_unlimited')}</li>
            </ul>
            {plan === 'master' ? (
              <p className="mt-3 font-syne text-[10px] font-bold text-purple-500 tracking-wide">{t('plans.current')}</p>
            ) : (
              <Link
                href="/plano-profissional?upgrade=master"
                className="mt-3 w-full inline-flex items-center justify-center bg-purple-500 text-white font-syne text-xs font-bold py-2.5 rounded-lg hover:opacity-90 transition-opacity"
              >
                {t('plans.upgrade_cta')}
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Notificações & Comunicação */}
      <div className="bg-app-bg2 border border-border-strong rounded-card p-6">
        <p className="font-syne text-[10px] font-bold tracking-[0.14em] uppercase text-text-muted border-b border-border-subtle pb-3 mb-5">
          {t('notifications.section')}
        </p>
        <div className="space-y-4">
          <ToggleRow
            icon={<Bell size={18} />}
            title={t('notifications.push_title')}
            subtitle={t('notifications.push_subtitle')}
            enabled={pushEnabled}
            onToggle={() => togglePref('push')}
          />
          <ToggleRow
            icon={<Mail size={18} />}
            title={t('notifications.email_title')}
            subtitle={t('notifications.email_subtitle')}
            enabled={emailEnabled}
            onToggle={() => togglePref('email')}
          />
          <ToggleRow
            icon={<MessageCircle size={18} />}
            title={t('notifications.whatsapp_title')}
            subtitle={t('notifications.whatsapp_subtitle')}
            enabled={whatsappEnabled}
            onToggle={() => togglePref('whatsapp')}
          />
        </div>
      </div>

      {/* Sons & Feedback Tátil */}
      <div className="bg-app-bg2 border border-border-strong rounded-card p-6">
        <p className="font-syne text-[10px] font-bold tracking-[0.14em] uppercase text-text-muted border-b border-border-subtle pb-3 mb-5">
          {t('haptics.section')}
        </p>
        <div className="space-y-4">
          <ToggleRow
            icon={<Volume2 size={18} />}
            title={t('haptics.sound_title')}
            subtitle={t('haptics.sound_subtitle')}
            enabled={soundEnabled}
            onToggle={toggleSound}
          />
          <ToggleRow
            icon={<Vibrate size={18} />}
            title={t('haptics.vibration_title')}
            subtitle={t('haptics.vibration_subtitle')}
            enabled={vibrationEnabled}
            onToggle={toggleVibration}
          />
        </div>
      </div>

      {/* Conexões (wearables + integrações futuras) */}
      <div className="bg-app-bg2 border border-border-strong rounded-card p-6">
        <p className="font-syne text-[10px] font-bold tracking-[0.14em] uppercase text-text-muted border-b border-border-subtle pb-3 mb-5">
          Conexões
        </p>
        <div className="divide-y divide-border-subtle">
          <Link
            href="/conta/wearables"
            className="flex items-center justify-between py-3.5 first:pt-0 hover:opacity-80 transition-opacity"
          >
            <div className="flex items-center gap-3">
              <Activity size={18} className="text-text-muted" />
              <div>
                <p className="text-sm font-syne font-semibold text-text-primary">Wearables</p>
                <p className="text-xs text-text-muted">Conecte Apple Health, Whoop, Oura, Garmin, Fitbit</p>
              </div>
            </div>
            <ExternalLink size={14} className="text-text-muted" />
          </Link>
        </div>
      </div>

      {/* Preferências (coach por voz e ajustes futuros) */}
      <div className="bg-app-bg2 border border-border-strong rounded-card p-6">
        <p className="font-syne text-[10px] font-bold tracking-[0.14em] uppercase text-text-muted border-b border-border-subtle pb-3 mb-5">
          Preferências
        </p>
        <div className="divide-y divide-border-subtle">
          <Link
            href="/conta/preferencias"
            className="flex items-center justify-between py-3.5 first:pt-0 hover:opacity-80 transition-opacity"
          >
            <div className="flex items-center gap-3">
              <Volume2 size={18} className="text-text-muted" />
              <div>
                <p className="text-sm font-syne font-semibold text-text-primary">Coach por voz</p>
                <p className="text-xs text-text-muted">Apex Whisper — escolha a persona que narra seu treino</p>
              </div>
            </div>
            <ExternalLink size={14} className="text-text-muted" />
          </Link>
        </div>
      </div>

      {/* Privacidade & Segurança */}
      <div className="bg-app-bg2 border border-border-strong rounded-card p-6">
        <p className="font-syne text-[10px] font-bold tracking-[0.14em] uppercase text-text-muted border-b border-border-subtle pb-3 mb-5">
          {t('privacy.section')}
        </p>
        <div className="divide-y divide-border-subtle">
          <Link
            href="/legal/privacidade"
            className="flex items-center justify-between py-3.5 first:pt-0 hover:opacity-80 transition-opacity"
          >
            <div className="flex items-center gap-3">
              <Shield size={18} className="text-text-muted" />
              <div>
                <p className="text-sm font-syne font-semibold text-text-primary">{t('privacy.policy_title')}</p>
                <p className="text-xs text-text-muted">{t('privacy.policy_subtitle')}</p>
              </div>
            </div>
            <ExternalLink size={14} className="text-text-muted" />
          </Link>
          <Link
            href="/conta/memoria"
            className="flex items-center justify-between py-3.5 hover:opacity-80 transition-opacity"
          >
            <div className="flex items-center gap-3">
              <Brain size={18} className="text-text-muted" />
              <div>
                <p className="text-sm font-syne font-semibold text-text-primary">{t('privacy.memory_title')}</p>
                <p className="text-xs text-text-muted">{t('privacy.memory_subtitle')}</p>
              </div>
            </div>
            <ExternalLink size={14} className="text-text-muted" />
          </Link>
          <Link
            href="/configuracoes/privacidade"
            className="flex items-center justify-between py-3.5 hover:opacity-80 transition-opacity"
          >
            <div className="flex items-center gap-3">
              <Lock size={18} className="text-text-muted" />
              <div>
                <p className="text-sm font-syne font-semibold text-text-primary">{t('privacy.consents_title')}</p>
                <p className="text-xs text-text-muted">{t('privacy.consents_subtitle')}</p>
              </div>
            </div>
            <ExternalLink size={14} className="text-text-muted" />
          </Link>
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="w-full flex items-center justify-between py-3.5 hover:opacity-80 transition-opacity text-left disabled:opacity-50"
          >
            <div className="flex items-center gap-3">
              <FileText size={18} className="text-text-muted" />
              <div>
                <p className="text-sm font-syne font-semibold text-text-primary">{t('privacy.export_title')}</p>
                <p className="text-xs text-text-muted">{t('privacy.export_subtitle')}</p>
                {exportError && (
                  <p className="text-xs text-brand-red mt-1 flex items-center gap-1">
                    <AlertCircle size={11} /> {exportError}
                  </p>
                )}
              </div>
            </div>
            <span className="text-text-muted">
              {exporting ? '…' : <Download size={16} />}
            </span>
          </button>
          <button
            type="button"
            onClick={() => { setDeleteText(''); setDeleteError(null); setDeleteOpen(true) }}
            className="w-full flex items-center justify-between py-3.5 last:pb-0 hover:opacity-80 transition-opacity text-left"
          >
            <div className="flex items-center gap-3">
              <Trash2 size={18} className="text-brand-red/80" />
              <div>
                <p className="text-sm font-syne font-semibold text-brand-red">{t('privacy.delete_title')}</p>
                <p className="text-xs text-text-muted">{t('privacy.delete_subtitle')}</p>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Modal de exclusão */}
      <AnimatePresence>
        {deleteOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => !deleting && setDeleteOpen(false)}
            className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 8 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-app-bg2 border border-brand-red/30 rounded-card p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Trash2 size={20} className="text-brand-red" />
                  <h3 className="font-syne text-lg font-extrabold text-brand-red">{t('delete_modal.title')}</h3>
                </div>
                <button onClick={() => !deleting && setDeleteOpen(false)} disabled={deleting} className="text-text-muted">
                  <X size={18} />
                </button>
              </div>
              {plan !== 'free' && subscriptionExpiresAt && new Date(subscriptionExpiresAt) > new Date() && (
                <div className="rounded-card bg-brand-orange/10 border border-brand-orange/30 p-3 text-sm text-brand-orange">
                  <p className="font-semibold flex items-center gap-2">
                    <AlertCircle size={14} className="flex-shrink-0" />
                    {t('delete_modal.active_subscription_title', { tier: PLAN_LABEL[plan] })}
                  </p>
                  <p className="mt-1 text-xs text-text-primary">
                    {t('delete_modal.active_subscription_body', {
                      date: new Date(subscriptionExpiresAt).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric',
                      }),
                    })}
                  </p>
                </div>
              )}
              <p className="text-sm text-text-primary">
                {t.rich('delete_modal.body', {
                  strong: (chunks) => <strong>{chunks}</strong>,
                })}
              </p>
              <p className="text-xs text-text-muted">
                {t.rich('delete_modal.revert_hint', {
                  a: (chunks) => (
                    <a href="mailto:privacidade@apexy.app" className="text-brand-primary underline">{chunks}</a>
                  ),
                })}
              </p>
              <div>
                <label className="text-xs text-text-muted block mb-1.5 font-syne font-semibold">
                  {t.rich('delete_modal.confirm_label', {
                    b: (chunks) => <span className="font-bold text-brand-red">{chunks}</span>,
                  })}
                </label>
                <input
                  type="text"
                  value={deleteText}
                  onChange={(e) => setDeleteText(e.target.value)}
                  className="input-field"
                  placeholder={deleteKeyword}
                />
              </div>
              {deleteError && (
                <p className="text-sm text-brand-red flex items-center gap-2">
                  <AlertCircle size={14} /> {deleteError}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  onClick={() => setDeleteOpen(false)}
                  disabled={deleting}
                  className="flex-1 py-3 rounded-card border border-border-strong text-text-primary font-syne text-sm font-bold disabled:opacity-50"
                >
                  {t('delete_modal.cancel')}
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleteText !== deleteKeyword || deleting}
                  className="flex-1 py-3 rounded-card bg-brand-red text-white font-syne text-sm font-bold disabled:opacity-40"
                >
                  {deleting ? t('delete_modal.deleting') : t('delete_modal.confirm')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Actions */}
      {saveError && (
        <div className="flex items-center gap-2 bg-brand-red/10 border border-brand-red/30 rounded-card px-4 py-3 text-brand-red text-sm">
          <AlertCircle size={15} className="flex-shrink-0" />
          {saveError}
        </div>
      )}
      <div className="flex gap-3">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex-1 flex items-center justify-center gap-2 bg-brand-primary text-on-primary font-syne text-sm font-bold py-3 rounded-card hover:opacity-90 disabled:opacity-50 transition-opacity"
        >
          {saved ? <><Check size={18} /> {t('actions.saved')}</> : saving ? t('actions.saving') : <><Save size={18} /> {t('actions.save')}</>}
        </button>
        <button
          onClick={handleLogout}
          disabled={leaving}
          className="flex items-center justify-center gap-2 px-5 bg-brand-red/10 border border-brand-red/30 text-brand-red font-syne text-sm font-bold py-3 rounded-card hover:bg-brand-red/20 disabled:opacity-50 transition-colors"
        >
          <LogOut size={18} /> {t('actions.logout')}
        </button>
      </div>

      <AnimatePresence>{leaving && <LogoutTransition />}</AnimatePresence>
    </div>
  )
}

function ToggleRow({
  icon,
  title,
  subtitle,
  enabled,
  onToggle,
}: {
  icon: React.ReactNode
  title: string
  subtitle: string
  enabled: boolean
  onToggle: () => void
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-text-muted flex-shrink-0">{icon}</span>
        <div className="min-w-0">
          <p className="text-sm font-syne font-semibold text-text-primary truncate">{title}</p>
          <p className="text-xs text-text-muted">{subtitle}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={enabled}
        className={`w-11 h-6 rounded-full transition-colors relative flex-shrink-0 ${
          enabled ? 'bg-brand-primary' : 'bg-app-bg3 border border-border-strong'
        }`}
      >
        <span
          className={`block w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${
            enabled ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  )
}
