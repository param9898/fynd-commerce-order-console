export default function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      style={{
        padding: '10px 14px',
        marginBottom: '1rem',
        borderRadius: '6px',
        backgroundColor: '#ffebee',
        color: '#c62828',
        border: '1px solid #ffcdd2',
      }}
    >
      {message}
    </div>
  );
}
