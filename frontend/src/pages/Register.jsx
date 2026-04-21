import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register as registerApi } from '../api/authApi';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'FARMER' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await registerApi(form);
      login(res.data);
      const role = res.data.role;
      if (role === 'FARMER') navigate('/farmer');
      else if (role === 'BIDDER') navigate('/bidder');
      else navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">🌾</div>
          <h1 className="auth-title">Create Account</h1>
          <p className="auth-subtitle">Join FarmBid and start trading today</p>
        </div>

        {error && <div className="alert alert-error">⚠️ {error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              id="register-name"
              type="text"
              name="name"
              className="form-control"
              placeholder="Your full name"
              value={form.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              id="register-email"
              type="email"
              name="email"
              className="form-control"
              placeholder="your@email.com"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              id="register-password"
              type="password"
              name="password"
              className="form-control"
              placeholder="Create a strong password"
              value={form.password}
              onChange={handleChange}
              required
              minLength={6}
            />
          </div>

          <div className="form-group">
            <label className="form-label">I am a...</label>
            <div className="role-selector">
              <label className={`role-option ${form.role === 'FARMER' ? 'role-option-active' : ''}`}>
                <input
                  type="radio"
                  name="role"
                  value="FARMER"
                  checked={form.role === 'FARMER'}
                  onChange={handleChange}
                />
                <span className="role-option-icon">👨‍🌾</span>
                <span className="role-option-label">Farmer</span>
                <span className="role-option-desc">List crops for auction</span>
              </label>
              <label className={`role-option ${form.role === 'BIDDER' ? 'role-option-active' : ''}`}>
                <input
                  type="radio"
                  name="role"
                  value="BIDDER"
                  checked={form.role === 'BIDDER'}
                  onChange={handleChange}
                />
                <span className="role-option-icon">💼</span>
                <span className="role-option-label">Bidder</span>
                <span className="role-option-desc">Bid on crop auctions</span>
              </label>
            </div>
          </div>

          <button
            id="register-submit"
            type="submit"
            className="btn btn-primary btn-full btn-lg"
            disabled={loading}
          >
            {loading ? <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Creating Account...</> : 'Create Account →'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
