import { cn } from '../lib/utils';

interface LogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
  className?: string;
}

export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      aria-hidden="true"
      className="brand-mark"
    >
      <rect x="1" y="1" width="11" height="11" rx="3.2" fill="#C9F26B" />
      <rect x="16" y="1" width="11" height="11" rx="3.2" fill="#FF6B3D" />
      <rect
        x="1.9"
        y="16.9"
        width="9.2"
        height="9.2"
        rx="2.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <rect x="16" y="16" width="11" height="11" rx="3.2" fill="#C9F26B" fillOpacity="0.34" />
    </svg>
  );
}

export function Logo({ variant = 'dark', compact = false, className }: LogoProps) {
  return (
    <span className={cn('brand', variant === 'light' && 'brand--light', className)}>
      <LogoMark size={compact ? 24 : 30} />
      <span className="brand__text">
        <span className="brand__word">RepoTrack</span>
        {!compact ? <span className="brand__sub">Event registry</span> : null}
      </span>
    </span>
  );
}
