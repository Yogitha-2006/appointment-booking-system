import { useEffect, useState } from 'react';
import { Save, User } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ErrorMessage from '../components/ErrorMessage';
import LoadingSpinner from '../components/LoadingSpinner';
import { usePageTitle } from '../hooks/usePageHelpers';

export default function ProfilePage() {
  usePageTitle('My Profile');
  const { user, refreshUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    address: '',
  });
  const [providerFields, setProviderFields] = useState(null);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    if (user.role === 'ROLE_PROVIDER') {
      api.get('/providers/me')
        .then(({ data }) => {
          setForm({
            fullName: data.fullName || '',
            phone: data.phone || '',
            address: data.address || '',
          });
          setProviderFields({
            specialization: data.specialization || '',
            qualification: data.qualification || '',
            clinicName: data.clinicName || '',
            city: data.city || '',
            experienceYears: data.experienceYears || 0,
            consultationFee: data.consultationFee || 0,
            bio: data.bio || '',
          });
        })
        .catch((err) => setError(getErrorMessage(err)))
        .finally(() => setLoading(false));
    } else {
      setForm({
        fullName: user.fullName || '',
        phone: user.phone || '',
        address: user.address || '',
      });
      setLoading(false);
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      if (user.role === 'ROLE_PROVIDER') {
        await api.put('/providers/profile', {
          ...form,
          ...providerFields,
          experienceYears: Number(providerFields.experienceYears || 0),
          consultationFee: Number(providerFields.consultationFee || 0),
        });
      } else if (user.role === 'ROLE_CUSTOMER') {
        await api.put('/customers/profile', form);
      } else {
        setMessage('Administrator identity details are managed via the database.');
        setSaving(false);
        return;
      }
      await refreshUser();
      setMessage('Profile updated successfully!');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading profile..." />;

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>My Profile</h1>
          <p>Keep your contact details and account information up to date.</p>
        </div>
      </section>

      <section className="page-section">
        <div className="container" style={{ maxWidth: 720 }}>
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 22 }}>
              <div className="card-icon" style={{ marginBottom: 0 }}>
                <User size={24} />
              </div>
              <div>
                <h3 style={{ marginBottom: 2 }}>{user?.fullName}</h3>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                  {user?.email} • <strong>{user?.role?.replace('ROLE_', '')}</strong>
                </div>
              </div>
            </div>

            <ErrorMessage message={error} onDismiss={() => setError('')} />
            <ErrorMessage message={message} type="success" onDismiss={() => setMessage('')} />

            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input
                    className="form-control"
                    value={form.fullName}
                    onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input
                    className="form-control"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Email (read-only)</label>
                <input className="form-control" value={user?.email || ''} disabled />
              </div>

              <div className="form-group">
                <label className="form-label">Address</label>
                <input
                  className="form-control"
                  value={form.address}
                  onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                />
              </div>

              {providerFields && (
                <>
                  <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '20px 0' }} />
                  <h4 style={{ marginBottom: 12 }}>Provider Details</h4>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Specialization *</label>
                      <input
                        className="form-control"
                        value={providerFields.specialization}
                        onChange={(e) => setProviderFields((p) => ({ ...p, specialization: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Qualification</label>
                      <input
                        className="form-control"
                        value={providerFields.qualification}
                        onChange={(e) => setProviderFields((p) => ({ ...p, qualification: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Clinic / Studio</label>
                      <input
                        className="form-control"
                        value={providerFields.clinicName}
                        onChange={(e) => setProviderFields((p) => ({ ...p, clinicName: e.target.value }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">City</label>
                      <input
                        className="form-control"
                        value={providerFields.city}
                        onChange={(e) => setProviderFields((p) => ({ ...p, city: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Experience (Years)</label>
                      <input
                        type="number"
                        min="0"
                        className="form-control"
                        value={providerFields.experienceYears}
                        onChange={(e) => setProviderFields((p) => ({ ...p, experienceYears: e.target.value }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Consultation Fee (₹) *</label>
                      <input
                        type="number"
                        min="0"
                        className="form-control"
                        value={providerFields.consultationFee}
                        onChange={(e) => setProviderFields((p) => ({ ...p, consultationFee: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Bio</label>
                    <textarea
                      className="form-control"
                      rows={3}
                      value={providerFields.bio}
                      onChange={(e) => setProviderFields((p) => ({ ...p, bio: e.target.value }))}
                    />
                  </div>
                </>
              )}

              {user?.role !== 'ROLE_ADMIN' && (
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  <Save size={16} /> {saving ? 'Saving...' : 'Save Changes'}
                </button>
              )}
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
