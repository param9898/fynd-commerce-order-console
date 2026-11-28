import { NavLink } from 'react-router-dom';

export default function Navigation() {
  const linkStyle = ({ isActive }: { isActive: boolean }) => ({
    padding: '10px 18px',
    marginRight: '4px',
    textDecoration: 'none',
    color: isActive ? 'var(--color-primary)' : 'var(--color-text-muted)',
    fontWeight: isActive ? 600 : 500,
    fontSize: '0.95rem',
    borderBottom: isActive ? '2px solid var(--color-primary)' : '2px solid transparent',
    transition: 'color 120ms ease, border-color 120ms ease',
  });

  return (
    <nav
      style={{
        borderBottom: '1px solid var(--color-border)',
        marginBottom: '1.75rem',
        marginTop: '0.5rem',
      }}
    >
      <NavLink to="/" style={linkStyle} end>
        Catalogue
      </NavLink>
      <NavLink to="/orders" style={linkStyle}>
        Orders
      </NavLink>
    </nav>
  );
}
