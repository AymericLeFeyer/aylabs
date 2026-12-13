// Briques de formulaire du Studio, aux couleurs de Vibe Design (le reste vient de 'vibe-design').
import React, { useEffect } from 'react';
import { Loader2, X } from 'lucide-react';
import { cx } from 'vibe-design';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'btn btn-primary',
  secondary: 'btn',
  ghost: 'btn border-transparent bg-transparent text-muted hover:bg-panel-2',
  danger: 'btn border-bad/50 bg-bad/10 text-bad hover:border-bad hover:bg-bad/20 hover:text-bad',
};

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; loading?: boolean }
> = ({ variant = 'primary', loading, children, className, disabled, type = 'button', ...props }) => (
  <button {...props} type={type} disabled={disabled || loading} className={cx(VARIANTS[variant], 'whitespace-nowrap', className)}>
    {loading && <Loader2 size={15} className="animate-spin" />}
    {children}
  </button>
);

/** Bouton icône (actions d'une ligne de liste). */
export const IconButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'default' | 'danger' }> = ({
  tone = 'default',
  className,
  type = 'button',
  ...props
}) => (
  <button
    {...props}
    type={type}
    className={cx(
      'inline-grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted transition disabled:opacity-40',
      tone === 'danger' ? 'hover:bg-bad/10 hover:text-bad' : 'hover:bg-panel-2 hover:text-hud',
      className
    )}
  />
);

export const Field: React.FC<{
  label: string;
  hint?: React.ReactNode;
  error?: string | null;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}> = ({ label, hint, error, required, children, className }) => (
  <label className={cx('block min-w-0', className)}>
    <span className="label mb-1.5 flex items-center gap-1.5 !text-[10px]">
      {label}
      {required && <span className="text-hud">*</span>}
    </span>
    {children}
    {error ? (
      <span className="mt-1 block text-xs text-bad">{error}</span>
    ) : hint ? (
      <span className="mt-1 block text-xs text-muted">{hint}</span>
    ) : null}
  </label>
);

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input ref={ref} {...props} className={cx('w-full text-sm', className)} />
);
Input.displayName = 'Input';

export const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({ className, ...props }) => (
  <textarea {...props} className={cx('w-full resize-y text-sm leading-relaxed', className)} />
);

/** Panneau de formulaire : un titre de section (icône + petites capitales) puis le contenu. */
export const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <section className={cx('panel min-w-0', className)}>{children}</section>
);

export const SectionTitle: React.FC<{ icon?: React.ReactNode; children: React.ReactNode; right?: React.ReactNode }> = ({
  icon,
  children,
  right,
}) => (
  <header className="flex items-center gap-2 border-b border-line-soft px-4 py-3 text-hud sm:px-5">
    {icon}
    <h2 className="label min-w-0 truncate !text-[11px] !text-text/80">{children}</h2>
    {right && <div className="ml-auto flex shrink-0 items-center gap-1">{right}</div>}
  </header>
);

/** Fenêtre par-dessus la page, dans le style des fenêtres HUD. Échap ou un clic à côté la referment. */
export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  width?: string;
}> = ({ open, onClose, title, children, width = 'max-w-2xl' }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 p-3 pt-[8vh] backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div role="dialog" aria-label={title} className={cx('hud-pop relative w-full overflow-hidden !p-0', width)}>
        <span className="hud-corner right-1 top-1 border-r-[1.5px] border-t-[1.5px]" />
        <span className="hud-corner bottom-1 left-1 border-b-[1.5px] border-l-[1.5px]" />
        <header className="relative flex items-center gap-2 border-b border-hud/25 px-4 py-3">
          <h3 className="label truncate !text-[10.5px] !text-hud">// {title}</h3>
          <button type="button" onClick={onClose} className="ml-auto text-faint hover:text-text" aria-label="Fermer">
            <X size={16} />
          </button>
        </header>
        <div className="relative">{children}</div>
      </div>
    </div>
  );
};

export const Spinner: React.FC<{ label?: string }> = ({ label }) => (
  <span className="inline-flex items-center gap-2 text-sm text-muted">
    <Loader2 size={15} className="animate-spin text-hud" />
    {label}
  </span>
);

/** Message dans une page : erreur (rouge), réussite (vert) ou avertissement (jaune). */
export const Banner: React.FC<{
  tone: 'bad' | 'good' | 'warn';
  icon?: React.ReactNode;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}> = ({ tone, icon, children, action, className }) => (
  <div
    role={tone === 'bad' ? 'alert' : 'status'}
    className={cx(
      'flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm',
      tone === 'bad' && 'border-bad/40 bg-bad/10',
      tone === 'good' && 'border-good/40 bg-good/10',
      tone === 'warn' && 'border-warn/40 bg-warn/10',
      className
    )}
  >
    {icon && <span className={cx('mt-0.5 shrink-0', tone === 'bad' ? 'text-bad' : tone === 'good' ? 'text-good' : 'text-warn')}>{icon}</span>}
    <div className="min-w-0 flex-1 text-text/90">{children}</div>
    {action}
  </div>
);

/** Pastille (tag, plateforme, état d'une fiche) dans une couleur donnée. */
export const Chip: React.FC<{ color?: string; children: React.ReactNode; title?: string; className?: string }> = ({
  color = 'var(--muted)',
  children,
  title,
  className,
}) => (
  <span
    title={title}
    className={cx('chip whitespace-nowrap', className)}
    style={{ color, borderColor: `color-mix(in srgb, ${color} 40%, transparent)`, background: `color-mix(in srgb, ${color} 9%, transparent)` }}
  >
    {children}
  </span>
);
