import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import ErrorMessage from '../components/ErrorMessage';
import { usePageTitle } from '../hooks/usePageHelpers';

export default function LoginPage() {
  usePageTitle('Login');
  const { login, getDashboardPath } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await login(email.trim(), password);
      const from = location.state?.from?.pathname;
      if (from && from !== '/login') {
        navigate(from, { replace: true });
      } else {
        navigate(getDashboardPath(data.role), { replace: true });
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h2 style={{ fontSize: '1.75rem', marginBottom: 4 }}>Welcome Back</h2>
        <p style={{ marginBottom: 22 }}>Sign in to manage your appointments on BookEase.</p>

        <ErrorMessage message={error} onDismiss={() => setError('')} />

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-control"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-control"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
            <LogIn size={18} /> {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="demo-box">
          <strong>Demo Credentials (Seeded in DB):</strong>
          <div className="demo-btn-row">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fillDemo('ananya@bookease.com', 'Customer@123')}
            >
              Customer
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fillDemo('dr.arjun@bookease.com', 'Provider@123')}
            >
              Provider
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fillDemo('admin@bookease.com', 'Admin@123')}
            >
              Admin
            </button>
          </div>
        </div>

        <p style={{ textAlign: 'center', marginTop: 20, marginBottom: 0, fontSize: '0.9rem' }}>
          New here?{' '}
          <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Create Customer Account
          </Link>{' '}
          or{' '}
          <Link to="/register-provider" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Join as Provider
          </Link>
        </p>
      </div>
    </div>
  );
}
