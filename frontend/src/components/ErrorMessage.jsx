import { AlertCircle } from 'lucide-react';

export default function ErrorMessage({ message, type = 'error', onDismiss }) {
  if (!message) return null;
  return (
    <div className={`alert alert-${type}`} role="alert">
      <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
      <div style={{ flex: 1 }}>{message}</div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          style={{
            background: 'none',
            border: 'none',
            color: 'inherit',
            fontWeight: 700,
            cursor: 'pointer',
            padding: 0,
          }}
        >
          ×
        </button>
      )}
    </div>
  );
}
