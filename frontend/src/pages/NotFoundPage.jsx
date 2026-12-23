import { Link } from 'react-router-dom';
import { ArrowLeft, SearchX } from 'lucide-react';
import { usePageTitle } from '../hooks/usePageHelpers';

export default function NotFoundPage() {
  usePageTitle('Page Not Found');

  return (
    <div className="auth-wrapper">
      <div className="card" style={{ textAlign: 'center', maxWidth: 480, padding: '48px 32px' }}>
        <SearchX size={56} color="var(--primary)" style={{ margin: '0 auto 14px' }} />
        <div style={{ fontSize: '3.5rem', fontWeight: 800, color: 'var(--primary)', lineHeight: 1 }}>
          404
        </div>
        <h2 style={{ marginTop: 10 }}>Page Not Found</h2>
        <p style={{ marginBottom: 24 }}>
          The page you are looking for does not exist or may have been moved.
        </p>
        <Link to="/" className="btn btn-primary">
          <ArrowLeft size={16} /> Back to Home
        </Link>
      </div>
    </div>
  );
}
