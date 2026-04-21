import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Home.css';

export default function Home() {
  const { isAuthenticated, user } = useAuth();

  const getDashboardLink = () => {
    if (!user) return '/register';
    switch (user.role) {
      case 'FARMER': return '/farmer';
      case 'BIDDER': return '/bidder';
      case 'ADMIN': return '/admin';
      default: return '/register';
    }
  };

  return (
    <div className="home">
      {/* Hero */}
      <section className="hero">
        <div className="hero-bg">
          <div className="hero-orb orb-1" />
          <div className="hero-orb orb-2" />
          <div className="hero-orb orb-3" />
        </div>
        <div className="container hero-content">
          <div className="hero-badge">
            <span className="live-dot" />
            Real-Time Bidding Platform
          </div>
          <h1 className="hero-title">
            Connect Farmers with<br />
            <span className="gradient-text">Premium Bidders</span>
          </h1>
          <p className="hero-subtitle">
            India's most advanced crop auction marketplace. List crops,
            place live bids, and witness real-time price discovery for agricultural produce.
          </p>
          <div className="hero-cta">
            <Link to={getDashboardLink()} className="btn btn-primary btn-lg">
              {isAuthenticated ? '🚀 Go to Dashboard' : '🚀 Get Started Free'}
            </Link>
            <Link to="/marketplace" className="btn btn-ghost btn-lg">
              🌾 Browse Marketplace
            </Link>
          </div>
          <div className="hero-stats">
            <div className="hero-stat">
              <span className="hero-stat-value">500+</span>
              <span className="hero-stat-label">Active Farmers</span>
            </div>
            <div className="hero-stat-divider" />
            <div className="hero-stat">
              <span className="hero-stat-value">2000+</span>
              <span className="hero-stat-label">Crops Listed</span>
            </div>
            <div className="hero-stat-divider" />
            <div className="hero-stat">
              <span className="hero-stat-value">₹5Cr+</span>
              <span className="hero-stat-label">Total Traded</span>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="features">
        <div className="container">
          <div className="section-header" style={{ justifyContent: 'center', textAlign: 'center', flexDirection: 'column', borderBottom: 'none' }}>
            <h2 className="section-title" style={{ fontSize: 32 }}>How It Works</h2>
            <p className="section-subtitle" style={{ marginTop: 8 }}>A streamlined 3-step process for farmers and bidders</p>
          </div>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon" style={{ background: 'var(--gradient-green)' }}>🌾</div>
              <h3>Farmers List Crops</h3>
              <p>Farmers register, list their produce with quantity, price and details. Admin reviews and approves.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon" style={{ background: 'var(--gradient-primary)' }}>⚡</div>
              <h3>Live Auction Begins</h3>
              <p>Once approved, real-time bidding starts. Bidders compete live with instant WebSocket updates.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon" style={{ background: 'var(--gradient-amber)' }}>🏆</div>
              <h3>Best Price Wins</h3>
              <p>The highest bidder wins the crop. Farmers receive fair market price. Full transparency guaranteed.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Roles */}
      <section className="roles-section">
        <div className="container">
          <h2 className="section-title" style={{ textAlign: 'center', fontSize: 32, marginBottom: 40 }}>
            Choose Your Role
          </h2>
          <div className="roles-grid">
            <div className="role-card role-farmer">
              <div className="role-emoji">👨‍🌾</div>
              <h3>Farmer</h3>
              <p>List your crops, track approvals, and view sold history with full earnings transparency.</p>
              <Link to="/register" className="btn btn-green btn-sm">Join as Farmer</Link>
            </div>
            <div className="role-card role-bidder">
              <div className="role-emoji">💼</div>
              <h3>Bidder</h3>
              <p>Browse live auctions, place real-time bids, and win premium agricultural produce.</p>
              <Link to="/register" className="btn btn-primary btn-sm">Join as Bidder</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
