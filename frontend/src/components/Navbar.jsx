import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getDashboardPath = () => {
    if (!user) return '/';
    switch (user.role) {
      case 'FARMER': return '/farmer';
      case 'BIDDER': return '/bidder';
      case 'ADMIN': return '/admin';
      default: return '/';
    }
  };

  return (
    <nav className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="navbar-brand">
          <span className="brand-icon">🌾</span>
          <span className="brand-name">FarmBid</span>
        </Link>

        <div className="navbar-links">
          <Link to="/marketplace" className="nav-link">Marketplace</Link>
          {isAuthenticated && (
            <Link to={getDashboardPath()} className="nav-link">Dashboard</Link>
          )}
        </div>

        <div className="navbar-actions">
          {isAuthenticated ? (
            <>
              <div className="user-chip">
                <span className={`badge badge-${user.role.toLowerCase()}`}>{user.role}</span>
                <span className="user-name">{user.name}</span>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">Sign In</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Get Started</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
