import { Link } from 'react-router-dom';
import { Award, MapPin, Star } from 'lucide-react';
import { formatCurrency, getInitials } from '../services/api';

export default function ProviderCard({ provider }) {
  return (
    <div className="card card-hover provider-card">
      <div className="provider-card-body">
        <div className="provider-header">
          <div className="provider-avatar">{getInitials(provider.fullName)}</div>
          <div style={{ minWidth: 0 }}>
            <h3 style={{ fontSize: '1.08rem', marginBottom: 2 }}>{provider.fullName}</h3>
            <div style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '0.86rem' }}>
              {provider.specialization}
            </div>
          </div>
        </div>

        <div className="card-meta" style={{ marginTop: 8 }}>
          <span>
            <Star size={14} fill="#f59e0b" color="#f59e0b" /> {Number(provider.rating || 4.5).toFixed(1)}
          </span>
          <span>
            <Award size={14} /> {provider.experienceYears} yrs exp
          </span>
          {provider.city && (
            <span>
              <MapPin size={14} /> {provider.city}
            </span>
          )}
        </div>

        <p style={{ fontSize: '0.88rem', marginBottom: 10 }}>
          {provider.bio
            ? provider.bio.length > 110
              ? `${provider.bio.slice(0, 110)}...`
              : provider.bio
            : `Experienced specialist at ${provider.clinicName || 'BookEase Partner Clinic'}.`}
        </p>

        {provider.services?.length > 0 && (
          <div className="chip-list">
            {provider.services.slice(0, 3).map((s) => (
              <span key={s.id} className="chip chip-gray">{s.name}</span>
            ))}
          </div>
        )}
      </div>

      <div className="card-footer">
        <div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Consultation Fee</div>
          <div className="price-tag">{formatCurrency(provider.consultationFee)}</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to={`/providers/${provider.id}`} className="btn btn-secondary btn-sm">
            Profile
          </Link>
          <Link to={`/book/${provider.id}`} className="btn btn-primary btn-sm">
            Book
          </Link>
        </div>
      </div>
    </div>
  );
}
