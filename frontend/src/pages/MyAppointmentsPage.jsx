import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import AppointmentTable from '../components/AppointmentTable';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { usePageTitle } from '../hooks/usePageHelpers';

export default function MyAppointmentsPage() {
  usePageTitle('My Appointments');
  const [appointments, setAppointments] = useState([]);
  const [tab, setTab] = useState('upcoming');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/appointments/my');
      setAppointments(data || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const filtered = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    return appointments.filter((apt) => {
      const isUpcoming =
        (apt.status === 'PENDING' || apt.status === 'CONFIRMED') && apt.appointmentDate >= todayIso;
      if (tab === 'upcoming' && !isUpcoming) return false;
      if (tab === 'history' && isUpcoming) return false;
      if (statusFilter && apt.status !== statusFilter) return false;
      return true;
    });
  }, [appointments, tab, statusFilter]);

  const handleConfirmCancel = async (reason) => {
    if (!cancelTarget) return;
    setActionLoadingId(cancelTarget.id);
    setError('');
    setMessage('');
    try {
      await api.put(`/appointments/${cancelTarget.id}/status`, {
        status: 'CANCELLED',
        reason: reason || 'Cancelled by customer',
      });
      setMessage(`Booking ${cancelTarget.bookingReference} cancelled and its slot has been released.`);
      setCancelTarget(null);
      await loadAppointments();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <>
      <section className="page-hero">
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1>My Appointments</h1>
            <p>View your upcoming reservations, check statuses, or cancel an eligible appointment.</p>
          </div>
          <Link to="/book" className="btn btn-white">
            <CalendarPlus size={18} /> New Booking
          </Link>
        </div>
      </section>

      <section className="page-section">
        <div className="container">
          <ErrorMessage message={error} onDismiss={() => setError('')} />
          <ErrorMessage message={message} type="success" onDismiss={() => setMessage('')} />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
            <div className="tabs" style={{ marginBottom: 0 }}>
              <button type="button" className={`tab-btn ${tab === 'upcoming' ? 'active' : ''}`} onClick={() => setTab('upcoming')}>
                Upcoming
              </button>
              <button type="button" className={`tab-btn ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>
                History
              </button>
              <button type="button" className={`tab-btn ${tab === 'all' ? 'active' : ''}`} onClick={() => setTab('all')}>
                All ({appointments.length})
              </button>
            </div>

            <select
              className="form-control"
              style={{ width: 200 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          {loading ? (
            <LoadingSpinner text="Loading your appointments..." />
          ) : (
            <AppointmentTable
              appointments={filtered}
              mode="customer"
              onAction={(apt) => setCancelTarget(apt)}
              actionLoadingId={actionLoadingId}
            />
          )}
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Appointment"
        message={`Are you sure you want to cancel booking ${cancelTarget?.bookingReference || ''}? Its slot will immediately become available again.`}
        confirmLabel="Cancel Appointment"
        requireReason
        reasonLabel="Cancellation reason (optional)"
        loading={Boolean(actionLoadingId)}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </>
  );
}
