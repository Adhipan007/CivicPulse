import { CheckCircle2, Clock3, AlertCircle, Activity } from 'lucide-react';

export function StatusPill({ tone = 'teal', label }) {
  const Icon =
    tone === 'emerald'
      ? CheckCircle2
      : tone === 'amber'
      ? Clock3
      : tone === 'red'
      ? AlertCircle
      : Activity;

  return (
    <span className={`status-pill is-${tone}`}>
      <Icon size={12} strokeWidth={2.3} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
