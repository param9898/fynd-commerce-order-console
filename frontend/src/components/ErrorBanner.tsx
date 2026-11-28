export default function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      style={{
        padding: '12px 16px',
        marginBottom: '1rem',
        borderRadius: 'var(--radius-sm)',
        backgroundColor: 'var(--color-danger-bg)',
        color: 'var(--color-danger)',
        border: '1px solid #ffcdd2',
        fontSize: '0.95rem',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
      }}
    >
      <span style={{ fontWeight: 600 }}>⚠</span>
      <span>{message}</span>
    </div>
  );
}
