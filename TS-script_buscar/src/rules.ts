import { createHash } from 'node:crypto';
import { daysBetween, type KeyedNotice } from './notices.ts';

export const hash = (value: string): string =>
  createHash('sha256').update(value).digest('hex');
export interface RuleOptions {
  weakMinValue: number;
  weakCurrency: string;
  weakMaxDays: number;
}
export const DEFAULT_RULES: RuleOptions = {
  weakMinValue: 100000,
  weakCurrency: 'EUR',
  weakMaxDays: 1095,
};
export function ruleOptions(options: Partial<RuleOptions> = {}): RuleOptions {
  const result = { ...DEFAULT_RULES, ...options };
  if (
    !Number.isFinite(result.weakMinValue) ||
    result.weakMinValue <= 0 ||
    !/^[A-Z]{3}$/.test(result.weakCurrency) ||
    !Number.isSafeInteger(result.weakMaxDays) ||
    result.weakMaxDays < 1
  )
    throw new Error('Invalid weak incumbent options');
  return result;
}
export interface Case {
  id: string;
  rule: string;
  rule_version: string;
  buyer: string;
  buyer_id: string;
  country: string;
  cpv_codes: string[];
  signal_date: string;
  signal_url: string;
  signal_source: string;
  signal_notice: string;
  contract_end: string | null;
  tender_notice: string | null;
  tender_date: string | null;
  tender_url: string | null;
  lead_days: number | null;
  status: string;
  reason: string;
  evidence: string;
  single_bid_history: boolean;
  demo: boolean;
  supplier_action: string;
  rule_parameters: Record<string, unknown>;
  review?: {
    case_id: string;
    verdict: string;
    note: string;
    reviewed_at: string;
  };
}
export function candidates(
  notices: KeyedNotice[],
  options: Partial<RuleOptions> = {},
): Case[] {
  const config = ruleOptions(options);
  const groups = new Map<string, KeyedNotice[]>();
  for (const row of notices) {
    const key = JSON.stringify([row.country, row.buyer_id, row.demo]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(row);
  }
  const cases: Case[] = [];
  for (const rows of groups.values()) {
    const tenders = rows.filter((r) => r.notice_type === 'competition');
    for (const signal of rows) {
      const rules: {
        name: string;
        version: string;
        reason: string;
        evidence: string;
        parameters: Record<string, unknown>;
      }[] = [];
      if (signal.notice_type === 'award' && signal.contract_end)
        rules.push({
          name: 'contract_end',
          version: '1',
          reason:
            'A past contract ends. Check for a new purchase in the same CPV.',
          evidence: signal.end_date_evidence,
          parameters: { days_before_end: 365, days_after_end: 90 },
        });
      if (
        signal.notice_type === 'prior_info' &&
        signal.prior_info_kind === 'planned_competition'
      )
        rules.push({
          name: 'prior_information',
          version: '1',
          reason: 'A notice says a competition is planned in this procedure.',
          evidence: signal.prior_info_evidence,
          parameters: {},
        });
      if (
        signal.notice_type === 'award' &&
        signal.tenders_received === 1 &&
        signal.value !== null &&
        signal.value >= config.weakMinValue &&
        signal.currency === config.weakCurrency
      )
        rules.push({
          name: 'weak_incumbent',
          version: '1',
          reason:
            'A large past award had one bid. Check the next purchase. One bid does not prove poor performance.',
          evidence:
            `Notice ${signal.notice_ref}: tenders_received = 1; value = ${signal.value} ${signal.currency}. ${signal.value_evidence}`.trim(),
          parameters: {
            min_value: config.weakMinValue,
            currency: config.weakCurrency,
            max_days: config.weakMaxDays,
          },
        });
      for (const rule of rules) {
        const matches = tenders.filter((tender) => {
          if (
            tender.published_at <= signal.published_at ||
            !signal.cpv_codes.some((c) => tender.cpv_codes.includes(c))
          )
            return false;
          const sameProcedure =
            tender.source === signal.source &&
            tender.tender_id === signal.tender_id;
          if (rule.name === 'prior_information') return sameProcedure;
          if (sameProcedure) return false;
          if (rule.name === 'weak_incumbent')
            return (
              daysBetween(signal.published_at, tender.published_at) <=
              config.weakMaxDays
            );
          const offset = daysBetween(signal.contract_end!, tender.published_at);
          return offset >= -365 && offset <= 90;
        });
        for (const tender of matches.length ? matches : [null]) {
          // Keep v1 case IDs for the two Python rules. New rule IDs include its settings.
          const suffix =
            rule.name === 'weak_incumbent'
              ? `|${JSON.stringify(rule.parameters)}`
              : '';
          cases.push({
            id: hash(
              `${rule.version}|${rule.name}|${signal._key}|${tender?._key ?? ''}${suffix}`,
            ).slice(0, 20),
            rule: rule.name,
            rule_version: rule.version,
            buyer: signal.buyer_name,
            buyer_id: signal.buyer_id,
            country: signal.country,
            cpv_codes: tender
              ? signal.cpv_codes.filter((c) => tender.cpv_codes.includes(c))
              : signal.cpv_codes,
            signal_date: signal.published_at,
            signal_url: signal.url,
            signal_source: signal.source,
            signal_notice: signal._key,
            contract_end: signal.contract_end,
            tender_notice: tender?._key ?? null,
            tender_date: tender?.published_at ?? null,
            tender_url: tender?.url ?? null,
            lead_days: tender
              ? daysBetween(signal.published_at, tender.published_at)
              : null,
            status: tender ? 'needs_review' : 'unmatched',
            reason: rule.reason,
            evidence: rule.evidence,
            single_bid_history: signal.tenders_received === 1,
            demo: signal.demo,
            rule_parameters: rule.parameters,
            supplier_action:
              'Check public buyer plans and prepare product evidence. Use official public channels.',
          });
        }
      }
    }
  }
  return cases.sort(
    (a, b) =>
      a.signal_date.localeCompare(b.signal_date) || a.id.localeCompare(b.id),
  );
}
