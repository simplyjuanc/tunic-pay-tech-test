import { Shield, ShieldAlert, ShieldCheck } from 'lucide-react'

export const RISK_STYLES = {
  low: { badge: 'bg-green-100 text-green-800 border-green-200', icon: ShieldCheck, header: 'bg-green-50 border-green-200' },
  medium: { badge: 'bg-amber-100 text-amber-800 border-amber-200', icon: Shield, header: 'bg-amber-50 border-amber-200' },
  high: { badge: 'bg-red-100 text-red-800 border-red-200', icon: ShieldAlert, header: 'bg-red-50 border-red-200' },
}

export const SEVERITY_BADGE: Record<string, string> = {
  low: 'bg-blue-100 text-blue-700',
  medium: 'bg-amber-100 text-amber-700',
  high: 'bg-red-100 text-red-700',
}

export const STATUS_BADGE: Record<string, string> = {
  active: 'bg-green-100 text-green-800',
  dissolved: 'bg-red-100 text-red-800',
  liquidation: 'bg-red-100 text-red-800',
  unknown: 'bg-gray-100 text-gray-600',
}

export const SENTIMENT_BADGE: Record<string, string> = {
  positive: 'bg-green-100 text-green-700',
  neutral: 'bg-gray-100 text-gray-600',
  negative: 'bg-red-100 text-red-700',
  mixed: 'bg-amber-100 text-amber-700',
}

export const SOURCE_STATUS_BADGE: Record<string, string> = {
  ok: 'bg-green-100 text-green-700',
  error: 'bg-red-100 text-red-700',
  timeout: 'bg-amber-100 text-amber-700',
  no_data: 'bg-gray-100 text-gray-600',
}

export const SOURCE_LABELS: Record<string, string> = {
  companies_house: 'Companies House',
  insolvency_register: 'Insolvency Register',
  web_search: 'Web Search',
}
