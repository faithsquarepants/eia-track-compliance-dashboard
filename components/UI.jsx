import { createElement as h } from 'react';

export function Spinner({ size = 20, color = '#1a5c2e' }) {
  return (
    <div style={{ width: size, height: size, border: `2.5px solid ${color}`, borderTopColor: 'transparent', borderRadius: '50%', display: 'inline-block' }} className="animate-spin" />
  );
}

export function Badge({ children, variant = 'default' }) {
  const variants = {
    default: { background: '#f3f4f6', color: '#374151' },
    success: { background: '#d1fae5', color: '#065f46' },
    danger:  { background: '#fee2e2', color: '#991b1b' },
    warning: { background: '#fef3c7', color: '#92400e' },
    info:    { background: '#dbeafe', color: '#1e40af' },
    blank:   { background: '#ffedd5', color: '#c2410c' },
  };
  return (
    <span style={{ ...(variants[variant] || variants.default), display: 'inline-flex', alignItems: 'center', padding: '1px 8px', borderRadius: 9999, fontSize: 11, fontWeight: 500, whiteSpace: 'nowrap' }}>
      {children}
    </span>
  );
}

export function Alert({ type = 'info', title, children, className = '', style: extStyle = {} }) {
  const cfg = {
    info:    { bg: '#eff6ff', border: '#bfdbfe', color: '#1e40af' },
    success: { bg: '#f0fdf4', border: '#bbf7d0', color: '#166534' },
    warning: { bg: '#fffbeb', border: '#fde68a', color: '#92400e' },
    error:   { bg: '#fef2f2', border: '#fecaca', color: '#991b1b' },
  };
  const s = cfg[type] || cfg.info;
  return (
    <div style={{ background: s.bg, border: `1px solid ${s.border}`, borderRadius: 8, padding: '12px 16px', color: s.color, fontSize: 13, lineHeight: 1.5, ...extStyle }} className={className}>
      {title && <div style={{ fontWeight: 700, marginBottom: 4 }}>{title}</div>}
      {children}
    </div>
  );
}

export function Card({ children, title, subtitle, action, className = '', style: extStyle = {} }) {
  return (
    <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #f3f4f6', boxShadow: '0 1px 3px rgba(0,0,0,0.06)', ...extStyle }} className={className}>
      {(title || action) && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid #f3f4f6' }}>
          <div>
            {title    && <div style={{ fontWeight: 600, fontSize: 14, color: '#111827' }}>{title}</div>}
            {subtitle && <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>{subtitle}</div>}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      <div style={{ padding: 20 }}>{children}</div>
    </div>
  );
}

export function Button({ children, onClick, variant = 'primary', size = 'md', disabled = false, loading = false, icon, type = 'button', className = '', style: extStyle = {} }) {
  const variants = {
    primary:   { background: disabled || loading ? '#6b9e7f' : '#1a5c2e', color: '#fff',     border: 'none' },
    secondary: { background: '#fff',         color: '#1a5c2e', border: '1px solid #1a5c2e' },
    danger:    { background: '#dc2626',       color: '#fff',     border: 'none' },
    ghost:     { background: 'transparent',   color: '#6b7280', border: 'none' },
    outline:   { background: '#fff',         color: '#374151', border: '1px solid #d1d5db' },
  };
  const sizes = {
    sm: { padding: '5px 12px',  fontSize: 12 },
    md: { padding: '8px 16px',  fontSize: 13 },
    lg: { padding: '12px 24px', fontSize: 15 },
  };
  const s = { ...variants[variant], ...sizes[size], borderRadius: 8, fontWeight: 600, cursor: disabled || loading ? 'not-allowed' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6, transition: 'opacity 0.15s', opacity: disabled || loading ? 0.65 : 1, fontFamily: 'inherit', ...extStyle };
  return (
    <button onClick={onClick} disabled={disabled || loading} type={type} style={s} className={className}>
      {loading ? <Spinner size={14} color={variant === 'primary' ? '#fff' : '#1a5c2e'} /> : icon}
      {children}
    </button>
  );
}

export function Input({ label, error, helpText, className = '', style: extStyle = {}, ...props }) {
  const baseStyle = { width: '100%', border: `1px solid ${error ? '#f87171' : '#d1d5db'}`, borderRadius: 8, padding: '8px 12px', fontSize: 13, outline: 'none', fontFamily: 'inherit', background: error ? '#fef2f2' : '#fff', boxSizing: 'border-box', ...extStyle };
  return (
    <div className={className}>
      {label && <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 4 }}>{label}</label>}
      <input style={baseStyle} {...props} />
      {error    && <div style={{ fontSize: 11, color: '#dc2626', marginTop: 3 }}>{error}</div>}
      {helpText && !error && <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 3 }}>{helpText}</div>}
    </div>
  );
}

