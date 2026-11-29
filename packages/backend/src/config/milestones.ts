// Expert-defined delays from a kind of event X to the tender Y it leads to.
// The Forecaster falls back to them when there are no historical cases, and
// then lowers its confidence. Edit freely: this is a tuning table.
//
// medianDays: typical X → Y delay; spreadDays: half-width of the interval.

export const MILESTONES = {
  land_acquisition: {
    label: 'Land acquisition or plot purchase',
    medianDays: 240,
    spreadDays: 90,
  },
  land_allocation: {
    label: 'Municipal land allocation or plot reservation',
    medianDays: 210,
    spreadDays: 90,
  },
  zoning_plan: {
    label: 'Zoning plan approved or changed',
    medianDays: 270,
    spreadDays: 120,
  },
  investment_decision: {
    label: 'Council or board investment decision',
    medianDays: 150,
    spreadDays: 75,
  },
  funding_awarded: {
    label: 'Grant, loan or budget awarded',
    medianDays: 150,
    spreadDays: 75,
  },
  project_announced: {
    label: 'New facility or project announced',
    medianDays: 180,
    spreadDays: 90,
  },
  design_started: {
    label: 'Design or architect commissioned',
    medianDays: 180,
    spreadDays: 75,
  },
  permit_granted: {
    label: 'Building or environmental permit granted',
    medianDays: 90,
    spreadDays: 45,
  },
  plan_published: {
    label: 'Procurement plan or programme published',
    medianDays: 90,
    spreadDays: 45,
  },
  contract_expiring: {
    label: 'Current contract nearing its end',
    medianDays: 90,
    spreadDays: 45,
  },
  other: { label: 'Other event', medianDays: 180, spreadDays: 90 },
} as const satisfies Record<
  string,
  { label: string; medianDays: number; spreadDays: number }
>;

export type MilestoneKind = keyof typeof MILESTONES;
export const MILESTONE_KINDS = Object.keys(MILESTONES) as [
  MilestoneKind,
  ...MilestoneKind[],
];

/** Confidence factor when the delay comes from this table, not from cases. */
export const EXPERT_CONFIDENCE_FACTOR = 0.7;

/** Adjustments may move the date by at most this share of the base delay. */
export const MAX_ADJUSTMENT_SHARE = 0.5;
