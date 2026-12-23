import { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  Plus,
  Trash2,
  User,
} from 'lucide-react';
import api, { formatCurrency, formatDate, formatTime, getErrorMessage } from '../services/api';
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
  { key: 'appointments', label: 'Appointments', icon: Calendar },
  { key: 'availability', label: 'Availability Slots', icon: Clock },
  { key: 'services', label: 'My Services', icon: Briefcase },
  { key: 'profile', label: 'Profile Settings', icon: User },
];

export default function ProviderDashboardPage() {
  usePageTitle('Provider Dashboard');
  const [activeTab, setActiveTab] = useState('overview');
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [slots, setSlots] = useState([]);
  const [catalogServices, setCatalogServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);

  // Availability slot form
  const tomorrowIso = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const [slotForm, setSlotForm] = useState({
    availableDate: tomorrowIso,
    startTime: '09:00',
    endTime: '12:00',
    slotDurationMinutes: '30',
  });

  // Add/Link service forms
  const [linkServiceForm, setLinkServiceForm] = useState({ serviceId: '', customPrice: '', customDurationMinutes: '' });
  const [newServiceForm, setNewServiceForm] = useState({
    name: '',
    category: 'Healthcare',
    description: '',
    durationMinutes: '30',
    basePrice: '500',
  });

  // Profile form
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    phone: '',
    specialization: '',
    qualification: '',
    experienceYears: 0,
    clinicName: '',
    address: '',
    city: '',
    consultationFee: 0,
    bio: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [profRes, statsRes, aptRes, slotRes, svcRes] = await Promise.all([
        api.get('/providers/me'),
        api.get('/providers/dashboard'),
        api.get('/appointments/provider'),
        api.get('/providers/me/availability'),
        api.get('/services'),
      ]);
      const p = profRes.data;
      setProfile(p);
      setProfileForm({
        fullName: p.fullName || '',
        phone: p.phone || '',
        specialization: p.specialization || '',
        qualification: p.qualification || '',
        experienceYears: p.experienceYears || 0,
        clinicName: p.clinicName || '',
        address: p.address || '',
        city: p.city || '',
        consultationFee: p.consultationFee || 0,
        bio: p.bio || '',
      });
      setStats(statsRes.data);
      setAppointments(aptRes.data || []);
      setSlots(slotRes.data || []);
      setCatalogServices(svcRes.data || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAppointmentAction = async (apt, targetStatus, reason) => {
    if ((targetStatus === 'REJECTED' || targetStatus === 'CANCELLED') && reason === undefined) {
      setRejectTarget({ apt, targetStatus });
      return;
    }
    setActionLoadingId(apt.id);
    setError('');
    setMessage('');
    try {
      await api.put(`/appointments/${apt.id}/status`, {
        status: targetStatus,
        reason: reason || undefined,
      });
      setMessage(`Appointment ${apt.bookingReference} updated to ${targetStatus}.`);
      setRejectTarget(null);
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleAddSlots = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const payload = {
        availableDate: slotForm.availableDate,
        startTime: slotForm.startTime,
        endTime: slotForm.endTime,
        slotDurationMinutes: slotForm.slotDurationMinutes ? Number(slotForm.slotDurationMinutes) : null,
      };
      const { data } = await api.post('/providers/availability', payload);
      setMessage(`Created ${data.length} availability slot(s) for ${formatDate(slotForm.availableDate)}.`);
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDeleteSlot = async (slotId) => {
    setError('');
    setMessage('');
    try {
      await api.delete(`/providers/availability/${slotId}`);
      setMessage('Availability slot deleted.');
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleLinkService = async (e) => {
    e.preventDefault();
    if (!linkServiceForm.serviceId) return;
    setError('');
    setMessage('');
    try {
      await api.post('/providers/services', {
        serviceId: Number(linkServiceForm.serviceId),
        customPrice: linkServiceForm.customPrice ? Number(linkServiceForm.customPrice) : null,
        customDurationMinutes: linkServiceForm.customDurationMinutes
          ? Number(linkServiceForm.customDurationMinutes)
          : null,
      });
      setMessage('Service added to your profile.');
      setLinkServiceForm({ serviceId: '', customPrice: '', customDurationMinutes: '' });
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleCreateService = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api.post('/services', {
        ...newServiceForm,
        durationMinutes: Number(newServiceForm.durationMinutes),
        basePrice: Number(newServiceForm.basePrice),
      });
      setMessage('New service created and added to your profile!');
      setNewServiceForm({ name: '', category: 'Healthcare', description: '', durationMinutes: '30', basePrice: '500' });
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleRemoveService = async (serviceId) => {
    setError('');
    setMessage('');
    try {
      await api.delete(`/providers/services/${serviceId}`);
      setMessage('Service removed from your profile.');
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api.put('/providers/profile', {
        ...profileForm,
        experienceYears: Number(profileForm.experienceYears),
        consultationFee: Number(profileForm.consultationFee),
      });
      setMessage('Provider profile updated successfully.');
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar title="Provider Panel" items={NAV_ITEMS} activeKey={activeTab} onSelect={setActiveTab} />

      <div className="dashboard-main">
        <div className="dashboard-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 style={{ marginBottom: 0 }}>Provider Dashboard</h1>
              {profile && <StatusBadge status={profile.status} />}
            </div>
            <p style={{ marginTop: 4, marginBottom: 0 }}>
              {profile?.fullName} • {profile?.specialization}
            </p>
          </div>
        </div>

        {profile?.status === 'PENDING' && (
          <div className="alert alert-warning">
            Your provider profile is awaiting administrator approval. You can prepare your services
            and availability now, and customers will be able to book once approved.
          </div>
        )}
        {profile?.status === 'DEACTIVATED' && (
          <div className="alert alert-error">
            Your provider profile is currently deactivated. Contact the administrator for reactivation.
          </div>
        )}

        <ErrorMessage message={error} onDismiss={() => setError('')} />
        <ErrorMessage message={message} type="success" onDismiss={() => setMessage('')} />

        {loading ? (
          <LoadingSpinner text="Loading provider dashboard..." />
        ) : (
          <>
            {activeTab === 'overview' && (
              <>
                <div className="grid-4" style={{ marginBottom: 24 }}>
                  <DashboardCard label="Total Appointments" value={stats?.totalAppointments ?? 0} icon={Calendar} color="blue" />
                  <DashboardCard label="Pending Requests" value={stats?.pendingAppointments ?? 0} icon={Clock} color="amber" />
                  <DashboardCard label="Confirmed" value={stats?.confirmedAppointments ?? 0} icon={CalendarCheck} color="sky" />
                  <DashboardCard label="Completed" value={stats?.completedAppointments ?? 0} icon={CheckCircle2} color="green" />
                </div>

                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <h3 style={{ marginBottom: 0 }}>Recent Booking Requests</h3>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActiveTab('appointments')}>
                      Manage All
                    </button>
                  </div>
                  <AppointmentTable
                    appointments={appointments.slice(0, 6)}
                    mode="provider"
                    onAction={(apt, status) => handleAppointmentAction(apt, status)}
                    actionLoadingId={actionLoadingId}
                  />
                </div>
              </>
            )}

            {activeTab === 'appointments' && (
              <AppointmentTable
                appointments={appointments}
                mode="provider"
                onAction={(apt, status) => handleAppointmentAction(apt, status)}
                actionLoadingId={actionLoadingId}
              />
            )}

            {activeTab === 'availability' && (
              <div className="grid-2" style={{ alignItems: 'start' }}>
                <div className="card">
                  <h3 style={{ marginBottom: 14 }}>Add / Generate Time Slots</h3>
                  <form onSubmit={handleAddSlots}>
                    <div className="form-group">
                      <label className="form-label">Date *</label>
                      <input
                        type="date"
                        min={new Date().toISOString().slice(0, 10)}
                        className="form-control"
                        value={slotForm.availableDate}
                        onChange={(e) => setSlotForm((p) => ({ ...p, availableDate: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Start Time *</label>
                        <input
                          type="time"
                          className="form-control"
                          value={slotForm.startTime}
                          onChange={(e) => setSlotForm((p) => ({ ...p, startTime: e.target.value }))}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">End Time *</label>
                        <input
                          type="time"
                          className="form-control"
                          value={slotForm.endTime}
                          onChange={(e) => setSlotForm((p) => ({ ...p, endTime: e.target.value }))}
                          required
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Split Into Slots (minutes)</label>
                      <select
                        className="form-control"
                        value={slotForm.slotDurationMinutes}
                        onChange={(e) => setSlotForm((p) => ({ ...p, slotDurationMinutes: e.target.value }))}
                      >
                        <option value="">Single Slot (full range)</option>
                        <option value="20">20 minutes each</option>
                        <option value="30">30 minutes each</option>
                        <option value="45">45 minutes each</option>
                        <option value="60">60 minutes each</option>
                      </select>
                    </div>
                    <button type="submit" className="btn btn-primary btn-block">
                      <Plus size={16} /> Publish Availability Slots
                    </button>
                  </form>
                </div>

                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <h3 style={{ marginBottom: 0 }}>Upcoming Slots</h3>
                    <span className="chip">{slots.length} total</span>
                  </div>
                  {slots.length === 0 ? (
                    <p style={{ marginBottom: 0 }}>No upcoming availability slots created yet.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 460, overflowY: 'auto' }}>
                      {slots.map((slot) => (
                        <div
                          key={slot.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '10px 14px',
                            border: '1px solid var(--border)',
                            borderRadius: 10,
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                              {formatDate(slot.availableDate)}
                            </div>
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                              {formatTime(slot.startTime)} – {formatTime(slot.endTime)}
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span className={`badge ${slot.booked ? 'badge-confirmed' : 'badge-approved'}`}>
                              {slot.booked ? 'BOOKED' : 'OPEN'}
                            </span>
                            {!slot.booked && (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                title="Delete slot"
                                onClick={() => handleDeleteSlot(slot.id)}
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'services' && (
              <div className="grid-2" style={{ alignItems: 'start' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div className="card">
                    <h3>Your Offered Services</h3>
                    {!profile?.services?.length ? (
                      <p style={{ marginBottom: 0 }}>No services linked yet. Add one using the forms.</p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
                        {profile.services.map((svc) => (
                          <div
                            key={svc.id}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: 12,
                              border: '1px solid var(--border)',
                              borderRadius: 10,
                            }}
                          >
                            <div>
                              <div style={{ fontWeight: 700 }}>{svc.name}</div>
                              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                                {svc.category} • {svc.durationMinutes} mins • {formatCurrency(svc.basePrice)}
                              </div>
                            </div>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleRemoveService(svc.id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="card">
                    <h3>Link Existing Catalog Service</h3>
                    <form onSubmit={handleLinkService}>
                      <div className="form-group">
                        <label className="form-label">Select Service *</label>
                        <select
                          className="form-control"
                          value={linkServiceForm.serviceId}
                          onChange={(e) => setLinkServiceForm((p) => ({ ...p, serviceId: e.target.value }))}
                          required
                        >
                          <option value="">-- Choose service --</option>
                          {catalogServices.map((s) => (
                            <option key={s.id} value={s.id}>{s.name} ({formatCurrency(s.basePrice)})</option>
                          ))}
                        </select>
                      </div>
                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label">Custom Price (₹)</label>
                          <input
                            type="number"
                            min="0"
                            className="form-control"
                            value={linkServiceForm.customPrice}
                            onChange={(e) => setLinkServiceForm((p) => ({ ...p, customPrice: e.target.value }))}
                            placeholder="Optional"
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Duration (mins)</label>
                          <input
                            type="number"
                            min="10"
                            className="form-control"
                            value={linkServiceForm.customDurationMinutes}
                            onChange={(e) => setLinkServiceForm((p) => ({ ...p, customDurationMinutes: e.target.value }))}
                            placeholder="Optional"
                          />
                        </div>
                      </div>
                      <button type="submit" className="btn btn-secondary btn-block">Add Service to Profile</button>
                    </form>
                  </div>
                </div>

                <div className="card">
                  <h3>Create New Service</h3>
                  <form onSubmit={handleCreateService}>
                    <div className="form-group">
                      <label className="form-label">Service Name *</label>
                      <input
                        className="form-control"
                        value={newServiceForm.name}
                        onChange={(e) => setNewServiceForm((p) => ({ ...p, name: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Category *</label>
                      <select
                        className="form-control"
                        value={newServiceForm.category}
                        onChange={(e) => setNewServiceForm((p) => ({ ...p, category: e.target.value }))}
                      >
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
                        <label className="form-label">Duration (mins) *</label>
                        <input
                          type="number"
                          min="10"
                          max="480"
                          className="form-control"
                          value={newServiceForm.durationMinutes}
                          onChange={(e) => setNewServiceForm((p) => ({ ...p, durationMinutes: e.target.value }))}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Price (₹) *</label>
                        <input
                          type="number"
                          min="0"
                          className="form-control"
                          value={newServiceForm.basePrice}
                          onChange={(e) => setNewServiceForm((p) => ({ ...p, basePrice: e.target.value }))}
                          required
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Description</label>
                      <textarea
                        className="form-control"
                        value={newServiceForm.description}
                        onChange={(e) => setNewServiceForm((p) => ({ ...p, description: e.target.value }))}
                      />
                    </div>
                    <button type="submit" className="btn btn-primary btn-block">
                      <Plus size={16} /> Create & Link Service
                    </button>
                  </form>
                </div>
              </div>
            )}

            {activeTab === 'profile' && (
              <div className="card" style={{ maxWidth: 740 }}>
                <h3 style={{ marginBottom: 16 }}>Update Provider Profile</h3>
                <form onSubmit={handleUpdateProfile}>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Full Name *</label>
                      <input className="form-control" value={profileForm.fullName} onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input className="form-control" value={profileForm.phone} onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Specialization *</label>
                      <input className="form-control" value={profileForm.specialization} onChange={(e) => setProfileForm((p) => ({ ...p, specialization: e.target.value }))} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Qualification</label>
                      <input className="form-control" value={profileForm.qualification} onChange={(e) => setProfileForm((p) => ({ ...p, qualification: e.target.value }))} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Clinic / Studio</label>
                      <input className="form-control" value={profileForm.clinicName} onChange={(e) => setProfileForm((p) => ({ ...p, clinicName: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">City</label>
                      <input className="form-control" value={profileForm.city} onChange={(e) => setProfileForm((p) => ({ ...p, city: e.target.value }))} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Experience (Years)</label>
                      <input type="number" min="0" className="form-control" value={profileForm.experienceYears} onChange={(e) => setProfileForm((p) => ({ ...p, experienceYears: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Consultation Fee (₹) *</label>
                      <input type="number" min="0" className="form-control" value={profileForm.consultationFee} onChange={(e) => setProfileForm((p) => ({ ...p, consultationFee: e.target.value }))} required />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Address</label>
                    <input className="form-control" value={profileForm.address} onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Bio</label>
                    <textarea className="form-control" rows={4} value={profileForm.bio} onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))} />
                  </div>
                  <button type="submit" className="btn btn-primary">Save Profile Changes</button>
                </form>
              </div>
            )}
          </>
        )}

        <ConfirmDialog
          open={Boolean(rejectTarget)}
          title={rejectTarget?.targetStatus === 'REJECTED' ? 'Reject Appointment' : 'Cancel Appointment'}
          message={`Update booking ${rejectTarget?.apt?.bookingReference || ''} to ${rejectTarget?.targetStatus}? Its time slot will be released immediately.`}
          confirmLabel={rejectTarget?.targetStatus === 'REJECTED' ? 'Reject Request' : 'Cancel Appointment'}
          requireReason
          reasonLabel="Reason for customer (optional)"
          loading={Boolean(actionLoadingId)}
          onConfirm={(reason) => handleAppointmentAction(rejectTarget.apt, rejectTarget.targetStatus, reason)}
          onCancel={() => setRejectTarget(null)}
        />
      </div>
    </div>
  );
}
