import webpush from 'web-push'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import type { PushPayload, PushTriggerType } from './types'

let configured = false

function configureWebPush() {
  if (configured) return
  const publicKey = process.env.VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  const subject = process.env.VAPID_SUBJECT
  if (!publicKey || !privateKey || !subject) {
    throw new Error('VAPID env vars not configured')
  }
  webpush.setVapidDetails(subject, publicKey, privateKey)
  configured = true
}

interface SendInput {
  userId: string
  triggerType: PushTriggerType
  payload: PushPayload
}

interface SendResult {
  sent: number
  failed: number
  expired: number
}

export async function sendPushToUser(
  supabaseAdmin: SupabaseClient<Database>,
  input: SendInput,
): Promise<SendResult> {
  configureWebPush()

  const { data: subs } = await supabaseAdmin
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .eq('user_id', input.userId)
    .eq('enabled', true)

  if (!subs || subs.length === 0) {
    return { sent: 0, failed: 0, expired: 0 }
  }

  let sent = 0
  let failed = 0
  let expired = 0

  const payloadJson = JSON.stringify(input.payload)

  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        },
        payloadJson,
      )
      sent++
    } catch (err: unknown) {
      const pushError = err as { statusCode?: number; message?: string }
      const status = pushError.statusCode
      if (status === 410 || status === 404) {
        await supabaseAdmin
          .from('push_subscriptions')
          .update({ enabled: false })
          .eq('id', sub.id)
        expired++
      } else {
        console.error('[push] send failed', { status, message: pushError.message })
        failed++
      }
    }
  }

  try {
    await supabaseAdmin.from('push_dispatches').insert({
      user_id: input.userId,
      trigger_type: input.triggerType,
      title: input.payload.title,
      body: input.payload.body,
      click_action: input.payload.click_action ?? null,
      delivery_status: sent > 0 ? 'sent' : (expired > 0 ? 'expired' : 'failed'),
    })
  } catch (err) {
    console.error('[push] dispatch log failed', err)
  }

  return { sent, failed, expired }
}
