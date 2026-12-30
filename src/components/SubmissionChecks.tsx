import { CheckCircle2, XCircle } from 'lucide-react';
import { cn } from '../lib/utils';
import type { ValidationChecks } from '../types';

const CHECK_LABELS: Array<{ key: keyof ValidationChecks; label: string }> = [
  { key: 'urlFormat', label: 'GitHub link format' },
  { key: 'repoFound', label: 'Repository found' },
  { key: 'publicAccess', label: 'Public access confirmed' },
  { key: 'defaultBranchFound', label: 'Default branch read' },
  { key: 'latestCommitFound', label: 'Latest commit read' },
  { key: 'uniqueRepo', label: 'Unique across all teams' },
];

export function SubmissionChecks({
  checks,
  className,
}: {
  checks: ValidationChecks;
  className?: string;
}) {
  return (
    <ul className={cn('checks-grid', className)} aria-label="GitHub validation checks">
      {CHECK_LABELS.map(({ key, label }) => {
        const passed = checks[key];
        return (
          <li key={key} className={cn('checks-grid__item', !passed && 'checks-grid__item--fail')}>
            {passed ? (
              <CheckCircle2 size={16} strokeWidth={2.1} aria-hidden="true" />
            ) : (
              <XCircle size={16} strokeWidth={2.1} aria-hidden="true" />
            )}
            <span>{label}</span>
            <span className="visually-hidden">{passed ? 'passed' : 'failed'}</span>
          </li>
        );
      })}
    </ul>
  );
}
