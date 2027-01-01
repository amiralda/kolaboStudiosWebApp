'use client'

import { track } from '@vercel/analytics'

// ET-001 A/B experiment IDs
export type ExperimentId = 'ET-AB-001' | 'ET-AB-002' | 'ET-AB-003' | 'ET-AB-004'

export type Variant = 'control' | 'variant'

const STORAGE_KEY = 'kolabo_ab_assignments'

const EXPERIMENTS: Record<ExperimentId, { name: string }> = {
  'ET-AB-001': { name: 'Homepage CTA vs Interactive Session Selector' },
  'ET-AB-002': { name: 'Corrected Booking Journey vs My Kolabo Session' },
  'ET-AB-003': { name: 'On-screen Session Concept vs Saveable Concept' },
  'ET-AB-004': { name: 'Standard Retouch Demo Placement vs Early Interactive Demo' },
}

function loadAssignments(): Record<string, Variant> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function saveAssignments(assignments: Record<string, Variant>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(assignments))
  } catch { /* unavailable in private mode or when storage is full */ }
}

/**
 * Returns the persistent variant assignment for a visitor.
 * Assignment is 50/50 randomized once and then fixed for that visitor.
 */
export function getVariant(experimentId: ExperimentId): Variant {
  if (typeof window === 'undefined') return 'control'
  const assignments = loadAssignments()
  if (assignments[experimentId]) return assignments[experimentId] as Variant
  const assigned: Variant = Math.random() < 0.5 ? 'control' : 'variant'
  assignments[experimentId] = assigned
  saveAssignments(assignments)
  track('ab_assignment', { experimentId, variant: assigned })
  return assigned
}

/**
 * Tracks when a visitor experiences an experiment.
 * Call once per page view where the experiment is visible.
 */
export function trackExperimentView(experimentId: ExperimentId) {
  if (typeof window === 'undefined') return
  const variant = getVariant(experimentId)
  track('ab_view', { experimentId, variant, name: EXPERIMENTS[experimentId].name })
}

/**
 * Tracks a conversion event within an experiment.
 * goal is a short descriptor, e.g. 'qualified_inquiry' or 'booking_request'
 */
export function trackExperimentConversion(experimentId: ExperimentId, goal: string) {
  if (typeof window === 'undefined') return
  const variant = getVariant(experimentId)
  track('ab_conversion', { experimentId, variant, goal })
}
