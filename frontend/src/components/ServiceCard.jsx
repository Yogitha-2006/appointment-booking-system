import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Tag } from 'lucide-react';
import { formatCurrency } from '../services/api';

export default function ServiceCard({ service }) {
  return (
    <div className="card card-hover service-card">
      <div className="service-card-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <span className="chip">
            <Tag size={12} /> {service.category}
          </span>
          {!service.active && <span className="badge badge-deactivated">Inactive</span>}
        </div>
        <h3 style={{ fontSize: '1.12rem' }}>{service.name}</h3>
        <p style={{ fontSize: '0.9rem' }}>
          {service.description || 'Professional consultation tailored to your needs.'}
        </p>
        <div className="card-meta">
          <span>
            <Clock size={14} /> {service.durationMinutes} mins
          </span>
        </div>
      </div>

      <div className="card-footer">
        <div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Starting from</div>
          <div className="price-tag">{formatCurrency(service.basePrice)}</div>
        </div>
        <Link to={`/providers?serviceId=${service.id}`} className="btn btn-primary btn-sm">
          Find Provider <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}
