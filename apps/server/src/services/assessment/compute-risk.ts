import type { CompanyProfile, RiskAssessment, RiskFactor } from "@tunic/models";

const POINTS: Record<RiskFactor["severity"], number> = {
  high: 30,
  medium: 15,
  low: 10,
};

type RiskCheckFn = (profile: CompanyProfile) => boolean;

interface RiskCheckConfig {
  id: string;
  label: string;
  severity: RiskFactor["severity"];
  check: RiskCheckFn;
}

const RISK_CHECKS: RiskCheckConfig[] = [
  {
    id: "insolvency_history",
    label: "Insolvency history on record",
    severity: "high",
    check: (p) => p.insolvency?.has_insolvency_history ?? false,
  },
  {
    id: "company_dissolved",
    label: "Company is dissolved or in liquidation",
    severity: "high",
    check: (p) => p.company.status === "dissolved" || p.company.status === "liquidation",
  },
  {
    id: "adverse_signals",
    label: "Adverse media signals detected",
    severity: "high",
    check: (p) => p.adverse_media?.has_adverse_signals ?? false,
  },
  {
    id: "fraud_or_scam_flag",
    label: "Fraud or scam report flag in media",
    severity: "high",
    check: (p) =>
      p.adverse_media?.mentions.some((m) =>
        m.flags.some((f) => f === "fraud" || f === "scam_report"),
      ) ?? false,
  },
  {
    id: "negative_sentiment",
    label: "Overall negative media sentiment",
    severity: "medium",
    check: (p) => p.adverse_media?.overall_sentiment === "negative",
  },
  {
    id: "overdue_filings",
    label: "One or more overdue filings",
    severity: "medium",
    check: (p) => p.recent_filings.some((f) => f.status === "overdue"),
  },
  {
    id: "no_directors",
    label: "No directors on record",
    severity: "low",
    check: (p) => p.directors.length === 0,
  },
];

export function computeRisk(profile: CompanyProfile): RiskAssessment {
  const factors: RiskFactor[] = RISK_CHECKS
    .filter((check) => check.check(profile))
    .map((check) => ({ id: check.id, label: check.label, severity: check.severity }));

  // Additive scoring based on severity of risk factors, capped at 100
  const score = Math.min(
    factors.reduce((sum, f) => sum + POINTS[f.severity], 0),
    100,
  );
  const level = score >= 60 ? "high" : score >= 30 ? "medium" : "low";

  return { level, score, factors };
}
