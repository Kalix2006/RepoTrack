import { STATUS_META } from '../lib/constants';
import { cn } from '../lib/utils';
import type { DisplayStatus } from '../types';

interface StatusStampProps {
  status: DisplayStatus;
  className?: string;
}

export function StatusStamp({ status, className }: StatusStampProps) {
  const meta = STATUS_META[status];
  return (
    <div
      className={cn('status-stamp', `status-stamp--${meta.tone}`, className)}
      role="img"
      aria-label={`Submission status: ${meta.label}`}
    >
      <span className="status-stamp__label">{meta.stamp}</span>
      <span className="status-stamp__sub">RepoTrack · Registry</span>
    </div>
  );
}
