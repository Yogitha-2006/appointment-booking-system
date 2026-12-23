import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  User,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import DashboardCard from '../components/DashboardCard';
import AppointmentTable from '../components/AppointmentTable';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { usePageTitle } from '../hooks/usePageHelpers';

const NAV_ITEMS = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'appointments', label: 'My Appointments', icon: Calendar },
];

export default function CustomerDashboardPage() {
  usePageTitle('Customer Dashboard');
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, aptRes] = await Promise.all([
        api.get('/customers/dashboard'),
        api.get('/appointments/my'),
      ]);
      setStats(statsRes.data);
      setAppointments(aptRes.data || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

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
      setMessage(`Appointment ${cancelTarget.bookingReference} cancelled and time slot released.`);
      setCancelTarget(null);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar title="Customer Panel" items={NAV_ITEMS} activeKey={activeTab} onSelect={setActiveTab} />

      <div className="dashboard-main">
        <div className="dashboard-header">
          <div>
            <h1>Welcome, {user?.fullName?.split(' ')[0]}</h1>
            <p style={{ marginBottom: 0 }}>Track your upcoming consultations and manage bookings.</p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/profile" className="btn btn-secondary">
              <User size={16} /> Edit Profile
            </Link>
            <Link to="/book" className="btn btn-primary">
              <CalendarPlus size={16} /> Book Appointment
            </Link>
          </div>
        </div>

        <ErrorMessage message={error} onDismiss={() => setError('')} />
        <ErrorMessage message={message} type="success" onDismiss={() => setMessage('')} />

        {loading ? (
          <LoadingSpinner text="Loading your dashboard..." />
        ) : (
          <>
            <div className="grid-4" style={{ marginBottom: 26 }}>
              <DashboardCard
                label="Total Bookings"
                value={stats?.totalAppointments ?? 0}
                icon={Calendar}
                color="blue"
              />
              <DashboardCard
                label="Upcoming"
                value={stats?.upcomingAppointments ?? 0}
                icon={Clock}
                color="sky"
              />
              <DashboardCard
                label="Confirmed"
                value={stats?.confirmedAppointments ?? 0}
                icon={CalendarCheck}
                color="amber"
              />
              <DashboardCard
                label="Completed"
                value={stats?.completedAppointments ?? 0}
                icon={CheckCircle2}
                color="green"
              />
            </div>

            {activeTab === 'overview' && (
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <h3 style={{ marginBottom: 0 }}>Recent Appointments</h3>
                  <Link to="/my-appointments" className="btn btn-secondary btn-sm">
                    View Full History
                  </Link>
                </div>
                <AppointmentTable
                  appointments={appointments.slice(0, 5)}
                  mode="customer"
                  onAction={(apt) => setCancelTarget(apt)}
                  actionLoadingId={actionLoadingId}
                />
              </div>
            )}

            {activeTab === 'appointments' && (
              <AppointmentTable
                appointments={appointments}
                mode="customer"
                onAction={(apt) => setCancelTarget(apt)}
                actionLoadingId={actionLoadingId}
              />
            )}
          </>
        )}

        <ConfirmDialog
          open={Boolean(cancelTarget)}
          title="Cancel Appointment"
          message={`Cancel booking ${cancelTarget?.bookingReference || ''} with ${cancelTarget?.providerName || ''}? The time slot will be released for others.`}
          confirmLabel="Yes, Cancel"
          requireReason
          reasonLabel="Cancellation reason (optional)"
          loading={Boolean(actionLoadingId)}
          onConfirm={handleConfirmCancel}
          onCancel={() => setCancelTarget(null)}
        />
      </div>
    </div>
  );
}
