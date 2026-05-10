import { STATUS_BADGE } from '../result/badges';

export function StatusField({ status }: { status: string; }) {
  return (
    <div>
      <dt className="text-xs text-gray-400">Status</dt>
      <dd className="mt-0.5">
        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium capitalize ${STATUS_BADGE[status] ?? STATUS_BADGE.unknown}`}>
          {status}
        </span>
      </dd>
    </div>
  );
}
export function InfoField({ label, value }: { label: string; value: string | null | undefined; }) {
  return (
    <div>
      <dt className="text-xs text-gray-400">{label}</dt>
      <dd className="mt-0.5 text-gray-700">{value ?? '—'}</dd>
    </div>
  );
}
export function RegisteredAddressField({ address }: { address: string | null | undefined; }) {
  if (!address) return null;
  return (
    <div className="col-span-2">
      <dt className="text-xs text-gray-400">Registered address</dt>
      <dd className="mt-0.5 text-gray-700">{address}</dd>
    </div>
  );
}
