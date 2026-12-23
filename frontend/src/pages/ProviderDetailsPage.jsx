import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Building2,
  Calendar,
  Clock,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  Star,
} from 'lucide-react';
import api, { formatCurrency, formatDate, formatTime, getErrorMessage, getInitials } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import StatusBadge from '../components/StatusBadge';
import { usePageTitle } from '../hooks/usePageHelpers';

export default function ProviderDetailsPage() {
  const { id } = useParams();
  const [provider, setProvider] = useState(null);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  usePageTitle(provider ? provider.fullName : 'Provider Profile');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get(`/providers/${id}`),
      api.get(`/providers/${id}/availability`),
    ])
      .then(([provRes, slotRes]) => {
        setProvider(provRes.data);
        setSlots(slotRes.data || []);
      })
      .catch((err) => setError(getErrorMessage(err, 'Provider could not be found.')))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner text="Loading provider profile..." />;

  if (error || !provider) {
    return (
      <div className="container page-section">
        <ErrorMessage message={error || 'Provider not found.'} />
        <Link to="/providers" className="btn btn-secondary">
          <ArrowLeft size={16} /> Back to Providers
        </Link>
      </div>
    );
  }

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <Link to="/providers" style={{ color: 'rgba(255,255,255,0.85)', display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 18, fontSize: '0.9rem' }}>
            <ArrowLeft size={16} /> Back to Providers
          </Link>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
              <div className="provider-avatar provider-avatar-lg" style={{ border: '3px solid rgba(255,255,255,0.35)' }}>
                {getInitials(provider.fullName)}
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <h1 style={{ marginBottom: 0 }}>{provider.fullName}</h1>
                  <StatusBadge status={provider.status} />
                </div>
                <p style={{ marginTop: 6, fontSize: '1.08rem' }}>{provider.specialization}</p>
              </div>
            </div>
            <Link to={`/book/${provider.id}`} className="btn btn-white btn-lg">
              <Calendar size={18} /> Book Appointment
            </Link>
          </div>
        </div>
      </section>

      <section className="page-section">
        <div className="container grid-2" style={{ alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div className="card">
              <h3>About {provider.fullName}</h3>
              <p>{provider.bio || 'Dedicated specialist providing personalized consultations.'}</p>

              <div className="grid-2" style={{ gap: 12, marginTop: 16 }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: '0.92rem' }}>
                  <Star size={18} fill="#f59e0b" color="#f59e0b" />
                  <span><strong>{Number(provider.rating || 4.5).toFixed(1)}</strong> Rating</span>
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: '0.92rem' }}>
                  <Award size={18} color="var(--primary)" />
                  <span><strong>{provider.experienceYears} years</strong> experience</span>
                </div>
                {provider.qualification && (
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: '0.92rem' }}>
                    <GraduationCap size={18} color="var(--primary)" />
                    <span>{provider.qualification}</span>
                  </div>
                )}
                {provider.clinicName && (
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: '0.92rem' }}>
                    <Building2 size={18} color="var(--primary)" />
                    <span>{provider.clinicName}</span>
                  </div>
                )}
                {(provider.address || provider.city) && (
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: '0.92rem' }}>
                    <MapPin size={18} color="var(--primary)" />
                    <span>{[provider.address, provider.city].filter(Boolean).join(', ')}</span>
                  </div>
                )}
                {provider.phone && (
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: '0.92rem' }}>
                    <Phone size={18} color="var(--primary)" />
                    <span>{provider.phone}</span>
                  </div>
                )}
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: '0.92rem' }}>
                  <Mail size={18} color="var(--primary)" />
                  <span>{provider.email}</span>
                </div>
              </div>
            </div>

            <div className="card">
              <h3>Offered Services</h3>
              {!provider.services?.length ? (
                <p style={{ marginBottom: 0 }}>No services linked yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 12 }}>
                  {provider.services.map((svc) => (
                    <div
                      key={svc.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: 14,
                        border: '1px solid var(--border)',
                        borderRadius: 10,
                        gap: 12,
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700 }}>{svc.name}</div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                          {svc.category} • {svc.durationMinutes} mins
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <strong style={{ color: 'var(--primary-darker)' }}>
                          {formatCurrency(svc.basePrice)}
                        </strong>
                        <Link
                          to={`/book/${provider.id}?serviceId=${svc.id}`}
                          className="btn btn-primary btn-sm"
                        >
                          Select
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ marginBottom: 0 }}>Upcoming Open Slots</h3>
              <span className="chip">{slots.length} open</span>
            </div>

            {slots.length === 0 ? (
              <div className="alert alert-info" style={{ marginBottom: 0 }}>
                No upcoming slots are currently published. Please check back later.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 460, overflowY: 'auto' }}>
                {slots.slice(0, 16).map((slot) => (
                  <div
                    key={slot.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '11px 14px',
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{formatDate(slot.availableDate)}</div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        <Clock size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
                        {formatTime(slot.startTime)} – {formatTime(slot.endTime)}
                      </div>
                    </div>
                    <Link
                      to={`/book/${provider.id}?date=${slot.availableDate}&slotId=${slot.id}`}
                      className="btn btn-secondary btn-sm"
                    >
                      Book Slot
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
