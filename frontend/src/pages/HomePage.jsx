import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import api from '../services/api';
import ServiceCard from '../components/ServiceCard';
import ProviderCard from '../components/ProviderCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { usePageTitle } from '../hooks/usePageHelpers';

export default function HomePage() {
  usePageTitle('Home');
  const [services, setServices] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/services'), api.get('/providers')])
      .then(([svcRes, provRes]) => {
        setServices(svcRes.data || []);
        setProviders(provRes.data || []);
      })
      .catch(() => {
        setServices([]);
        setProviders([]);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <div className="hero-badge">
              <Sparkles size={15} /> Smart Real-Time Appointment Scheduling
            </div>
            <h1>Book Trusted Services Without the Wait</h1>
            <p>
              Discover verified doctors, mentors, legal advisors, and specialists. View live time
              slots, book instantaneously, and manage all your appointments in one secure place.
            </p>
            <div className="hero-cta">
              <Link to="/book" className="btn btn-white btn-lg">
                Book an Appointment <ArrowRight size={18} />
              </Link>
              <Link to="/providers" className="btn btn-ghost-white btn-lg">
                Explore Providers
              </Link>
            </div>
            <div className="hero-stats">
              <div className="hero-stat">
                <strong>{services.length || '8'}+</strong>
                <span>Active Services</span>
              </div>
              <div className="hero-stat">
                <strong>{providers.length || '4'}+</strong>
                <span>Verified Providers</span>
              </div>
              <div className="hero-stat">
                <strong>100%</strong>
                <span>Double-Booking Safe</span>
              </div>
            </div>
          </div>

          <div className="hero-card">
            <h3 style={{ fontSize: '1.15rem', marginBottom: 4 }}>How BookEase Works</h3>
            <p style={{ fontSize: '0.88rem', marginBottom: 8 }}>
              Four simple steps backed by real MySQL persistence.
            </p>
            <div className="hero-card-item">
              <div className="hero-card-icon"><Users size={20} /></div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>1. Choose Service & Provider</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Search & filter by specialization, city, or fee.
                </div>
              </div>
            </div>
            <div className="hero-card-item">
              <div className="hero-card-icon"><Clock size={20} /></div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>2. Pick an Available Slot</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Interactive calendar shows live open slots only.
                </div>
              </div>
            </div>
            <div className="hero-card-item">
              <div className="hero-card-icon"><CheckCircle2 size={20} /></div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>3. Instant Confirmation</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Slot locks atomically and generates your booking ID.
                </div>
              </div>
            </div>
            <div className="hero-card-item">
              <div className="hero-card-icon"><ShieldCheck size={20} /></div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>4. Secure Dashboard Control</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Track status, approve, complete, or cancel anytime.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="page-section">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">Popular Services</span>
            <h2>Services Tailored to Every Need</h2>
            <p>Browse our active service catalog loaded live from the Spring Boot REST API.</p>
          </div>

          {loading ? (
            <LoadingSpinner text="Loading services..." />
          ) : (
            <div className="grid-3">
              {services.slice(0, 6).map((service) => (
                <ServiceCard key={service.id} service={service} />
              ))}
            </div>
          )}

          <div style={{ textAlign: 'center', marginTop: 28 }}>
            <Link to="/services" className="btn btn-secondary">
              View All Services <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="page-section" style={{ background: 'var(--surface)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
        <div className="container">
          <div className="section-header">
            <span className="section-tag">Top Professionals</span>
            <h2>Meet Our Verified Providers</h2>
            <p>Every provider listed here is verified and approved by platform administrators.</p>
          </div>

          {loading ? (
            <LoadingSpinner text="Loading providers..." />
          ) : (
            <div className="grid-2">
              {providers.slice(0, 4).map((provider) => (
                <ProviderCard key={provider.id} provider={provider} />
              ))}
            </div>
          )}

          <div style={{ textAlign: 'center', marginTop: 28 }}>
            <Link to="/providers" className="btn btn-primary">
              Browse All Providers <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="page-section">
        <div className="container">
          <div
            className="card"
            style={{
              background: 'linear-gradient(135deg, #1d4ed8 0%, #0ea5e9 100%)',
              color: '#fff',
              textAlign: 'center',
              padding: '48px 28px',
              border: 'none',
            }}
          >
            <CalendarCheck size={42} style={{ margin: '0 auto 12px' }} />
            <h2 style={{ color: '#fff', fontSize: '2rem' }}>Ready to Simplify Scheduling?</h2>
            <p style={{ color: 'rgba(255,255,255,0.9)', maxWidth: 560, margin: '0 auto 24px' }}>
              Create a free customer account to book instantly, or register as a service provider
              to publish your availability and grow your appointments.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
              <Link to="/register" className="btn btn-white btn-lg">Register as Customer</Link>
              <Link to="/register-provider" className="btn btn-ghost-white btn-lg">Join as Provider</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