export function Select({ label, error, children, className = '', ...props }) {
  const baseStyle = { width: '100%', border: `1px solid ${error ? '#f87171' : '#d1d5db'}`, borderRadius: 8, padding: '8px 12px', fontSize: 13, outline: 'none', fontFamily: 'inherit', background: '#fff', boxSizing: 'border-box', cursor: 'pointer' };
  return (
    <div className={className}>
      {label && <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 4 }}>{label}</label>}
      <select style={baseStyle} {...props}>{children}</select>
      {error && <div style={{ fontSize: 11, color: '#dc2626', marginTop: 3 }}>{error}</div>}
    </div>
  );
}

export function ProgressBar({ value, max = 100, color = 'green', showLabel = true, size = 'md' }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  const colors  = { green: '#22c55e', red: '#ef4444', yellow: '#f59e0b', blue: '#3b82f6', orange: '#f97316' };
  const heights = { sm: 6, md: 10, lg: 16 };
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ flex: 1, background: '#e5e7eb', borderRadius: 9999, height: heights[size], overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: colors[color] || colors.green, borderRadius: 9999, transition: 'width 0.5s ease' }} />
      </div>
      {showLabel && <span style={{ fontSize: 12, fontWeight: 700, color: '#374151', width: 36, textAlign: 'right' }}>{pct}%</span>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, width = 540 }) {
  if (!open) return null;
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }} onClick={onClose} />
      <div style={{ position: 'relative', background: '#fff', borderRadius: 16, boxShadow: '0 25px 60px rgba(0,0,0,0.25)', width: '100%', maxWidth: width, maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid #f3f4f6' }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: '#111827' }}>{title}</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: '#9ca3af', padding: '0 4px', lineHeight: 1 }}>×</button>
        </div>
        <div style={{ overflow: 'auto', padding: 20 }}>{children}</div>
      </div>
    </div>
  );
}

export function StatCard({ label, value, sub, color = 'green' }) {
  const colors = {
    green:  { bg: '#f0fdf4', border: '#bbf7d0', val: '#166534' },
    blue:   { bg: '#eff6ff', border: '#bfdbfe', val: '#1e40af' },
    red:    { bg: '#fef2f2', border: '#fecaca', val: '#991b1b' },
    yellow: { bg: '#fffbeb', border: '#fde68a', val: '#92400e' },
    purple: { bg: '#faf5ff', border: '#e9d5ff', val: '#6b21a8' },
  };
  const c = colors[color] || colors.green;
  return (
    <div style={{ background: c.bg, border: `1px solid ${c.border}`, borderRadius: 12, padding: '16px 20px' }}>
      <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#6b7280', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 800, color: c.val }}>{value ?? '—'}</div>
      {sub && <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '64px 24px', textAlign: 'center' }}>
      {icon        && <div style={{ fontSize: 56, color: '#d1d5db', marginBottom: 16 }}>{icon}</div>}
      <div style={{ fontWeight: 700, fontSize: 16, color: '#374151' }}>{title}</div>
      {description && <div style={{ fontSize: 13, color: '#9ca3af', marginTop: 6, maxWidth: 380 }}>{description}</div>}
      {action      && <div style={{ marginTop: 20 }}>{action}</div>}
    </div>
  );
}