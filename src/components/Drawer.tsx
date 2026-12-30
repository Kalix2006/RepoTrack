import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../lib/utils';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  subtitle?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Drawer({ open, onClose, title, eyebrow, subtitle, children, className }: DrawerProps) {
  const titleId = useId();
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const frame = window.requestAnimationFrame(() => {
      panelRef.current?.focus();
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const overlays = Array.from(document.querySelectorAll('[data-rt-overlay]'));
      if (overlays[overlays.length - 1] === overlayRef.current) {
        event.stopPropagation();
        onCloseRef.current();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      ref={overlayRef}
      className="rt-overlay rt-overlay--drawer"
      data-rt-overlay
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside
        ref={panelRef}
        className={cn('rt-drawer', className)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <header className="rt-drawer__head">
          <div className="rt-drawer__heading">
            {eyebrow ? <div className="rt-eyebrow">{eyebrow}</div> : null}
            <h2 id={titleId} className="rt-drawer__title">
              {title}
            </h2>
            {subtitle ? <div className="rt-drawer__sub">{subtitle}</div> : null}
          </div>
          <button type="button" className="rt-icon-btn" onClick={onClose} aria-label="Close panel">
            <X size={19} />
          </button>
        </header>
        <div className="rt-drawer__body">{children}</div>
      </aside>
    </div>,
    document.body,
  );
}
