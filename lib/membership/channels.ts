// lib/membership/channels.ts — pure channel rules (no imports), shared with tests.

export type Channel = "email" | "sms"

/** Which customer channels to use. SMS needs a phone, explicit consent and SMS switched on. */
export function customerChannels(args: {
  hasEmail: boolean
  phone?: string | null
  smsConsent: boolean
  smsEnabled: boolean
}): { channel: Channel; send: boolean; reason?: string }[] {
  const out: { channel: Channel; send: boolean; reason?: string }[] = []
  out.push(args.hasEmail ? { channel: "email", send: true } : { channel: "email", send: false, reason: "no email" })
  if (!args.phone) out.push({ channel: "sms", send: false, reason: "no phone number" })
  else if (!args.smsConsent) out.push({ channel: "sms", send: false, reason: "no SMS consent" })
  else if (!args.smsEnabled) out.push({ channel: "sms", send: false, reason: "SMS not enabled yet" })
  else out.push({ channel: "sms", send: true })
  return out
}
