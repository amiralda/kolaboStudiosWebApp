import { Resend } from "resend"

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "hello@kolabostudios.com"

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
}

function formatUSD(amount: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount)
}

interface ContactEmailData {
  name: string
  email: string
  phone?: string
  message: string
  serviceInterest?: string
}

interface OrderConfirmationData {
  customerEmail: string
  customerName: string
  orderId: string
  serviceType: string
  totalAmount: number
}

interface BookingConfirmationData {
  customerEmail: string
  customerName: string
  service: string
  dateIso?: string
  location?: string
  depositAmountUsd: number
  fullAmountUsd: number
  sessionId: string
}

/** Booking REQUEST (no payment yet) — customer + admin copies share this shape. */
interface BookingRequestData {
  bookingRef: string
  customerName: string
  customerEmail: string
  customerPhone: string
  promoCode?: string
  service: string
  dateIso?: string
  location?: string
  details: string
  fullAmountUsd: number
  depositAmountUsd: number
  isTest?: boolean
}

/** Step 3 of the flow: Dany's estimate, sent to the customer. */
interface EstimateEmailData {
  bookingRef: string
  customerName: string
  customerEmail: string
  service: string
  dateIso?: string
  location?: string
  fullAmountUsd: number
  depositAmountUsd: number
  message: string
  paymentLinkUrl: string
}

