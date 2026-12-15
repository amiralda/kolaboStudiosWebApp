// lib/membership/notify.ts — SERVER ONLY.
//
// Customer and staff notifications for Kolabo Family Membership.
// Dany, 2026-12-15: email now, text messages later.
//
// * Email (Resend) is live wherever RESEND_API_KEY is set.
// * SMS is wired but OFF: it sends only when MEMBERSHIP_SMS_ENABLED=true,
//   a provider is configured, the customer gave a phone number AND ticked
//   the separate SMS consent box. Until then every SMS is logged "skipped".
// * Every attempt is recorded in membership_notifications (no message
//   body, no full phone number) — best-effort: logging never blocks a send.

import type { SupabaseClient } from "@supabase/supabase-js"
import {
  sendMembershipWaitlistConfirmation,
  sendMembershipWaitlistNotification,
} from "@/lib/email/resend-client"

import { customerChannels, type Channel } from "./channels"
import { dataEnvironment } from "./flags"
export { customerChannels }

export function smsEnabled(): boolean {
  return process.env.MEMBERSHIP_SMS_ENABLED === "true"
}

/**
 * SMS sender placeholder. A provider (e.g. Twilio) is chosen later; until
 * then this never sends. Keep messages short and include opt-out wording.
 */
export async function sendSms(_to: string, _body: string): Promise<{ success: boolean; skipped?: boolean; id?: string; error?: string }> {
  return { success: true, skipped: true, error: "SMS provider not configured" }
}

function emailHint(email: string): string {
  const at = email.lastIndexOf("@")
  return at > 0 ? `*@${email.slice(at + 1)}` : "*"
}

function phoneHint(phone: string): string {
  const digits = phone.replace(/\D/g, "")
  return digits.length >= 4 ? `***${digits.slice(-4)}` : "***"
}

async function record(
  db: SupabaseClient<any> | null,
  row: {
    waitlist_email: string
    channel: Channel
    audience: "customer" | "staff"
    template: string
    recipient_hint: string
    status: "sent" | "failed" | "skipped"
    provider_message_id?: string | null
    detail?: string | null
  },
) {
  if (!db) return
  try {
    const { error } = await db.from("membership_notifications").insert({ ...row, environment: dataEnvironment() })
    if (error) console.error("[membership-notify] log insert failed", error.message)
  } catch (err) {
    console.error("[membership-notify] log insert failed", err instanceof Error ? err.message : String(err))
  }
}

export type WaitlistNotice = {
  fullName: string
  email: string
  phone?: string | null
  smsConsent: boolean
  contactPreference: string
  members: number
  settlementOptionId?: string
  paymentMethod?: string
  marketingConsent: boolean
  summary?: Parameters<typeof sendMembershipWaitlistConfirmation>[0]["summary"]
}

/** Send every notification for a new waitlist sign-up. Never throws. */
export async function notifyWaitlistJoined(db: SupabaseClient<any> | null, n: WaitlistNotice): Promise<void> {
  const template = "waitlist_joined"

  for (const plan of customerChannels({ hasEmail: !!n.email, phone: n.phone, smsConsent: n.smsConsent, smsEnabled: smsEnabled() })) {
    if (plan.channel === "email") {
      if (!plan.send) continue
      const r = await sendMembershipWaitlistConfirmation({ fullName: n.fullName, email: n.email, summary: n.summary })
      await record(db, {
        waitlist_email: n.email,
        channel: "email",
        audience: "customer",
        template,
        recipient_hint: emailHint(n.email),
        status: r.skipped ? "skipped" : r.success ? "sent" : "failed",
        provider_message_id: r.id ?? null,
        detail: r.skipped ? "email not configured" : r.error ?? null,
      })
      if (!r.success) console.error("[membership-notify] customer email failed", r.error)
    } else {
      if (!plan.send) {
        if (n.phone) {
          await record(db, {
            waitlist_email: n.email,
            channel: "sms",
            audience: "customer",
            template,
            recipient_hint: phoneHint(n.phone),
            status: "skipped",
            detail: plan.reason ?? null,
          })
        }
        continue
      }
      const first = n.fullName.trim().split(/\s+/)[0] || "there"
      const r = await sendSms(
        n.phone!,
        `Kolabo Studios: Hi ${first}, you're on the Family Membership waitlist. No payment taken. We'll text you when enrollment opens. Reply STOP to opt out.`,
      )
      await record(db, {
        waitlist_email: n.email,
        channel: "sms",
        audience: "customer",
        template,
        recipient_hint: phoneHint(n.phone!),
        status: r.skipped ? "skipped" : r.success ? "sent" : "failed",
        provider_message_id: r.id ?? null,
        detail: r.error ?? null,
      })
    }
  }

  // Staff alert
  const staff = await sendMembershipWaitlistNotification({
    fullName: n.fullName,
    email: n.email,
    phone: n.phone ?? undefined,
    contactPreference: n.contactPreference,
    members: n.members,
    settlementOption: n.settlementOptionId,
    paymentMethod: n.paymentMethod,
    marketingConsent: n.marketingConsent,
    smsConsent: n.smsConsent,
    summary: n.summary,
  })
  const staffSkipped = "message" in staff && typeof staff.message === "string" && staff.message.includes("skipped")
  await record(db, {
    waitlist_email: n.email,
    channel: "email",
    audience: "staff",
    template: "waitlist_joined_staff",
    recipient_hint: "staff",
    status: staffSkipped ? "skipped" : staff.success ? "sent" : "failed",
    detail: staffSkipped ? "email not configured" : "error" in staff ? (staff.error as string | undefined) ?? null : null,
  })
}
