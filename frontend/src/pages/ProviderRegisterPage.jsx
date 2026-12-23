import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Briefcase } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ErrorMessage from '../components/ErrorMessage';
import { usePageTitle } from '../hooks/usePageHelpers';

export default function ProviderRegisterPage() {
  usePageTitle('Provider Registration');
  const { register } = useAuth();
  const navigate = useNavigate();

  const [services, setServices] = useState([]);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    specialization: '',
    qualification: '',
    experienceYears: '3',
    clinicName: '',
    city: '',
    address: '',
    consultationFee: '500',
    bio: '',
    serviceIds: [],
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get('/services').then((res) => setServices(res.data || [])).catch(() => {});
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const toggleService = (id) => {
    setForm((prev) => ({
      ...prev,
      serviceIds: prev.serviceIds.includes(id)
        ? prev.serviceIds.filter((s) => s !== id)
        : [...prev.serviceIds, id],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        ...form,
        role: 'PROVIDER',
        experienceYears: Number(form.experienceYears || 0),
        consultationFee: Number(form.consultationFee || 0),
      });
      navigate('/provider/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card auth-card-wide">
        <h2 style={{ fontSize: '1.75rem', marginBottom: 4 }}>Become a Service Provider</h2>
        <p style={{ marginBottom: 20 }}>
          Register your professional profile. New provider accounts are reviewed and approved by an
          administrator before appearing publicly.
        </p>

        <ErrorMessage message={error} onDismiss={() => setError('')} />

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input name="fullName" className="form-control" value={form.fullName} onChange={handleChange} placeholder="Dr. / Prof. / Adv." required />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input name="phone" className="form-control" value={form.phone} onChange={handleChange} placeholder="9876543210" />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input type="email" name="email" className="form-control" value={form.email} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Password *</label>
              <input type="password" name="password" className="form-control" value={form.password} onChange={handleChange} placeholder="Min 6 characters" required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Specialization *</label>
              <input name="specialization" className="form-control" value={form.specialization} onChange={handleChange} placeholder="e.g. Cardiologist, Career Mentor" required />
            </div>
            <div className="form-group">
              <label className="form-label">Qualification</label>
              <input name="qualification" className="form-control" value={form.qualification} onChange={handleChange} placeholder="e.g. MBBS, MD / M.Tech" />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Clinic / Studio Name</label>
              <input name="clinicName" className="form-control" value={form.clinicName} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">City</label>
              <input name="city" className="form-control" value={form.city} onChange={handleChange} placeholder="e.g. Hyderabad" />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Experience (Years)</label>
              <input type="number" min="0" max="60" name="experienceYears" className="form-control" value={form.experienceYears} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">Consultation Fee (₹)</label>
              <input type="number" min="0" step="10" name="consultationFee" className="form-control" value={form.consultationFee} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Bio / Experience Summary</label>
            <textarea name="bio" className="form-control" rows={3} value={form.bio} onChange={handleChange} placeholder="Briefly describe your expertise..." />
          </div>

          {services.length > 0 && (
            <div className="form-group">
              <label className="form-label">Services You Offer</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {services.map((svc) => {
                  const active = form.serviceIds.includes(svc.id);
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      className={`btn btn-sm ${active ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => toggleService(svc.id)}
                    >
                      {svc.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
            <Briefcase size={18} /> {submitting ? 'Submitting...' : 'Register as Provider'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 18, marginBottom: 0, fontSize: '0.9rem' }}>
          Already registered?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>Sign In</Link>
        </p>
      </div>
    </div>
  );
}
