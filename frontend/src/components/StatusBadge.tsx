import type { OrderStatus } from '../types';

const statusColors: Record<OrderStatus, { bg: string; fg: string; border: string }> = {
  PLACED: { bg: '#e3f2fd', fg: '#1565c0', border: '#bbdefb' },
  PACKED: { bg: '#fff3e0', fg: '#ef6c00', border: '#ffe0b2' },
  SHIPPED: { bg: '#e8f5e9', fg: '#2e7d32', border: '#c8e6c9' },
  CANCELLED: { bg: '#ffebee', fg: '#c62828', border: '#ffcdd2' },
};

export default function StatusBadge({ status }: { status: OrderStatus }) {
  const colors = statusColors[status];
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '3px 12px',
        borderRadius: '999px',
        fontSize: '0.78rem',
        fontWeight: 600,
        letterSpacing: '0.04em',
        backgroundColor: colors.bg,
        color: colors.fg,
        border: `1px solid ${colors.border}`,
      }}
    >
      {status}
    </span>
  );
}
