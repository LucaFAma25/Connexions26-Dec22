import { useRef } from 'react';

interface SharedMagneticProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
  ariaLabel?: string;
}

interface MagneticButtonProps extends SharedMagneticProps {
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
}

interface MagneticLinkProps extends SharedMagneticProps {
  href: string;
  target?: string;
  rel?: string;
}

function useMagneticHandlers<T extends HTMLElement>(strength = 0.24) {
  const ref = useRef<T>(null);

  const onPointerMove = (e: React.PointerEvent<T>) => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (e.pointerType === 'touch') return;

    const rect = el.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const relY = (e.clientY - rect.top) / Math.max(rect.height, 1);
    const dx = (relX - 0.5) * rect.width * strength;
    const dy = (relY - 0.5) * rect.height * strength;

    el.style.setProperty('--mx', `${(relX * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(relY * 100).toFixed(1)}%`);
    el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  };

  const onPointerLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = 'translate3d(0, 0, 0)';
  };

  return { ref, onPointerMove, onPointerLeave };
}

/**
 * Spring-damped magnetic button with cursor-tracking metallic reflection sheen
 * and animated directional border trace.
 */
export function MagneticButton({
  children,
  className = '',
  strength = 0.22,
  onClick,
  type = 'button',
  disabled = false,
  ariaLabel,
}: MagneticButtonProps) {
  const { ref, onPointerMove, onPointerLeave } = useMagneticHandlers<HTMLButtonElement>(
    disabled ? 0 : strength,
  );

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={onClick}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className={`magnetic-cta relative overflow-hidden transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${className}`}
    >
      <span aria-hidden="true" className="magnetic-sheen pointer-events-none absolute inset-0" />
      <span aria-hidden="true" className="magnetic-trace pointer-events-none absolute inset-0" />
      <span className="relative z-10 inline-flex items-center gap-2.5">{children}</span>
    </button>
  );
}

/**
 * Spring-damped magnetic external link (used for active Google Form REGISTER NOW CTA).
 */
export function MagneticLink({
  children,
  className = '',
  strength = 0.22,
  href,
  target,
  rel,
  ariaLabel,
}: MagneticLinkProps) {
  const { ref, onPointerMove, onPointerLeave } = useMagneticHandlers<HTMLAnchorElement>(strength);

  return (
    <a
      ref={ref}
      href={href}
      target={target}
      rel={rel}
      aria-label={ariaLabel}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className={`magnetic-cta relative overflow-hidden transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${className}`}
    >
      <span aria-hidden="true" className="magnetic-sheen pointer-events-none absolute inset-0" />
      <span aria-hidden="true" className="magnetic-trace pointer-events-none absolute inset-0" />
      <span className="relative z-10 inline-flex items-center gap-2.5">{children}</span>
    </a>
  );
}
