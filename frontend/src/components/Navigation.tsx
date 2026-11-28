import { NavLink } from 'react-router-dom';

export default function Navigation() {
  const linkStyle = ({ isActive }: { isActive: boolean }) => ({
    padding: '8px 14px',
    marginRight: '8px',
    textDecoration: 'none',
    color: isActive ? '#1565c0' : '#555',
    fontWeight: isActive ? 600 : 400,
    borderBottom: isActive ? '2px solid #1565c0' : '2px solid transparent',
  });

  return (
    <nav style={{ borderBottom: '1px solid #e0e0e0', marginBottom: '1.5rem' }}>
      <NavLink to="/" style={linkStyle} end>
        Catalogue
      </NavLink>
      <NavLink to="/orders" style={linkStyle}>
        Orders
      </NavLink>
    </nav>
  );
}
