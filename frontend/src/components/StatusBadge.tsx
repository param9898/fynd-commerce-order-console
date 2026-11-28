import type { OrderStatus } from '../types';

const statusColors: Record<OrderStatus, { bg: string; fg: string }> = {
  PLACED: { bg: '#e3f2fd', fg: '#1565c0' },
  PACKED: { bg: '#fff3e0', fg: '#ef6c00' },
  SHIPPED: { bg: '#e8f5e9', fg: '#2e7d32' },
  CANCELLED: { bg: '#ffebee', fg: '#c62828' },
};

export default function StatusBadge({ status }: { status: OrderStatus }) {
  const colors = statusColors[status];
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 10px',
        borderRadius: '12px',
        fontSize: '0.85rem',
        fontWeight: 600,
        backgroundColor: colors.bg,
        color: colors.fg,
      }}
    >
      {status}
    </span>
  );
}