export async function sendContactEmail(data: ContactEmailData) {
  try {
    if (!resend || !process.env.RESEND_API_KEY) {
      console.log("📧 Contact email would be sent:", data)
      console.log("⚠️ No RESEND_API_KEY found - email skipped")
      return { success: true, message: "Email skipped - no API key configured" }
    }

    const name = escapeHtml(data.name)
    const email = escapeHtml(data.email)
    const phone = data.phone ? escapeHtml(data.phone) : null
    const service = data.serviceInterest ? escapeHtml(data.serviceInterest) : null
    const message = escapeHtml(data.message)

    const { data: emailData, error } = await resend.emails.send({
      from: "Kolabo Studios <noreply@kolabostudios.com>",
      to: [ADMIN_EMAIL],
      subject: `New Contact Form Submission from ${name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #333; border-bottom: 2px solid #00C6AE; padding-bottom: 10px;">
            New Contact Form Submission
          </h2>
          <div style="background: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Name:</strong> ${name}</p>
            <p><strong>Email:</strong> <a href="mailto:${email}">${email}</a></p>
            ${phone ? `<p><strong>Phone:</strong> <a href="tel:${phone}">${phone}</a></p>` : ""}
            ${service ? `<p><strong>Service Interest:</strong> ${service}</p>` : ""}
          </div>
          <div style="background: white; padding: 20px; border-left: 4px solid #00C6AE; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #333;">Message:</h3>
            <p style="line-height: 1.6; white-space: pre-wrap;">${message}</p>
          </div>
          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
          <p style="color: #666; font-size: 14px; text-align: center;">
            This email was sent from the Kolabo Studios contact form<br>
            <a href="https://kolabostudios.com">kolabostudios.com</a>
          </p>
        </div>
      `,
    })

    if (error) {
      console.error("❌ Resend API error:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ Contact notification email sent successfully")
    return { success: true, data: emailData }
  } catch (error) {
    console.error("❌ Email service error:", error)
    return { success: false, error: "Failed to send email" }
  }
}

export async function sendContactConfirmation(data: ContactEmailData) {
  try {
    if (!resend || !process.env.RESEND_API_KEY) {
      console.log("📧 Confirmation email would be sent to:", data.email)
      console.log("⚠️ No RESEND_API_KEY found - email skipped")
      return { success: true, message: "Email skipped - no API key configured" }
    }

    const name = escapeHtml(data.name)
    const message = escapeHtml(data.message)

    const { data: emailData, error } = await resend.emails.send({
      from: "Kolabo Studios <noreply@kolabostudios.com>",
      to: [data.email],
      subject: "Thank you for contacting Kolabo Studios",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #00C6AE; margin: 0;">Kolabo Studios</h1>
            <p style="color: #666; margin: 5px 0;">Professional Photography &amp; Retouching</p>
          </div>
          <h2 style="color: #333;">Thank you for reaching out!</h2>
          <p>Hi ${name},</p>
          <p>Thank you for contacting Kolabo Studios. We've received your message and will get back to you within 24 hours.</p>
          <div style="background: #f0f8ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #333;">Your Message:</h3>
            <p style="font-style: italic; color: #555; white-space: pre-wrap;">"${message}"</p>
          </div>
          <p>In the meantime, feel free to:</p>
          <ul style="line-height: 1.8;">
            <li><a href="https://kolabostudios.com/galleries" style="color: #00C6AE;">Browse our portfolio</a></li>
            <li><a href="https://kolabostudios.com/retouch-services" style="color: #00C6AE;">Learn about our retouching services</a></li>
            <li><a href="https://kolabostudios.com/about" style="color: #00C6AE;">Read more about our story</a></li>
          </ul>
          <p>Best regards,<br><strong>The Kolabo Studios Team</strong></p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
          <div style="text-align: center; color: #666; font-size: 14px;">
            <p>Kolabo Studios<br>Professional Photography &amp; Retouching<br>
            <a href="https://kolabostudios.com" style="color: #00C6AE;">kolabostudios.com</a></p>
          </div>
        </div>
      `,
    })

    if (error) {
      console.error("❌ Confirmation email error:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ Confirmation email sent successfully")
    return { success: true, data: emailData }
  } catch (error) {
    console.error("❌ Confirmation email service error:", error)
    return { success: false, error: "Failed to send confirmation email" }
  }
}

export async function sendBookingConfirmationEmail(data: BookingConfirmationData) {
  try {
    if (!resend || !process.env.RESEND_API_KEY) {
      console.log("📧 Booking confirmation would be sent to:", data.customerEmail)
      console.log("⚠️ No RESEND_API_KEY found - email skipped")
      return { success: true, message: "Email skipped - no API key configured" }
    }

    const name = escapeHtml(data.customerName)
    const service = escapeHtml(data.service)
    const location = data.location ? escapeHtml(data.location) : null

    let formattedDate = ""
    if (data.dateIso) {
      try {
        formattedDate = new Date(data.dateIso).toLocaleString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })
      } catch {
        formattedDate = data.dateIso
      }
    }

    const remaining = data.fullAmountUsd - data.depositAmountUsd

    const { data: emailData, error } = await resend.emails.send({
      from: "Kolabo Studios <noreply@kolabostudios.com>",
      to: [data.customerEmail],
      subject: `Booking Confirmed — ${service} Session | Kolabo Studios`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #00C6AE; margin: 0;">Kolabo Studios</h1>
            <p style="color: #666; margin: 5px 0;">Professional Photography</p>
          </div>

          <div style="background: #e8f8f6; border: 2px solid #00C6AE; border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 28px;">
            <div style="font-size: 40px; margin-bottom: 8px;">🎉</div>
            <h2 style="color: #00776a; margin: 0 0 6px;">Your Booking is Confirmed!</h2>
            <p style="color: #555; margin: 0;">We can't wait to work with you.</p>
          </div>

          <p>Hi ${name},</p>
          <p>Your deposit has been received and your <strong>${service}</strong> session is officially on the books. Here are your booking details:</p>

          <div style="background: #f9f9f9; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #666; width: 40%;"><strong>Service</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee;">${service}</td>
              </tr>
              ${formattedDate ? `
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Date &amp; Time</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee;">${formattedDate}</td>
              </tr>` : ""}
              ${location ? `
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Location</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee;">${location}</td>
              </tr>` : ""}
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Deposit Paid</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #00C6AE; font-weight: bold;">${formatUSD(data.depositAmountUsd)}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; color: #666;"><strong>Remaining Balance</strong></td>
                <td style="padding: 10px 0;">${formatUSD(remaining)} <span style="color: #999; font-size: 13px;">(due at session)</span></td>
              </tr>
            </table>
          </div>

          <div style="background: #fff8e1; border-left: 4px solid #f6c026; border-radius: 4px; padding: 16px; margin: 20px 0;">
            <strong>What happens next?</strong>
            <ol style="margin: 8px 0 0; padding-left: 20px; line-height: 1.8;">
              <li>We'll send you a detailed questionnaire within 48 hours</li>
              <li>We'll confirm the exact shoot location and logistics closer to your date</li>
              <li>Remaining balance (${formatUSD(remaining)}) is due on or before your session day</li>
            </ol>
          </div>


          <p>We're so excited to capture these memories with you!<br>
          <strong>The Kolabo Studios Team</strong></p>

          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
          <p style="color: #999; font-size: 12px; text-align: center;">
            Booking ref: ${escapeHtml(data.sessionId)}<br>
            <a href="https://kolabostudios.com" style="color: #00C6AE;">kolabostudios.com</a>
          </p>
        </div>
      `,
    })

    if (error) {
      console.error("❌ Booking confirmation email error:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ Booking confirmation sent to", data.customerEmail)
    return { success: true, data: emailData }
  } catch (error) {
    console.error("❌ Booking confirmation email service error:", error)
    return { success: false, error: "Failed to send booking confirmation" }
  }
}

export async function sendBookingAdminNotificationEmail(data: BookingConfirmationData) {
  try {
    if (!resend || !process.env.RESEND_API_KEY) {
      console.log("📧 Admin booking notification would be sent")
      return { success: true, message: "Email skipped - no API key configured" }
    }

    const name = escapeHtml(data.customerName)
    const service = escapeHtml(data.service)
    const location = data.location ? escapeHtml(data.location) : "Not specified"

    let formattedDate = "Not specified"
    if (data.dateIso) {
      try {
        formattedDate = new Date(data.dateIso).toLocaleString("en-US", {
          weekday: "long", month: "long", day: "numeric", year: "numeric",
          hour: "numeric", minute: "2-digit",
        })
      } catch {
        formattedDate = data.dateIso
      }
    }

    const { data: emailData, error } = await resend.emails.send({
      from: "Kolabo Studios <noreply@kolabostudios.com>",
      to: [ADMIN_EMAIL],
      subject: `💰 New Booking: ${service} — ${name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #00C6AE; border-bottom: 2px solid #00C6AE; padding-bottom: 10px;">
            New Booking Received
          </h2>
          <div style="background: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; color: #666; width: 40%;"><strong>Customer</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${name}</td></tr>
              <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Email</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee;"><a href="mailto:${escapeHtml(data.customerEmail)}">${escapeHtml(data.customerEmail)}</a></td></tr>
              <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Service</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${service}</td></tr>
              <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Date</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${formattedDate}</td></tr>
              <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Location</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${location}</td></tr>
              <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Deposit Paid</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee; color: #00C6AE; font-weight: bold;">${formatUSD(data.depositAmountUsd)}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;"><strong>Full Package</strong></td><td style="padding: 8px 0;">${formatUSD(data.fullAmountUsd)}</td></tr>
            </table>
          </div>
          <p style="color: #666; font-size: 13px;">Stripe session: <code>${escapeHtml(data.sessionId)}</code></p>
        </div>
      `,
    })

    if (error) {
      console.error("❌ Admin notification email error:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ Admin booking notification sent")
    return { success: true, data: emailData }
  } catch (error) {
    console.error("❌ Admin notification email service error:", error)
    return { success: false, error: "Failed to send admin notification" }
  }
}

/**
 * Step 2 of the booking-request flow: immediate confirmation to the
 * customer. NO payment has been taken — the email says so plainly and
 * explains that Dany will follow up with the estimate + a deposit pay
 * link. Automated mail always sends from noreply@ (never hello@).
 */
export async function sendBookingRequestConfirmation(data: BookingRequestData) {
  try {
    if (!resend || !process.env.RESEND_API_KEY) {
      console.log("📧 Booking request confirmation would be sent to:", data.customerEmail)
      console.log("⚠️ No RESEND_API_KEY found - email skipped")
      return { success: true, message: "Email skipped - no API key configured" }
    }

    const name = escapeHtml(data.customerName)
    const service = escapeHtml(data.service)
    const location = data.location ? escapeHtml(data.location) : null
    const details = escapeHtml(data.details)

    let formattedDate = ""
    if (data.dateIso) {
      try {
        formattedDate = new Date(data.dateIso).toLocaleString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })
      } catch {
        formattedDate = data.dateIso
      }
    }

    const testBanner = data.isTest
      ? `<div style="background:#fff3cd;border:2px solid #f0a500;border-radius:8px;padding:12px 16px;margin-bottom:20px;text-align:center;font-weight:bold;color:#856404;">⚠️ TEST BOOKING — This is a test submission. No real session will be created.</div>`
      : ""

    const { data: emailData, error } = await resend.emails.send({
      from: "Kolabo Studios <noreply@kolabostudios.com>",
      to: [data.customerEmail],
      subject: `${data.isTest ? "[TEST] " : ""}We received your booking request — ${service} | Kolabo Studios`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #00C6AE; margin: 0;">Kolabo Studios</h1>
            <p style="color: #666; margin: 5px 0;">Professional Photography</p>
          </div>

          ${testBanner}

          <div style="background: #e8f8f6; border: 2px solid #00C6AE; border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 28px;">
            <div style="font-size: 40px; margin-bottom: 8px;">📩</div>
            <h2 style="color: #00776a; margin: 0 0 6px;">We received your booking request!</h2>
            <p style="color: #555; margin: 0;">No payment has been taken. We're working on it, and we'll reach out to you within 24 to 48 hours.</p>
          </div>

          <p>Hi ${name},</p>
          <p>Thank you for choosing Kolabo Studios! We've received your booking, and we're working on it. We'll reach out to you within 24 to 48 hours with your estimate. Here is what you sent us:</p>

          <div style="background: #f9f9f9; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #666; width: 40%;"><strong>Service</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee;">${service}</td>
              </tr>
              ${formattedDate ? `
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Date &amp; Time</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee;">${formattedDate}</td>
              </tr>` : ""}
              ${location ? `
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Location</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee;">${location}</td>
              </tr>` : ""}
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Your notes</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; white-space: pre-wrap;">${details}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Session price</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee;">${formatUSD(data.fullAmountUsd)}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Deposit (60%)</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee;">${formatUSD(data.depositAmountUsd)} <span style="color: #999; font-size: 13px;">(due after you receive your estimate)</span></td>
              </tr>
              ${data.promoCode ? `
              <tr>
                <td style="padding: 10px 0; color: #666;"><strong>Promo code</strong></td>
                <td style="padding: 10px 0; color: #00776a; font-weight: bold;">${escapeHtml(data.promoCode)}</td>
              </tr>` : ""}
            </table>
          </div>

          <div style="background: #fff8e1; border-left: 4px solid #f6c026; border-radius: 4px; padding: 16px; margin: 20px 0;">
            <strong>What happens next?</strong>
            <ol style="margin: 8px 0 0; padding-left: 20px; line-height: 1.8;">
              <li>Dany will personally review your request</li>
              <li>You'll receive your estimate with a secure link to pay the ${formatUSD(data.depositAmountUsd)} deposit (60%)</li>
              <li>Paying the deposit confirms and reserves your date — the remaining ${formatUSD(data.fullAmountUsd - data.depositAmountUsd)} is due on or before your session day</li>
            </ol>
          </div>


          <p>We can't wait to capture these memories with you!<br>
          <strong>The Kolabo Studios Team</strong></p>

          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
          <p style="color: #999; font-size: 12px; text-align: center;">
            Booking ref: ${escapeHtml(data.bookingRef)}<br>
            <a href="https://kolabostudios.com" style="color: #00C6AE;">kolabostudios.com</a>
          </p>
        </div>
      `,
    })

    if (error) {
      console.error("❌ Booking request confirmation email error:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ Booking request confirmation sent to", data.customerEmail)
    return { success: true, data: emailData }
  } catch (error) {
    console.error("❌ Booking request confirmation email service error:", error)
    return { success: false, error: "Failed to send booking request confirmation" }
  }
}

/**
 * Step 2 of the booking-request flow (admin copy): the full booking
 * details go to Dany at hello@, plus the exact next step — reply with
 * the estimate and a Stripe Payment Link for the 60% deposit.
 * No payment has been taken at this point.
 */
export async function sendBookingRequestNotification(data: BookingRequestData) {
  try {
    if (!resend || !process.env.RESEND_API_KEY) {
      console.log("📧 Admin booking request notification would be sent")
      return { success: true, message: "Email skipped - no API key configured" }
    }

    const name = escapeHtml(data.customerName)
    const service = escapeHtml(data.service)
    const location = data.location ? escapeHtml(data.location) : "Not specified"
    const details = escapeHtml(data.details)

    let formattedDate = "Not specified"
    if (data.dateIso) {
      try {
        formattedDate = new Date(data.dateIso).toLocaleString("en-US", {
          weekday: "long", month: "long", day: "numeric", year: "numeric",
          hour: "numeric", minute: "2-digit",
        })
      } catch {
        formattedDate = data.dateIso
      }
    }

    const adminTestBanner = data.isTest
      ? `<div style="background:#fff3cd;border:2px solid #f0a500;border-radius:8px;padding:14px 16px;margin-bottom:20px;text-align:center;font-size:16px;font-weight:bold;color:#856404;">⚠️ TEST BOOKING — Do NOT create a real session. This was submitted from /booking?test=1.</div>`
      : ""

    const { data: emailData, error } = await resend.emails.send({
      from: "Kolabo Studios <noreply@kolabostudios.com>",
      to: [ADMIN_EMAIL],
      subject: `${data.isTest ? "[TEST] " : ""}📩 New Booking Request: ${service} — ${name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          ${adminTestBanner}
          <h2 style="color: #00C6AE; border-bottom: 2px solid #00C6AE; padding-bottom: 10px;">
            New Booking Request — no payment taken yet
          </h2>
          <div style="background: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; color: #666; width: 40%;"><strong>Booking ref</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee;"><code>${escapeHtml(data.bookingRef)}</code></td></tr>
              <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Customer</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${name}</td></tr>
              <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Email</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee;"><a href="mailto:${escapeHtml(data.customerEmail)}">${escapeHtml(data.customerEmail)}</a></td></tr>
              <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Phone</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee;"><a href="tel:${escapeHtml(data.customerPhone)}">${escapeHtml(data.customerPhone)}</a></td></tr>
              <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Service</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${service}</td></tr>
              <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Date &amp; Time</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${formattedDate}</td></tr>
              <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Location</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${location}</td></tr>
              <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; color: #666;"><strong>What they need</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee; white-space: pre-wrap;">${details}</td></tr>
              <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Full price</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">${formatUSD(data.fullAmountUsd)}</td></tr>
              <tr><td style="padding: 8px 0; ${data.promoCode ? "border-bottom: 1px solid #eee;" : ""} color: #666;"><strong>Deposit (60%)</strong></td><td style="padding: 8px 0; ${data.promoCode ? "border-bottom: 1px solid #eee;" : ""} color: #00C6AE; font-weight: bold;">${formatUSD(data.depositAmountUsd)}</td></tr>
              ${data.promoCode ? `<tr><td style="padding: 8px 0; color: #666;"><strong>⚠️ Promo code</strong></td><td style="padding: 8px 0; color: #d97706; font-weight: bold; font-size: 15px;">${escapeHtml(data.promoCode)} — $25 off first session — apply on estimate</td></tr>` : ""}
            </table>
          </div>
          <div style="background: #fff8e1; border-left: 4px solid #f6c026; border-radius: 4px; padding: 16px; margin: 20px 0;">
            <strong>Your next step:</strong>
            <ol style="margin: 8px 0 0; padding-left: 20px; line-height: 1.8;">
              <li>Open your <a href="https://kolabostudios.com/admin/bookings">bookings page</a>, find this request, and send the estimate — the customer gets the estimate + a secure link to pay the ${formatUSD(data.depositAmountUsd)} deposit automatically</li>
              <li>Or reply to <a href="mailto:${escapeHtml(data.customerEmail)}">${escapeHtml(data.customerEmail)}</a> directly with a Stripe Payment Link you create in the Stripe Dashboard (Payments → Payment Links) for ${formatUSD(data.depositAmountUsd)}</li>
            </ol>
          </div>
        </div>
      `,
    })

    if (error) {
      console.error("❌ Admin booking request notification error:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ Admin booking request notification sent")
    return { success: true, data: emailData }
  } catch (error) {
    console.error("❌ Admin booking request notification service error:", error)
    return { success: false, error: "Failed to send admin booking request notification" }
  }
}

/**
 * Step 3 of the booking-request flow: Dany's estimate + deposit pay link,
 * sent to the customer after Dany fills in the estimate form in /admin.
 * This is the ONE customer email that deliberately sends from hello@:
 * it is Dany's personal reply and the customer answers it directly, so
 * reply_to is hello@ too. (All automated mail still uses noreply@.)
 */
export async function sendEstimateEmail(data: EstimateEmailData) {
  try {
    if (!resend || !process.env.RESEND_API_KEY) {
      console.log("📧 Estimate email would be sent to:", data.customerEmail)
      console.log("⚠️ No RESEND_API_KEY found - email skipped")
      return { success: true, message: "Email skipped - no API key configured" }
    }

    const name = escapeHtml(data.customerName)
    const service = escapeHtml(data.service)
    const location = data.location ? escapeHtml(data.location) : null
    const message = escapeHtml(data.message)

    let formattedDate = ""
    if (data.dateIso) {
      try {
        formattedDate = new Date(data.dateIso).toLocaleString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })
      } catch {
        formattedDate = data.dateIso
      }
    }

    const balance = data.fullAmountUsd - data.depositAmountUsd

    const { data: emailData, error } = await resend.emails.send({
      from: "Kolabo Studios <hello@kolabostudios.com>",
      replyTo: "hello@kolabostudios.com",
      to: [data.customerEmail],
      subject: `Your estimate — ${service} | Kolabo Studios`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #00C6AE; margin: 0;">Kolabo Studios</h1>
            <p style="color: #666; margin: 5px 0;">Professional Photography</p>
          </div>

          <h2 style="color: #333;">Your estimate is ready!</h2>
          <p>Hi ${name},</p>
          <p style="white-space: pre-wrap;">${message}</p>

          <div style="background: #f9f9f9; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #666; width: 40%;"><strong>Service</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee;">${service}</td>
              </tr>
              ${formattedDate ? `
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Date &amp; Time</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee;">${formattedDate}</td>
              </tr>` : ""}
              ${location ? `
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Location</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee;">${location}</td>
              </tr>` : ""}
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Full price</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee;">${formatUSD(data.fullAmountUsd)}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #666;"><strong>Deposit (60%)</strong></td>
                <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #00C6AE; font-weight: bold;">${formatUSD(data.depositAmountUsd)}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; color: #666;"><strong>Balance due at session</strong></td>
                <td style="padding: 10px 0;">${formatUSD(balance)}</td>
              </tr>
            </table>
          </div>

          <div style="text-align: center; margin: 28px 0;">
            <a href="${escapeHtml(data.paymentLinkUrl)}" style="display: inline-block; background: #00C6AE; color: #fff; font-weight: bold; font-size: 16px; padding: 14px 28px; border-radius: 8px; text-decoration: none;">Pay ${formatUSD(data.depositAmountUsd)} Deposit</a>
            <p style="color: #999; font-size: 13px; margin-top: 12px;">Paying the deposit confirms and reserves your date. The deposit is non-refundable.</p>
          </div>

          <p>Questions or changes? Just reply to this email — it comes straight to Dany.</p>

          <p>We can't wait to work with you!<br>
          <strong>Dany Augustin, Kolabo Studios</strong></p>

          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
          <p style="color: #999; font-size: 12px; text-align: center;">
            Booking ref: ${escapeHtml(data.bookingRef)}<br>
            <a href="https://kolabostudios.com" style="color: #00C6AE;">kolabostudios.com</a>
          </p>
        </div>
      `,
    })

    if (error) {
      console.error("❌ Estimate email error:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ Estimate email sent to", data.customerEmail)
    return { success: true, data: emailData }
  } catch (error) {
    console.error("❌ Estimate email service error:", error)
    return { success: false, error: "Failed to send estimate email" }
  }
}

export async function sendOrderConfirmation(data: OrderConfirmationData) {
  try {
    if (!resend || !process.env.RESEND_API_KEY) {
      console.log("📧 Order confirmation would be sent to:", data.customerEmail)
      console.log("⚠️ No RESEND_API_KEY found - email skipped")
      return { success: true, message: "Email skipped - no API key configured" }
    }

    const name = escapeHtml(data.customerName)
    const orderId = escapeHtml(data.orderId)
    const serviceType = escapeHtml(data.serviceType)

    const { data: emailData, error } = await resend.emails.send({
      from: "Kolabo Studios <orders@kolabostudios.com>",
      to: [data.customerEmail],
      subject: `Order Confirmation - ${orderId}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #00C6AE; margin: 0;">Kolabo Studios</h1>
            <p style="color: #666; margin: 5px 0;">Order Confirmation</p>
          </div>
          <h2 style="color: #333;">Thank you for your order!</h2>
          <p>Hi ${name},</p>
          <p>We've received your order and payment has been processed successfully. We'll begin working on your photos shortly.</p>
          <div style="background: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #333;">Order Details</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>Order ID:</strong></td>
                <td style="padding: 8px 0; border-bottom: 1px solid #eee;">${orderId}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>Service:</strong></td>
                <td style="padding: 8px 0; border-bottom: 1px solid #eee;">${serviceType}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0;"><strong>Total Amount:</strong></td>
                <td style="padding: 8px 0; font-size: 18px; color: #00C6AE;"><strong>${formatUSD(data.totalAmount)}</strong></td>
              </tr>
            </table>
          </div>
          <div style="background: #e8f5e8; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #2d5a2d;">What's Next?</h3>
            <ol style="line-height: 1.8; color: #2d5a2d;">
              <li>You'll receive upload instructions within the next hour</li>
              <li>Upload your photos using our secure transfer system</li>
              <li>We'll begin processing your order within 24 hours</li>
              <li>Receive your edited photos within 3–5 business days</li>
            </ol>
          </div>
          <p>Best regards,<br><strong>The Kolabo Studios Team</strong></p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
          <div style="text-align: center; color: #666; font-size: 14px;">
            <p>Kolabo Studios<br>Professional Photography &amp; Retouching<br>
            <a href="https://kolabostudios.com" style="color: #00C6AE;">kolabostudios.com</a></p>
          </div>
        </div>
      `,
    })

    if (error) {
      console.error("❌ Order confirmation email error:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ Order confirmation email sent successfully")
    return { success: true, data: emailData }
  } catch (error) {
    console.error("❌ Order confirmation email service error:", error)
    return { success: false, error: "Failed to send order confirmation email" }
  }
}

/**
 * Admin account setup link (per-user accounts, Dany 2026-11-08).
 * Sent from noreply@ (automated mail) to the admin's own email when
 * their account is created or re-invited. The link is valid 48 hours;
 * the admin sets their own password on the page — no password is ever
 * sent or stored by us.
 */
export async function sendAdminSetupEmail(data: {
  email: string
  setupUrl: string
}): Promise<{ success: boolean; error?: string }> {
  try {
    if (!resend || !process.env.RESEND_API_KEY) {
      console.log("📧 Admin setup email would be sent to:", data.email)
      console.log("⚠️ No RESEND_API_KEY found - email skipped")
      return { success: false, error: "Email is not configured on this server." }
    }

    const email = escapeHtml(data.email)
    const setupUrl = escapeHtml(data.setupUrl)

    const { error } = await resend.emails.send({
      from: "Kolabo Studios <noreply@kolabostudios.com>",
      to: [data.email],
      subject: "Set up your Kolabo Studios admin account",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #00C6AE; margin: 0;">Kolabo Studios</h1>
            <p style="color: #666; margin: 5px 0;">Professional Photography</p>
          </div>

          <h2 style="color: #333;">Set up your admin account</h2>
          <p>Hi,</p>
          <p>An admin account was created for <strong>${email}</strong> on the Kolabo Studios website. Use the link below to set your own password and sign in to the admin area, where you can view booking requests and send estimates.</p>

          <div style="text-align: center; margin: 28px 0;">
            <a href="${setupUrl}" style="display: inline-block; background: #00C6AE; color: #fff; text-decoration: none; font-weight: bold; padding: 14px 28px; border-radius: 8px;">Set my password</a>
          </div>

          <p style="color: #666;">This link works for <strong>48 hours</strong>. If it expires, ask another admin to send you a new invite from the admin area (/admin/users).</p>
          <p style="color: #666;">If you did not expect this email, you can safely ignore it — no account access is granted until a password is set through the link.</p>

          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
          <p style="color: #999; font-size: 12px; text-align: center;">
            <a href="https://kolabostudios.com" style="color: #00C6AE;">kolabostudios.com</a>
          </p>
        </div>
      `,
    })

    if (error) {
      console.error("❌ Admin setup email error:", error)
      return { success: false, error: error.message }
    }

    console.log("✅ Admin setup email sent to", data.email)
    return { success: true }
  } catch (error) {
    console.error("❌ Admin setup email service error:", error)
    return { success: false, error: "Failed to send admin setup email" }
  }
}

/** Kolabo Family Membership — a new waitlist sign-up (admin copy only). */
export async function sendMembershipWaitlistNotification(data: {
  fullName: string
  email: string
  phone?: string
  contactPreference: string
  members: number
  settlementOption?: string
  paymentMethod?: string
  marketingConsent: boolean
  smsConsent?: boolean
  summary?: import("@/lib/membership/summary").PlanSummary
}) {
  try {
    if (!resend || !process.env.RESEND_API_KEY) {
      console.log("📧 Membership waitlist notification would be sent")
      return { success: true, message: "Email skipped - no API key configured" }
    }
    const contactLabel: Record<string, string> = { email: "Email", sms: "Text message", whatsapp: "WhatsApp" }
    const methodLabel: Record<string, string> = { invoice: "Pay each invoice", autopay: "Auto-pay (card)" }
    const s = data.summary
    const rows: [string, string][] = [
      ["Name", data.fullName],
      ["Email", data.email],
      ["Phone", data.phone || "—"],
      ["Prefers", contactLabel[data.contactPreference] ?? data.contactPreference],
      ["Texts allowed", data.smsConsent ? "Yes" : "No"],
      ["Family members", String(data.members)],
      ["Payment option", s?.planLabel ?? data.settlementOption ?? "—"],
      ["Payment method", data.paymentMethod ? methodLabel[data.paymentMethod] ?? data.paymentMethod : "—"],
      ...(s
        ? ([
            ["Extras", s.extrasUsd ?? "None"],
            ["Total", s.totalUsd],
            ["Deposit", s.depositUsd],
            ["Monthly payments", String(s.monthlyPayments)],
          ] as [string, string][])
        : []),
      ["Marketing emails", data.marketingConsent ? "Yes" : "No"],
    ]
    const html = `<h2>New Kolabo Family Membership waitlist sign-up</h2><table cellpadding="6">${rows
      .map(([k, v]) => `<tr><td><strong>${escapeHtml(k)}</strong></td><td>${escapeHtml(v)}</td></tr>`)
      .join("")}</table>`
    const { error } = await resend.emails.send({
      from: "Kolabo Studios <noreply@kolabostudios.com>",
      to: [ADMIN_EMAIL],
      subject: `👨‍👩‍👧 Family Membership waitlist: ${escapeHtml(data.fullName)} (${data.members} members)`,
      html,
    })
    if (error) return { success: false, error: error.message }
    return { success: true }
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : String(err) }
  }
}

/**
 * Kolabo Family Membership — confirmation to the CUSTOMER after joining the
 * waitlist. Plain, honest copy: no payment taken, prices confirmed at
 * enrollment. (To be replaced by Muse's final CX copy.)
 */
export async function sendMembershipWaitlistConfirmation(data: {
  fullName: string
  email: string
  summary?: import("@/lib/membership/summary").PlanSummary
}): Promise<{ success: boolean; skipped?: boolean; id?: string; error?: string }> {
  try {
    if (!resend || !process.env.RESEND_API_KEY) {
      console.log("📧 Membership waitlist confirmation skipped — no RESEND_API_KEY")
      return { success: true, skipped: true }
    }
    const first = escapeHtml(data.fullName.trim().split(/\s+/)[0] || data.fullName)
    const s = data.summary
    const row = (k: string, v: string) =>
      `<tr><td style="padding:8px 0;border-bottom:1px solid #eee;color:#666;width:45%"><strong>${escapeHtml(k)}</strong></td><td style="padding:8px 0;border-bottom:1px solid #eee">${escapeHtml(v)}</td></tr>`
    const summaryHtml = s
      ? `<div style="background:#f9f9f9;border-radius:8px;padding:16px 20px;margin:20px 0">
          <p style="margin:0 0 8px;font-weight:bold">Your plan at a glance</p>
          <table style="width:100%;border-collapse:collapse">
            ${row("Sessions", `${s.familySessions} family + ${s.giftSessions} to gift`)}
            ${row("Payment option", s.planLabel)}
            ${s.extrasUsd ? row("Membership", s.membershipUsd) : ""}
            ${s.extrasUsd ? row("Extras", s.memberSavingsUsd ? `${s.extrasUsd} (you save ${s.memberSavingsUsd})` : s.extrasUsd) : ""}
            ${row("Total", s.totalUsd)}
            ${row(s.monthlyPayments > 0 ? "Deposit at enrollment" : "Due at enrollment", s.depositUsd)}
            ${s.monthlyPayments > 0 ? row("Then", `${s.monthlyPayments} monthly payments`) : ""}
            ${row("Plan ends", s.planEnds)}
          </table>
          <p style="margin:10px 0 0;color:#888;font-size:12px">Estimate based on today's pricing. Your final price and terms are shown before you enroll.</p>
        </div>`
      : ""
    const { data: sent, error } = await resend.emails.send({
      from: "Kolabo Studios <noreply@kolabostudios.com>",
      to: [data.email],
      replyTo: ADMIN_EMAIL,
      subject: "You're on the list — Kolabo Family Membership",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px">
          <div style="text-align:center;margin-bottom:24px">
            <h1 style="color:#00C6AE;margin:0">Kolabo Studios</h1>
            <p style="color:#666;margin:5px 0">One Family. One Year. A Lifetime of Memories.</p>
          </div>
          <div style="background:#e8f8f6;border:2px solid #00C6AE;border-radius:12px;padding:20px;text-align:center;margin-bottom:24px">
            <h2 style="color:#00776a;margin:0 0 6px">You're on the Family Membership waitlist</h2>
            <p style="color:#555;margin:0">No payment has been taken.</p>
          </div>
          <p>Hi ${first},</p>
          <p>Thank you for saving your family's spot. We'll contact you as soon as enrollment opens, with your plan ready to finish.</p>
          ${summaryHtml}
          <p>Questions? Just reply to this email, call us at (856) 462-4062, or text or WhatsApp (856) 595-5203.</p>
          <p style="margin-top:28px">With gratitude,<br/>The Kolabo Studios team</p>
          <p style="color:#999;font-size:12px;margin-top:28px">You received this because you joined the Kolabo Family Membership waitlist at kolabostudios.com. Reply "remove" to be taken off the list.</p>
        </div>`,
    })
    if (error) return { success: false, error: error.message }
    return { success: true, id: sent?.id }
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : String(err) }
  }
}
