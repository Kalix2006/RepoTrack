import { cn, initials } from '../lib/utils';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface AvatarProps {
  name: string;
  size?: AvatarSize;
  className?: string;
  tone?: 'auto' | 'petrol' | 'lime' | 'orange';
}

const TONES = ['mint', 'sky', 'sand', 'peach', 'lilac', 'sage'] as const;

function toneFor(name: string): (typeof TONES)[number] {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return TONES[hash % TONES.length];
}

export function Avatar({ name, size = 'md', className, tone = 'auto' }: AvatarProps) {
  const toneClass = tone === 'auto' ? `avatar--${toneFor(name)}` : `avatar--${tone}`;
  return (
    <span
      className={cn('avatar', `avatar--${size}`, toneClass, className)}
      aria-hidden="true"
      title={name}
    >
      {initials(name)}
    </span>
  );
}
