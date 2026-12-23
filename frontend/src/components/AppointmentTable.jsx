import { CalendarX } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatCurrency, formatDate, formatTime } from '../services/api';

export default function AppointmentTable({
  appointments = [],
  mode = 'customer', // 'customer' | 'provider' | 'admin'
  onAction,
  actionLoadingId,
}) {
  if (!appointments.length) {
    return (
      <div className="empty-state">
        <CalendarX size={40} />
        <h3>No appointments found</h3>
        <p style={{ marginBottom: 0 }}>Appointments matching your filter will appear here.</p>
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Reference</th>
            {mode !== 'customer' && <th>Customer</th>}
            {mode !== 'provider' && <th>Provider</th>}
            <th>Service</th>
            <th>Date & Time</th>
            <th>Fee</th>
            <th>Status</th>
            {onAction && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {appointments.map((apt) => {
            const busy = actionLoadingId === apt.id;
            return (
              <tr key={apt.id}>
                <td>
                  <div style={{ fontWeight: 700, fontSize: '0.84rem', color: 'var(--primary-darker)' }}>
                    {apt.bookingReference}
                  </div>
                  {apt.notes && (
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', maxWidth: 180 }}>
                      {apt.notes}
                    </div>
                  )}
                </td>

                {mode !== 'customer' && (
                  <td>
                    <div style={{ fontWeight: 600 }}>{apt.customerName}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {apt.customerEmail}
                    </div>
                    {apt.customerPhone && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {apt.customerPhone}
                      </div>
                    )}
                  </td>
                )}

                {mode !== 'provider' && (
                  <td>
                    <div style={{ fontWeight: 600 }}>{apt.providerName}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {apt.providerSpecialization}
                    </div>
                  </td>
                )}

                <td>
                  <div style={{ fontWeight: 600 }}>{apt.serviceName}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {apt.serviceCategory}
                  </div>
                </td>

                <td>
                  <div style={{ fontWeight: 600 }}>{formatDate(apt.appointmentDate)}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {formatTime(apt.startTime)} – {formatTime(apt.endTime)}
                  </div>
                </td>

                <td style={{ fontWeight: 700 }}>{formatCurrency(apt.totalFee)}</td>

                <td>
                  <StatusBadge status={apt.status} />
                  {apt.cancellationReason && (
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4, maxWidth: 150 }}>
                      {apt.cancellationReason}
                    </div>
                  )}
                </td>

                {onAction && (
                  <td>
                    <div className="table-actions">
                      {mode === 'customer' && (apt.status === 'PENDING' || apt.status === 'CONFIRMED') && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={busy}
                          onClick={() => onAction(apt, 'CANCELLED')}
                        >
                          Cancel
                        </button>
                      )}

                      {mode === 'provider' && apt.status === 'PENDING' && (
                        <>
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            disabled={busy}
                            onClick={() => onAction(apt, 'CONFIRMED')}
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={busy}
                            onClick={() => onAction(apt, 'REJECTED')}
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {mode === 'provider' && apt.status === 'CONFIRMED' && (
                        <>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={busy}
                            onClick={() => onAction(apt, 'COMPLETED')}
                          >
                            Complete
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            disabled={busy}
                            onClick={() => onAction(apt, 'CANCELLED')}
                          >
                            Cancel
                          </button>
                        </>
                      )}

                      {mode === 'admin' && (apt.status === 'PENDING' || apt.status === 'CONFIRMED') && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={busy}
                          onClick={() => onAction(apt, 'CANCELLED')}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
