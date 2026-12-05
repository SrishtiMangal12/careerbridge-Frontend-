import { LoaderCircle, AlertCircle, CheckCircle2 } from 'lucide-react';

export function Loading({ label = 'Loading workspace' }) {
  return <div className="loading-state"><LoaderCircle className="spin" size={22} />{label}</div>;
}

export function ErrorNotice({ error, onRetry }) {
  if (!error) return null;
  return <div className="notice notice-error"><AlertCircle size={18} /><span>{error.message || error}</span>{onRetry && <button className="text-button" onClick={onRetry}>Retry</button>}</div>;
}

export function SuccessNotice({ children }) {
  return <div className="notice notice-success"><CheckCircle2 size={18} /><span>{children}</span></div>;
}

export function PageHeading({ eyebrow, title, description, actions }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{description && <p>{description}</p>}</div>{actions && <div className="heading-actions">{actions}</div>}</div>;
}

export function EmptyState({ title, message }) {
  return <div className="empty-state"><span className="empty-rule" /><h3>{title}</h3><p>{message}</p></div>;
}

export function StatTile({ label, value, note, tone = 'green' }) {
  return <div className={`stat-tile tone-${tone}`}><span>{label}</span><strong>{value ?? '—'}</strong>{note && <small>{note}</small>}</div>;
}

export function Field({ label, children, className = '' }) {
  return <label className={`field ${className}`}><span>{label}</span>{children}</label>;
}