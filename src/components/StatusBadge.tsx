import { Lock } from 'lucide-react';
import { STATUS_META } from '../lib/constants';
import { cn } from '../lib/utils';
import type { DisplayStatus } from '../types';

interface StatusBadgeProps {
  status: DisplayStatus;
  locked?: boolean;
  className?: string;
  compact?: boolean;
}

export function StatusBadge({ status, locked = false, className, compact = false }: StatusBadgeProps) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        'status-badge',
        `status-badge--${meta.tone}`,
        compact && 'status-badge--compact',
        className,
      )}
    >
      <span className="status-badge__dot" aria-hidden="true" />
      <span>{meta.label}</span>
      {locked ? (
        <span className="status-badge__lock" title="Locked by an organizer">
          <Lock size={11} strokeWidth={2.4} aria-hidden="true" />
          <span className="visually-hidden">Locked</span>
        </span>
      ) : null}
    </span>
  );
}
