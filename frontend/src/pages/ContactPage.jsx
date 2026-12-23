import { useState } from 'react';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import ErrorMessage from '../components/ErrorMessage';
import { usePageTitle } from '../hooks/usePageHelpers';

export default function ContactPage() {
  usePageTitle('Contact');
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/contact', form);
      setSuccess(data.message);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>Contact Us</h1>
          <p>Have questions about bookings, provider onboarding, or support? Send us a message.</p>
        </div>
      </section>

      <section className="page-section">
        <div className="container grid-2" style={{ alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="card">
              <h3>Get in Touch</h3>
              <p>Our support team is happy to assist customers and service providers.</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 18 }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div className="card-icon" style={{ marginBottom: 0 }}><MapPin size={20} /></div>
                  <div>
                    <strong>Office Address</strong>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                      HQ Tower, Madhapur, Hyderabad, Telangana 500081
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div className="card-icon" style={{ marginBottom: 0 }}><Phone size={20} /></div>
                  <div>
                    <strong>Phone</strong>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>+91 98765 43210</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div className="card-icon" style={{ marginBottom: 0 }}><Mail size={20} /></div>
                  <div>
                    <strong>Email</strong>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>support@bookease.com</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div className="card-icon" style={{ marginBottom: 0 }}><Clock size={20} /></div>
                  <div>
                    <strong>Support Hours</strong>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Mon – Sat, 9:00 AM – 7:00 PM IST</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: 14 }}>Send a Message</h3>
            <ErrorMessage message={error} onDismiss={() => setError('')} />
            <ErrorMessage message={success} type="success" onDismiss={() => setSuccess('')} />
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Your Name *</label>
                  <input className="form-control" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Email Address *</label>
                  <input type="email" className="form-control" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} required />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Subject *</label>
                <input className="form-control" value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Message *</label>
                <textarea className="form-control" rows={5} value={form.message} onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))} placeholder="Write at least 10 characters..." required />
              </div>
              <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
                <Send size={16} /> {submitting ? 'Sending...' : 'Send Inquiry'}
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
