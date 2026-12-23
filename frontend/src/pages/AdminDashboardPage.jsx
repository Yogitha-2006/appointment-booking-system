import { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  Calendar,
  Edit3,
  LayoutDashboard,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import api, { formatCurrency, getErrorMessage } from '../services/api';
import Sidebar from '../components/Sidebar';
import DashboardCard from '../components/DashboardCard';
import AppointmentTable from '../components/AppointmentTable';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import ConfirmDialog from '../components/ConfirmDialog';
import { usePageTitle } from '../hooks/usePageHelpers';

const NAV_ITEMS = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'users', label: 'Manage Users', icon: Users },
  { key: 'providers', label: 'Manage Providers', icon: UserCheck },
  { key: 'services', label: 'Manage Services', icon: Briefcase },
  { key: 'appointments', label: 'All Appointments', icon: Calendar },
];

const STATUS_COLORS = {
  PENDING: '#d97706',
  CONFIRMED: '#0284c7',
  COMPLETED: '#16a34a',
  CANCELLED: '#dc2626',
  REJECTED: '#be185d',
};

export default function AdminDashboardPage() {
  usePageTitle('Admin Dashboard');
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [providers, setProviders] = useState([]);
  const [services, setServices] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [deleteServiceTarget, setDeleteServiceTarget] = useState(null);
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [serviceForm, setServiceForm] = useState({
    name: '',
    category: 'Healthcare',
    description: '',
    durationMinutes: '30',
    basePrice: '500',
    active: true,
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, usersRes, provRes, svcRes, aptRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/users'),
        api.get('/admin/providers'),
        api.get('/services?includeInactive=true'),
        api.get('/admin/appointments'),
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data || []);
      setProviders(provRes.data || []);
      setServices(svcRes.data || []);
      setAppointments(aptRes.data || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleProviderStatus = async (providerId, status) => {
    setError('');
    setMessage('');
    try {
      await api.put(`/admin/providers/${providerId}/status`, { status });
      setMessage(`Provider status updated to ${status}.`);
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleUserRole = async (userId, role) => {
    setError('');
    setMessage('');
    try {
      await api.put(`/admin/users/${userId}/role`, { role });
      setMessage('User role updated successfully.');
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleUserActive = async (userId, active) => {
    setError('');
    setMessage('');
    try {
      await api.put(`/admin/users/${userId}/status`, { active });
      setMessage(`User account ${active ? 'activated' : 'deactivated'}.`);
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const payload = {
        ...serviceForm,
        durationMinutes: Number(serviceForm.durationMinutes),
        basePrice: Number(serviceForm.basePrice),
      };
      if (editingServiceId) {
        await api.put(`/services/${editingServiceId}`, payload);
        setMessage('Service updated successfully.');
      } else {
        await api.post('/services', payload);
        setMessage('New service added successfully.');
      }
      resetServiceForm();
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleEditService = (svc) => {
    setEditingServiceId(svc.id);
    setServiceForm({
      name: svc.name,
      category: svc.category,
      description: svc.description || '',
      durationMinutes: String(svc.durationMinutes),
      basePrice: String(svc.basePrice),
      active: Boolean(svc.active),
    });
  };

  const resetServiceForm = () => {
    setEditingServiceId(null);
    setServiceForm({
      name: '',
      category: 'Healthcare',
      description: '',
      durationMinutes: '30',
      basePrice: '500',
      active: true,
    });
  };

  const handleDeleteService = async () => {
    if (!deleteServiceTarget) return;
    setError('');
    setMessage('');
    try {
      await api.delete(`/services/${deleteServiceTarget.id}`);
      setMessage(`Service "${deleteServiceTarget.name}" deleted.`);
      setDeleteServiceTarget(null);
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleteServiceTarget(null);
    }
  };

  const handleCancelAppointment = async (apt) => {
    setError('');
    setMessage('');
    try {
      await api.put(`/appointments/${apt.id}/status`, {
        status: 'CANCELLED',
        reason: 'Cancelled by administrator',
      });
      setMessage(`Appointment ${apt.bookingReference} cancelled.`);
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const totalForBars = Math.max(1, stats?.totalAppointments || 1);

  return (
    <div className="dashboard-layout">
      <Sidebar title="Admin Console" items={NAV_ITEMS} activeKey={activeTab} onSelect={setActiveTab} />

      <div className="dashboard-main">
        <div className="dashboard-header">
          <div>
            <h1 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <ShieldCheck size={30} color="var(--primary)" /> Administrator Dashboard
            </h1>
            <p style={{ marginBottom: 0 }}>Platform-wide analytics, approvals, users, services, and bookings.</p>
          </div>
        </div>

        <ErrorMessage message={error} onDismiss={() => setError('')} />
        <ErrorMessage message={message} type="success" onDismiss={() => setMessage('')} />

        {loading ? (
          <LoadingSpinner text="Loading platform statistics..." />
        ) : (
          <>
            {activeTab === 'overview' && (
              <>
                <div className="grid-4" style={{ marginBottom: 24 }}>
                  <DashboardCard label="Customers" value={stats?.totalCustomers ?? 0} icon={Users} color="blue" />
                  <DashboardCard
                    label="Providers"
                    value={stats?.totalProviders ?? 0}
                    icon={UserCheck}
                    color="sky"
                    hint={`${stats?.pendingProviders ?? 0} pending approval`}
                  />
                  <DashboardCard label="Services" value={stats?.totalServices ?? 0} icon={Briefcase} color="amber" />
                  <DashboardCard label="Appointments" value={stats?.totalAppointments ?? 0} icon={Calendar} color="green" />
                </div>

                <div className="grid-2" style={{ alignItems: 'start', marginBottom: 24 }}>
                  <div className="card">
                    <h3 style={{ marginBottom: 16 }}>Booking Status Breakdown</h3>
                    {Object.entries(stats?.appointmentsByStatus || {}).map(([status, count]) => (
                      <div key={status} className="bar-row">
                        <div className="bar-label-row">
                          <span>{status}</span>
                          <span>{count}</span>
                        </div>
                        <div className="bar-track">
                          <div
                            className="bar-fill"
                            style={{
                              width: `${Math.round((count / totalForBars) * 100)}%`,
                              background: STATUS_COLORS[status] || 'var(--primary)',
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="card">
                    <h3 style={{ marginBottom: 14 }}>Pending Provider Approvals</h3>
                    {providers.filter((p) => p.status === 'PENDING').length === 0 ? (
                      <p style={{ marginBottom: 0 }}>All provider registrations have been reviewed.</p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {providers.filter((p) => p.status === 'PENDING').map((p) => (
                          <div
                            key={p.id}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: 12,
                              border: '1px solid var(--border)',
                              borderRadius: 10,
                              gap: 12,
                            }}
                          >
                            <div>
                              <div style={{ fontWeight: 700 }}>{p.fullName}</div>
                              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                                {p.specialization} • {p.city || 'N/A'}
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button type="button" className="btn btn-success btn-sm" onClick={() => handleProviderStatus(p.id, 'APPROVED')}>
                                Approve
                              </button>
                              <button type="button" className="btn btn-danger btn-sm" onClick={() => handleProviderStatus(p.id, 'DEACTIVATED')}>
                                Reject
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="card">
                  <h3 style={{ marginBottom: 14 }}>Recent Platform Bookings</h3>
                  <AppointmentTable
                    appointments={stats?.recentAppointments || []}
                    mode="admin"
                    onAction={handleCancelAppointment}
                  />
                </div>
              </>
            )}

            {activeTab === 'users' && (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Role</th>
                      <th>Account Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td style={{ fontWeight: 600 }}>{u.fullName}</td>
                        <td>{u.email}</td>
                        <td>{u.phone || '—'}</td>
                        <td>
                          <select
                            className="form-control"
                            style={{ width: 150, padding: '6px 10px' }}
                            value={u.role}
                            onChange={(e) => handleUserRole(u.id, e.target.value)}
                          >
                            <option value="ROLE_CUSTOMER">CUSTOMER</option>
                            <option value="ROLE_PROVIDER">PROVIDER</option>
                            <option value="ROLE_ADMIN">ADMIN</option>
                          </select>
                        </td>
                        <td>
                          <span className={`badge ${u.active ? 'badge-approved' : 'badge-deactivated'}`}>
                            {u.active ? 'ACTIVE' : 'INACTIVE'}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className={`btn btn-sm ${u.active ? 'btn-danger' : 'btn-success'}`}
                            onClick={() => handleUserActive(u.id, !u.active)}
                          >
                            {u.active ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'providers' && (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Provider</th>
                      <th>Specialization</th>
                      <th>City</th>
                      <th>Fee</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {providers.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <div style={{ fontWeight: 700 }}>{p.fullName}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{p.email}</div>
                        </td>
                        <td>{p.specialization}</td>
                        <td>{p.city || '—'}</td>
                        <td>{formatCurrency(p.consultationFee)}</td>
                        <td><StatusBadge status={p.status} /></td>
                        <td>
                          <div className="table-actions">
                            {p.status !== 'APPROVED' && (
                              <button type="button" className="btn btn-success btn-sm" onClick={() => handleProviderStatus(p.id, 'APPROVED')}>
                                Approve
                              </button>
                            )}
                            {p.status !== 'DEACTIVATED' && (
                              <button type="button" className="btn btn-danger btn-sm" onClick={() => handleProviderStatus(p.id, 'DEACTIVATED')}>
                                Deactivate
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'services' && (
              <div className="grid-2" style={{ alignItems: 'start', gridTemplateColumns: '1fr 1.5fr' }}>
                <div className="card">
                  <h3>{editingServiceId ? 'Update Service' : 'Add New Service'}</h3>
                  <form onSubmit={handleSaveService}>
                    <div className="form-group">
                      <label className="form-label">Service Name *</label>
                      <input className="form-control" value={serviceForm.name} onChange={(e) => setServiceForm((p) => ({ ...p, name: e.target.value }))} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Category *</label>
                      <select className="form-control" value={serviceForm.category} onChange={(e) => setServiceForm((p) => ({ ...p, category: e.target.value }))}>
                        <option value="Healthcare">Healthcare</option>
                        <option value="Legal">Legal</option>
                        <option value="Consulting">Consulting</option>
                        <option value="Finance">Finance</option>
                        <option value="Education">Education</option>
                        <option value="Wellness">Wellness</option>
                      </select>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Duration (min)</label>
                        <input type="number" min="10" className="form-control" value={serviceForm.durationMinutes} onChange={(e) => setServiceForm((p) => ({ ...p, durationMinutes: e.target.value }))} required />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Base Price (₹)</label>
                        <input type="number" min="0" className="form-control" value={serviceForm.basePrice} onChange={(e) => setServiceForm((p) => ({ ...p, basePrice: e.target.value }))} required />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Description</label>
                      <textarea className="form-control" value={serviceForm.description} onChange={(e) => setServiceForm((p) => ({ ...p, description: e.target.value }))} />
                    </div>
                    <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input
                        id="serviceActive"
                        type="checkbox"
                        checked={serviceForm.active}
                        onChange={(e) => setServiceForm((p) => ({ ...p, active: e.target.checked }))}
                      />
                      <label htmlFor="serviceActive" style={{ fontWeight: 600, fontSize: '0.9rem' }}>Active in catalog</label>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                        <Plus size={16} /> {editingServiceId ? 'Save Changes' : 'Add Service'}
                      </button>
                      {editingServiceId && (
                        <button type="button" className="btn btn-outline" onClick={resetServiceForm}>Cancel</button>
                      )}
                    </div>
                  </form>
                </div>

                <div className="table-wrap">
                  <table className="table" style={{ minWidth: 520 }}>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Category</th>
                        <th>Duration</th>
                        <th>Price</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {services.map((s) => (
                        <tr key={s.id}>
                          <td style={{ fontWeight: 600 }}>{s.name}</td>
                          <td>{s.category}</td>
                          <td>{s.durationMinutes}m</td>
                          <td>{formatCurrency(s.basePrice)}</td>
                          <td>
                            <span className={`badge ${s.active ? 'badge-approved' : 'badge-deactivated'}`}>
                              {s.active ? 'ACTIVE' : 'HIDDEN'}
                            </span>
                          </td>
                          <td>
                            <div className="table-actions">
                              <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleEditService(s)}>
                                <Edit3 size={14} />
                              </button>
                              <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteServiceTarget(s)}>
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'appointments' && (
              <AppointmentTable
                appointments={appointments}
                mode="admin"
                onAction={handleCancelAppointment}
              />
            )}
          </>
        )}

        <ConfirmDialog
          open={Boolean(deleteServiceTarget)}
          title="Delete Service"
          message={`Delete service "${deleteServiceTarget?.name || ''}"? Note: services linked to existing appointments cannot be deleted.`}
          confirmLabel="Delete"
          onConfirm={handleDeleteService}
          onCancel={() => setDeleteServiceTarget(null)}
        />
      </div>
    </div>
  );
}
