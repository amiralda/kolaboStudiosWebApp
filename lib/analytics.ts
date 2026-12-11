'use client'

import { track } from '@vercel/analytics'

// All 13 ET-001 events. Properties must never contain personal information.

export function trackSessionTypeSelected(category: string) {
  track('session_type_selected', { category })
}

export function trackStyleSelected(style: string) {
  track('style_selected', { style })
}

export function trackGalleryFavoriteAdded(action: 'add' | 'remove', totalFavorites: number) {
  track('gallery_favorite_added', { action, totalFavorites })
}

export function trackSessionPlanStarted() {
  track('session_plan_started')
}

export function trackSessionPlanCompleted(category: string | null, style: string | null, favCount: number) {
  track('session_plan_completed', { category: category ?? 'none', style: style ?? 'none', favCount })
}

export function trackSessionPlanSaved() {
  track('session_plan_saved')
}

export function trackSessionPlanShared(method: 'clipboard' | 'whatsapp') {
  track('session_plan_shared', { method })
}

export function trackBookingStarted(serviceKey: string) {
  track('booking_started', { serviceKey })
}

export function trackBookingRequestSubmitted(serviceKey: string) {
  track('booking_request_submitted', { serviceKey })
}

export function trackBookingConfirmed(serviceKey: string) {
  track('booking_confirmed', { serviceKey })
}

export function trackDepositPaid(serviceKey: string) {
  track('deposit_paid', { serviceKey })
}

export function trackRetouchComparisonUsed() {
  track('retouch_comparison_used')
}

export function trackRetouchOrderCompleted(serviceId: string) {
  track('retouch_order_completed', { serviceId })
}
