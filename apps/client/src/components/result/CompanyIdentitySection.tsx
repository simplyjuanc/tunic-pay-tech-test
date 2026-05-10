import { Building2 } from 'lucide-react'
import type { Company } from '@tunic/models'
import { SectionCard } from '../ui/SectionCard'
import { CompletenessBar } from '../ui/CompletenessBar'
import { StatusField, InfoField, RegisteredAddressField } from '../ui/FormFields'

interface Props {
  company: Company
  completeness: number
}

function CompletenessSection({ completeness }: { completeness: number }) {
  return (
    <div className="mt-4 pt-4 border-t border-gray-100">
      <p className="text-xs text-gray-400 mb-2">Completeness</p>
      <CompletenessBar score={completeness} label="Identity" />
    </div>
  )
}

export function CompanyIdentitySection({ company, completeness }: Props) {
  return (
    <SectionCard title="Company Identity" icon={Building2}>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <StatusField status={company.status} />
        <InfoField label="Incorporated" value={company.incorporated_on} />
        <InfoField label="Company type" value={company.company_type} />
        <InfoField label="Jurisdiction" value={company.jurisdiction.toUpperCase()} />
        <RegisteredAddressField address={company.registered_address} />
      </dl>
      <CompletenessSection completeness={completeness} />
    </SectionCard>
  )
}
